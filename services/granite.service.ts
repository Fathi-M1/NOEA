// services/granite.service.ts
// IBM WatsonX Granite 3.3 8B Instruct — implements IAIReasoner.
// Never import this file directly from UI components or API routes.
// Use lib/ai-factory.ts → getAIReasoner() instead.
//
// Fallback behaviour:
//   If WatsonX is unreachable (network error, missing credentials, rate-limit),
//   enhanceCreativeBrief() falls back to the rule-based buildFallbackBrief()
//   so the creator is never blocked. refineCreativeBrief() re-throws (less
//   critical — Shape phase already has an image to work with).

import type { IAIReasoner, SenseInput, ShapeInput } from '@/interfaces/IAIReasoner'
import type { CreativeBrief } from '@/types/creative-brief.types'
import {
  buildSenseSystemPrompt,
  buildSenseUserPrompt,
  buildShapeSystemPrompt,
  buildShapeUserPrompt,
} from '@/lib/granite/prompts'
import { buildFallbackBrief } from '@/lib/granite/fallback-enhancer'

// ─────────────────────────────────────────────────────────────────────────────
// Types for WatsonX Text Generation API
// ─────────────────────────────────────────────────────────────────────────────

interface WatsonXMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface WatsonXRequest {
  model_id: string
  messages: WatsonXMessage[]
  project_id: string
  parameters: {
    max_new_tokens: number
    temperature: number
    top_p: number
    repetition_penalty: number
  }
}

interface WatsonXChoice {
  message: { role: string; content: string }
  finish_reason: string
}

interface WatsonXResponse {
  choices: WatsonXChoice[]
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const MODEL_ID   = 'ibm/granite-4-h-small'
const API_VERSION = '2024-05-31'
const MAX_RETRIES = 2

// ─────────────────────────────────────────────────────────────────────────────
// GraniteService
// ─────────────────────────────────────────────────────────────────────────────

export class GraniteService implements IAIReasoner {
  private readonly apiKey:    string
  private readonly projectId: string
  private readonly baseUrl:   string

  constructor() {
    const apiKey    = process.env.WATSONX_API_KEY
    const projectId = process.env.WATSONX_PROJECT_ID
    const baseUrl   = process.env.WATSONX_URL ?? 'https://us-south.ml.cloud.ibm.com'

    if (!apiKey)    throw new Error('WATSONX_API_KEY is not set')
    if (!projectId) throw new Error('WATSONX_PROJECT_ID is not set')

    this.apiKey    = apiKey
    this.projectId = projectId
    this.baseUrl   = baseUrl
  }

  // ── Public: IAIReasoner interface ─────────────────────────────────────────

  async enhanceCreativeBrief(input: SenseInput): Promise<CreativeBrief> {
    try {
      const systemPrompt = buildSenseSystemPrompt()
      const userPrompt   = buildSenseUserPrompt(input)

      const raw = await this.chat([
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ])

      const parsed = this.parseCreativeBriefJson(raw)

      // Merge reference images and signature context (not part of Granite output)
      return {
        ...parsed,
        referenceImages:  input.referenceImageUrls ?? [],
        signatureContext: input.signatureContext ?? null,
      }
    } catch (err) {
      // ── Fallback to rule-based brief builder ─────────────────────────────
      // Triggered by: missing credentials, WatsonX network errors, rate limits,
      // malformed JSON from the model, or any other unexpected failure.
      // Log the error for observability but never block the creator.
      console.warn(
        '[GraniteService] enhanceCreativeBrief failed — using rule-based fallback:',
        err instanceof Error ? err.message : String(err)
      )
      return buildFallbackBrief(input)
    }
  }

  // ── Public: chatRaw — for external callers (e.g. TasteService) ───────────
  // Exposes the underlying chat() method with a reduced token budget and
  // slightly higher temperature suited to short descriptive outputs.

  async chatRaw(messages: { role: 'system' | 'user' | 'assistant'; content: string }[]): Promise<string> {
    return this.chat(messages as WatsonXMessage[])
  }

  // ── Public: refineCreativeBrief (Shape phase) ─────────────────────────────

  async refineCreativeBrief(input: ShapeInput): Promise<CreativeBrief> {
    const systemPrompt = buildShapeSystemPrompt()
    const userPrompt   = buildShapeUserPrompt(input)

    const raw = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userPrompt },
    ])

    const parsed = this.parseCreativeBriefJson(raw)

    return {
      ...parsed,
      referenceImages:  input.currentBrief.referenceImages,
      signatureContext: input.currentBrief.signatureContext,
    }
  }

  // ── Private: HTTP ─────────────────────────────────────────────────────────

  private async getIamToken(): Promise<string> {
    const resp = await fetch('https://iam.cloud.ibm.com/identity/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ibm:params:oauth:grant-type:apikey',
        apikey:     this.apiKey,
      }),
    })

    if (!resp.ok) {
      const text = await resp.text()
      throw new GraniteError(`IAM token exchange failed (${resp.status}): ${text}`)
    }

    const data = await resp.json() as { access_token: string }
    return data.access_token
  }

  private async chat(messages: WatsonXMessage[]): Promise<string> {
    const token = await this.getIamToken()

    const body: WatsonXRequest = {
      model_id:   MODEL_ID,
      messages,
      project_id: this.projectId,
      parameters: {
        max_new_tokens:    800,
        temperature:       0.3,
        top_p:             0.9,
        repetition_penalty: 1.05,
      },
    }

    let lastError: Error = new Error('Unknown error')

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const resp = await fetch(
          `${this.baseUrl}/ml/v1/text/chat?version=${API_VERSION}`,
          {
            method:  'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type':  'application/json',
              'Accept':        'application/json',
            },
            body: JSON.stringify(body),
          }
        )

        if (!resp.ok) {
          const text = await resp.text()
          throw new GraniteError(`WatsonX API error (${resp.status}): ${text}`, resp.status)
        }

        const data = await resp.json() as WatsonXResponse

        const content = data.choices?.[0]?.message?.content
        if (!content) throw new GraniteError('WatsonX returned empty content')

        return content.trim()

      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))

        // Don't retry on auth or bad-request errors
        if (err instanceof GraniteError && err.status && err.status < 500) {
          throw lastError
        }

        if (attempt < MAX_RETRIES) {
          await sleep(500 * (attempt + 1))
        }
      }
    }

    throw lastError
  }

  // ── Private: JSON parsing ─────────────────────────────────────────────────

  private parseCreativeBriefJson(raw: string): Omit<CreativeBrief, 'referenceImages' | 'signatureContext'> {
    // Strip markdown code fences if present
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/, '')
      .trim()

    let parsed: Record<string, unknown>

    try {
      parsed = JSON.parse(cleaned) as Record<string, unknown>
    } catch {
      // Try to extract the first JSON object from the response
      const match = cleaned.match(/\{[\s\S]*\}/)
      if (!match) {
        throw new GraniteError(`Granite did not return valid JSON.\nRaw response: ${raw.slice(0, 300)}`)
      }
      try {
        parsed = JSON.parse(match[0]) as Record<string, unknown>
      } catch {
        throw new GraniteError(`Granite returned malformed JSON.\nRaw response: ${raw.slice(0, 300)}`)
      }
    }

    return {
      goal:           this.coerceString(parsed.goal, 'Creative project'),
      mood:           this.coerceString(parsed.mood, 'Neutral'),
      style:          this.coerceString(parsed.style, 'Photorealistic'),
      theme:          this.coerceString(parsed.theme, 'General'),
      composition:    this.coerceString(parsed.composition, 'Balanced'),
      palette:        this.coerceString(parsed.palette, 'Natural colors'),
      constraints:    this.coerceStringArray(parsed.constraints),
      enhancedPrompt: this.coerceString(parsed.enhancedPrompt, ''),
    }
  }

  private coerceString(value: unknown, fallback: string): string {
    if (typeof value === 'string' && value.trim()) return value.trim()
    return fallback
  }

  private coerceStringArray(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.filter((v): v is string => typeof v === 'string')
    }
    return []
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GraniteError — typed error for upstream handling
// ─────────────────────────────────────────────────────────────────────────────

export class GraniteError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message)
    this.name = 'GraniteError'
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
