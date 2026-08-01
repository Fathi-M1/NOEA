// creative-brief.types.ts — The CreativeBrief is the central data contract
// produced during the Sense phase and consumed by every downstream phase.
// Populated in M3 (Sense Phase).

import type { SignatureContext } from './signature.types'

export interface CreativeBrief {
  goal: string
  mood: string
  style: string
  theme: string
  composition: string
  palette: string
  constraints: string[]
  referenceImages: string[]       // Supabase Storage URLs
  signatureContext: SignatureContext | null  // null for first-time users
  enhancedPrompt: string          // Written by Granite during Sense
}
