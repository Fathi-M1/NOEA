import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getProject, updateProject, archiveProject } from '@/services/project.service'
import { getProjectWithDetails } from '@/services/workspace.service'
import type { ApiResponse, ApiError } from '@/types/api.types'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET /api/projects/[id] — fetch single project with full details
export async function GET(_req: Request, { params }: RouteParams) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const err: ApiError = { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }
    return NextResponse.json(err, { status: 401 })
  }

  try {
    const project = await getProjectWithDetails(id)
    if (!project) {
      const err: ApiError = { success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } }
      return NextResponse.json(err, { status: 404 })
    }
    const res: ApiResponse<typeof project> = { success: true, data: project }
    return NextResponse.json(res)
  } catch (e) {
    const err: ApiError = { success: false, error: { code: 'DB_ERROR', message: String(e) } }
    return NextResponse.json(err, { status: 500 })
  }
}

// PATCH /api/projects/[id] — update project title or status
export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const err: ApiError = { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }
    return NextResponse.json(err, { status: 401 })
  }

  try {
    const body = await request.json() as Record<string, unknown>
    const project = await updateProject(id, body)
    const res: ApiResponse<typeof project> = { success: true, data: project }
    return NextResponse.json(res)
  } catch (e) {
    const err: ApiError = { success: false, error: { code: 'DB_ERROR', message: String(e) } }
    return NextResponse.json(err, { status: 500 })
  }
}

// DELETE /api/projects/[id] — archive the project
export async function DELETE(_req: Request, { params }: RouteParams) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const err: ApiError = { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }
    return NextResponse.json(err, { status: 401 })
  }

  try {
    await archiveProject(id)
    const res: ApiResponse<{ id: string }> = { success: true, data: { id } }
    return NextResponse.json(res)
  } catch (e) {
    const err: ApiError = { success: false, error: { code: 'DB_ERROR', message: String(e) } }
    return NextResponse.json(err, { status: 500 })
  }
}
