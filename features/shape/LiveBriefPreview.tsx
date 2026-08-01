'use client'

// features/shape/LiveBriefPreview.tsx
// Real-time preview of the assembled prompt — no API call required.
// Styled with NOEA design tokens: Ink surface card, monospace font, scrollable.

import { useState } from 'react'
import { ChevronDown, ChevronUp, Zap } from 'lucide-react'
import { buildPromptPreview, creativityLabel, detailLabel } from '@/lib/steering-preview'
import type { SteeringParams } from '@/interfaces/IImageGenerator'

interface LiveBriefPreviewProps {
  briefGoal:      string
  briefMood:      string
  steering:       SteeringParams
  userDirection?: string
  className?:     string
}

export function LiveBriefPreview({
  briefGoal,
  briefMood,
  steering,
  userDirection,
  className = '',
}: LiveBriefPreviewProps) {
  const [expanded, setExpanded] = useState(false)

  const preview   = buildPromptPreview(briefGoal, briefMood, steering, userDirection)
  const isLong    = preview.length > 140
  const displayed = !isLong || expanded ? preview : `${preview.slice(0, 140)}…`

  const tags: string[] = []
  if (steering.style)        tags.push(steering.style)
  if (steering.composition)  tags.push(steering.composition)
  if (steering.lighting)     tags.push(steering.lighting)
  if (steering.colorPalette) tags.push(steering.colorPalette)
  if (userDirection?.trim()) tags.push('Custom direction')

  const cLabel = creativityLabel(steering.creativityLevel ?? 50)
  const dLabel = detailLabel(steering.detail ?? 70)

  return (
    <div
      style={{
        background:   'var(--noea-ink-surface)',
        border:       '1px solid rgba(243,238,228,0.08)',
        borderRadius: '10px',
        padding:      '14px 16px',
        display:      'flex',
        flexDirection:'column',
        gap:          '12px',
      }}
      className={className}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Zap size={12} style={{ color: 'rgba(237,231,218,0.30)', flexShrink: 0 }} />
        <p style={{
          fontFamily:    'var(--font-utility)',
          fontSize:      '10px',
          fontWeight:    500,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color:         'rgba(237,231,218,0.35)',
          margin:        0,
        }}>
          Live Prompt Preview
        </p>
        {tags.length > 0 && (
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(237,231,218,0.25)' }}>
            {tags.length} modifier{tags.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Assembled prompt — monospace, scrollable, Bone 80% */}
      <div>
        <div style={{
          maxHeight:   expanded ? 'none' : '96px',
          overflowY:   expanded ? 'visible' : 'auto',
          overflowX:   'hidden',
        }}>
          <p style={{
            fontFamily: 'var(--font-utility)',
            fontSize:   '13px',
            lineHeight: 1.6,
            color:      'rgba(237,231,218,0.80)',
            margin:     0,
            wordBreak:  'break-word',
          }}>
            {displayed}
          </p>
        </div>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded(e => !e)}
            style={{
              display:    'flex',
              alignItems: 'center',
              gap:        '3px',
              marginTop:  '6px',
              fontFamily: 'var(--font-utility)',
              fontSize:   '10px',
              color:      'rgba(237,231,218,0.35)',
              background: 'none',
              border:     'none',
              cursor:     'pointer',
              padding:    0,
            }}
          >
            {expanded
              ? <><ChevronUp size={10} /> Collapse</>
              : <><ChevronDown size={10} /> Show full prompt</>
            }
          </button>
        )}
      </div>

      {/* Active modifier tags */}
      {tags.length > 0 && (
        <div style={{
          display:     'flex',
          flexWrap:    'wrap',
          gap:         '5px',
          paddingTop:  '10px',
          borderTop:   '1px solid rgba(243,238,228,0.06)',
        }}>
          {tags.map(tag => (
            <span
              key={tag}
              style={{
                display:      'inline-flex',
                alignItems:   'center',
                padding:      '2px 8px',
                borderRadius: '99px',
                background:   'rgba(243,238,228,0.06)',
                fontFamily:   'var(--font-utility)',
                fontSize:     '10px',
                color:        'rgba(237,231,218,0.50)',
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Parameter interpretations */}
      <div style={{
        display:             'grid',
        gridTemplateColumns: '1fr 1fr',
        gap:                 '8px',
        paddingTop:          '10px',
        borderTop:           '1px solid rgba(243,238,228,0.06)',
      }}>
        <div>
          <p style={{ fontFamily: 'var(--font-utility)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(237,231,218,0.25)', marginBottom: '2px' }}>
            Creativity
          </p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '11px', color: 'rgba(237,231,218,0.55)' }}>{cLabel}</p>
        </div>
        <div>
          <p style={{ fontFamily: 'var(--font-utility)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(237,231,218,0.25)', marginBottom: '2px' }}>
            Detail
          </p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '11px', color: 'rgba(237,231,218,0.55)' }}>{dLabel}</p>
        </div>
      </div>
    </div>
  )
}
