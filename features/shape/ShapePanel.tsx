'use client'

// features/shape/ShapePanel.tsx
// The full Shape phase UI.
// Layout: 2-col desktop/tablet (image left, controls right), 1-col stacked mobile.
// Styled with NOEA design tokens.

import { useState, useEffect }        from 'react'
import { useRouter }                  from 'next/navigation'
import { RefreshCw, Sparkles, Clock }  from 'lucide-react'
import { SteeringControls }           from './SteeringControls'
import { LiveBriefPreview }           from './LiveBriefPreview'
import type { SteeringParams }        from '@/interfaces/IImageGenerator'
import type { ShapeRequest, ShapeResponse } from '@/app/api/shape/route'
import type { ApiResponse, ApiError }       from '@/types/api.types'

interface ShapePanelProps {
  projectId:       string
  initialImageUrl: string
  briefSummary:    string
  briefGoal?:      string
  briefMood?:      string
}

const DEFAULT_STEERING: SteeringParams = {
  creativityLevel: 50,
  detail:          70,
}

export function ShapePanel({
  projectId,
  initialImageUrl,
  briefSummary,
  briefGoal = '',
  briefMood = '',
}: ShapePanelProps) {
  const router = useRouter()

  const [currentImageUrl,  setCurrentImageUrl]  = useState(initialImageUrl)
  const [iterationHistory, setIterationHistory] = useState<string[]>([])
  const [steering,         setSteering]         = useState<SteeringParams>(DEFAULT_STEERING)
  const [userDirection,    setUserDirection]     = useState('')
  const [isGenerating,     setIsGenerating]      = useState(false)
  const [elapsed,          setElapsed]           = useState(0)
  const [errorMessage,     setErrorMessage]      = useState<string | null>(null)

  useEffect(() => {
    if (!isGenerating) { setElapsed(0); return }
    const id = setInterval(() => setElapsed(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [isGenerating])

  async function handleRegenerate() {
    setIsGenerating(true)
    setErrorMessage(null)

    try {
      const body: ShapeRequest = {
        projectId,
        sourceImageUrl: currentImageUrl,
        steering,
        userDirection:  userDirection.trim() || undefined,
      }

      const resp = await fetch('/api/shape', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      })

      const data = await resp.json() as ApiResponse<ShapeResponse> | ApiError

      if (!data.success) {
        setErrorMessage((data as ApiError).error.message)
        return
      }

      const newUrl = (data as ApiResponse<ShapeResponse>).data.image.imageUrl
      setIterationHistory(prev => [currentImageUrl, ...prev])
      setCurrentImageUrl(newUrl)
      setUserDirection('')

    } catch {
      setErrorMessage('Network error. Please check your connection and try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  function handleProceed() {
    router.push(`/project/${projectId}/stage`)
  }

  const elapsedLabel = elapsed < 60
    ? `${elapsed}s`
    : `${Math.floor(elapsed / 60)}m ${elapsed % 60}s`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }} data-entrance="true">

      {/* ── Phase header ──────────────────────────────────────────────────── */}
      <div className="noea-phase-header">
        <div>
          <p style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '10px',
            fontWeight:    500,
            letterSpacing: '0.10em',
            textTransform: 'uppercase',
            color:         'rgba(237,231,218,0.30)',
            marginBottom:  '4px',
          }}>
            Phase 3 — Shape
          </p>
          <h2 style={{ fontFamily: 'var(--font-body)', fontSize: '20px', fontWeight: 600, color: 'var(--noea-ink-text)', margin: 0 }}>
            Refine your image
          </h2>
          {briefSummary && (
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', marginTop: '4px', maxWidth: '56ch' }}>
              {briefSummary}
            </p>
          )}
        </div>
        {/* Proceed to Stage — always visible */}
        <button
          type="button"
          onClick={handleProceed}
          disabled={isGenerating}
          style={{
            display:       'inline-flex',
            alignItems:    'center',
            gap:           '6px',
            padding:       '8px 16px',
            background:    'transparent',
            border:        '1px solid rgba(243,238,228,0.18)',
            borderRadius:  '8px',
            fontFamily:    'var(--font-body)',
            fontSize:      '13px',
            fontWeight:    500,
            color:         'rgba(237,231,218,0.70)',
            cursor:        isGenerating ? 'not-allowed' : 'pointer',
            opacity:       isGenerating ? 0.45 : 1,
            flexShrink:    0,
            whiteSpace:    'nowrap',
            transition:    'border-color 150ms ease, color 150ms ease',
          }}
          className="noea-btn-secondary"
        >
          <Sparkles size={13} />
          Stage →
        </button>
      </div>

      {/* ── Main 2-col layout ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' }} className="noea-shape-grid">

        {/* ── Left: image + history ──────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Current image */}
          <div style={{
            position:     'relative',
            aspectRatio:  '1 / 1',
            borderRadius: '10px',
            overflow:     'hidden',
            border:       '1px solid rgba(243,238,228,0.08)',
            background:   'var(--noea-ink-surface)',
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentImageUrl}
              alt="Current shaped image"
              style={{
                width:      '100%',
                height:     '100%',
                objectFit:  'cover',
                display:    'block',
                transition: 'opacity 300ms ease',
                opacity:    isGenerating ? 0.35 : 1,
              }}
            />

            {/* Generating overlay */}
            {isGenerating && (
              <div style={{
                position:       'absolute',
                inset:          0,
                display:        'flex',
                flexDirection:  'column',
                alignItems:     'center',
                justifyContent: 'center',
                gap:            '12px',
                background:     'rgba(20,21,28,0.40)',
              }}>
                {/* Rotating circle mark spinner (rotating placement per logo rule) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-circle.png"
                  alt=""
                  aria-hidden="true"
                  className="noea-logo-spin"
                  style={{ width: '36px', height: '36px', objectFit: 'contain', opacity: 0.85 }}
                />
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 600, color: 'var(--noea-ink-text)', marginBottom: '2px' }}>
                    Shaping…
                  </p>
                  {elapsed > 0 && (
                    <p style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'var(--noea-ink-muted)', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
                      <Clock size={10} />
                      {elapsedLabel}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Iteration history strip */}
          {iterationHistory.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <p style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(237,231,218,0.30)' }}>
                Previous ({iterationHistory.length})
              </p>
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                {iterationHistory.map((url, i) => (
                  <button
                    key={i}
                    type="button"
                    title={`Iteration ${iterationHistory.length - i}`}
                    onClick={() => {
                      setIterationHistory(prev => {
                        const next = [...prev]
                        next[i] = currentImageUrl
                        return next
                      })
                      setCurrentImageUrl(url)
                    }}
                    style={{
                      flexShrink:   0,
                      width:        '56px',
                      height:       '56px',
                      borderRadius: '8px',
                      overflow:     'hidden',
                      border:       '1px solid rgba(243,238,228,0.10)',
                      cursor:       'pointer',
                      padding:      0,
                      transition:   'border-color 150ms ease',
                    }}
                    className="noea-iteration-thumb"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Iteration ${iterationHistory.length - i}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right: steering + direction + CTA ─────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Steering card */}
          <div style={{
            background:   'var(--noea-ink-surface)',
            border:       '1px solid rgba(243,238,228,0.08)',
            borderRadius: '12px',
            padding:      '16px',
          }}>
            <p style={{
              fontFamily:    'var(--font-utility)',
              fontSize:      '10px',
              fontWeight:    500,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color:         'rgba(237,231,218,0.35)',
              marginBottom:  '16px',
            }}>
              Steering
            </p>
            <SteeringControls
              value={steering}
              onChange={setSteering}
              disabled={isGenerating}
            />
          </div>

          {/* Live brief preview */}
          <LiveBriefPreview
            briefGoal={briefGoal}
            briefMood={briefMood}
            steering={steering}
            userDirection={userDirection}
          />

          {/* Direction textarea */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label
              htmlFor="shape-direction"
              style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '11px',
                fontWeight:    500,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color:         'rgba(237,231,218,0.55)',
              }}
            >
              Direction{' '}
              <span style={{ textTransform: 'none', fontWeight: 400, letterSpacing: 0, color: 'var(--noea-ink-muted)' }}>
                (optional)
              </span>
            </label>
            <textarea
              id="shape-direction"
              value={userDirection}
              onChange={e => setUserDirection(e.target.value)}
              placeholder='"Make it darker and more mysterious…"'
              disabled={isGenerating}
              maxLength={300}
              rows={3}
              className="noea-input"
              style={{ resize: 'none' }}
            />
            <p style={{ textAlign: 'right', fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(237,231,218,0.25)', fontVariantNumeric: 'tabular-nums' }}>
              {userDirection.length} / 300
            </p>
          </div>

          {/* Error */}
          {errorMessage && (
            <div style={{
              background:   'rgba(220,38,38,0.08)',
              border:       '1px solid rgba(220,38,38,0.20)',
              borderRadius: '8px',
              padding:      '12px 16px',
              fontFamily:   'var(--font-body)',
              fontSize:     '13px',
              color:        '#f87171',
            }}>
              {errorMessage}
            </div>
          )}

          {/* CTA buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {/* Primary: Regenerate */}
            <button
              type="button"
              onClick={() => void handleRegenerate()}
              disabled={isGenerating}
              style={{
                display:        'flex',
                alignItems:     'center',
                justifyContent: 'center',
                gap:            '8px',
                width:          '100%',
                padding:        '13px',
                background:     'var(--noea-verdigris)',
                color:          '#FFFFFF',
                fontFamily:     'var(--font-body)',
                fontSize:       '14px',
                fontWeight:     500,
                borderRadius:   '8px',
                border:         'none',
                cursor:         isGenerating ? 'not-allowed' : 'pointer',
                opacity:        isGenerating ? 0.65 : 1,
                transition:     'background 180ms ease',
              }}
              className="noea-btn-primary"
            >
              <RefreshCw size={15} style={{ animation: isGenerating ? 'spin 0.8s linear infinite' : undefined }} />
              {isGenerating ? `Shaping… ${elapsed > 0 ? `(${elapsedLabel})` : ''}` : 'Regenerate'}
            </button>

            {/* Secondary: Proceed to Stage */}
            <button
              type="button"
              onClick={handleProceed}
              disabled={isGenerating}
              style={{
                display:        'flex',
                alignItems:     'center',
                justifyContent: 'center',
                gap:            '8px',
                width:          '100%',
                padding:        '13px',
                background:     'transparent',
                border:         '1px solid rgba(243,238,228,0.18)',
                borderRadius:   '8px',
                fontFamily:     'var(--font-body)',
                fontSize:       '14px',
                fontWeight:     400,
                color:          'rgba(237,231,218,0.70)',
                cursor:         isGenerating ? 'not-allowed' : 'pointer',
                opacity:        isGenerating ? 0.45 : 1,
                transition:     'border-color 150ms ease, color 150ms ease',
              }}
              className="noea-btn-secondary"
            >
              <Sparkles size={15} />
              Proceed to Stage →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
