// services/taste.service.ts
// Feature 1 — Taste Summary: lazy, cached, with templated fallback.
//
// Architecture:
//   1. isTasteFresh()   — compare taste_updated_at vs most recent sig observation
//   2. generateTaste()  — call Granite once, 1 sentence, store in creative_profiles
//   3. buildFallback()  — pure function: builds sentence from raw observations
//   4. getTasteSummary() — the public entry point (called from Profile page)
//
// Guarantee: NEVER returns null/empty — always returns a string.
// Guarantee: does NOT fire Granite if taste is already fresh.

import { createClient }       from '@/lib/supabase/server'
import { isMockMode }         from '@/lib/ai-factory'
import type { SignatureObservation } from '@/types/signature.types'

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

export interface TasteResult {
  summary:     string
  fromCache:   boolean
  fromFallback: boolean
}

/**
 * Returns the user's cached taste summary.
 * Regenerates it (via Granite, or fallback) only when stale/missing.
 * Never throws — always resolves to a non-empty string.
 */
export async function getTasteSummary(
  userId:       string,
  observations: SignatureObservation[]
): Promise<TasteResult> {

  if (observations.length === 0) {
    return {
      summary:      buildFallbackSummary([]),
      fromCache:    false,
      fromFallback: true,
    }
  }

  try {
    const supabase = await createClient()

    // ── 1. Read current cached taste ────────────────────────────────────────
    type TasteCacheRow = { taste_summary: string | null; taste_updated_at: string | null }
    const { data: profileRaw } = await supabase
      .from('creative_profiles')
      .select('taste_summary, taste_updated_at')
      .eq('user_id', userId)
      .returns<TasteCacheRow[]>()
      .maybeSingle()

    const profile        = profileRaw as TasteCacheRow | null
    const cachedSummary  = profile?.taste_summary    ?? null
    const tasteUpdatedAt = profile?.taste_updated_at ?? null

    // ── 2. Find most recent signature_memory timestamp ───────────────────────
    const mostRecentObsAt = observations.reduce<string | null>((latest, o) => {
      if (!latest) return o.lastSeen
      return o.lastSeen > latest ? o.lastSeen : latest
    }, null)

    // ── 3. Decide: fresh or stale? ───────────────────────────────────────────
    const isFresh =
      cachedSummary &&
      tasteUpdatedAt &&
      mostRecentObsAt &&
      tasteUpdatedAt >= mostRecentObsAt

    if (isFresh) {
      return {
        summary:      cachedSummary!,
        fromCache:    true,
        fromFallback: false,
      }
    }

    // ── 4. Stale/missing — try to regenerate ────────────────────────────────
    const freshSummary = await callGraniteForTaste(observations)

    // ── 5. Persist to creative_profiles ─────────────────────────────────────
    await supabase
      .from('creative_profiles')
      .update({
        taste_summary:    freshSummary,
        taste_updated_at: new Date().toISOString(),
        updated_at:       new Date().toISOString(),
      } as never)
      .eq('user_id', userId)

    return {
      summary:      freshSummary,
      fromCache:    false,
      fromFallback: false,
    }

  } catch (err) {
    // Never surface errors to the user — fall back to template sentence
    console.warn('[TasteService] getTasteSummary failed, using fallback:', err)
    return {
      summary:      buildFallbackSummary(observations),
      fromCache:    false,
      fromFallback: true,
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Granite call — one concise sentence from observation data
// ─────────────────────────────────────────────────────────────────────────────

async function callGraniteForTaste(
  observations: SignatureObservation[]
): Promise<string> {
  // Build a compact observation summary for the prompt
  const topObs = observations
    .slice(0, 12)                                      // limit prompt size
    .map(o => `[${o.category}] ${o.observation} (confidence: ${Math.round(o.confidence * 100)}%)`)
    .join('\n')

  const systemPrompt =
    'You are a concise creative analyst. ' +
    'Given a list of a creator\'s visual style observations, write exactly ONE sentence ' +
    '(15–30 words) that describes their creative taste in plain language. ' +
    'Do not use the word "Signature". Do not use lists or bullet points. ' +
    'Return only the sentence — no preamble, no quotes, no explanation.'

  const userPrompt =
    'Creative observation data:\n' +
    topObs +
    '\n\nRespond with one sentence only.'

  if (isMockMode()) {
    // In mock mode, skip the Granite call and use the fallback
    return buildFallbackSummary(observations)
  }

  // Import GraniteService only when not in mock mode
  // (avoids importing credentials requirement at module load time)
  const { GraniteService } = await import('@/services/granite.service') as
    typeof import('@/services/granite.service')

  const granite = new GraniteService()
  // chatRaw() is the public passthrough to the private chat() method
  const rawResponse = await granite.chatRaw([
    { role: 'system', content: systemPrompt },
    { role: 'user',   content: userPrompt },
  ])

  // Clean up the response — strip quotes and trailing punctuation variations
  const cleaned = rawResponse
    .replace(/^["']|["']$/g, '')
    .replace(/^\s+|\s+$/g, '')

  if (!cleaned || cleaned.length < 10) {
    throw new Error('Granite returned empty taste response')
  }

  return cleaned
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback — pure template sentence from observation data
// Always returns a meaningful string, even with zero observations.
// ─────────────────────────────────────────────────────────────────────────────

export function buildFallbackSummary(observations: SignatureObservation[]): string {
  if (observations.length === 0) {
    return 'Complete a few projects to build your creative Signature — your taste summary will appear here.'
  }

  // Group by category, pick the highest-confidence observation per category
  const byCategory: Record<string, string> = {}
  for (const o of observations) {
    const existing = byCategory[o.category]
    if (!existing) {
      byCategory[o.category] = o.observation
    }
  }

  const parts: string[] = []

  if (byCategory['style'])       parts.push(`works in a ${byCategory['style']} style`)
  if (byCategory['mood'])        parts.push(`prefers ${byCategory['mood']} moods`)
  if (byCategory['palette'])     parts.push(`gravitates toward ${byCategory['palette']} palettes`)
  if (byCategory['composition']) parts.push(`favours ${byCategory['composition']} compositions`)
  if (byCategory['theme'])       parts.push(`explores ${byCategory['theme']} themes`)

  if (parts.length === 0) {
    return `A creator with ${observations.length} creative signal${observations.length !== 1 ? 's' : ''} defining their Signature.`
  }

  // Build: "A creator who [part1], [part2], and [part3]."
  if (parts.length === 1) {
    return `A creator who ${parts[0]}.`
  }
  if (parts.length === 2) {
    return `A creator who ${parts[0]} and ${parts[1]}.`
  }
  const last = parts.pop()!
  return `A creator who ${parts.join(', ')}, and ${last}.`
}
