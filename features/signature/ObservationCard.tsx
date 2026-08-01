'use client'

// features/signature/ObservationCard.tsx
// Displays a single SignatureObservation — category badge, text,
// confidence bar (Verdigris fill), evidence count, and source label.
// Styled with NOEA design tokens.

import type { SignatureObservation } from '@/types/signature.types'

// ─────────────────────────────────────────────────────────────────────────────
// Category → accent color (all muted, on dark Ink surface)
// ─────────────────────────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<SignatureObservation['category'], string> = {
  style:       'rgba(79, 122, 108, 0.85)',   // Verdigris
  mood:        'rgba(107, 53, 82,  0.85)',   // Plum
  theme:       'rgba(121, 155, 82, 0.85)',   // olive-green
  composition: 'rgba(108, 99,  166, 0.85)',  // periwinkle
  palette:     'rgba(166, 99,  140, 0.85)',  // mauve
  constraint:  'rgba(166, 140, 80, 0.85)',   // ochre
}

const CATEGORY_LABELS: Record<SignatureObservation['category'], string> = {
  style:       'Style',
  mood:        'Mood',
  theme:       'Theme',
  composition: 'Composition',
  palette:     'Palette',
  constraint:  'Constraint',
}

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface ObservationCardProps {
  observation: SignatureObservation
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function ObservationCard({ observation: obs }: ObservationCardProps) {
  const accent     = CATEGORY_COLORS[obs.category] ?? 'rgba(79,122,108,0.85)'
  const label      = CATEGORY_LABELS[obs.category] ?? obs.category
  const confidence = Math.round(obs.confidence * 100)
  const lastSeen   = new Date(obs.lastSeen).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  return (
    <div style={{
      background:   'var(--noea-ink-surface)',
      border:       '1px solid rgba(243,238,228,0.08)',
      borderRadius: '10px',
      padding:      '14px 16px',
      display:      'flex',
      flexDirection:'column',
      gap:          '10px',
    }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Category badge */}
          <span style={{
            display:       'inline-flex',
            alignItems:    'center',
            padding:       '2px 8px',
            borderRadius:  '99px',
            border:        `1px solid ${accent}`,
            fontFamily:    'var(--font-utility)',
            fontSize:      '10px',
            fontWeight:    500,
            color:         accent,
            letterSpacing: '0.04em',
          }}>
            {label}
          </span>
          {/* Source */}
          <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--noea-ink-muted)' }}>
            via {obs.source.replace('_', ' ')}
          </span>
        </div>
        {/* Evidence count */}
        <span style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'var(--noea-ink-muted)', flexShrink: 0 }}>
          {obs.evidenceCount} signal{obs.evidenceCount !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Observation text */}
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize:   '13px',
        fontWeight: 500,
        lineHeight: 1.5,
        color:      'var(--noea-ink-text)',
        margin:     0,
      }}>
        {obs.observation}
      </p>

      {/* Confidence bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'var(--noea-ink-muted)' }}>
            Confidence
          </span>
          <span style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'var(--noea-verdigris)' }}>
            {confidence}%
          </span>
        </div>
        <div style={{
          height:       '4px',
          width:        '100%',
          borderRadius: '99px',
          background:   'rgba(243,238,228,0.08)',
          overflow:     'hidden',
        }}>
          <div style={{
            height:       '100%',
            width:        `${confidence}%`,
            borderRadius: '99px',
            background:   'var(--noea-verdigris)',
            transition:   'width 500ms ease-out',
          }} />
        </div>
      </div>

      {/* Last seen */}
      <p style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(243,238,228,0.25)', margin: 0 }}>
        Last seen: {lastSeen}
      </p>
    </div>
  )
}
