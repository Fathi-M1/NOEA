'use client'

// features/sense/CreativeBriefPreview.tsx
// Shows the structured CreativeBrief returned by Granite before the creator
// proceeds to the Sample phase.
// Styled with NOEA design tokens.

import type { CreativeBrief } from '@/types/creative-brief.types'
import Link from 'next/link'

interface CreativeBriefPreviewProps {
  brief:     CreativeBrief
  projectId: string
  onRevise:  () => void
}

const FIELD_LABELS: Record<
  keyof Omit<CreativeBrief, 'constraints' | 'referenceImages' | 'signatureContext' | 'enhancedPrompt'>,
  string
> = {
  goal:        'Goal',
  mood:        'Mood',
  style:       'Style',
  theme:       'Theme',
  composition: 'Composition',
  palette:     'Palette',
}

export function CreativeBriefPreview({
  brief,
  projectId,
  onRevise,
}: CreativeBriefPreviewProps) {
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
      data-entrance="true"
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-body)', fontSize: '18px', fontWeight: 600, color: 'var(--noea-ink-text)', margin: '0 0 4px' }}>
            Creative Brief
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
            NOEA interpreted your intent. Proceed to generate, or revise your inputs.
          </p>
        </div>
        {brief.signatureContext && (
          <span style={{
            flexShrink:    0,
            display:       'inline-flex',
            alignItems:    'center',
            gap:           '5px',
            border:        '1px solid rgba(107,53,82,0.40)',
            background:    'rgba(107,53,82,0.10)',
            borderRadius:  '99px',
            padding:       '3px 12px',
            fontFamily:    'var(--font-utility)',
            fontSize:      '11px',
            color:         'rgba(237,231,218,0.80)',
          }}>
            ✦ Signature Active
          </span>
        )}
      </div>

      {/* Fields grid */}
      <div style={{
        display:             'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap:                 '12px',
      }}>
        {(Object.keys(FIELD_LABELS) as (keyof typeof FIELD_LABELS)[]).map((key) => {
          const val = brief[key]
          if (!val) return null
          return (
            <div
              key={key}
              style={{
                background:   'var(--noea-ink-surface)',
                border:       '1px solid rgba(243,238,228,0.08)',
                borderRadius: '8px',
                padding:      '10px 12px',
              }}
            >
              <p style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '10px',
                fontWeight:    500,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color:         'rgba(237,231,218,0.50)',
                marginBottom:  '4px',
              }}>
                {FIELD_LABELS[key]}
              </p>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 500, color: 'var(--noea-ink-text)' }}>
                {val}
              </p>
            </div>
          )
        })}
      </div>

      {/* Constraints */}
      {brief.constraints.length > 0 && (
        <div>
          <p style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '10px',
            fontWeight:    500,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color:         'rgba(237,231,218,0.50)',
            marginBottom:  '8px',
          }}>
            Constraints
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {brief.constraints.map((c) => (
              <span
                key={c}
                style={{
                  border:       '1px solid rgba(243,238,228,0.12)',
                  borderRadius: '99px',
                  padding:      '3px 10px',
                  fontFamily:   'var(--font-body)',
                  fontSize:     '12px',
                  color:        'rgba(237,231,218,0.70)',
                }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Enhanced prompt */}
      <div style={{
        background:   'var(--noea-ink-surface)',
        border:       '1px solid rgba(243,238,228,0.08)',
        borderRadius: '8px',
        padding:      '14px 16px',
      }}>
        <p style={{
          fontFamily:    'var(--font-utility)',
          fontSize:      '10px',
          fontWeight:    500,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color:         'rgba(237,231,218,0.50)',
          marginBottom:  '8px',
        }}>
          Enhanced Prompt
        </p>
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize:   '13px',
          lineHeight: 1.65,
          color:      'rgba(237,231,218,0.80)',
        }}>
          {brief.enhancedPrompt}
        </p>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <Link
          href={`/project/${projectId}`}
          style={{
            display:        'inline-flex',
            alignItems:     'center',
            gap:            '6px',
            padding:        '12px 28px',
            background:     'var(--noea-verdigris)',
            color:          '#FFFFFF',
            fontFamily:     'var(--font-body)',
            fontSize:       '14px',
            fontWeight:     500,
            borderRadius:   '8px',
            textDecoration: 'none',
            transition:     'background 180ms ease',
          }}
          className="noea-btn-primary"
        >
          Generate Images →
        </Link>
        <button
          type="button"
          onClick={onRevise}
          style={{
            display:        'inline-flex',
            alignItems:     'center',
            padding:        '12px 20px',
            background:     'transparent',
            border:         '1px solid rgba(243,238,228,0.18)',
            borderRadius:   '8px',
            fontFamily:     'var(--font-body)',
            fontSize:       '14px',
            fontWeight:     400,
            color:          'rgba(237,231,218,0.70)',
            cursor:         'pointer',
            transition:     'border-color 150ms ease, color 150ms ease',
          }}
          className="noea-btn-secondary"
        >
          Revise
        </button>
      </div>
    </div>
  )
}
