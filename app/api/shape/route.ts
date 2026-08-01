// app/api/shape/route.ts
// POST /api/shape
// Orchestrates the Shape phase:
//   1. Validate auth + input
//   2. Load current brief for the project
//   3. Call Granite (or MockReasoner) to refine the brief with steering params
//   4. Call FalService (or MockGenerator) to edit the selected image
//   5. Persist the new image + updated brief
//   6. Return the new image to the client (brief update is fire-and-forget)

import { NextResponse }                from 'next/server'
import { createClient }                from '@/lib/supabase/server'
import { getAIReasoner, getImageGenerator } from '@/lib/ai-factory'
import { getLatestBriefForProject, briefRowToCreativeBrief, updateBrief } from '@/services/brief.service'
import { getProject, updateProjectPhase }  from '@/services/project.service'
import { saveGeneratedImage }          from '@/services/workspace.service'
import { trackPhaseEvent }             from '@/utils/analytics.utils'
import type { ApiResponse, ApiError }  from '@/types/api.types'
import type { SteeringParams }         from '@/interfaces/IImageGenerator'
import type { SampleImageResult }      from '@/app/api/sample/route'

// ─────────────────────────────────────────────────────────────────────────────
// Request / Response shapes
// ─────────────────────────────────────────────────────────────────────────────

export interface ShapeRequest {
  projectId:       string
  sourceImageUrl:  string          // The currently selected image URL
  steering:        SteeringParams
  userDirection?:  string          // Optional free-text from the creator
}

export interface ShapeResponse {
  projectId: string
  image:     SampleImageResult
}

// ─────────────────────────────────────────────────────────────────────────────
// POST handler
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  const phaseStart = Date.now()

  // ── 1. Auth ────────────────────────────────────────────────────────────────
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return errorResponse('UNAUTHORIZED', 'Not authenticated', 401)

  // ── 2. Parse + validate input ──────────────────────────────────────────────
  let body: ShapeRequest
  try {
    body = await request.json() as ShapeRequest
  } catch {
    return errorResponse('INVALID_JSON', 'Request body is not valid JSON', 400)
  }

  if (!body.projectId      || typeof body.projectId     !== 'string') return errorResponse('VALIDATION_ERROR', 'projectId is required', 422)
  if (!body.sourceImageUrl || typeof body.sourceImageUrl !== 'string') return errorResponse('VALIDATION_ERROR', 'sourceImageUrl is required', 422)
  if (!body.steering       || typeof body.steering       !== 'object') return errorResponse('VALIDATION_ERROR', 'steering is required', 422)

  // ── 3. Verify project ownership ───────────────────────────────────────────
  const project = await getProject(body.projectId).catch(() => null)
  if (!project)                    return errorResponse('NOT_FOUND', 'Project not found', 404)
  if (project.user_id !== user.id) return errorResponse('FORBIDDEN', 'You do not own this project', 403)

  // ── 4. Load brief ──────────────────────────────────────────────────────────
  let brief
  try {
    const briefRow = await getLatestBriefForProject(body.projectId)
    if (!briefRow) return errorResponse('NOT_FOUND', 'No creative brief found', 404)
    brief = briefRowToCreativeBrief(briefRow)
  } catch (err) {
    return errorResponse('DB_ERROR', `Failed to load brief: ${String(err)}`, 500)
  }

  // ── 5. Track phase entry ───────────────────────────────────────────────────
  void trackPhaseEvent({
    event:     'phase_entered',
    userId:    user.id,
    projectId: body.projectId,
    phase:     'shape',
  })

  // ── 6. Refine brief with Granite ──────────────────────────────────────────
  // GUARANTEE: the Direction text is NEVER dropped, regardless of Granite outcome.
  // If Granite succeeds → use its refined enhancedPrompt (includes Direction)
  // If Granite fails   → build a fallback prompt from original brief + Direction
  let refinedBrief = brief
  let graniteSucceeded = false

  try {
    const reasoner = getAIReasoner()
    refinedBrief = await reasoner.refineCreativeBrief({
      currentBrief:  brief,
      steering:      body.steering,
      userDirection: body.userDirection,
    })
    graniteSucceeded = true
  } catch (err) {
    // Non-fatal — build a prompt that still honours the Direction
    const errorMsg = err instanceof Error ? err.message : String(err)
    console.error(`[api/shape] refineCreativeBrief failed (Granite error): ${errorMsg}`)
    console.warn('[api/shape] Falling back to manual prompt assembly — Direction will still be applied.')

    // Append Direction directly onto the existing enhanced prompt so it
    // reaches fal.ai even without Granite refinement
    if (body.userDirection?.trim()) {
      refinedBrief = {
        ...brief,
        enhancedPrompt: `${brief.enhancedPrompt}. ${body.userDirection.trim()}`,
      }
    }
    // (If no Direction, refinedBrief = brief — no observable change for creator)
  }

  // ── Assemble the final prompt that will be sent to fal.ai ─────────────────
  // Log this every call so it's always auditable in the terminal.
  const finalPrompt = refinedBrief.enhancedPrompt
  console.log(
    `[api/shape] Granite ${graniteSucceeded ? 'SUCCEEDED' : 'FAILED (fallback)'}`,
    `| direction: "${body.userDirection ?? '(none)'}"`
  )
  console.log(`[api/shape] Final prompt → fal.ai: "${finalPrompt.slice(0, 200)}${finalPrompt.length > 200 ? '…' : ''}"`)

  // ── 7. Edit the image with fal.ai ─────────────────────────────────────────
  // Log model ID and image_url presence so we can confirm i2i is correct.
  console.log(
    `[api/shape] Calling fal.ai editImage | sourceImageUrl set: ${!!body.sourceImageUrl}`,
    `| url prefix: ${body.sourceImageUrl.slice(0, 60)}…`
  )
  let editedImage
  try {
    const generator = getImageGenerator()
    editedImage = await generator.editImage(refinedBrief, body.sourceImageUrl, body.steering)
    console.log(`[api/shape] fal.ai editImage succeeded | result url prefix: ${editedImage.url.slice(0, 60)}… | model: ${editedImage.model}`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return errorResponse('GENERATION_ERROR', `Image editing failed: ${message}`, 502)
  }

  // ── 8. Persist the new image ──────────────────────────────────────────────
  let savedImage: SampleImageResult
  try {
    const row = await saveGeneratedImage({
      projectId:        body.projectId,
      promptId:         null,
      imageUrl:         editedImage.url,
      provider:         editedImage.provider,
      model:            editedImage.model,
      seed:             editedImage.seed ?? null,
      width:            editedImage.width,
      height:           editedImage.height,
      phase:            'shape',
      generationParams: editedImage.generationParams,
    })

    savedImage = {
      id:               row.id,
      projectId:        row.project_id,
      imageUrl:         row.image_url,
      provider:         row.provider,
      model:            row.model,
      seed:             row.seed,
      width:            row.width,
      height:           row.height,
      generationParams: row.generation_params as Record<string, unknown>,
    }
  } catch (err) {
    return errorResponse('DB_ERROR', `Failed to persist image: ${String(err)}`, 500)
  }

  // ── 9. Persist refined brief (fire-and-forget) ────────────────────────────
  void (async () => {
    try {
      const briefRow = await getLatestBriefForProject(body.projectId)
      if (briefRow) {
        await updateBrief(briefRow.id, refinedBrief)
      }
    } catch (err) {
      console.error('[api/shape] updateBrief failed:', err)
    }
  })()

  // ── 10. Advance project phase to stage (only on first shape completion) ───
  if (project.current_phase === 'shape') {
    void updateProjectPhase(body.projectId, 'stage').catch(err =>
      console.error('[api/shape] updateProjectPhase failed:', err)
    )
  }

  // ── 11. Track duration ────────────────────────────────────────────────────
  void trackPhaseEvent({
    event:     'phase_duration',
    userId:    user.id,
    projectId: body.projectId,
    phase:     'shape',
    valueMs:   Date.now() - phaseStart,
  })

  const res: ApiResponse<ShapeResponse> = {
    success: true,
    data: { projectId: body.projectId, image: savedImage },
  }
  return NextResponse.json(res, { status: 201 })
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function errorResponse(code: string, message: string, status: number) {
  const err: ApiError = { success: false, error: { code, message } }
  return NextResponse.json(err, { status })
}
