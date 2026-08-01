// signature.types.ts — Signature Engine data contracts.
// Populated in M6 (Signature Engine).

export type SignatureCategory =
  | 'style'
  | 'mood'
  | 'theme'
  | 'composition'
  | 'palette'
  | 'constraint'

export type SignatureSource =
  | 'like'
  | 'favorite'
  | 'selection'
  | 'regeneration_skip'
  | 'rating'
  | 'note'

export interface SignatureObservation {
  id: string
  userId: string
  category: SignatureCategory
  observation: string      // e.g. "Prefers cinematic lighting"
  weight: number           // 0.0 – 1.0
  evidenceCount: number
  confidence: number       // evidenceCount / totalSessions
  lastSeen: string         // ISO timestamp
  projectId: string
  source: SignatureSource
}

export interface SignatureContext {
  observations: Pick<SignatureObservation, 'category' | 'observation' | 'confidence'>[]
  signatureStrength: number
}

export interface ProjectSignals {
  projectId: string
  userId: string
  feedback: unknown[]      // Typed fully in M6
  selections: unknown[]
  iterations: unknown[]
  promptEdits: unknown[]
}

export interface SignatureDelta {
  newObservations: Omit<SignatureObservation, 'id'>[]
  updatedObservations: SignatureObservation[]
}
