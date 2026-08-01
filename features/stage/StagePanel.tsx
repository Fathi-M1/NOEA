'use client'

// features/stage/StagePanel.tsx
// The Stage phase — final presentation of the completed artwork.
// Styled with NOEA design tokens.

import { useState }                              from 'react'
import Link                                      from 'next/link'
import { useRouter }                             from 'next/navigation'
import { Download, Sparkles, ArrowLeft, Pencil } from 'lucide-react'
import { SignaturePanel }             from '@/features/signature/SignaturePanel'
import type { SignatureObservation, SignatureContext } from '@/types/signature.types'
import type { CreativeBrief }         from '@/types/creative-brief.types'

interface StagePanelProps {
  projectId:         string
  finalImageUrl:     string
  brief:             CreativeBrief
  observations:      SignatureObservation[]
  signatureStrength: number
}

export function StagePanel({
  projectId,
  finalImageUrl,
  brief,
  observations,
  signatureStrength,
}: StagePanelProps) {
  const router = useRouter()

  const [signatureSaved, setSignatureSaved] = useState(false)
  const [isDownloading,  setIsDownloading]  = useState(false)

  async function handleDownload() {
    setIsDownloading(true)
    try {
      const resp = await fetch(finalImageUrl)
      const blob = await resp.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `noea-${projectId.slice(0, 8)}.jpg`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      window.open(finalImageUrl, '_blank')
    } finally {
      setIsDownloading(false)
    }
  }

  function handleSignatureSaved(_context: SignatureContext) {
    setSignatureSaved(true)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }} data-entrance="true">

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
            Phase 4 — Stage
          </p>
          <h2 style={{ fontFamily: 'var(--font-body)', fontSize: '20px', fontWeight: 600, color: 'var(--noea-ink-text)', margin: 0 }}>
            Final artwork
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', marginTop: '4px' }}>
            Download your artwork or save this session to your creative Signature.
          </p>
        </div>
        {/* Back to Shape */}
        <button
          type="button"
          onClick={() => router.push(`/project/${projectId}/shape`)}
          style={{
            display:       'inline-flex',
            alignItems:    'center',
            gap:           '6px',
            padding:       '8px 14px',
            background:    'transparent',
            border:        '1px solid rgba(243,238,228,0.18)',
            borderRadius:  '8px',
            fontFamily:    'var(--font-body)',
            fontSize:      '13px',
            fontWeight:    400,
            color:         'rgba(237,231,218,0.60)',
            cursor:        'pointer',
            flexShrink:    0,
            whiteSpace:    'nowrap',
            transition:    'border-color 150ms ease, color 150ms ease',
          }}
          className="noea-btn-secondary"
        >
          <Pencil size={12} />
          ← Refine in Shape
        </button>
      </div>

      {/* ── 2-col layout ─────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', alignItems: 'start' }}>

        {/* ── Left: final image + action buttons ────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Final image — centered, max 720px, 8px radius, lift shadow */}
          <div style={{
            maxWidth:    '720px',
            borderRadius:'8px',
            overflow:    'hidden',
            boxShadow:   '0 20px 40px rgba(0,0,0,0.30)',
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={finalImageUrl}
              alt="Final artwork"
              style={{ width: '100%', display: 'block', borderRadius: '8px' }}
            />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {/* Secondary: Download */}
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={isDownloading}
              style={{
                display:        'inline-flex',
                alignItems:     'center',
                gap:            '8px',
                padding:        '11px 20px',
                background:     'var(--noea-ink-surface)',
                border:         '1px solid rgba(243,238,228,0.18)',
                borderRadius:   '8px',
                fontFamily:     'var(--font-body)',
                fontSize:       '14px',
                fontWeight:     400,
                color:          'rgba(237,231,218,0.70)',
                cursor:         isDownloading ? 'default' : 'pointer',
                opacity:        isDownloading ? 0.60 : 1,
                transition:     'border-color 150ms ease, color 150ms ease',
              }}
              className="noea-btn-secondary"
            >
              <Download size={15} />
              {isDownloading ? 'Downloading…' : 'Download'}
            </button>

            <Link
              href="/dashboard"
              style={{
                display:        'inline-flex',
                alignItems:     'center',
                gap:            '8px',
                padding:        '11px 20px',
                background:     'transparent',
                border:         '1px solid rgba(243,238,228,0.12)',
                borderRadius:   '8px',
                fontFamily:     'var(--font-body)',
                fontSize:       '14px',
                fontWeight:     400,
                color:          'rgba(237,231,218,0.50)',
                textDecoration: 'none',
                transition:     'border-color 150ms ease, color 150ms ease',
              }}
              className="noea-btn-secondary"
            >
              <ArrowLeft size={14} />
              Dashboard
            </Link>
          </div>
        </div>

        {/* ── Right: brief + Signature ───────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Creative Brief key-value panel */}
          <div style={{
            background:   'var(--noea-ink-surface)',
            border:       '1px solid rgba(243,238,228,0.08)',
            borderRadius: '12px',
            padding:      '18px 20px',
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
              Creative Brief
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <BriefRow label="Goal"        value={brief.goal}        />
              <BriefRow label="Mood"        value={brief.mood}        />
              <BriefRow label="Style"       value={brief.style}       />
              <BriefRow label="Theme"       value={brief.theme}       />
              <BriefRow label="Composition" value={brief.composition} />
              <BriefRow label="Palette"     value={brief.palette}     />
            </div>
            {brief.enhancedPrompt && (
              <div style={{
                marginTop:  '16px',
                paddingTop: '14px',
                borderTop:  '1px solid rgba(243,238,228,0.06)',
                display:    'flex',
                flexDirection:'column',
                gap:        '6px',
              }}>
                <p style={{
                  fontFamily:    'var(--font-utility)',
                  fontSize:      '10px',
                  fontWeight:    500,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color:         'rgba(237,231,218,0.30)',
                }}>
                  Enhanced Prompt
                </p>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', lineHeight: 1.65, color: 'rgba(237,231,218,0.60)' }}>
                  {brief.enhancedPrompt}
                </p>
              </div>
            )}
          </div>

          {/* Signature section */}
          {!signatureSaved ? (
            <SignaturePanel
              observations={observations}
              signatureStrength={signatureStrength}
              projectId={projectId}
              onSaved={handleSignatureSaved}
            />
          ) : (
            /* Signature saved confirmation */
            <div style={{
              background:   'var(--noea-ink-surface)',
              border:       '1px solid rgba(243,238,228,0.08)',
              borderRadius: '12px',
              padding:      '2.5rem',
              textAlign:    'center',
              display:      'flex',
              flexDirection:'column',
              alignItems:   'center',
              gap:          '12px',
            }}>
              <Sparkles size={28} style={{ color: 'var(--noea-plum)' }} />
              <p style={{ fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--noea-ink-text)' }}>
                Signature Updated ✓
              </p>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', maxWidth: '36ch' }}>
                Your creative identity has grown. Check your profile to see the changes.
              </p>
              <Link
                href="/profile"
                style={{
                  marginTop:      '4px',
                  fontFamily:     'var(--font-body)',
                  fontSize:       '13px',
                  fontWeight:     500,
                  color:          'var(--noea-verdigris)',
                  textDecoration: 'underline',
                  textDecorationColor: 'rgba(79,122,108,0.40)',
                }}
              >
                View Signature →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BriefRow — clean key-value pair with NOEA token styling
// ─────────────────────────────────────────────────────────────────────────────

function BriefRow({ label, value }: { label: string; value: string }) {
  if (!value) return null
  return (
    <div style={{ display: 'flex', gap: '16px', alignItems: 'baseline' }}>
      <span style={{
        fontFamily:    'var(--font-utility)',
        fontSize:      '11px',
        fontWeight:    500,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color:         'rgba(237,231,218,0.40)',
        width:         '80px',
        flexShrink:    0,
      }}>
        {label}
      </span>
      <span style={{
        fontFamily: 'var(--font-body)',
        fontSize:   '14px',
        color:      'rgba(237,231,218,0.85)',
        lineHeight: 1.45,
      }}>
        {value}
      </span>
    </div>
  )
}
