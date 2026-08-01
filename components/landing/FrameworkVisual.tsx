'use client'

// components/landing/FrameworkVisual.tsx
//
// 5S Framework section — sticky aperture with per-blade highlight.
//
// Feature 2 changes:
//   - Desktop: icon repositioned to the LEFT edge of the viewport,
//     ~50% off-screen (left: -50% of icon width), sticky.
//   - Blade highlight: active stage brightens ONE corresponding blade
//     (full opacity), other 4 at ~40% opacity. 200ms ease transition.
//   - Signature state: solid Verdigris fill + Plum pulse (unchanged).
//
// Rotation state machine (unchanged):
//   Sense=0°  Sample=72°  Shape=144°  Stage=216°  Signature=288°
//   CSS transition: transform 600ms ease

import { useEffect, useRef, useState } from 'react'

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const PHASE_ANGLES = [0, 72, 144, 216, 288] as const
const VERDIGRIS = '#4F7A6C'
const PLUM      = '#6B3552'

// ─────────────────────────────────────────────────────────────────────────────
// ApertureMarkHighlight — inline SVG with per-blade opacity control
// Each of the 5 blades corresponds to one phase stage (index 0–4).
// When `activeIndex === N`, blade N is full-opacity; others at 0.35.
// Signature state (index 4): all blades solid, Plum center fill.
// ─────────────────────────────────────────────────────────────────────────────

interface ApertureMarkHighlightProps {
  activeIndex: number
  size:        number
}

function ApertureMarkHighlight({ activeIndex, size }: ApertureMarkHighlightProps) {
  const isSig   = activeIndex === 4
  const angle   = PHASE_ANGLES[activeIndex] ?? 0
  const pulseKey = isSig ? 'sig' : 'none'

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
        style={{
          width:      size,
          height:     size,
          display:    'block',
          transform:  `rotate(${angle}deg)`,
          transition: 'transform 600ms ease',
          willChange: 'transform',
        }}
      >
        {[0, 72, 144, 216, 288].map((bladeAngle, bladeIndex) => {
          // In Signature state: all blades full opacity
          // Otherwise: active blade at 1.0, others at 0.35
          const isActiveBlade = isSig || bladeIndex === activeIndex
          const bladeOpacity  = isActiveBlade ? 1 : 0.35

          return (
            <polygon
              key={bladeAngle}
              points="50,4 64,43 50,54 36,43"
              fill={VERDIGRIS}
              opacity={bladeOpacity}
              transform={`rotate(${bladeAngle} 50 50)`}
              style={{ transition: 'opacity 200ms ease' }}
            />
          )
        })}

        {/* Central pentagon overdraw — opening, omitted in Signature state */}
        {!isSig && (
          <polygon
            points="50,44 55,47.5 53,53 47,53 45,47.5"
            fill="#F3EEE4"
            opacity={0.08}
          />
        )}

        {/* Signature: Plum center fill instead of dark overdraw */}
        {isSig && (
          <polygon
            points="50,44 55,47.5 53,53 47,53 45,47.5"
            fill={PLUM}
          />
        )}
      </svg>

      {/* Plum center pulse — Signature only, plays once on mount */}
      {isSig && (
        <span
          key={pulseKey}
          aria-hidden="true"
          style={{
            position:     'absolute',
            top:          '50%',
            left:         '50%',
            translate:    '-50% -50%',
            width:        Math.round(size * 0.12),
            height:       Math.round(size * 0.12),
            borderRadius: '50%',
            background:   PLUM,
            animation:    'noea-pulse 800ms ease-out 1 both',
            pointerEvents:'none',
          }}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FrameworkSection — exported component used in app/page.tsx
// ─────────────────────────────────────────────────────────────────────────────

interface Phase {
  name: string
  body: string
}

interface FrameworkSectionProps {
  phases: Phase[]
}

export function FrameworkSection({ phases }: FrameworkSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isMobile, setIsMobile]       = useState(false)
  const blockRefs = useRef<(HTMLDivElement | null)[]>([])

  // ── Detect mobile breakpoint ──────────────────────────────────────────────
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    setIsMobile(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // ── IntersectionObserver — fires at vertical midpoint of each block ───────
  useEffect(() => {
    const observers: IntersectionObserver[] = []
    blockRefs.current.forEach((el, i) => {
      if (!el) return
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveIndex(i)
        },
        {
          rootMargin: '-45% 0px -45% 0px',
          threshold:  0,
        }
      )
      io.observe(el)
      observers.push(io)
    })
    return () => observers.forEach((io) => io.disconnect())
  }, [])

  // ── Desktop layout — Feature 2: icon at left edge, 50% off-screen ────────
  if (!isMobile) {
    const iconSize = 280   // larger than before so 50% crop still reads clearly
    return (
      <div
        className="landing-framework-padding"
        style={{
          maxWidth: 'var(--noea-container)',
          margin:   '0 auto',
          // Use relative positioning so the icon absolute is within the section
          position: 'relative',
        }}
      >
        {/* Left-edge icon — sticky, 50% cropped off left side of container */}
        <div
          aria-hidden="true"
          style={{
            position:      'sticky',
            top:           '156px',
            // Float to the left, half off-screen
            float:         'left',
            marginLeft:    `${-iconSize / 2}px`,
            marginRight:   'clamp(1rem, 3vw, 2.5rem)',
            zIndex:        0,
            flexShrink:    0,
          }}
        >
          <ApertureMarkHighlight activeIndex={activeIndex} size={iconSize} />
        </div>

        {/* Text blocks — naturally flow after the floated icon */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem', paddingTop: '0.5rem', paddingBottom: '2rem' }}>
          {phases.map((phase, i) => (
            <div
              key={phase.name}
              ref={(el) => { blockRefs.current[i] = el }}
            >
              <p
                style={{
                  fontFamily:    'var(--font-utility, var(--font-body))',
                  fontSize:      '0.6875rem',
                  fontWeight:    500,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color:         'var(--noea-bone-muted)',
                  marginBottom:  '0.75rem',
                }}
              >
                {String(i + 1).padStart(2, '0')} — {phase.name}
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize:   '1rem',
                  lineHeight: 1.7,
                  color:      'var(--noea-bone-text)',
                  maxWidth:   '52ch',
                }}
              >
                {phase.body}
              </p>
            </div>
          ))}
        </div>

        {/* Clearfix */}
        <div style={{ clear: 'both' }} />
      </div>
    )
  }

  // ── Mobile layout — stacked, icon above active block only ─────────────────
  return (
    <div
      className="landing-framework-padding"
      style={{
        maxWidth:      'var(--noea-container)',
        margin:        '0 auto',
        display:       'flex',
        flexDirection: 'column',
        gap:           '2.5rem',
      }}
    >
      {phases.map((phase, i) => (
        <div
          key={phase.name}
          ref={(el) => { blockRefs.current[i] = el }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          {/* Icon only above active block */}
          {activeIndex === i && (
            <ApertureMarkHighlight activeIndex={i} size={140} />
          )}
          <p
            style={{
              fontFamily:    'var(--font-utility, var(--font-body))',
              fontSize:      '0.6875rem',
              fontWeight:    500,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color:         'var(--noea-bone-muted)',
              marginBottom:  '0.5rem',
            }}
          >
            {String(i + 1).padStart(2, '0')} — {phase.name}
          </p>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize:   '1rem',
              lineHeight: 1.7,
              color:      'var(--noea-bone-text)',
            }}
          >
            {phase.body}
          </p>
        </div>
      ))}
    </div>
  )
}
