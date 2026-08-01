// app/api/projects/[id]/select/route.ts
// POST /api/projects/[id]/select
// Marks one generated image as the selected candidate for the project.
// Clears the previous selection first (only one selected image per project).

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { selectImage }  from '@/services/workspace.service'
import { getProject }   from '@/services/project.service'
import type { ApiError } from '@/types/api.types'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, { params }: RouteContext) {
  const { id: projectId } = await params

  // Auth
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return error('UNAUTHORIZED', 'Not authenticated', 401)
  }

  // Parse body
  let body: { imageId: string }
  try {
    body = await request.json() as { imageId: string }
  } catch {
    return error('INVALID_JSON', 'Request body is not valid JSON', 400)
  }

  if (!body.imageId || typeof body.imageId !== 'string') {
    return error('VALIDATION_ERROR', 'imageId is required', 422)
  }

  // Verify project ownership
  const project = await getProject(projectId).catch(() => null)
  if (!project)               return error('NOT_FOUND', 'Project not found', 404)
  if (project.user_id !== user.id) return error('FORBIDDEN', 'You do not own this project', 403)

  // Persist selection
  try {
    await selectImage(projectId, body.imageId)
  } catch (err) {
    return error('DB_ERROR', `selectImage failed: ${String(err)}`, 500)
  }

  return NextResponse.json({ success: true })
}

function error(code: string, message: string, status: number) {
  const err: ApiError = { success: false, error: { code, message } }
  return NextResponse.json(err, { status })
}
