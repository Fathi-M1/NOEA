// IImageGenerator — Provider abstraction contract for the image generation engine.
// Implemented by: services/fal.service.ts
// Mocked by:      services/mock/mock-generator.service.ts
// Resolved by:    lib/ai-factory.ts based on USE_MOCK_AI env var.

import type { CreativeBrief } from '@/types/creative-brief.types'

export interface GeneratedImage {
  url: string
  provider: string
  model: string
  seed?: number
  width: number
  height: number
  generationParams: Record<string, unknown>
}

export interface SteeringParams {
  style?: string
  composition?: string
  colorPalette?: string
  creativityLevel?: number   // 0–100
  lighting?: string
  detail?: number            // 0–100
  signatureInfluence?: number // 0–100
}

export interface IImageGenerator {
  generateImages(brief: CreativeBrief, count: number): Promise<GeneratedImage[]>
  editImage(
    brief: CreativeBrief,
    currentImageUrl: string,
    steering: SteeringParams
  ): Promise<GeneratedImage>
}
