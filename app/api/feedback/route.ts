// app/api/feedback/route.ts
// POST /api/feedback
// Upserts a feedback record (like / favourite / rating / notes) for a
// generated image. Called from client components during Sample and Shape phases.
// Feedback is later consumed by the Signature Engine (M6).

import { NextResponse }     from 'next/server'
import { createClient }     from '@/lib/supabase/server'
import { saveFeedback }     from '@/services/workspace.service'
import { getProject }       from '@/services/project.service'
import { trackPhaseEvent }  from '@/utils/analytics.utils'
import type { ApiError }    from '@/types/api.types'

interface FeedbackRequest {
  imageId:    string
  projectId:  string
  liked?:     boolean
  favorited?: boolean
  rating?:    number
  notes?:     string
}

export async function POST(request: Request) {
  // Auth
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return error('UNAUTHORIZED', 'Not authenticated', 401)

  // Parse
  let body: FeedbackRequest
  try {
    body = await request.json() as FeedbackRequest
  } catch {
    return error('INVALID_JSON', 'Request body is not valid JSON', 400)
  }

  if (!body.imageId   || typeof body.imageId   !== 'string') return error('VALIDATION_ERROR', 'imageId is required', 422)
  if (!body.projectId || typeof body.projectId !== 'string') return error('VALIDATION_ERROR', 'projectId is required', 422)

  // Validate rating range if provided
  if (body.rating !== undefined && (body.rating < 1 || body.rating > 5)) {
    return error('VALIDATION_ERROR', 'rating must be between 1 and 5', 422)
  }

  // Verify project ownership
  const project = await getProject(body.projectId).catch(() => null)
  if (!project)                    return error('NOT_FOUND', 'Project not found', 404)
  if (project.user_id !== user.id) return error('FORBIDDEN', 'You do not own this project', 403)

  // Persist feedback
  try {
    await saveFeedback({
      imageId:   body.imageId,
      projectId: body.projectId,
      userId:    user.id,
      liked:     body.liked   ?? null,
      favorited: body.favorited ?? false,
      rating:    body.rating  ?? null,
      notes:     body.notes   ?? null,
    })
  } catch (err) {
    return error('DB_ERROR', `saveFeedback failed: ${String(err)}`, 500)
  }

  // Analytics — fire and forget
  void trackPhaseEvent({
    event:     'feedback_given',
    userId:    user.id,
    projectId: body.projectId,
    phase:     'sample',
  })

  return NextResponse.json({ success: true })
}

function error(code: string, message: string, status: number) {
  const err: ApiError = { success: false, error: { code, message } }
  return NextResponse.json(err, { status })
}
