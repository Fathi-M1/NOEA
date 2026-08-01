// app/api/sense/route.ts
// POST /api/sense
// Orchestrates the full Sense phase:
//   1. Validate auth + input
//   2. Create or reuse a project
//   3. Call Granite (or MockReasoner) to produce a CreativeBrief
//   4. Persist the brief and prompt history to Supabase
//   5. Advance project phase to 'sample'
//   6. Return the brief + project ID to the client

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAIReasoner } from '@/lib/ai-factory'
import { createProject, updateProjectPhase } from '@/services/project.service'
import { saveBrief } from '@/services/brief.service'
import { savePromptHistory } from '@/services/workspace.service'
import { SignatureService } from '@/services/signature.service'
import { trackPhaseEvent } from '@/utils/analytics.utils'
import type { ApiResponse, ApiError } from '@/types/api.types'
import type { CreativeBrief } from '@/types/creative-brief.types'
import type { SenseInput } from '@/interfaces/IAIReasoner'

// ─────────────────────────────────────────────────────────────────────────────
// Request / Response shapes
// ─────────────────────────────────────────────────────────────────────────────

export interface SenseRequest {
  // The raw creator input
  prompt:             string
  mood:               string
  style:              string
  theme:              string
  composition?:       string
  palette?:           string
  constraints?:       string[]
  referenceImageUrls?: string[]   // Already uploaded Supabase Storage URLs

  // Optional: continue an existing project (resumes the Sense phase)
  projectId?: string

  // Optional: creator-supplied project name (overrides auto-generated title)
  projectName?: string

  // Signature influence weight 0–100 (defaults to 50 for returning users)
  signatureInfluence?: number
}

export interface SenseResponse {
  projectId: string
  briefId:   string
  brief:     CreativeBrief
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
  let body: SenseRequest
  try {
    body = await request.json() as SenseRequest
  } catch {
    return errorResponse('INVALID_JSON', 'Request body is not valid JSON', 400)
  }

  const validationError = validateSenseRequest(body)
  if (validationError) {
    return errorResponse('VALIDATION_ERROR', validationError, 422)
  }

  // ── 3. Sanitize inputs ────────────────────────────────────────────────────
  // ── 3a. Load Signature context for returning users ────────────────────────
  let signatureContext = null
  try {
    const signatureService = new SignatureService()
    signatureContext = await signatureService.getContext(user.id)
  } catch {
    // Non-fatal — proceed without Signature context
  }

  const sanitized: SenseInput = {
    prompt:             sanitizeText(body.prompt),
    mood:               sanitizeText(body.mood),
    style:              sanitizeText(body.style),
    theme:              sanitizeText(body.theme),
    composition:        body.composition ? sanitizeText(body.composition) : undefined,
    palette:            body.palette     ? sanitizeText(body.palette)     : undefined,
    constraints:        (body.constraints ?? []).map(sanitizeText).filter(Boolean),
    referenceImageUrls: body.referenceImageUrls ?? [],
    signatureContext:   signatureContext,
  }

  // ── 4. Resolve or create project ──────────────────────────────────────────
  let projectId = body.projectId ?? null

  // Prefer the creator-supplied name; fall back to auto-generated from prompt
  const projectTitle = body.projectName?.trim()
    ? body.projectName.trim().slice(0, 100)
    : buildProjectTitle(sanitized)

  try {
    if (!projectId) {
      const project = await createProject(user.id, projectTitle)
      projectId = project.id

      // Track phase entry
      void trackPhaseEvent({
        event:     'phase_entered',
        userId:    user.id,
        projectId: project.id,
        phase:     'sense',
      })
    }
  } catch (err) {
    return errorResponse('DB_ERROR', `Failed to create project: ${String(err)}`, 500)
  }

  // ── 5. Call Granite / MockReasoner ────────────────────────────────────────
  // GraniteService has its own internal fallback (rule-based enhancer) — it
  // will never throw for network/credential issues. We still catch unexpected
  // errors from MockReasoner or any future provider.
  let brief: CreativeBrief

  try {
    const reasoner = getAIReasoner()
    brief = await reasoner.enhanceCreativeBrief(sanitized)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return errorResponse('GRANITE_ERROR', `AI reasoning failed: ${message}`, 502)
  }

  // ── 6. Persist brief + prompt history ────────────────────────────────────
  let briefId: string

  try {
    const savedBrief = await saveBrief(projectId, brief)
    briefId = savedBrief.id

    await savePromptHistory({
      projectId,
      originalPrompt: sanitized.prompt,
      enhancedPrompt: brief.enhancedPrompt,
      graniteReasoning: JSON.stringify({
        mood:  brief.mood,
        style: brief.style,
        theme: brief.theme,
      }),
    })
  } catch (err) {
    return errorResponse('DB_ERROR', `Failed to save brief: ${String(err)}`, 500)
  }

  // ── 7. Advance project to sample phase ───────────────────────────────────
  try {
    await updateProjectPhase(projectId, 'sample')
  } catch (err) {
    // Non-fatal: brief is saved, just log
    console.error('[api/sense] updateProjectPhase failed:', err)
  }

  // ── 8. Track phase duration ───────────────────────────────────────────────
  void trackPhaseEvent({
    event:     'phase_duration',
    userId:    user.id,
    projectId,
    phase:     'sense',
    valueMs:   Date.now() - phaseStart,
  })

  // ── 9. Return success ──────────────────────────────────────────────────────
  const res: ApiResponse<SenseResponse> = {
    success: true,
    data: { projectId, briefId, brief },
  }
  return NextResponse.json(res, { status: 201 })
}

// ─────────────────────────────────────────────────────────────────────────────
// Reference image upload endpoint
// POST /api/sense/upload — multipart form upload before calling /api/sense
// ─────────────────────────────────────────────────────────────────────────────

export async function PUT(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return errorResponse('UNAUTHORIZED', 'Not authenticated', 401)
  }

  try {
    const formData  = await request.formData()
    const projectId = formData.get('projectId') as string | null
    const files     = formData.getAll('files') as File[]

    if (!files.length) {
      return errorResponse('VALIDATION_ERROR', 'No files provided', 422)
    }

    if (files.length > 3) {
      return errorResponse('VALIDATION_ERROR', 'Maximum 3 reference images allowed', 422)
    }

    const MAX_BYTES = 5 * 1024 * 1024 // 5 MB
    for (const file of files) {
      if (file.size > MAX_BYTES) {
        return errorResponse(
          'VALIDATION_ERROR',
          `File "${file.name}" exceeds 5 MB limit`,
          422
        )
      }
      if (!file.type.startsWith('image/')) {
        return errorResponse(
          'VALIDATION_ERROR',
          `File "${file.name}" is not an image`,
          422
        )
      }
    }

    // Import lazily to avoid server-side import issues
    const { uploadReferenceImage } = await import('@/services/storage.service')

    const resolvedProjectId = projectId ?? `temp_${user.id}_${Date.now()}`
    const urls = await Promise.all(
      files.map((file, i) =>
        uploadReferenceImage(user.id, resolvedProjectId, file, i)
      )
    )

    const res: ApiResponse<{ urls: string[] }> = {
      success: true,
      data: { urls },
    }
    return NextResponse.json(res)

  } catch (err) {
    return errorResponse('UPLOAD_ERROR', `Upload failed: ${String(err)}`, 500)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function validateSenseRequest(body: SenseRequest): string | null {
  if (!body.prompt || typeof body.prompt !== 'string' || !body.prompt.trim()) {
    return 'prompt is required'
  }
  if (body.prompt.trim().length < 3) {
    return 'prompt must be at least 3 characters'
  }
  if (body.prompt.length > 2000) {
    return 'prompt must be under 2000 characters'
  }
  if (body.mood && typeof body.mood !== 'string') return 'mood must be a string'
  if (body.style && typeof body.style !== 'string') return 'style must be a string'
  if (body.theme && typeof body.theme !== 'string') return 'theme must be a string'
  return null
}

function sanitizeText(input: string): string {
  return input.trim().replace(/<[^>]*>/g, '').slice(0, 2000)
}

function buildProjectTitle(input: SenseInput): string {
  const words = input.prompt.trim().split(/\s+/).slice(0, 5).join(' ')
  return words.length > 0 ? words : 'Untitled Project'
}

function errorResponse(code: string, message: string, status: number) {
  const err: ApiError = { success: false, error: { code, message } }
  return NextResponse.json(err, { status })
}
