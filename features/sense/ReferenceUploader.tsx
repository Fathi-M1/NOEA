'use client'

// features/sense/ReferenceUploader.tsx
// Drag-and-drop reference image uploader — NOEA token styled.
// Dropzone: dashed Bone 20% border, Verdigris border on drag-hover.
// Uploads files to /api/sense (PUT) before the brief is generated.

import { useCallback, useRef, useState } from 'react'
import Image from 'next/image'

interface ReferenceUploaderProps {
  urls:      string[]
  onUpload:  (urls: string[]) => void
  projectId?: string | null
  disabled?: boolean
}

const MAX_FILES  = 3
const MAX_BYTES  = 5 * 1024 * 1024 // 5 MB
const ACCEPT     = 'image/jpeg,image/png,image/webp,image/gif'

export function ReferenceUploader({
  urls,
  onUpload,
  projectId,
  disabled,
}: ReferenceUploaderProps) {
  const inputRef                   = useRef<HTMLInputElement>(null)
  const [uploading, setUploading]  = useState(false)
  const [error,     setError]      = useState<string | null>(null)
  const [dragOver,  setDragOver]   = useState(false)

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      setError(null)
      const arr = Array.from(files)

      if (arr.length + urls.length > MAX_FILES) {
        setError(`Maximum ${MAX_FILES} reference images allowed.`)
        return
      }

      for (const file of arr) {
        if (!file.type.startsWith('image/')) {
          setError(`"${file.name}" is not an image.`)
          return
        }
        if (file.size > MAX_BYTES) {
          setError(`"${file.name}" exceeds 5 MB.`)
          return
        }
      }

      setUploading(true)
      try {
        const formData = new FormData()
        arr.forEach(f => formData.append('files', f))
        if (projectId) formData.append('projectId', projectId)

        const resp = await fetch('/api/sense', {
          method: 'PUT',
          body:   formData,
        })

        if (!resp.ok) {
          const data = await resp.json() as { error?: { message: string } }
          throw new Error(data.error?.message ?? 'Upload failed')
        }

        const data = await resp.json() as { data: { urls: string[] } }
        onUpload([...urls, ...data.data.urls])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed')
      } finally {
        setUploading(false)
      }
    },
    [urls, onUpload, projectId]
  )

  const removeUrl = (index: number) => {
    onUpload(urls.filter((_, i) => i !== index))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

      {/* Drop zone */}
      {urls.length < MAX_FILES && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            void handleFiles(e.dataTransfer.files)
          }}
          onClick={() => !disabled && !uploading && inputRef.current?.click()}
          data-dragover={dragOver ? 'true' : 'false'}
          data-disabled={(disabled || uploading) ? 'true' : 'false'}
          className="noea-dropzone"
        >
          {uploading ? (
            <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', animation: 'pulse 1.5s ease-in-out infinite' }}>
              Uploading…
            </span>
          ) : (
            <>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(237,231,218,0.35)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(237,231,218,0.55)' }}>
                Drop images here or <span style={{ textDecoration: 'underline', color: 'var(--noea-verdigris)' }}>browse</span>
              </span>
              <span style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'rgba(237,231,218,0.30)' }}>
                JPG, PNG, WebP · max 5 MB · up to {MAX_FILES} images
              </span>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            onChange={(e) => e.target.files && void handleFiles(e.target.files)}
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#f87171' }}>{error}</p>
      )}

      {/* Previews */}
      {urls.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {urls.map((url, i) => (
            <div
              key={url}
              style={{
                position:     'relative',
                width:        '80px',
                height:       '80px',
                borderRadius: '8px',
                overflow:     'hidden',
                border:       '1px solid rgba(243,238,228,0.12)',
                flexShrink:   0,
              }}
            >
              <Image
                src={url}
                alt={`Reference ${i + 1}`}
                fill
                className="object-cover"
                sizes="80px"
              />
              <button
                type="button"
                onClick={() => removeUrl(i)}
                aria-label="Remove"
                style={{
                  position:        'absolute',
                  top:             '4px',
                  right:           '4px',
                  width:           '20px',
                  height:          '20px',
                  borderRadius:    '50%',
                  background:      'rgba(0,0,0,0.65)',
                  color:           'rgba(255,255,255,0.85)',
                  border:          'none',
                  cursor:          'pointer',
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'center',
                  fontSize:        '10px',
                  fontWeight:      700,
                  opacity:         0,
                  transition:      'opacity 150ms ease',
                }}
                className="noea-remove-ref"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
