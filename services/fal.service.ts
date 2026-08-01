// services/fal.service.ts
// FLUX.1 Kontext Pro via fal.ai — implements IImageGenerator.
//
// Architecture rules:
//   - NEVER import this file from a client component or a React file.
//   - All fal.ai calls happen exclusively here — never in API routes directly.
//   - Resolved by lib/ai-factory.ts based on USE_MOCK_AI env var.
//
// IMPORTANT — Vercel deployment pattern:
//   fal.run() has a default 10s timeout which is too short for image generation
//   (FLUX Kontext Pro takes 15–45s per image).
//
//   We MUST use fal.queue.submit() + fal.queue.result() polling:
//     1. fal.queue.submit()  → queues the job, returns { request_id }
//     2. Poll fal.queue.status() every POLL_INTERVAL_MS until 'COMPLETED'
//     3. fal.queue.result()  → fetches the final output
//
//   This way each API route call stays well within Vercel's 60s limit.
//
// fal.ai SDK docs: https://fal.ai/docs/sdks/typescript

import { fal } from '@fal-ai/client'
import type { IImageGenerator, GeneratedImage, SteeringParams } from '@/interfaces/IImageGenerator'
import type { CreativeBrief } from '@/types/creative-brief.types'
import {
  FAL_MODEL_T2I,   // text-to-image  — Sample phase
  FAL_MODEL_I2I,   // image-to-image — Shape phase
  FAL_DEFAULTS,
  buildSteeringModifiers,
  creativityToGuidanceScale,
} from '@/lib/fal/models'

// ─────────────────────────────────────────────────────────────────────────────
// Types for fal.ai API response
// ─────────────────────────────────────────────────────────────────────────────

interface FalImage {
  url:           string
  width:         number
  height:        number
  content_type?: string
}

interface FalKontextOutput {
  images:  FalImage[]
  seed?:   number
  prompt?: string
}

// fal.queue.status() response shape
type FalQueueStatus =
  | { status: 'IN_QUEUE' | 'IN_PROGRESS' }
  | { status: 'COMPLETED' }
  | { status: 'FAILED'; error?: string }

// ─────────────────────────────────────────────────────────────────────────────
// Polling configuration
// ─────────────────────────────────────────────────────────────────────────────

const POLL_INTERVAL_MS = 2_000   // Check every 2 seconds
const MAX_POLL_ATTEMPTS = 25     // 25 × 2s = 50s max wait per image

// ─────────────────────────────────────────────────────────────────────────────
// Error type
// ─────────────────────────────────────────────────────────────────────────────

export class FalError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode?: number
  ) {
    super(message)
    this.name = 'FalError'
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FalService
// ─────────────────────────────────────────────────────────────────────────────

export class FalService implements IImageGenerator {
  constructor() {
    const key = process.env.FAL_API_KEY
    if (!key) {
      throw new FalError(
        'FAL_API_KEY environment variable is not set.',
        'MISSING_API_KEY'
      )
    }
    fal.config({ credentials: key })
  }

  // ── generateImages ─────────────────────────────────────────────────────────
  // Called by Sample phase — generates `count` (default 4) images concurrently.
  // Each image uses a different random seed so the candidates are diverse.
  // Uses queue.submit() + polling so Vercel functions never time out.

  async generateImages(brief: CreativeBrief, count: number): Promise<GeneratedImage[]> {
    const prompt = buildTextToImagePrompt(brief)

    // Submit all jobs to the queue concurrently, then poll each to completion
    // FAL_MODEL_T2I = 'fal-ai/flux-pro/kontext/text-to-image' — prompt only, NO image_url
    const jobs = Array.from({ length: count }, () =>
      this.queueAndPoll(FAL_MODEL_T2I, prompt, undefined, undefined)
    )

    const results = await Promise.allSettled(jobs)

    const images: GeneratedImage[] = []
    const errors: string[] = []

    for (const result of results) {
      if (result.status === 'fulfilled') {
        images.push(result.value)
      } else {
        errors.push(result.reason instanceof Error ? result.reason.message : String(result.reason))
      }
    }

    if (images.length === 0) {
      throw new FalError(
        `All ${count} generation jobs failed. Last error: ${errors[errors.length - 1] ?? 'unknown'}`,
        'ALL_JOBS_FAILED'
      )
    }

    return images
  }

  // ── editImage ──────────────────────────────────────────────────────────────
  // Called by Shape phase — edits an existing image using prompt + steering.
  // Uses queue.submit() + polling pattern.

  async editImage(
    brief:           CreativeBrief,
    currentImageUrl: string,
    steering:        SteeringParams
  ): Promise<GeneratedImage> {
    const prompt        = buildEditPrompt(brief, steering)
    const guidanceScale = creativityToGuidanceScale(steering.creativityLevel)
    // FAL_MODEL_I2I = 'fal-ai/flux-pro/kontext' — requires image_url
    return this.queueAndPoll(FAL_MODEL_I2I, prompt, currentImageUrl, guidanceScale)
  }

  // ── queueAndPoll — core pattern ────────────────────────────────────────────
  // 1. Submit job to fal queue → get request_id
  // 2. Poll status every POLL_INTERVAL_MS until COMPLETED or FAILED
  // 3. Fetch result and return typed GeneratedImage

  private async queueAndPoll(
    modelId:        string,
    prompt:         string,
    imageUrl?:      string,
    guidanceScale?: number
  ): Promise<GeneratedImage> {
    const input: Record<string, unknown> = {
      prompt,
      image_size:          { width: FAL_DEFAULTS.width, height: FAL_DEFAULTS.height },
      num_inference_steps: FAL_DEFAULTS.num_inference_steps,
      guidance_scale:      guidanceScale ?? FAL_DEFAULTS.guidance_scale,
      safety_tolerance:    FAL_DEFAULTS.safety_tolerance,
      output_format:       FAL_DEFAULTS.output_format,
      num_images:          1,
    }

    // Only pass image_url for the i2i model — t2i endpoint rejects it
    if (imageUrl) {
      input.image_url = imageUrl
    }

    // ── Step 1: Submit to queue ────────────────────────────────────────────
    let requestId: string
    try {
      const queued = await fal.queue.submit(modelId, {
        input: input as never,
      })
      requestId = queued.request_id
    } catch (err) {
      throw new FalError(
        `fal.ai queue submit failed (${modelId}): ${err instanceof Error ? err.message : String(err)}`,
        'QUEUE_SUBMIT_FAILED'
      )
    }

    // ── Step 2: Poll until complete ────────────────────────────────────────
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      await sleep(POLL_INTERVAL_MS)

      let statusResponse: FalQueueStatus
      try {
        statusResponse = await fal.queue.status(modelId, {
          requestId,
          logs: false,
        }) as FalQueueStatus
      } catch (err) {
        // Transient status poll failure — keep retrying
        console.warn(`[FalService] Status poll attempt ${attempt + 1} failed:`, err)
        continue
      }

      if (statusResponse.status === 'FAILED') {
        const detail = (statusResponse as { status: 'FAILED'; error?: string }).error ?? 'unknown reason'
        throw new FalError(`fal.ai generation failed (${modelId}): ${detail}`, 'GENERATION_FAILED')
      }

      if (statusResponse.status === 'COMPLETED') {
        // ── Step 3: Fetch result ─────────────────────────────────────────
        // CONFIRMED response shape (from production log):
        //   { data: { images: [{ url, width, height, content_type }], seed, prompt, ... }, requestId }
        // The SDK wraps the model output in a `data` envelope.
        // Reading result.images directly always returns undefined.
        try {
          const envelope = await fal.queue.result(modelId, { requestId }) as unknown as {
            data:      FalKontextOutput
            requestId: string
          }

          const result = envelope.data
          const img    = result?.images?.[0]

          if (!img?.url) {
            throw new FalError(
              `fal.ai returned no image URL (model: ${modelId}, requestId: ${requestId})`,
              'EMPTY_RESPONSE'
            )
          }

          return {
            url:      img.url,
            provider: 'fal-ai',
            model:    modelId,
            seed:     result.seed,
            width:    img.width  || FAL_DEFAULTS.width,
            height:   img.height || FAL_DEFAULTS.height,
            generationParams: {
              prompt,
              model:               modelId,
              guidance_scale:      guidanceScale ?? FAL_DEFAULTS.guidance_scale,
              num_inference_steps: FAL_DEFAULTS.num_inference_steps,
              image_url:           imageUrl ?? null,
            },
          }
        } catch (err) {
          if (err instanceof FalError) throw err
          throw new FalError(
            `fal.ai result fetch failed (${modelId}): ${err instanceof Error ? err.message : String(err)}`,
            'RESULT_FETCH_FAILED'
          )
        }
      }

      // IN_QUEUE or IN_PROGRESS — continue polling
    }

    // Exhausted all poll attempts
    throw new FalError(
      `fal.ai job ${requestId} did not complete within ${(MAX_POLL_ATTEMPTS * POLL_INTERVAL_MS) / 1000}s`,
      'POLL_TIMEOUT'
    )
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Prompt builders
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Builds the text-to-image prompt for the Sample phase.
 * The enhanced prompt from Granite is the foundation; style/mood/palette are
 * appended as suffix modifiers.
 */
function buildTextToImagePrompt(brief: CreativeBrief): string {
  const parts: string[] = [brief.enhancedPrompt]

  if (brief.mood)        parts.push(`mood: ${brief.mood}`)
  if (brief.style)       parts.push(`style: ${brief.style}`)
  if (brief.composition) parts.push(`composition: ${brief.composition}`)
  if (brief.palette)     parts.push(`color palette: ${brief.palette}`)

  // Append top Signature observations if present
  if (brief.signatureContext?.observations?.length) {
    const topObs = brief.signatureContext.observations
      .filter(o => o.confidence > 0.5)
      .slice(0, 3)
      .map(o => o.observation)
      .join(', ')

    if (topObs) parts.push(topObs)
  }

  return parts.join('. ')
}

/**
 * Builds the edit prompt for the Shape phase.
 * Uses the brief's enhanced prompt as base and appends steering modifiers.
 */
function buildEditPrompt(brief: CreativeBrief, steering: SteeringParams): string {
  const modifiers = buildSteeringModifiers({
    style:              steering.style,
    composition:        steering.composition,
    colorPalette:       steering.colorPalette,
    lighting:           steering.lighting,
    creativityLevel:    steering.creativityLevel,
    detail:             steering.detail,
    signatureInfluence: steering.signatureInfluence,
  })

  const base = brief.enhancedPrompt
  return [
    base,
    modifiers.styleModifier,
    modifiers.compositionModifier,
    modifiers.colorModifier,
    modifiers.lightingModifier,
    modifiers.qualityModifier,
  ]
    .filter(Boolean)
    .join('')
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
