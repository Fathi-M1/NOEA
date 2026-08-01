// utils/signature.utils.ts
// Pure functions for the Signature Engine.
// No side effects, no DB calls, fully unit-testable.
//
// The Signature Engine uses a weighted evidence model:
//   observation  — what was observed (e.g. "Prefers cinematic lighting")
//   weight       — 0.0–1.0 (source-weighted signal strength)
//   evidenceCount — how many times this has been observed
//   confidence    — evidenceCount / totalSessions (capped at 1.0)
//   lastSeen      — ISO timestamp of most recent observation

import type {
  SignatureObservation,
  SignatureCategory,
  SignatureSource,
  SignatureDelta,
} from '@/types/signature.types'
import type { Database } from '@/types/database.types'

type FeedbackRow       = Database['public']['Tables']['feedback']['Row']
type GeneratedImageRow = Database['public']['Tables']['generated_images']['Row']

// ─────────────────────────────────────────────────────────────────────────────
// Source weight map — how much each signal type contributes
// ─────────────────────────────────────────────────────────────────────────────

const SOURCE_WEIGHTS: Record<SignatureSource, number> = {
  favorite:          1.0,   // Strongest signal
  like:              0.7,
  selection:         0.6,
  rating:            0.8,   // Rating ≥ 4 treated as high signal (see below)
  note:              0.5,
  regeneration_skip: 0.3,   // Weakest — skipping is implicit preference
}

// ─────────────────────────────────────────────────────────────────────────────
// mapFeedbackToObservations
// Converts a batch of feedback rows + selected images into raw observations.
// Called before merging into the existing Signature.
// ─────────────────────────────────────────────────────────────────────────────

export interface RawSignal {
  category:    SignatureCategory
  observation: string
  source:      SignatureSource
  weight:      number
  projectId:   string
  imageId:     string | null
}

export function mapFeedbackToObservations(
  feedback:        FeedbackRow[],
  selectedImages:  GeneratedImageRow[],   // only is_selected=true rows
  allImages:       GeneratedImageRow[],   // full set — used for param lookup from feedback
  projectId:       string
): RawSignal[] {
  const signals: RawSignal[] = []

  for (const fb of feedback) {
    // Liked image → extract style / mood signals from generation_params
    if (fb.liked === true) {
      const params = fb.image_id
        ? getImageParams(allImages, fb.image_id)
        : null

      if (params?.style) {
        signals.push({
          category:    'style',
          observation: `Prefers ${params.style} style`,
          source:      'like',
          weight:      SOURCE_WEIGHTS.like,
          projectId,
          imageId:     fb.image_id,
        })
      }
      if (params?.mood) {
        signals.push({
          category:    'mood',
          observation: `Drawn to ${params.mood} mood`,
          source:      'like',
          weight:      SOURCE_WEIGHTS.like,
          projectId,
          imageId:     fb.image_id,
        })
      }
    }

    // Favorited image → stronger signal
    if (fb.favorited) {
      signals.push({
        category:    'style',
        observation: 'Consistently favourites high-quality detailed imagery',
        source:      'favorite',
        weight:      SOURCE_WEIGHTS.favorite,
        projectId,
        imageId:     fb.image_id,
      })
    }

    // High rating (≥ 4)
    if (fb.rating !== null && fb.rating >= 4) {
      signals.push({
        category:    'style',
        observation: `Rates ${fb.rating >= 5 ? 'exceptional' : 'strong'} compositions highly`,
        source:      'rating',
        weight:      SOURCE_WEIGHTS.rating * (fb.rating / 5),
        projectId,
        imageId:     fb.image_id,
      })
    }

    // Notes / free-text direction
    if (fb.notes && fb.notes.trim().length > 5) {
      signals.push({
        category:    'constraint',
        observation: `Expressed preference: "${fb.notes.slice(0, 80)}"`,
        source:      'note',
        weight:      SOURCE_WEIGHTS.note,
        projectId,
        imageId:     fb.image_id,
      })
    }
  }

  // ── Selection signals — always generated from explicitly selected images ──
  // These fire even when the creator gave no explicit feedback (like/favourite).
  // selectedImages is pre-filtered to is_selected=true rows only.
  for (const img of selectedImages) {
    const params = img.generation_params as Record<string, unknown>

    // Style selection signal
    if (typeof params?.style === 'string' && params.style) {
      signals.push({
        category:    'style',
        observation: `Selected ${params.style} style compositions`,
        source:      'selection',
        weight:      SOURCE_WEIGHTS.selection,
        projectId,
        imageId:     img.id,
      })
    }

    // Composition selection signal
    if (typeof params?.composition === 'string' && params.composition) {
      signals.push({
        category:    'composition',
        observation: `Selected ${params.composition} compositions`,
        source:      'selection',
        weight:      SOURCE_WEIGHTS.selection,
        projectId,
        imageId:     img.id,
      })
    }

    // Mood selection signal (from brief generation_params if present)
    if (typeof params?.mood === 'string' && params.mood) {
      signals.push({
        category:    'mood',
        observation: `Selected imagery with ${params.mood} mood`,
        source:      'selection',
        weight:      SOURCE_WEIGHTS.selection,
        projectId,
        imageId:     img.id,
      })
    }

    // ── Guaranteed minimum signal ──────────────────────────────────────────
    // If we reach a selected image but have no style/composition/mood params
    // (e.g. first project, params not yet enriched), emit a baseline signal
    // so the Signature is never left completely empty after a real save.
    const hasAnySignal = signals.some(s => s.imageId === img.id)
    if (!hasAnySignal) {
      signals.push({
        category:    'style',
        observation: 'Completed a creative project and selected a final image',
        source:      'selection',
        weight:      SOURCE_WEIGHTS.selection,
        projectId,
        imageId:     img.id,
      })
    }
  }

  // ── Iteration count signal ─────────────────────────────────────────────────
  // If the creator used the Shape phase more than once, record that as a
  // signal (iterative refiners tend to be detail-oriented).
  const shapeIterations = allImages.filter(img => img.phase === 'shape').length
  if (shapeIterations >= 2) {
    signals.push({
      category:    'style',
      observation: `Iteratively refines images (${shapeIterations} Shape iterations)`,
      source:      'regeneration_skip',
      weight:      SOURCE_WEIGHTS.regeneration_skip,
      projectId,
      imageId:     null,
    })
  }

  return signals
}

// ─────────────────────────────────────────────────────────────────────────────
// computeConfidence
// confidence = evidenceCount / (evidenceCount + DECAY_CONSTANT)
// This is a Bayesian smoothing approach — starts low, rises asymptotically to 1.
// ─────────────────────────────────────────────────────────────────────────────

const DECAY_CONSTANT = 5  // Requires 5 observations to reach ~50% confidence

export function computeConfidence(evidenceCount: number): number {
  return Math.min(evidenceCount / (evidenceCount + DECAY_CONSTANT), 1.0)
}

// ─────────────────────────────────────────────────────────────────────────────
// mergeObservation
// Merges a new raw signal into an existing observation row.
// Weight is averaged with previous weight (moving average).
// ─────────────────────────────────────────────────────────────────────────────

export function mergeObservation(
  existing:  SignatureObservation,
  newSignal: RawSignal
): SignatureObservation {
  const newCount  = existing.evidenceCount + 1
  const newWeight = (existing.weight * existing.evidenceCount + newSignal.weight) / newCount

  return {
    ...existing,
    weight:        Math.min(newWeight, 1.0),
    evidenceCount: newCount,
    confidence:    computeConfidence(newCount),
    lastSeen:      new Date().toISOString(),
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// computeSignatureStrength
// Overall Signature strength = weighted average of all observation confidences.
// Returns 0.0–1.0.
// ─────────────────────────────────────────────────────────────────────────────

export function computeSignatureStrength(
  observations: SignatureObservation[]
): number {
  if (observations.length === 0) return 0

  const totalWeight = observations.reduce((sum, o) => sum + o.weight, 0)
  const weightedConfidence = observations.reduce(
    (sum, o) => sum + o.confidence * o.weight,
    0
  )
  return totalWeight > 0 ? weightedConfidence / totalWeight : 0
}

// ─────────────────────────────────────────────────────────────────────────────
// buildSignatureDelta
// Takes a list of new raw signals and the current existing observations,
// returns a SignatureDelta: new observations to insert + existing ones to update.
// ─────────────────────────────────────────────────────────────────────────────

export function buildSignatureDelta(
  signals:      RawSignal[],
  existing:     SignatureObservation[],
  userId:       string
): SignatureDelta {
  const newObservations:     Omit<SignatureObservation, 'id'>[] = []
  const updatedObservations: SignatureObservation[]              = []

  for (const signal of signals) {
    // Look for an existing observation that matches category + observation text
    const match = existing.find(
      o => o.category === signal.category &&
           observationsMatch(o.observation, signal.observation)
    )

    if (match) {
      // Merge into existing
      updatedObservations.push(mergeObservation(match, signal))
    } else {
      // Create new observation
      newObservations.push({
        userId,
        category:      signal.category,
        observation:   signal.observation,
        weight:        signal.weight,
        evidenceCount: 1,
        confidence:    computeConfidence(1),
        lastSeen:      new Date().toISOString(),
        projectId:     signal.projectId,
        source:        signal.source,
      })
    }
  }

  return { newObservations, updatedObservations }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getImageParams(
  images: GeneratedImageRow[],
  imageId: string
): Record<string, string> | null {
  const img = images.find(i => i.id === imageId)
  if (!img) return null
  return img.generation_params as Record<string, string>
}

/**
 * Fuzzy match between observation texts — considers them the same if they
 * share more than 60% of their words (handles minor phrasing variations).
 */
function observationsMatch(a: string, b: string): boolean {
  if (a === b) return true
  const wordsA = new Set(a.toLowerCase().split(/\s+/))
  const wordsB = b.toLowerCase().split(/\s+/)
  const overlap = wordsB.filter(w => wordsA.has(w)).length
  const similarity = overlap / Math.max(wordsA.size, wordsB.length)
  return similarity >= 0.6
}
