// lib/fal/models.ts
// fal.ai model configuration for NOEA.
// FLUX.1 Kontext Pro is the primary model — used for both text-to-image (Sample)
// and image-to-image editing (Shape).
//
// IMPORTANT: This file is server-side only (no NEXT_PUBLIC_ prefix).
// Import only from API routes and services.

// ─────────────────────────────────────────────────────────────────────────────
// Model identifiers
//
// CRITICAL — two separate endpoints with different required inputs:
//
//   FAL_MODEL_T2I   — text-to-image (Sample phase)
//                     Input: prompt only. NO image_url.
//                     Returns 422 Unprocessable Entity if image_url is sent.
//
//   FAL_MODEL_I2I   — image-to-image editing (Shape phase)
//                     Input: prompt + image_url (REQUIRED).
//                     Returns 422 Unprocessable Entity if image_url is missing.
//
// Never use the same model constant for both phases.
// ─────────────────────────────────────────────────────────────────────────────

/** Text-to-image — used by Sample phase (generates from prompt, no source image) */
export const FAL_MODEL_T2I = 'fal-ai/flux-pro/kontext/text-to-image' as const

/** Image-to-image editing — used by Shape phase (requires image_url) */
export const FAL_MODEL_I2I = 'fal-ai/flux-pro/kontext' as const

/** Max quality variants (future use) */
export const FAL_MODEL_T2I_MAX = 'fal-ai/flux-pro/kontext/max/text-to-image' as const
export const FAL_MODEL_I2I_MAX = 'fal-ai/flux-pro/kontext/max' as const

// Legacy alias — kept so any external reference does not break at compile time.
// Do NOT use this constant for new code — use FAL_MODEL_T2I or FAL_MODEL_I2I.
/** @deprecated Use FAL_MODEL_T2I or FAL_MODEL_I2I explicitly */
export const FAL_MODEL_KONTEXT_PRO = FAL_MODEL_I2I
/** @deprecated Use FAL_MODEL_T2I or FAL_MODEL_I2I explicitly */
export const FAL_MODEL_KONTEXT_MAX = FAL_MODEL_I2I_MAX

// ─────────────────────────────────────────────────────────────────────────────
// Generation defaults
// ─────────────────────────────────────────────────────────────────────────────

export const FAL_DEFAULTS = {
  /** Output dimensions — FLUX Kontext native resolution */
  width:  1024,
  height: 1024,

  /** Number of denoising steps — quality vs speed tradeoff */
  num_inference_steps: 28,

  /** CFG scale — how closely the model follows the prompt */
  guidance_scale: 3.5,

  /** Safety tolerance: 1 = strictest, 6 = most permissive. 2 is safe default. */
  safety_tolerance: '2',

  /** Output format */
  output_format: 'jpeg' as const,
} as const

// ─────────────────────────────────────────────────────────────────────────────
// Steering param → prompt modifier mapping
// SteeringParams from IImageGenerator are translated to prompt suffixes
// before being sent to fal.ai. This keeps provider logic in the service layer.
// ─────────────────────────────────────────────────────────────────────────────

export interface SteeringModifiers {
  styleModifier:       string
  compositionModifier: string
  colorModifier:       string
  lightingModifier:    string
  qualityModifier:     string
}

/**
 * Translates domain-level SteeringParams into fal.ai prompt suffix strings.
 * Each modifier is appended to the enhanced prompt before generation.
 */
export function buildSteeringModifiers(params: {
  style?:              string
  composition?:        string
  colorPalette?:       string
  lighting?:           string
  creativityLevel?:    number   // 0–100
  detail?:             number   // 0–100
  signatureInfluence?: number   // 0–100 (unused in prompt — affects guidance_scale)
}): SteeringModifiers {
  const styleModifier = params.style
    ? `, rendered in ${params.style} style`
    : ''

  const compositionModifier = params.composition
    ? `, ${params.composition} composition`
    : ''

  const colorModifier = params.colorPalette
    ? `, color palette: ${params.colorPalette}`
    : ''

  const lightingModifier = params.lighting
    ? `, ${params.lighting} lighting`
    : ''

  // Detail level maps to quality suffix
  const detail = params.detail ?? 70
  const qualityModifier =
    detail >= 80 ? ', highly detailed, intricate, sharp focus' :
    detail >= 50 ? ', detailed, clear' :
    ', painterly, impressionistic'

  return {
    styleModifier,
    compositionModifier,
    colorModifier,
    lightingModifier,
    qualityModifier,
  }
}

/**
 * Returns the guidance_scale adjusted for creativity level.
 * Higher creativity → lower guidance (more deviation from prompt).
 * Lower creativity → higher guidance (stays closer to prompt).
 */
export function creativityToGuidanceScale(creativityLevel?: number): number {
  if (creativityLevel === undefined) return FAL_DEFAULTS.guidance_scale
  // Map 0–100 → 5.0–2.0 (inverted: more creative = lower guidance)
  const normalised = Math.max(0, Math.min(100, creativityLevel)) / 100
  return 5.0 - normalised * 3.0
}
