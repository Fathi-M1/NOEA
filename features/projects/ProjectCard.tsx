'use client'

// features/projects/ProjectCard.tsx
// Project card for the Dashboard grid and History page.
// Styled with NOEA design tokens: Ink surface background, Bone borders,
// Verdigris progress fill, entrance animation support.

import Link from 'next/link'
import type { Database } from '@/types/database.types'

type ProjectRow = Database['public']['Tables']['projects']['Row']

// Phase order for the progress bar (5 segments)
const PHASES = ['sense', 'sample', 'shape', 'stage', 'complete'] as const
type Phase = (typeof PHASES)[number]

const phaseLabels: Record<string, string> = {
  sense:    'Sense',
  sample:   'Sample',
  shape:    'Shape',
  stage:    'Stage',
  complete: 'Signature', // Updated label to "Signature" (or "Done" / "Complete ✓")
}

interface ProjectCardProps {
  project:        ProjectRow
  thumbnailUrl?: string | null
  // Passed by EntranceObserver-compatible parents via data-* attributes
  'data-entrance'?:       string
  'data-entrance-delay'?: number
  style?:                 React.CSSProperties
}

export function ProjectCard({ project, thumbnailUrl, style, ...dataProps }: ProjectCardProps) {
  const isCompleted    = project.status === 'completed'
  // When status is 'completed', treat phase as 'complete' so both the label and progress bar match
  const effectivePhase = isCompleted ? 'complete' : project.current_phase
  const phaseLabel     = phaseLabels[effectivePhase] ?? effectivePhase
  const reachedCount   = phaseReachedCount(effectivePhase)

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
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: '4px' }}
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
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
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

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{
            fontFamily: 'var(--font-utility)',
            fontSize:   '11px',
            color:      'rgba(243,238,228,0.50)',
          }}>
            {phaseLabel}
          </span>
          <span style={{
            fontFamily: 'var(--font-utility)',
            fontSize:   '11px',
            color:      'rgba(243,238,228,0.35)',
          }}>
            {formatDate(project.updated_at)}
          </span>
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