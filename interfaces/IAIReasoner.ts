// IAIReasoner — Provider abstraction contract for the reasoning engine.
// Implemented by: services/granite.service.ts
// Mocked by:      services/mock/mock-reasoner.service.ts
// Resolved by:    lib/ai-factory.ts based on USE_MOCK_AI env var.

import type { CreativeBrief } from '@/types/creative-brief.types'
import type { SteeringParams } from '@/interfaces/IImageGenerator'

export interface SenseInput {
  prompt: string
  mood: string
  style: string
  theme: string
  composition?: string
  palette?: string
  constraints?: string[]
  referenceImageUrls?: string[]
  signatureContext?: import('@/types/signature.types').SignatureContext | null
}

export interface ShapeInput {
  currentBrief:  CreativeBrief
  steering:      SteeringParams
  userDirection?: string   // Optional free-text from the creator ("make it darker")
}

export interface IAIReasoner {
  enhanceCreativeBrief(input: SenseInput):  Promise<CreativeBrief>
  refineCreativeBrief(input: ShapeInput):   Promise<CreativeBrief>
}
