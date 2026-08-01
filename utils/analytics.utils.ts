import { createClient } from '@/lib/supabase/server'
import type { PhaseEvent, AnalyticsPhase } from '@/types/analytics.types'
import type { Database, Json } from '@/types/database.types'

type AnalyticsInsert = Database['public']['Tables']['session_analytics']['Insert']
type DBPhase = Database['public']['Enums']['project_phase']

// Map AnalyticsPhase to DB project_phase (excludes 'signature' which is not a DB phase)
function toDBPhase(phase: AnalyticsPhase | undefined): DBPhase | null {
  if (!phase || phase === 'signature') return null
  return phase as DBPhase
}

export function trackPhaseEvent(eventData: PhaseEvent): void {
  writeAnalyticsEvent(eventData).catch((err) => {
    console.warn('[analytics] trackPhaseEvent failed silently:', err)
  })
}

async function writeAnalyticsEvent(eventData: PhaseEvent): Promise<void> {
  const supabase = await createClient()

  const insert: AnalyticsInsert = {
    user_id:    eventData.userId,
    project_id: eventData.projectId ?? null,
    event:      eventData.event,
    phase:      toDBPhase(eventData.phase),
    value_ms:   eventData.valueMs ?? null,
    value_int:  eventData.valueInt ?? null,
    metadata:   (eventData.metadata ?? {}) as Json,
  }

  await supabase.from('session_analytics').insert(insert as never)
}
