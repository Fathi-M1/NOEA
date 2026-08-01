// app/api/sample/route.ts
// POST /api/sample
// Orchestrates the Sample phase:
//   1. Validate auth + input
//   2. Load the CreativeBrief for this project
//   3. Call FalService (or MockGenerator) — 4 parallel image generation jobs
//   4. Persist all generated images to Supabase (generated_images table)
//   5. Advance project phase to 'shape'
//   6. Return all generated images to the client

import { NextResponse }                    from 'next/server'
import { createClient }                    from '@/lib/supabase/server'
import { getImageGenerator }               from '@/lib/ai-factory'
import { getLatestBriefForProject, briefRowToCreativeBrief } from '@/services/brief.service'
import { getProject, updateProjectPhase }  from '@/services/project.service'
import { saveGeneratedImage }              from '@/services/workspace.service'
import { trackPhaseEvent }                 from '@/utils/analytics.utils'
import type { ApiResponse, ApiError }      from '@/types/api.types'
import type { GeneratedImage }             from '@/interfaces/IImageGenerator'
import type { Database }                   from '@/types/database.types'

// ─────────────────────────────────────────────────────────────────────────────
// Request / Response shapes
// ─────────────────────────────────────────────────────────────────────────────

export interface SampleRequest {
  projectId: string
  count?:    number   // Defaults to 4; max 4
}

export interface SampleImageResult {
  id:               string
  projectId:        string
  imageUrl:         string
  provider:         string
  model:            string
  seed:             number | null
  width:            number
  height:           number
  generationParams: Record<string, unknown>
}

export interface SampleResponse {
  projectId: string
  images:    SampleImageResult[]
  count:     number
}

// ─────────────────────────────────────────────────────────────────────────────
// POST handler
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  const phaseStart = Date.now()

  // ── 1. Auth ────────────────────────────────────────────────────────────────
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return errorResponse('UNAUTHORIZED', 'Not authenticated', 401)
  }

  // ── 2. Parse + validate input ──────────────────────────────────────────────
  let body: SampleRequest
  try {
    body = await request.json() as SampleRequest
  } catch {
    return errorResponse('INVALID_JSON', 'Request body is not valid JSON', 400)
  }

  if (!body.projectId || typeof body.projectId !== 'string') {
    return errorResponse('VALIDATION_ERROR', 'projectId is required', 422)
  }

  const count = Math.min(body.count ?? 4, 4) // Max 4 candidates

  // ── 3. Verify project ownership ───────────────────────────────────────────
  let project: Database['public']['Tables']['projects']['Row'] | null
  try {
    project = await getProject(body.projectId)
  } catch (err) {
    return errorResponse('DB_ERROR', `Failed to load project: ${String(err)}`, 500)
  }

  if (!project) {
    return errorResponse('NOT_FOUND', 'Project not found', 404)
  }

  if (project.user_id !== user.id) {
    return errorResponse('FORBIDDEN', 'You do not own this project', 403)
  }

  // ── 4. Load the creative brief ────────────────────────────────────────────
  let brief
  try {
    const briefRow = await getLatestBriefForProject(body.projectId)
    if (!briefRow) {
      return errorResponse('NOT_FOUND', 'No creative brief found — complete the Sense phase first', 404)
    }
    brief = briefRowToCreativeBrief(briefRow)
  } catch (err) {
    return errorResponse('DB_ERROR', `Failed to load brief: ${String(err)}`, 500)
  }

  // ── 5. Track phase entry ───────────────────────────────────────────────────
  void trackPhaseEvent({
    event:     'phase_entered',
    userId:    user.id,
    projectId: body.projectId,
    phase:     'sample',
  })

  // ── 6. Generate images ────────────────────────────────────────────────────
  let generatedImages: GeneratedImage[]
  try {
    const generator = getImageGenerator()
    generatedImages = await generator.generateImages(brief, count)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return errorResponse('GENERATION_ERROR', `Image generation failed: ${message}`, 502)
  }

  // ── 7. Persist all images to Supabase ──────────────────────────────────────
  const savedImages: SampleImageResult[] = []

  for (const img of generatedImages) {
    try {
      const row = await saveGeneratedImage({
        projectId:        body.projectId,
        promptId:         null,
        imageUrl:         img.url,
        provider:         img.provider,
        model:            img.model,
        seed:             img.seed ?? null,
        width:            img.width,
        height:           img.height,
        phase:            'sample',
        generationParams: img.generationParams,
      })

      savedImages.push({
        id:               row.id,
        projectId:        row.project_id,
        imageUrl:         row.image_url,
        provider:         row.provider,
        model:            row.model,
        seed:             row.seed,
        width:            row.width,
        height:           row.height,
        generationParams: row.generation_params as Record<string, unknown>,
      })
    } catch (err) {
      // Log but don't fail — return whatever was successfully saved
      console.error('[api/sample] saveGeneratedImage failed:', err)
    }
  }

  if (savedImages.length === 0) {
    return errorResponse('DB_ERROR', 'Failed to persist any generated images', 500)
  }

  // ── 8. Advance project to shape phase ─────────────────────────────────────
  try {
    await updateProjectPhase(body.projectId, 'shape')
  } catch (err) {
    // Non-fatal — images are saved
    console.error('[api/sample] updateProjectPhase failed:', err)
  }

  // ── 9. Track phase duration ───────────────────────────────────────────────
  void trackPhaseEvent({
    event:    'phase_duration',
    userId:   user.id,
    projectId: body.projectId,
    phase:    'sample',
    valueMs:  Date.now() - phaseStart,
  })

  void trackPhaseEvent({
    event:     'regeneration_count',
    userId:    user.id,
    projectId: body.projectId,
    phase:     'sample',
    valueInt:  savedImages.length,
  })

  // ── 10. Return success ────────────────────────────────────────────────────
  const res: ApiResponse<SampleResponse> = {
    success: true,
    data: {
      projectId: body.projectId,
      images:    savedImages,
      count:     savedImages.length,
    },
  }
  return NextResponse.json(res, { status: 201 })
}

// ─────────────────────────────────────────────────────────────────────────────
// GET handler — load existing sample images for a project (session resume)
// GET /api/sample?projectId=xxx
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return errorResponse('UNAUTHORIZED', 'Not authenticated', 401)
  }

  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('projectId')

  if (!projectId) {
    return errorResponse('VALIDATION_ERROR', 'projectId query parameter is required', 422)
  }

  // Verify ownership
  const project = await getProject(projectId).catch(() => null)
  if (!project) {
    return errorResponse('NOT_FOUND', 'Project not found', 404)
  }
  if (project.user_id !== user.id) {
    return errorResponse('FORBIDDEN', 'You do not own this project', 403)
  }

  // Load sample-phase images
  const { data: rows, error } = await supabase
    .from('generated_images')
    .select('*')
    .eq('project_id', projectId)
    .eq('phase', 'sample')
    .order('created_at', { ascending: true })

  if (error) {
    return errorResponse('DB_ERROR', `Failed to load images: ${error.message}`, 500)
  }

  type ImageRow = Database['public']['Tables']['generated_images']['Row']

  const images: SampleImageResult[] = (rows ?? []).map((row: ImageRow) => ({
    id:               row.id,
    projectId:        row.project_id,
    imageUrl:         row.image_url,
    provider:         row.provider,
    model:            row.model,
    seed:             row.seed,
    width:            row.width,
    height:           row.height,
    generationParams: row.generation_params as Record<string, unknown>,
  }))

  const res: ApiResponse<SampleResponse> = {
    success: true,
    data: { projectId, images, count: images.length },
  }
  return NextResponse.json(res)
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function errorResponse(code: string, message: string, status: number) {
  const err: ApiError = { success: false, error: { code, message } }
  return NextResponse.json(err, { status })
}
