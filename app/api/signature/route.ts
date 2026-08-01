// app/api/signature/route.ts
// Signature Engine API — three endpoints:
//
//   GET  /api/signature?projectId=xxx — preview what would be saved
//   POST /api/signature               — MANUALLY save to Signature (creator action)
//   GET  /api/signature/context       — get current SignatureContext for a user

import { NextResponse }         from 'next/server'
import { createClient }         from '@/lib/supabase/server'
import { SignatureService }     from '@/services/signature.service'
import { trackPhaseEvent }      from '@/utils/analytics.utils'
import type { ApiResponse, ApiError } from '@/types/api.types'
import type { SignatureContext, SignatureDelta } from '@/types/signature.types'

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/signature?projectId=xxx
// Preview the delta that would be applied (shows "what the engine found")
// without actually persisting anything.
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return error('UNAUTHORIZED', 'Not authenticated', 401)

  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('projectId')

  // If no projectId, return the user's full Signature context
  if (!projectId) {
    const engine = new SignatureService()
    try {
      const context = await engine.getContext(user.id)
      const res: ApiResponse<{ context: SignatureContext | null }> = {
        success: true,
        data:    { context },
      }
      return NextResponse.json(res)
    } catch (err) {
      return error('DB_ERROR', `Failed to load signature context: ${String(err)}`, 500)
    }
  }

  // Preview delta for a specific project
  const engine = new SignatureService()
  try {
    const signals  = await engine.collectProjectSignals(projectId)
    const existing = await engine.getObservations(user.id)
    const delta    = engine.computeUpdate(signals, existing)

    const res: ApiResponse<{ delta: SignatureDelta; previewCount: number }> = {
      success: true,
      data: {
        delta,
        previewCount: delta.newObservations.length + delta.updatedObservations.length,
      },
    }
    return NextResponse.json(res)
  } catch (err) {
    return error('DB_ERROR', `Failed to preview signature: ${String(err)}`, 500)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/signature
// The creator has clicked "Save to Signature" — apply the delta.
// This is a MANUAL action, never automatic.
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return error('UNAUTHORIZED', 'Not authenticated', 401)

  let body: { projectId: string }
  try {
    body = await request.json() as { projectId: string }
  } catch {
    return error('INVALID_JSON', 'Request body is not valid JSON', 400)
  }

  if (!body.projectId || typeof body.projectId !== 'string') {
    return error('VALIDATION_ERROR', 'projectId is required', 422)
  }

  const engine = new SignatureService()

  try {
    // 1. Collect signals
    const signals = await engine.collectProjectSignals(body.projectId)
    signals.userId = user.id   // Ensure userId is set from auth — overrides whatever came from DB

    console.log(
      `[api/signature POST] Collected signals for project ${body.projectId}`,
      `| userId: ${user.id}`,
      `| feedback rows: ${signals.feedback.length}`,
      `| selected images: ${signals.selections.length}`,
      `| total images: ${signals.iterations.length}`
    )

    // 2. Load existing observations
    const existing = await engine.getObservations(user.id)
    console.log(`[api/signature POST] Existing observations for user ${user.id}: ${existing.length}`)

    // 3. Compute delta (pure)
    const delta = engine.computeUpdate(signals, existing)
    console.log(
      `[api/signature POST] Delta computed`,
      `| new: ${delta.newObservations.length}`,
      `| updated: ${delta.updatedObservations.length}`
    )

    // 4. Apply delta to DB
    await engine.applyUpdate(user.id, delta)

    // 5. Return updated context
    const context = await engine.getContext(user.id)

    console.log(
      `[api/signature POST] Saved successfully`,
      `| total observations now: ${context?.observations?.length ?? 0}`,
      `| strength: ${((context?.signatureStrength ?? 0) * 100).toFixed(1)}%`
    )

    // 6. Analytics
    void trackPhaseEvent({
      event:     'signature_saved',
      userId:    user.id,
      projectId: body.projectId,
      phase:     'stage',
      valueInt:  delta.newObservations.length + delta.updatedObservations.length,
    })

    const res: ApiResponse<{
      saved:   number
      context: SignatureContext | null
    }> = {
      success: true,
      data: {
        saved:   delta.newObservations.length + delta.updatedObservations.length,
        context,
      },
    }
    return NextResponse.json(res)

  } catch (err) {
    return error('DB_ERROR', `Failed to save signature: ${String(err)}`, 500)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function error(code: string, message: string, status: number) {
  const err: ApiError = { success: false, error: { code, message } }
  return NextResponse.json(err, { status })
}

