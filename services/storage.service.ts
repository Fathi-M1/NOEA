// services/storage.service.ts
// Supabase Storage operations — reference image uploads and generated image storage.
// All paths are namespaced per user to satisfy RLS storage policies.

import { createClient } from '@/lib/supabase/server'

// ─────────────────────────────────────────────────────────────────────────────
// uploadReferenceImage
// Uploads a reference image (File/Blob) to the `references` bucket.
// Returns the permanent public URL for use in CreativeBrief.referenceImages.
// ─────────────────────────────────────────────────────────────────────────────

export async function uploadReferenceImage(
  userId:    string,
  projectId: string,
  file:      File,
  index:     number
): Promise<string> {
  const supabase = await createClient()

  const ext      = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const path     = `${userId}/${projectId}/ref_${index}_${Date.now()}.${ext}`
  const bucket   = 'references'

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      contentType: file.type || 'image/jpeg',
      upsert:      false,
    })

  if (error) throw new Error(`uploadReferenceImage: ${error.message}`)

  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

// ─────────────────────────────────────────────────────────────────────────────
// uploadGeneratedImage
// Downloads a fal.ai CDN URL and re-hosts it in the `generated` bucket.
// fal.ai CDN URLs are temporary; we need permanent storage for Supabase.
// ─────────────────────────────────────────────────────────────────────────────

export async function uploadGeneratedImage(
  userId:    string,
  projectId: string,
  cdnUrl:    string,
  imageId:   string
): Promise<string> {
  const supabase = await createClient()

  // Fetch the image from fal.ai CDN
  const resp = await fetch(cdnUrl)
  if (!resp.ok) throw new Error(`Failed to fetch generated image from CDN: ${resp.status}`)

  const contentType = resp.headers.get('content-type') ?? 'image/jpeg'
  const ext         = contentType.includes('png') ? 'png' : 'jpg'
  const buffer      = await resp.arrayBuffer()
  const path        = `${userId}/${projectId}/${imageId}.${ext}`

  const { error } = await supabase.storage
    .from('generated')
    .upload(path, buffer, {
      contentType,
      upsert: false,
    })

  if (error) throw new Error(`uploadGeneratedImage: ${error.message}`)

  const { data } = supabase.storage.from('generated').getPublicUrl(path)
  return data.publicUrl
}

// ─────────────────────────────────────────────────────────────────────────────
// getSignedReferenceUrl
// Returns a short-lived signed URL for a reference image (not public bucket).
// ─────────────────────────────────────────────────────────────────────────────

export async function getSignedReferenceUrl(
  path: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = await createClient()

  const { data, error } = await supabase.storage
    .from('references')
    .createSignedUrl(path, expiresInSeconds)

  if (error) throw new Error(`getSignedReferenceUrl: ${error.message}`)
  return data.signedUrl
}
