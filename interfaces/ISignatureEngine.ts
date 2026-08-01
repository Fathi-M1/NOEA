// ISignatureEngine — Provider abstraction contract for the Signature learning engine.
// Implemented by: services/signature.service.ts
// Resolved by:    services/signature.service.ts directly (no mock needed — pure DB logic).

import type {
  SignatureContext,
  SignatureDelta,
  ProjectSignals,
} from '@/types/signature.types'

export interface ISignatureEngine {
  collectProjectSignals(projectId: string): Promise<ProjectSignals>
  computeUpdate(signals: ProjectSignals, existing: import('@/types/signature.types').SignatureObservation[]): SignatureDelta
  applyUpdate(userId: string, delta: SignatureDelta): Promise<void>
  getContext(userId: string): Promise<SignatureContext | null>
}
