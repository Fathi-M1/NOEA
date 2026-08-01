// analytics.types.ts — Lightweight session analytics event contracts.
// All analytics writes are fire-and-forget and never block the UI.
// Populated in M2 (table) and used from M3 onward.

export type AnalyticsEvent =
  | 'phase_entered'
  | 'phase_duration'
  | 'regeneration_count'
  | 'image_selected'
  | 'feedback_given'
  | 'signature_saved'
  | 'signature_growth'

export type AnalyticsPhase = 'sense' | 'sample' | 'shape' | 'stage' | 'signature'

export interface PhaseEvent {
  event: AnalyticsEvent
  userId: string
  projectId: string
  phase?: AnalyticsPhase
  valueMs?: number    // duration in milliseconds
  valueInt?: number   // count-based value (e.g. regeneration count)
  metadata?: Record<string, unknown>
}
