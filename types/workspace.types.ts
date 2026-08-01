// workspace.types.ts — Workspace and 5S phase state contracts.
// Populated progressively from M3 onward.

import type { CreativeBrief } from './creative-brief.types'
import type { SteeringParams } from '@/interfaces/IImageGenerator'
import type { GeneratedImage } from '@/interfaces/IImageGenerator'

export type Phase = 'sense' | 'sample' | 'shape' | 'stage' | 'complete'

export type ProjectStatus = 'draft' | 'active' | 'completed' | 'archived'

export interface WorkspaceState {
  projectId: string | null
  currentPhase: Phase
  brief: CreativeBrief | null
  candidates: GeneratedImage[]
  selectedImage: GeneratedImage | null
  shapeHistory: GeneratedImage[]
  steeringParams: SteeringParams
  isGenerating: boolean
}
