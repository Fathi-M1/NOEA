'use client'

// features/projects/HistoryCard.tsx
// Project card for the History page.
// Bug 4 fix: emphasizes "Last edited" timestamp and shape iteration count
// instead of completion date.

import Link from 'next/link'
import type { Database } from '@/types/database.types'

type ProjectRow = Database['public']['Tables']['projects']['Row']

const PHASES = ['sense', 'sample', 'shape', 'stage', 'complete'] as const
type Phase = (typeof PHASES)[number]

const phaseLabels: Record<string, string> = {
  sense:    'Sense',
  sample:   'Sample',
  shape:    'Shape',
  stage:    'Stage',
  complete: 'Complete ✓',
}

interface HistoryCardProps {
  project:          ProjectRow
  thumbnailUrl?:    string | null
  shapeIterations?: number
  'data-entrance'?:       string
  'data-entrance-delay'?: number
  style?:                 React.CSSProperties
}

export function HistoryCard({
  project,
  thumbnailUrl,
  shapeIterations = 0,
  style,
  ...dataProps
}: HistoryCardProps) {
  const phaseLabel  = phaseLabels[project.current_phase] ?? project.current_phase
  const isCompleted = project.status === 'completed'
  const effectivePhase = isCompleted ? 'complete' : project.current_phase
  const reachedCount = phaseReachedCount(effectivePhase)

  return (
    <Link
      href={`/project/${project.id}`}
      style={{
        display:        'block',
        textDecoration: 'none',
        background:     'var(--noea-ink-surface)',
        border:         '1px solid rgba(243,238,228,0.08)',
        borderRadius:   '12px',
        overflow:       'hidden',
        transition:     'border-color 200ms ease, transform 200ms ease',
        ...style,
      }}
      className="noea-project-card"
      {...dataProps}
    >
      {/* ── Thumbnail ─────────────────────────────────────────────────────── */}
      <div style={{ position: 'relative', aspectRatio: '4/3', width: '100%', overflow: 'hidden', background: 'var(--noea-ink)' }}>
        {thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnailUrl}
            alt={project.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '28px', color: 'rgba(243,238,228,0.08)', fontWeight: 700, userSelect: 'none' }}>✦</span>
          </div>
        )}

        {/* Status badge */}
        <div style={{
          position:      'absolute',
          top:           '10px',
          right:         '10px',
          display:       'flex',
          alignItems:    'center',
          gap:           '5px',
          background:    'rgba(20,21,28,0.72)',
          backdropFilter:'blur(6px)',
          borderRadius:  '99px',
          padding:       '2px 8px 2px 6px',
        }}>
          <span style={{
            width:        '6px',
            height:       '6px',
            borderRadius: '50%',
            background:   isCompleted ? 'var(--noea-verdigris)' : 'rgba(243,238,228,0.40)',
            display:      'inline-block',
            flexShrink:   0,
          }} />
          <span style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '10px',
            color:         'rgba(243,238,228,0.60)',
            textTransform: 'capitalize',
          }}>
            {project.status}
          </span>
        </div>
      </div>

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* Title */}
        <h3 style={{
          fontFamily:  'var(--font-body)',
          fontSize:    '14px',
          fontWeight:  500,
          lineHeight:  1.35,
          color:       'var(--noea-ink-text)',
          margin:      0,
          overflow:    'hidden',
          display:     '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient:'vertical',
          textOverflow:'ellipsis',
        }}>
          {project.title}
        </h3>

        {/* 5-segment phase bar */}
        <div style={{ display: 'flex', gap: '3px' }}>
          {PHASES.map((p, idx) => (
            <div
              key={p}
              title={phaseLabels[p]}
              style={{
                height:      '3px',
                flex:        1,
                borderRadius:'99px',
                background:
                  idx < reachedCount
                    ? 'var(--noea-verdigris)'
                    : idx === reachedCount
                      ? 'rgba(79,122,108,0.30)'
                      : 'rgba(243,238,228,0.08)',
                transition: 'background 300ms ease',
              }}
            />
          ))}
        </div>

        {/* Bug 4: Last edited (prominent) + shape iterations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {/* Last edited — prominent */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{
              fontFamily:    'var(--font-utility)',
              fontSize:      '10px',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color:         'rgba(243,238,228,0.35)',
            }}>
              Last edited
            </span>
            <span style={{
              fontFamily: 'var(--font-utility)',
              fontSize:   '12px',
              fontWeight: 500,
              color:      'rgba(243,238,228,0.75)',
            }}>
              {formatDate(project.updated_at)}
            </span>
          </div>

          {/* Shape iterations + phase label */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <span style={{
              fontFamily: 'var(--font-utility)',
              fontSize:   '11px',
              color:      'rgba(243,238,228,0.40)',
            }}>
              {phaseLabel}
            </span>
            {shapeIterations > 0 && (
              <span style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '10px',
                color:         'rgba(79,122,108,0.80)',
                letterSpacing: '0.03em',
              }}>
                {shapeIterations} shape {shapeIterations === 1 ? 'iteration' : 'iterations'}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function phaseReachedCount(current: string): number {
  const idx = PHASES.indexOf(current as Phase)
  return idx === -1 ? 0 : idx + 1
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7)  return `${diffDays}d ago`
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(d)
}
