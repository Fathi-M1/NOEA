// lib/steering-preview.ts
// Client-safe utility: translates SteeringParams into a human-readable
// prompt preview string. Used by LiveBriefPreview without any server imports.
//
// This mirrors the logic in lib/fal/models.ts buildSteeringModifiers()
// but returns a single concatenated preview string instead of separate parts.

import type { SteeringParams } from '@/interfaces/IImageGenerator'

/**
 * Assembles a preview of what the final prompt will look like based on
 * the current brief goal + steering params. Runs entirely on the client —
 * no API calls, no server imports.
 */
export function buildPromptPreview(
  briefGoal:   string,
  briefMood:   string,
  steering:    SteeringParams,
  direction?:  string,
): string {
  const parts: string[] = []

  // Core prompt from brief
  if (briefGoal) parts.push(briefGoal)

  // User-written direction (highest priority)
  if (direction?.trim()) parts.push(direction.trim())

  // Style
  if (steering.style) parts.push(`rendered in ${steering.style} style`)

  // Composition
  if (steering.composition) parts.push(`${steering.composition} composition`)

  // Lighting
  if (steering.lighting) parts.push(`${steering.lighting} lighting`)

  // Color palette
  if (steering.colorPalette) parts.push(`color palette: ${steering.colorPalette}`)

  // Detail level → quality suffix
  const detail = steering.detail ?? 70
  if (detail >= 80) {
    parts.push('highly detailed, intricate, sharp focus')
  } else if (detail <= 30) {
    parts.push('painterly, impressionistic, loose')
  }

  // Mood (from brief, not steering — shown for context)
  if (briefMood) parts.push(`mood: ${briefMood}`)

  return parts.join(', ')
}

/**
 * Returns a short description of the creativity level.
 */
export function creativityLabel(level: number): string {
  if (level <= 20)  return 'Very conservative — close to source'
  if (level <= 40)  return 'Conservative — subtle variation'
  if (level <= 60)  return 'Balanced'
  if (level <= 80)  return 'Creative — noticeable changes'
  return 'Very creative — significant departure'
}

/**
 * Returns a short description of the detail level.
 */
export function detailLabel(level: number): string {
  if (level <= 20)  return 'Painterly, impressionistic'
  if (level <= 40)  return 'Loose, soft'
  if (level <= 60)  return 'Balanced detail'
  if (level <= 80)  return 'Sharp, clear'
  return 'Hyper-detailed, intricate'
}
