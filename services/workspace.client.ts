// services/workspace.client.ts
// Client-side wrappers for workspace actions that need to be called from
// 'use client' components. These call API routes, NOT Supabase directly.
//
// IMPORTANT: This file CAN be imported by client components.
// For server-side DB access use services/workspace.service.ts instead.

// ─────────────────────────────────────────────────────────────────────────────
// selectImage — persist the user's selection for a project
// ─────────────────────────────────────────────────────────────────────────────

export async function selectImage(projectId: string, imageId: string): Promise<void> {
  const resp = await fetch(`/api/projects/${projectId}/select`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ imageId }),
  })

  if (!resp.ok) {
    const data = await resp.json().catch(() => ({})) as { error?: { message?: string } }
    throw new Error(data?.error?.message ?? `selectImage failed: ${resp.status}`)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// saveFeedback — save like/favourite signal for Signature Engine
// ─────────────────────────────────────────────────────────────────────────────

export async function saveFeedback(
  imageId:   string,
  projectId: string,
  feedback:  { liked?: boolean; favorited?: boolean; rating?: number; notes?: string }
): Promise<void> {
  const resp = await fetch('/api/feedback', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ imageId, projectId, ...feedback }),
  })

  if (!resp.ok) {
    const data = await resp.json().catch(() => ({})) as { error?: { message?: string } }
    throw new Error(data?.error?.message ?? `saveFeedback failed: ${resp.status}`)
  }
}
