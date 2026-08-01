// services/brief.service.ts
// Persistence for creative_briefs — save, update, and retrieve CreativeBrief
// objects from the database. Keeps all DB logic out of the API route.

import { createClient } from '@/lib/supabase/server'
import type { Database, Json } from '@/types/database.types'
import type { CreativeBrief } from '@/types/creative-brief.types'

type BriefRow    = Database['public']['Tables']['creative_briefs']['Row']
type BriefInsert = Database['public']['Tables']['creative_briefs']['Insert']
type BriefUpdate = Database['public']['Tables']['creative_briefs']['Update']

export type { BriefRow }

// ─────────────────────────────────────────────────────────────────────────────
// saveBrief
// Creates a new creative_briefs row for a project.
// Called once at the end of the Sense phase.
// ─────────────────────────────────────────────────────────────────────────────

export async function saveBrief(
  projectId: string,
  brief: CreativeBrief
): Promise<BriefRow> {
  const supabase = await createClient()

  const insert: BriefInsert = {
    project_id:           projectId,
    goal:                 brief.goal,
    mood:                 brief.mood,
    style:                brief.style,
    theme:                brief.theme,
    composition:          brief.composition,
    palette:              brief.palette,
    constraints:          brief.constraints as Json,
    reference_image_urls: brief.referenceImages as Json,
    enhanced_prompt:      brief.enhancedPrompt,
    signature_context:    brief.signatureContext
      ? (brief.signatureContext as unknown as Json)
      : null,
  }

  const { data, error } = await supabase
    .from('creative_briefs')
    .insert(insert as never)
    .select('*')
    .returns<BriefRow[]>()
    .single()

  if (error) throw new Error(`saveBrief: ${error.message}`)
  return data
}

// ─────────────────────────────────────────────────────────────────────────────
// updateBrief
// Updates an existing brief (used by Shape phase when Granite refines it).
// ─────────────────────────────────────────────────────────────────────────────

export async function updateBrief(
  briefId: string,
  brief: Partial<CreativeBrief>
): Promise<BriefRow> {
  const supabase = await createClient()

  const update: BriefUpdate = {}
  if (brief.goal)           update.goal            = brief.goal
  if (brief.mood)           update.mood            = brief.mood
  if (brief.style)          update.style           = brief.style
  if (brief.theme)          update.theme           = brief.theme
  if (brief.composition)    update.composition     = brief.composition
  if (brief.palette)        update.palette         = brief.palette
  if (brief.constraints)    update.constraints     = brief.constraints as Json
  if (brief.referenceImages) update.reference_image_urls = brief.referenceImages as Json
  if (brief.enhancedPrompt) update.enhanced_prompt = brief.enhancedPrompt
  if (brief.signatureContext !== undefined) {
    update.signature_context = brief.signatureContext
      ? (brief.signatureContext as unknown as Json)
      : null
  }

  const { data, error } = await supabase
    .from('creative_briefs')
    .update(update as never)
    .eq('id', briefId)
    .select('*')
    .returns<BriefRow[]>()
    .single()

  if (error) throw new Error(`updateBrief: ${error.message}`)
  return data
}

// ─────────────────────────────────────────────────────────────────────────────
// getLatestBriefForProject
// Returns the most recent brief for a project (for session resume).
// ─────────────────────────────────────────────────────────────────────────────

export async function getLatestBriefForProject(
  projectId: string
): Promise<BriefRow | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('creative_briefs')
    .select('*')
    .eq('project_id', projectId)
    .order('updated_at', { ascending: false })
    .returns<BriefRow[]>()
    .limit(1)
    .maybeSingle()

  if (error) throw new Error(`getLatestBriefForProject: ${error.message}`)
  return data
}

// ─────────────────────────────────────────────────────────────────────────────
// briefRowToCreativeBrief
// Converts a DB row back into the domain type used throughout the app.
// ─────────────────────────────────────────────────────────────────────────────

export function briefRowToCreativeBrief(row: BriefRow): CreativeBrief {
  return {
    goal:            row.goal,
    mood:            row.mood,
    style:           row.style,
    theme:           row.theme,
    composition:     row.composition,
    palette:         row.palette,
    constraints:     Array.isArray(row.constraints) ? (row.constraints as string[]) : [],
    referenceImages: Array.isArray(row.reference_image_urls)
      ? (row.reference_image_urls as string[])
      : [],
    signatureContext: row.signature_context
      ? (row.signature_context as unknown as import('@/types/signature.types').SignatureContext)
      : null,
    enhancedPrompt: row.enhanced_prompt,
  }
}
