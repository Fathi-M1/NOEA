// services/mock/mock-reasoner.service.ts
// Deterministic mock implementation of IAIReasoner.
// Used when USE_MOCK_AI=true — no API calls, instant response.
// Returns plausible, varied briefs seeded from the input prompt.

import type { IAIReasoner, SenseInput, ShapeInput } from '@/interfaces/IAIReasoner'
import type { CreativeBrief } from '@/types/creative-brief.types'

const MOCK_MOODS   = ['Cinematic', 'Dreamy', 'Bold', 'Melancholic', 'Energetic', 'Serene']
const MOCK_STYLES  = ['Photorealistic', 'Watercolor', 'Cinematic', 'Illustration', 'Abstract', 'Minimalist']
const MOCK_THEMES  = ['Nature', 'Urban', 'Portrait', 'Fantasy', 'Architecture', 'Surrealist']
const MOCK_PALETTES = [
  'Warm golden tones with deep shadows',
  'Cool blues and greens with soft highlights',
  'Muted earth tones with pops of terracotta',
  'High-contrast black and white with single color accent',
  'Pastel spectrum with diffused lighting',
]
const MOCK_COMPOSITIONS = [
  'Rule of thirds with subject off-centre',
  'Centered symmetrical composition',
  'Dynamic diagonal leading lines',
  'Wide establishing shot with negative space',
  'Intimate close-up with shallow depth of field',
]

export class MockReasoner implements IAIReasoner {
  async enhanceCreativeBrief(input: SenseInput): Promise<CreativeBrief> {
    // Simulate a short processing delay so loading states are testable
    await sleep(600)

    const seed   = hashString(input.prompt)
    const pick   = <T>(arr: T[]) => arr[seed % arr.length] as T

    const mood        = input.mood  || pick(MOCK_MOODS)
    const style       = input.style || pick(MOCK_STYLES)
    const theme       = input.theme || pick(MOCK_THEMES)
    const palette     = input.palette     || pick(MOCK_PALETTES)
    const composition = input.composition || pick(MOCK_COMPOSITIONS)

    const enhancedPrompt = [
      `${mood.toLowerCase()} ${style.toLowerCase()} ${theme.toLowerCase()}.`,
      `${composition}.`,
      `Rendered with ${palette.toLowerCase()}.`,
      input.prompt.length > 20 ? `Original concept: ${input.prompt.slice(0, 80)}.` : '',
      'Highly detailed, professional quality, award-winning composition.',
    ].filter(Boolean).join(' ')

    return {
      goal:           `Create a ${style.toLowerCase()} ${theme.toLowerCase()} artwork`,
      mood,
      style,
      theme,
      composition,
      palette,
      constraints:    input.constraints ?? [],
      referenceImages: input.referenceImageUrls ?? [],
      signatureContext: input.signatureContext ?? null,
      enhancedPrompt,
    }
  }
  async refineCreativeBrief(input: ShapeInput): Promise<CreativeBrief> {
    await sleep(500)

    const s = input.steering
    return {
      ...input.currentBrief,
      style:       s.style       || input.currentBrief.style,
      composition: s.composition || input.currentBrief.composition,
      palette:     s.colorPalette ? `${s.colorPalette} tones` : input.currentBrief.palette,
      enhancedPrompt: [
        input.currentBrief.enhancedPrompt,
        s.style          ? `rendered in ${s.style} style`          : '',
        s.lighting       ? `${s.lighting} lighting`                : '',
        input.userDirection ? `(${input.userDirection})`           : '',
      ].filter(Boolean).join(', '),
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** Simple deterministic hash for seeding mock variation */
function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return hash
}
