'use client'

// features/sample/SampleGallery.tsx
// The full Sample phase UI — triggers generation, shows the 4 candidates,
// handles image selection, persists feedback, and gates the "Proceed to Shape"
// CTA until the creator selects an image.
// Styled with NOEA design tokens.

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter }              from 'next/navigation'
import { Sparkles, RefreshCw }    from 'lucide-react'
import { GenerationProgress }     from './GenerationProgress'
import { ImageCandidate }         from './ImageCandidate'
import { saveFeedback, selectImage as selectImageInDb } from '@/services/workspace.client'
import type { SampleRequest, SampleResponse, SampleImageResult } from '@/app/api/sample/route'
import type { ApiResponse, ApiError } from '@/types/api.types'

interface SampleGalleryProps {
  projectId:       string
  briefSummary:    string
  existingImages?: SampleImageResult[]
}

type GalleryState = 'idle' | 'generating' | 'ready' | 'selected' | 'error'

export function SampleGallery({
  projectId,
  briefSummary,
  existingImages,
}: SampleGalleryProps) {
  const router = useRouter()

  const [state,         setState]         = useState<GalleryState>(
    existingImages && existingImages.length > 0 ? 'ready' : 'idle'
  )
  const [images,        setImages]        = useState<SampleImageResult[]>(existingImages ?? [])
  const [selectedImage, setSelectedImage] = useState<SampleImageResult | null>(null)
  const [errorMessage,  setErrorMessage]  = useState<string | null>(null)
  const [isSelecting,   setIsSelecting]   = useState(false)

  const generationFiredRef = useRef(false)

  useEffect(() => {
    if (state === 'idle' && images.length === 0 && !generationFiredRef.current) {
      generationFiredRef.current = true
      void generate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const generate = useCallback(async () => {
    setState('generating')
    setErrorMessage(null)
    setSelectedImage(null)

    try {
      const body: SampleRequest = { projectId, count: 4 }
      const resp = await fetch('/api/sample', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      })

      const data = await resp.json() as ApiResponse<SampleResponse> | ApiError

      if (!data.success) {
        setErrorMessage((data as ApiError).error.message)
        setState('error')
        return
      }

      setImages((data as ApiResponse<SampleResponse>).data.images)
      setState('ready')
    } catch {
      setErrorMessage('Network error. Please check your connection and try again.')
      setState('error')
    }
  }, [projectId])

  async function handleSelect(image: SampleImageResult) {
    setSelectedImage(image)
    setState('selected')
    try {
      await selectImageInDb(projectId, image.id)
    } catch (err) {
      console.error('[SampleGallery] selectImage failed:', err)
    }
  }

  async function handleFeedback(
    imageId: string,
    feedback: { liked?: boolean; favorited?: boolean }
  ) {
    try {
      await saveFeedback(imageId, projectId, feedback)
    } catch (err) {
      console.error('[SampleGallery] saveFeedback failed:', err)
    }
  }

  async function handleProceed() {
    if (!selectedImage) return
    setIsSelecting(true)
    router.push(`/project/${projectId}/shape`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }} data-entrance="true">

      {/* Phase header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-body)', fontSize: '18px', fontWeight: 600, color: 'var(--noea-ink-text)', margin: '0 0 4px' }}>
            Sample
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', maxWidth: '48ch' }}>
            {briefSummary}
          </p>
        </div>

        {/* Regenerate button — secondary style */}
        {(state === 'ready' || state === 'selected' || state === 'error') && (
          <button
            type="button"
            onClick={() => void generate()}
            style={{
              display:        'flex',
              alignItems:     'center',
              gap:            '6px',
              padding:        '8px 14px',
              background:     'var(--noea-ink-surface)',
              border:         '1px solid rgba(243,238,228,0.15)',
              borderRadius:   '8px',
              fontFamily:     'var(--font-body)',
              fontSize:       '13px',
              color:          'rgba(237,231,218,0.65)',
              cursor:         'pointer',
              whiteSpace:     'nowrap',
              flexShrink:     0,
              transition:     'border-color 150ms ease, color 150ms ease',
            }}
            className="noea-btn-secondary"
          >
            <RefreshCw size={13} />
            Regenerate
          </button>
        )}
      </div>

      {/* Generating state */}
      {state === 'generating' && (
        <GenerationProgress count={4} />
      )}

      {/* Error state */}
      {state === 'error' && errorMessage && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{
            background:   'rgba(220,38,38,0.08)',
            border:       '1px solid rgba(220,38,38,0.20)',
            borderRadius: '8px',
            padding:      '14px 16px',
          }}>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 500, color: '#f87171', marginBottom: '4px' }}>
              Generation failed
            </p>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(248,113,113,0.75)' }}>
              {errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void generate()}
            style={{
              display:        'inline-flex',
              alignItems:     'center',
              gap:            '6px',
              padding:        '10px 20px',
              background:     'var(--noea-ink-surface)',
              border:         '1px solid rgba(243,238,228,0.15)',
              borderRadius:   '8px',
              fontFamily:     'var(--font-body)',
              fontSize:       '13px',
              color:          'rgba(237,231,218,0.70)',
              cursor:         'pointer',
            }}
            className="noea-btn-secondary"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      )}

      {/* Image gallery — 2×2 desktop/tablet, 1-col mobile */}
      {(state === 'ready' || state === 'selected') && images.length > 0 && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }} className="noea-sample-grid">
            {images.map((image, i) => (
              <ImageCandidate
                key={image.id}
                image={image}
                index={i}
                isSelected={selectedImage?.id === image.id}
                onSelect={handleSelect}
                onFeedback={handleFeedback}
              />
            ))}
          </div>

          {/* Selection hint */}
          {state === 'ready' && (
            <p style={{ textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
              Click an image to select it, then proceed to Shape
            </p>
          )}

          {/* Proceed CTA */}
          {state === 'selected' && selectedImage && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px' }}>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
                Image selected — ready to refine
              </p>
              <button
                type="button"
                onClick={() => void handleProceed()}
                disabled={isSelecting}
                style={{
                  display:        'inline-flex',
                  alignItems:     'center',
                  gap:            '8px',
                  padding:        '12px 28px',
                  background:     'var(--noea-verdigris)',
                  color:          '#FFFFFF',
                  fontFamily:     'var(--font-body)',
                  fontSize:       '14px',
                  fontWeight:     500,
                  borderRadius:   '8px',
                  border:         'none',
                  cursor:         isSelecting ? 'default' : 'pointer',
                  opacity:        isSelecting ? 0.65 : 1,
                  transition:     'background 180ms ease',
                }}
                className="noea-btn-primary"
              >
                <Sparkles size={15} />
                {isSelecting ? 'Loading…' : 'Shape →'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
