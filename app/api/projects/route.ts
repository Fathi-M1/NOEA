import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createProject, getUserProjects } from '@/services/project.service'
import type { ApiResponse, ApiError } from '@/types/api.types'
import type { ProjectRow } from '@/services/project.service'

// GET /api/projects — list all projects for the authenticated user
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const err: ApiError = { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }
    return NextResponse.json(err, { status: 401 })
  }

  try {
    const projects = await getUserProjects(50)
    const res: ApiResponse<ProjectRow[]> = { success: true, data: projects }
    return NextResponse.json(res)
  } catch (e) {
    const err: ApiError = { success: false, error: { code: 'DB_ERROR', message: String(e) } }
    return NextResponse.json(err, { status: 500 })
  }
}

// POST /api/projects — create a new project
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    const err: ApiError = { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }
    return NextResponse.json(err, { status: 401 })
  }

  try {
    const body = await request.json() as { title?: string }
    const project = await createProject(user.id, body.title ?? 'Untitled Project')
    const res: ApiResponse<ProjectRow> = { success: true, data: project }
    return NextResponse.json(res, { status: 201 })
  } catch (e) {
    const err: ApiError = { success: false, error: { code: 'DB_ERROR', message: String(e) } }
    return NextResponse.json(err, { status: 500 })
  }
}
