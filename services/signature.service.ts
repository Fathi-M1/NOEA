// services/signature.service.ts
// Signature Engine — implements ISignatureEngine.
// Manages the creator's persistent artistic identity across projects.
//
// Architecture:
//   - collectProjectSignals()  — reads feedback + images from DB for a project
//   - computeUpdate()          — pure function (delegates to signature.utils.ts)
//   - applyUpdate()            — upserts signature_memory rows in Supabase
//   - getContext()             — builds a SignatureContext for injection into briefs
//
// Updates are MANUAL — the creator triggers them by clicking "Save to Signature".
// They are never applied automatically.

import { createClient }              from '@/lib/supabase/server'
import type { ISignatureEngine }     from '@/interfaces/ISignatureEngine'
import type {
  SignatureContext,
  SignatureDelta,
  SignatureObservation,
  ProjectSignals,
} from '@/types/signature.types'
import type { Database }             from '@/types/database.types'
import {
  mapFeedbackToObservations,
  buildSignatureDelta,
  computeSignatureStrength,
} from '@/utils/signature.utils'

type SignatureMemoryRow    = Database['public']['Tables']['signature_memory']['Row']
type SignatureMemoryInsert = Database['public']['Tables']['signature_memory']['Insert']
type SignatureMemoryUpdate = Database['public']['Tables']['signature_memory']['Update']
type SignatureCategory     = Database['public']['Enums']['signature_category']
type SignatureSource       = Database['public']['Enums']['signature_source']
type FeedbackRow           = Database['public']['Tables']['feedback']['Row']
type GeneratedImageRow     = Database['public']['Tables']['generated_images']['Row']

// ─────────────────────────────────────────────────────────────────────────────
// SignatureService
// ─────────────────────────────────────────────────────────────────────────────

export class SignatureService implements ISignatureEngine {
  // ─────────────────────────────────────────────────────────────────────────
  // collectProjectSignals
  // Loads all feedback + generated images for a project from Supabase.
  // ─────────────────────────────────────────────────────────────────────────

  async collectProjectSignals(projectId: string): Promise<ProjectSignals> {
    const supabase = await createClient()

    const [feedbackResult, imagesResult] = await Promise.all([
      supabase
        .from('feedback')
        .select('*')
        .eq('project_id', projectId),
      supabase
        .from('generated_images')
        .select('*')
        .eq('project_id', projectId),
    ])

    if (feedbackResult.error) {
      throw new Error(`collectProjectSignals (feedback): ${feedbackResult.error.message}`)
    }
    if (imagesResult.error) {
      throw new Error(`collectProjectSignals (images): ${imagesResult.error.message}`)
    }

    // Get userId from first feedback row or first image row
    const userId =
      (feedbackResult.data?.[0] as FeedbackRow | undefined)?.user_id ??
      ''

    return {
      projectId,
      userId,
      feedback:    feedbackResult.data  ?? [],
      selections:  (imagesResult.data ?? []).filter((img: GeneratedImageRow) => img.is_selected),
      iterations:  imagesResult.data    ?? [],
      promptEdits: [],   // Populated in future — prompt editing history
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // computeUpdate
  // Pure function — delegates to signature.utils.ts.
  // ─────────────────────────────────────────────────────────────────────────

  computeUpdate(
    signals:  ProjectSignals,
    existing: SignatureObservation[]
  ): SignatureDelta {
    // Pass selections (is_selected=true rows) separately from iterations
    // so the selection signal fires reliably from explicitly chosen images.
    const rawSignals = mapFeedbackToObservations(
      signals.feedback    as FeedbackRow[],
      signals.selections  as GeneratedImageRow[],   // ← was .iterations (all images)
      signals.iterations  as GeneratedImageRow[],   // full list for param extraction
      signals.projectId
    )
    return buildSignatureDelta(rawSignals, existing, signals.userId)
  }

  // ─────────────────────────────────────────────────────────────────────────
  // applyUpdate
  // Upserts new + updated observations to signature_memory.
  // Also updates the creative_profiles.signature_strength aggregate.
  // ─────────────────────────────────────────────────────────────────────────

  async applyUpdate(userId: string, delta: SignatureDelta): Promise<void> {
    if (delta.newObservations.length === 0 && delta.updatedObservations.length === 0) return

    const supabase = await createClient()

    // Insert new observations
    if (delta.newObservations.length > 0) {
      const inserts: SignatureMemoryInsert[] = delta.newObservations.map(obs => ({
        user_id:        userId,
        project_id:     obs.projectId ?? null,
        image_id:       null,
        category:       obs.category as SignatureCategory,
        observation:    obs.observation,
        weight:         obs.weight,
        evidence_count: obs.evidenceCount,
        confidence:     obs.confidence,
        last_seen:      obs.lastSeen,
        source:         obs.source as SignatureSource,
      }))

      const { error } = await supabase
        .from('signature_memory')
        .insert(inserts as never)

      if (error) throw new Error(`applyUpdate (insert): ${error.message}`)
    }

    // Update existing observations
    for (const obs of delta.updatedObservations) {
      const update: SignatureMemoryUpdate = {
        weight:        obs.weight,
        evidence_count: obs.evidenceCount,
        confidence:    obs.confidence,
        last_seen:     obs.lastSeen,
      }

      const { error } = await supabase
        .from('signature_memory')
        .update(update as never)
        .eq('id', obs.id)

      if (error) {
        console.error(`applyUpdate (update ${obs.id}): ${error.message}`)
      }
    }

    // Recalculate and persist signature_strength in creative_profiles
    await this.refreshSignatureStrength(userId)
  }

  // ─────────────────────────────────────────────────────────────────────────
  // getContext
  // Returns a SignatureContext for injection into creative briefs.
  // Returns null if the user has no observations yet.
  // ─────────────────────────────────────────────────────────────────────────

  async getContext(userId: string): Promise<SignatureContext | null> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('signature_memory')
      .select('*')
      .eq('user_id', userId)
      .order('confidence', { ascending: false })
      .limit(20)

    if (error) throw new Error(`getContext: ${error.message}`)
    if (!data || data.length === 0) return null

    const rows = data as SignatureMemoryRow[]
    const observations = rows.map(row => ({
      category:    row.category as SignatureObservation['category'],
      observation: row.observation,
      confidence:  row.confidence,
    }))

    const allObs = rows.map(row => rowToObservation(row))
    const signatureStrength = computeSignatureStrength(allObs)

    return { observations, signatureStrength }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // getObservations
  // Returns the full list of observations for a user (for UI display).
  // ─────────────────────────────────────────────────────────────────────────

  async getObservations(userId: string): Promise<SignatureObservation[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('signature_memory')
      .select('*')
      .eq('user_id', userId)
      .order('confidence', { ascending: false })

    if (error) throw new Error(`getObservations: ${error.message}`)
    return (data ?? []).map(row => rowToObservation(row as SignatureMemoryRow))
  }

  // ─────────────────────────────────────────────────────────────────────────
  // refreshSignatureStrength — internal
  // ─────────────────────────────────────────────────────────────────────────

  private async refreshSignatureStrength(userId: string): Promise<void> {
    const supabase = await createClient()

    const { data } = await supabase
      .from('signature_memory')
      .select('weight, evidence_count, confidence')
      .eq('user_id', userId)

    if (!data) return

    const obs = (data as Pick<SignatureMemoryRow, 'weight' | 'evidence_count' | 'confidence'>[])
      .map(r => ({
        id:            '',
        userId,
        category:      'style' as SignatureObservation['category'],
        observation:   '',
        weight:        r.weight,
        evidenceCount: r.evidence_count,
        confidence:    r.confidence,
        lastSeen:      '',
        projectId:     '',
        source:        'like' as SignatureObservation['source'],
      }))

    const strength = computeSignatureStrength(obs)

    await supabase
      .from('creative_profiles')
      .upsert({
        user_id:            userId,
        signature_strength: strength,
        updated_at:         new Date().toISOString(),
      } as never)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function rowToObservation(row: SignatureMemoryRow): SignatureObservation {
  return {
    id:            row.id,
    userId:        row.user_id,
    category:      row.category as SignatureObservation['category'],
    observation:   row.observation,
    weight:        row.weight,
    evidenceCount: row.evidence_count,
    confidence:    row.confidence,
    lastSeen:      row.last_seen,
    projectId:     row.project_id ?? '',
    source:        row.source as SignatureObservation['source'],
  }
}
