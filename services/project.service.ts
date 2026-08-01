import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'

type ProjectRow    = Database['public']['Tables']['projects']['Row']
type ProjectInsert = Database['public']['Tables']['projects']['Insert']
type ProjectUpdate = Database['public']['Tables']['projects']['Update']
type ProjectPhase  = Database['public']['Enums']['project_phase']
type ProjectStatus = Database['public']['Enums']['project_status']

export type { ProjectRow, ProjectPhase, ProjectStatus }

export async function createProject(
  userId: string,
  title: string = 'Untitled Project'
): Promise<ProjectRow> {
  const supabase = await createClient()

  const insert: ProjectInsert = {
    user_id:       userId,
    title,
    status:        'draft',
    current_phase: 'sense',
  }

  const { data, error } = await supabase
    .from('projects')
    .insert(insert as never)
    .select()
    .returns<ProjectRow[]>()
    .single()

  if (error) throw new Error(`createProject: ${error.message}`)
  return data
}

export async function getProject(projectId: string): Promise<ProjectRow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .returns<ProjectRow[]>()
    .maybeSingle()

  if (error) throw new Error(`getProject: ${error.message}`)
  return data
}

export async function getUserProjects(
  limit = 20,
  status?: ProjectStatus
): Promise<ProjectRow[]> {
  const supabase = await createClient()

  let query = supabase
    .from('projects')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(limit)

  if (status) {
    query = query.eq('status', status) as unknown as typeof query
  }

  const { data, error } = await query
  if (error) throw new Error(`getUserProjects: ${error.message}`)
  return (data ?? []) as ProjectRow[]
}

export async function updateProject(
  projectId: string,
  updates: ProjectUpdate
): Promise<ProjectRow> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('projects')
    .update(updates as never)
    .eq('id', projectId)
    .select('*')
    .returns<ProjectRow[]>()
    .single()

  if (error) throw new Error(`updateProject: ${error.message}`)
  return data
}

export async function updateProjectPhase(
  projectId: string,
  phase: ProjectPhase
): Promise<ProjectRow> {
  return updateProject(projectId, { current_phase: phase })
}

export async function completeProject(projectId: string): Promise<ProjectRow> {
  return updateProject(projectId, { status: 'completed', current_phase: 'stage' })
}

export async function archiveProject(projectId: string): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('projects')
    .update({ status: 'archived' } as never)
    .eq('id', projectId)
  if (error) throw new Error(`archiveProject: ${error.message}`)
}
