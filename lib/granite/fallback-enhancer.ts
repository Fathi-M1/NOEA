// lib/granite/fallback-enhancer.ts
// Rule-based creative brief builder — used when WatsonX is unavailable.
// Pure TypeScript, zero API calls, deterministic output.
//
// Strategy:
//   1. Derives mood, style, theme from keyword matching on the raw prompt
//   2. Builds an enhanced prompt by assembling the detected attributes
//   3. Respects any explicitly supplied mood/style/theme from the creator
//
// This ensures the Sample phase can always produce images even if Granite is
// unreachable (network issue, rate limit, credentials missing, etc).

import type { SenseInput } from '@/interfaces/IAIReasoner'
import type { CreativeBrief } from '@/types/creative-brief.types'

// ─────────────────────────────────────────────────────────────────────────────
// Keyword tables — used for inference when creator hasn't specified values
// ─────────────────────────────────────────────────────────────────────────────

const MOOD_KEYWORDS: Array<{ mood: string; words: string[] }> = [
  { mood: 'Melancholic', words: ['sad', 'lonely', 'dark', 'moody', 'gloomy', 'mist', 'fog', 'winter', 'rain', 'shadow'] },
  { mood: 'Serene',      words: ['calm', 'peace', 'quiet', 'gentle', 'soft', 'still', 'dawn', 'morning', 'lake', 'meadow'] },
  { mood: 'Dramatic',    words: ['storm', 'thunder', 'fierce', 'powerful', 'intense', 'lightning', 'crash', 'violent', 'war'] },
  { mood: 'Mystical',    words: ['magic', 'fantasy', 'dream', 'surreal', 'enchant', 'mystic', 'ethereal', 'glow', 'spirit'] },
  { mood: 'Joyful',      words: ['happy', 'bright', 'sunny', 'celebrate', 'vibrant', 'colourful', 'warm', 'smile', 'summer'] },
  { mood: 'Romantic',    words: ['love', 'tender', 'intimate', 'couple', 'rose', 'sunset', 'kiss', 'passion', 'heart'] },
  { mood: 'Epic',        words: ['vast', 'grand', 'mountain', 'sky', 'hero', 'ancient', 'legendary', 'monumental', 'horizon'] },
  { mood: 'Tense',       words: ['thriller', 'suspense', 'danger', 'eerie', 'creep', 'horror', 'ghost', 'haunt', 'midnight'] },
]

const STYLE_KEYWORDS: Array<{ style: string; words: string[] }> = [
  { style: 'Photorealistic', words: ['photo', 'real', 'photograph', 'lifelike', 'natural', 'candid'] },
  { style: 'Cinematic',      words: ['film', 'movie', 'cinematic', 'widescreen', 'shot', 'scene'] },
  { style: 'Watercolor',     words: ['watercolor', 'watercolour', 'wash', 'aquarelle', 'soft', 'transparent'] },
  { style: 'Oil Painting',   words: ['oil', 'painting', 'canvas', 'brushstroke', 'textured', 'impasto'] },
  { style: 'Illustration',   words: ['illustrat', 'cartoon', 'vector', 'graphic', 'drawn', 'artbook'] },
  { style: 'Minimalist',     words: ['minimal', 'simple', 'clean', 'sparse', 'bare', 'empty'] },
  { style: 'Abstract',       words: ['abstract', 'geometric', 'pattern', 'shapes', 'non-representational'] },
  { style: 'Anime',          words: ['anime', 'manga', 'japanese', 'kawaii', 'chibi', 'cel-shaded'] },
]

const COMPOSITION_KEYWORDS: Array<{ composition: string; words: string[] }> = [
  { composition: 'Rule of thirds',          words: ['landscape', 'horizon', 'wide'] },
  { composition: 'Close-up portrait',       words: ['portrait', 'face', 'close', 'detail', 'macro'] },
  { composition: 'Wide establishing shot',  words: ['vast', 'wide', 'panorama', 'establishing', 'city', 'mountain'] },
  { composition: 'Centered symmetry',       words: ['symmetry', 'centred', 'centered', 'mirror', 'arch', 'corridor'] },
]

const PALETTE_KEYWORDS: Array<{ palette: string; words: string[] }> = [
  { palette: 'Warm golden tones',     words: ['golden', 'warm', 'amber', 'orange', 'sunset', 'fire'] },
  { palette: 'Cool blues & greens',   words: ['blue', 'green', 'teal', 'ocean', 'forest', 'cold', 'cool'] },
  { palette: 'High contrast B&W',     words: ['black', 'white', 'monochrome', 'noir', 'stark', 'contrast'] },
  { palette: 'Earth tones',           words: ['earth', 'brown', 'rust', 'terracotta', 'sand', 'soil'] },
  { palette: 'Vivid saturated',       words: ['vivid', 'bright', 'neon', 'vibrant', 'saturated', 'pop'] },
  { palette: 'Desaturated muted',     words: ['muted', 'grey', 'gray', 'washed', 'pale', 'faded', 'pastel'] },
  { palette: 'Pastel spectrum',       words: ['pastel', 'soft', 'dreamy', 'delicate', 'gentle tones'] },
]

// Quality / detail modifiers appended based on prompt complexity
const QUALITY_MODIFIERS = [
  'photorealistic detail',
  'professional composition',
  'sharp focus',
  'high dynamic range',
  'natural lighting',
]

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Builds a CreativeBrief entirely from the raw SenseInput using rule-based
 * keyword matching. Used as a fallback when Granite/WatsonX is unavailable.
 *
 * Quality is intentionally lower than Granite but always functional.
 */
export function buildFallbackBrief(input: SenseInput): CreativeBrief {
  const text = input.prompt.toLowerCase()

  // ── Detect attributes ────────────────────────────────────────────────────
  const mood        = input.mood  || detectMood(text)
  const style       = input.style || detectStyle(text)
  const composition = input.composition || detectComposition(text)
  const palette     = input.palette     || detectPalette(text)

  // Theme: prefer explicit input, else extract main noun phrase from prompt
  const theme = input.theme || extractTheme(input.prompt)

  // Goal: a clean single sentence from the raw prompt
  const goal = buildGoal(input.prompt)

  // Enhanced prompt: assemble all attributes into a rich generation prompt
  const enhancedPrompt = buildEnhancedPrompt({
    prompt: input.prompt,
    mood,
    style,
    composition,
    palette,
    theme,
    constraints: input.constraints ?? [],
    signatureContext: input.signatureContext,
  })

  return {
    goal,
    mood,
    style,
    theme,
    composition,
    palette,
    constraints:      input.constraints ?? [],
    referenceImages:  input.referenceImageUrls ?? [],
    signatureContext: input.signatureContext ?? null,
    enhancedPrompt,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Detectors
// ─────────────────────────────────────────────────────────────────────────────

function detectMood(text: string): string {
  for (const { mood, words } of MOOD_KEYWORDS) {
    if (words.some(w => text.includes(w))) return mood
  }
  return 'Contemplative'
}

function detectStyle(text: string): string {
  for (const { style, words } of STYLE_KEYWORDS) {
    if (words.some(w => text.includes(w))) return style
  }
  return 'Photorealistic'
}

function detectComposition(text: string): string {
  for (const { composition, words } of COMPOSITION_KEYWORDS) {
    if (words.some(w => text.includes(w))) return composition
  }
  return 'Rule of thirds'
}

function detectPalette(text: string): string {
  for (const { palette, words } of PALETTE_KEYWORDS) {
    if (words.some(w => text.includes(w))) return palette
  }
  return 'Natural colors'
}

function extractTheme(prompt: string): string {
  // Take first 4–6 words as a crude theme label
  const words = prompt.trim().split(/\s+/).slice(0, 5)
  return words.join(' ') || 'Visual story'
}

function buildGoal(prompt: string): string {
  const cleaned = prompt.trim()
  // Ensure first letter is capitalised, ends with period
  const sentence = cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
  return sentence.endsWith('.') || sentence.endsWith('!') || sentence.endsWith('?')
    ? sentence
    : `${sentence}.`
}

// ─────────────────────────────────────────────────────────────────────────────
// Enhanced prompt builder
// ─────────────────────────────────────────────────────────────────────────────

interface PromptParams {
  prompt:           string
  mood:             string
  style:            string
  composition:      string
  palette:          string
  theme:            string
  constraints:      string[]
  signatureContext: SenseInput['signatureContext']
}

function buildEnhancedPrompt(p: PromptParams): string {
  const parts: string[] = []

  // Core subject from the raw prompt
  parts.push(p.prompt.trim())

  // Style and mood
  if (p.style !== 'Photorealistic') {
    parts.push(`Rendered in ${p.style} style`)
  }
  parts.push(`${p.mood} atmosphere`)

  // Composition
  parts.push(`${p.composition} composition`)

  // Colour
  parts.push(`color palette: ${p.palette}`)

  // Quality modifiers — pick 2 deterministically
  const hash  = simpleHash(p.prompt)
  const q1    = QUALITY_MODIFIERS[hash % QUALITY_MODIFIERS.length]!
  const q2    = QUALITY_MODIFIERS[(hash + 2) % QUALITY_MODIFIERS.length]!
  parts.push(q1, q2)

  // Constraints
  if (p.constraints.length > 0) {
    parts.push(p.constraints.join(', '))
  }

  // Top Signature observations
  if (p.signatureContext?.observations?.length) {
    const topObs = p.signatureContext.observations
      .filter(o => o.confidence > 0.6)
      .slice(0, 2)
      .map(o => o.observation)
      .join(', ')
    if (topObs) parts.push(topObs)
  }

  return parts.join(', ')
}

// ─────────────────────────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────────────────────────

function simpleHash(str: string): number {
  let hash = 5381
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i)
    hash = hash >>> 0
  }
  return hash
}
