// lib/ai-factory.ts
// Resolves IAIReasoner and IImageGenerator based on USE_MOCK_AI.
//
// When USE_MOCK_AI=true:
//   - Returns MockReasoner  (deterministic, no API call)
//   - Returns MockGenerator (static placeholder images, no API call)
//
// When USE_MOCK_AI=false (or unset):
//   - Returns GraniteService (IBM WatsonX Granite 3.3 8B Instruct)
//   - Returns FalService     (FLUX.1 Kontext Pro via fal.ai) — wired in M4
//
// IMPORTANT: This file is server-side only. Never import it from client
// components. USE_MOCK_AI must never be prefixed with NEXT_PUBLIC_.

import type { IAIReasoner }    from '@/interfaces/IAIReasoner'
import type { IImageGenerator } from '@/interfaces/IImageGenerator'

export function isMockMode(): boolean {
  return process.env.USE_MOCK_AI === 'true'
}

export function getAIReasoner(): IAIReasoner {
  if (isMockMode()) {
    const { MockReasoner } = require('@/services/mock/mock-reasoner.service') as typeof import('@/services/mock/mock-reasoner.service')
    return new MockReasoner()
  }

  const { GraniteService } = require('@/services/granite.service') as typeof import('@/services/granite.service')
  return new GraniteService()
}

// Wired in M4 (Sample Phase)
export function getImageGenerator(): IImageGenerator {
  if (isMockMode()) {
    const { MockGenerator } = require('@/services/mock/mock-generator.service') as typeof import('@/services/mock/mock-generator.service')
    return new MockGenerator()
  }

  const { FalService } = require('@/services/fal.service') as typeof import('@/services/fal.service')
  return new FalService()
}
