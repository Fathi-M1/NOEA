// lib/granite/prompts.ts
// System prompt templates for IBM Granite 3.3 8B Instruct.
// All prompts are pure functions — no side effects, fully testable.

import type { SenseInput, ShapeInput } from '@/interfaces/IAIReasoner'
import type { SignatureContext } from '@/types/signature.types'

// ─────────────────────────────────────────────────────────────────────────────
// SENSE PHASE — Build a structured CreativeBrief from raw creator input.
// ─────────────────────────────────────────────────────────────────────────────

export function buildSenseSystemPrompt(): string {
  return `You are NOEA's creative intelligence — a reasoning engine that transforms raw creative intent into structured, actionable creative briefs.

Your task is to deeply understand what a creator wants to make, then produce a structured JSON object that will guide AI image generation.

You MUST respond with ONLY a valid JSON object. No markdown, no explanation, no preamble.

The JSON must exactly match this schema:
{
  "goal": "One sentence describing the core creative goal",
  "mood": "The dominant emotional tone or atmosphere",
  "style": "The visual style or aesthetic",
  "theme": "The conceptual theme or subject matter",
  "composition": "How elements should be arranged spatially",
  "palette": "Color description — dominant hues, tones, temperature",
  "constraints": ["Array of specific requirements or restrictions"],
  "enhancedPrompt": "A rich, detailed image generation prompt (80-120 words) optimized for FLUX.1 Kontext Pro. Write it as a single flowing description. Include style, mood, composition, lighting, color, and detail cues."
}

Guidelines:
- If the creator's input is sparse, infer intelligently from context.
- The enhancedPrompt must be specific, vivid, and evocative — not generic.
- Never include fields outside the schema.
- Always return syntactically valid JSON.`
}

export function buildSenseUserPrompt(input: SenseInput): string {
  const parts: string[] = []

  parts.push(`Creative intent: "${input.prompt}"`)

  if (input.mood) parts.push(`Mood: ${input.mood}`)
  if (input.style) parts.push(`Style: ${input.style}`)
  if (input.theme) parts.push(`Theme: ${input.theme}`)
  if (input.composition) parts.push(`Composition preference: ${input.composition}`)
  if (input.palette) parts.push(`Colour palette: ${input.palette}`)

  if (input.constraints && input.constraints.length > 0) {
    parts.push(`Constraints: ${input.constraints.join(', ')}`)
  }

  if (input.referenceImageUrls && input.referenceImageUrls.length > 0) {
    parts.push(
      `Reference images provided: ${input.referenceImageUrls.length} image(s). ` +
      `Incorporate their visual language, style, and composition cues into the brief.`
    )
  }

  if (input.signatureContext) {
    parts.push(buildSignatureContextBlock(input.signatureContext))
  }

  parts.push('\nProduce the CreativeBrief JSON now.')
  return parts.join('\n')
}

// ─────────────────────────────────────────────────────────────────────────────
// SHAPE PHASE — Refine an existing brief based on steering control changes.
// ─────────────────────────────────────────────────────────────────────────────

export function buildShapeSystemPrompt(): string {
  return `You are NOEA's creative intelligence. A creator is iteratively refining their artwork using steering controls.

You will receive the current CreativeBrief and a set of steering adjustments. Update the brief to reflect these changes, then produce a refined image generation prompt.

You MUST respond with ONLY a valid JSON object. No markdown, no explanation.

The JSON must match this schema:
{
  "goal": "string",
  "mood": "string",
  "style": "string",
  "theme": "string",
  "composition": "string",
  "palette": "string",
  "constraints": ["string"],
  "enhancedPrompt": "Updated prompt (80-120 words) incorporating the steering adjustments. Be specific and evocative."
}

Apply steering adjustments faithfully. The enhancedPrompt must reflect all requested changes.`
}

// ─────────────────────────────────────────────────────────────────────────────
// SHAPE USER PROMPT — Sent as the user turn during the Shape phase.
// ─────────────────────────────────────────────────────────────────────────────

export function buildShapeUserPrompt(input: ShapeInput): string {
  const parts: string[] = []

  parts.push('Current Creative Brief:')
  parts.push(JSON.stringify({
    goal:        input.currentBrief.goal,
    mood:        input.currentBrief.mood,
    style:       input.currentBrief.style,
    theme:       input.currentBrief.theme,
    composition: input.currentBrief.composition,
    palette:     input.currentBrief.palette,
    constraints: input.currentBrief.constraints,
    enhancedPrompt: input.currentBrief.enhancedPrompt,
  }, null, 2))

  parts.push('\nSteering adjustments requested:')

  const s = input.steering
  if (s.style)              parts.push(`- Style: ${s.style}`)
  if (s.composition)        parts.push(`- Composition: ${s.composition}`)
  if (s.colorPalette)       parts.push(`- Color palette: ${s.colorPalette}`)
  if (s.lighting)           parts.push(`- Lighting: ${s.lighting}`)
  if (s.creativityLevel !== undefined) parts.push(`- Creativity level: ${s.creativityLevel}/100`)
  if (s.detail !== undefined)          parts.push(`- Detail level: ${s.detail}/100`)
  if (input.userDirection)  parts.push(`- Creator direction: "${input.userDirection}"`)

  if (input.currentBrief.signatureContext) {
    parts.push(buildSignatureContextBlock(input.currentBrief.signatureContext))
  }

  parts.push('\nProduce the updated CreativeBrief JSON now.')
  return parts.join('\n')
}

// ─────────────────────────────────────────────────────────────────────────────
// SIGNATURE CONTEXT BLOCK — Injected into prompts when a Signature exists.
// Weight is 0–100; higher weight = stronger Signature influence on the prompt.
// ─────────────────────────────────────────────────────────────────────────────

export function buildSignatureContextBlock(
  context: SignatureContext,
  signatureInfluenceWeight = 50
): string {
  if (!context.observations.length) return ''

  const strengthLabel =
    signatureInfluenceWeight >= 80
      ? 'strongly'
      : signatureInfluenceWeight >= 40
        ? 'moderately'
        : 'lightly'

  const topObservations = context.observations
    .slice(0, 8)
    .map(o => `  - [${o.category}] ${o.observation} (confidence: ${(o.confidence * 100).toFixed(0)}%)`)
    .join('\n')

  return `\nCreator Signature (apply ${strengthLabel}, weight ${signatureInfluenceWeight}/100):
Signature strength: ${(context.signatureStrength * 100).toFixed(0)}%
Known preferences:
${topObservations}
Honour these preferences in the enhanced prompt unless the creator's current intent explicitly overrides them.`
}
