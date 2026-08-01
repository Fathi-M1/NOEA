import { createClient } from '@/lib/supabase/server'
import type { Database, Json } from '@/types/database.types'

type ProjectRow        = Database['public']['Tables']['projects']['Row']
type CreativeBriefRow  = Database['public']['Tables']['creative_briefs']['Row']
type GeneratedImageRow = Database['public']['Tables']['generated_images']['Row']
type FeedbackRow       = Database['public']['Tables']['feedback']['Row']
type PromptHistoryRow  = Database['public']['Tables']['prompt_history']['Row']
type ImageInsert       = Database['public']['Tables']['generated_images']['Insert']
type FeedbackInsert    = Database['public']['Tables']['feedback']['Insert']
type PromptInsert      = Database['public']['Tables']['prompt_history']['Insert']
type ProjectPhase      = Database['public']['Enums']['project_phase']

export interface ProjectWithDetails extends ProjectRow {
  creative_briefs:  CreativeBriefRow[]
  generated_images: GeneratedImageRow[]
  feedback:         FeedbackRow[]
}

export async function getProjectWithDetails(
  projectId: string
): Promise<ProjectWithDetails | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('projects')
    .select(`*, creative_briefs(*), generated_images(*), feedback(*)`)
    .eq('id', projectId)
    .maybeSingle()

  if (error) throw new Error(`getProjectWithDetails: ${error.message}`)
  return data as ProjectWithDetails | null
}

export async function getProjectSelectedImage(
  projectId: string
): Promise<GeneratedImageRow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('generated_images')
    .select('*')
    .eq('project_id', projectId)
    .eq('is_selected', true)
    .returns<GeneratedImageRow[]>()
    .maybeSingle()

  if (error) throw new Error(`getProjectSelectedImage: ${error.message}`)
  return data
}

export async function saveGeneratedImage(image: {
  projectId:        string
  promptId:         string | null
  imageUrl:         string
  provider:         string
  model:            string
  seed?:            number | null
  width:            number
  height:           number
  phase:            ProjectPhase
  generationParams: Record<string, unknown>
}): Promise<GeneratedImageRow> {
  const supabase = await createClient()

  const insert: ImageInsert = {
    project_id:        image.projectId,
    prompt_id:         image.promptId,
    image_url:         image.imageUrl,
    provider:          image.provider,
    model:             image.model,
    seed:              image.seed ?? null,
    width:             image.width,
    height:            image.height,
    phase:             image.phase,
    generation_params: image.generationParams as Json,
    is_selected:       false,
  }

  const { data, error } = await supabase
    .from('generated_images')
    .insert(insert as never)
    .select('*')
    .returns<GeneratedImageRow[]>()
    .single()

  if (error) throw new Error(`saveGeneratedImage: ${error.message}`)
  return data
}

export async function selectImage(projectId: string, imageId: string): Promise<void> {
  const supabase = await createClient()

  await supabase
    .from('generated_images')
    .update({ is_selected: false } as never)
    .eq('project_id', projectId)

  const { error } = await supabase
    .from('generated_images')
    .update({ is_selected: true } as never)
    .eq('id', imageId)
    .eq('project_id', projectId)

  if (error) throw new Error(`selectImage: ${error.message}`)
}

export async function saveFeedback(feedback: {
  imageId:   string
  projectId: string
  userId:    string
  liked?:    boolean | null
  favorited?: boolean
  rating?:   number | null
  notes?:    string | null
}): Promise<FeedbackRow> {
  const supabase = await createClient()

  // ── Check if a feedback record already exists for this image + user ────────
  // We cannot use upsert with onConflict because the feedback table has no
  // unique constraint — only indexes. Use select → update-or-insert instead.
  const { data: existing } = await supabase
    .from('feedback')
    .select('id')
    .eq('image_id', feedback.imageId)
    .eq('user_id',  feedback.userId)
    .returns<{ id: string }[]>()
    .maybeSingle()

  if (existing?.id) {
    // ── Update existing record ───────────────────────────────────────────────
    const { data, error } = await supabase
      .from('feedback')
      .update({
        liked:      feedback.liked      ?? null,
        favorited:  feedback.favorited  ?? false,
        rating:     feedback.rating     ?? null,
        notes:      feedback.notes      ?? null,
      } as never)
      .eq('id', existing.id)
      .select('*')
      .returns<FeedbackRow[]>()
      .single()

    if (error) throw new Error(`saveFeedback (update): ${error.message}`)
    return data
  }

  // ── Insert new record ────────────────────────────────────────────────────
  const insert: FeedbackInsert = {
    image_id:   feedback.imageId,
    project_id: feedback.projectId,
    user_id:    feedback.userId,
    liked:      feedback.liked     ?? null,
    favorited:  feedback.favorited ?? false,
    rating:     feedback.rating    ?? null,
    notes:      feedback.notes     ?? null,
  }

  const { data, error } = await supabase
    .from('feedback')
    .insert(insert as never)
    .select('*')
    .returns<FeedbackRow[]>()
    .single()

  if (error) throw new Error(`saveFeedback (insert): ${error.message}`)
  return data
}

export async function savePromptHistory(entry: {
  projectId:        string
  originalPrompt:   string
  enhancedPrompt:   string
  graniteReasoning?: string | null
  graniteModel?:    string
}): Promise<PromptHistoryRow> {
  const supabase = await createClient()

  const insert: PromptInsert = {
    project_id:        entry.projectId,
    original_prompt:   entry.originalPrompt,
    enhanced_prompt:   entry.enhancedPrompt,
    granite_reasoning: entry.graniteReasoning ?? null,
    granite_model:     entry.graniteModel ?? 'ibm/granite-3-3-8b-instruct',
  }

  const { data, error } = await supabase
    .from('prompt_history')
    .insert(insert as never)
    .select('*')
    .returns<PromptHistoryRow[]>()
    .single()

  if (error) throw new Error(`savePromptHistory: ${error.message}`)
  return data
}
