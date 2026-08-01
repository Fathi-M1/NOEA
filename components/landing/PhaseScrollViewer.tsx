'use client'

// components/landing/PhaseScrollViewer.tsx
// Scroll-linked image progression for the 5-phase section.
//
// Implementation: IntersectionObserver on each phase <li> element rather than
// Framer Motion useScroll (which requires a ref on the scrollable container,
// complicated on full-page scroll). We track which phase index is "in view"
// and smoothly interpolate image filter/opacity states using CSS transitions
// driven by inline style changes.
//
// Two real images used (The Fox Librarian project):
//   SAMPLE_URL — phase='sample', is_selected=true
//   SHAPE_URL  — phase='shape', most recent
//
// Visual states per phase index:
//   0 Sense     — sample image: blur(40px) grayscale(100%) opacity(0.35)
//   1 Sample    — sample image: sharp, full color + ghost copies
//   2 Shape     — crossfade to shape image: sharp, full color
//   3 Stage     — shape image, same treatment, no additional
//   4 Signature — shape image + plum wash + aperture mark corner fade

import { useEffect, useRef, useState } from 'react'
import { ApertureMark } from './ApertureMark'

// ── Image asset URLs (queried from DB — project 750feca8, The Fox Librarian) ──
const SAMPLE_URL = 'https://v3b.fal.media/files/b/0aa40fc6/b5z2ZS3Mj4AP3aNG6YL18_757a7bf2a9dd496f999bb3512db6e589.jpg'
const SHAPE_URL  = 'https://v3b.fal.media/files/b/0aa40fda/fUWtEk5FdMirnkD7I60cv_2b682d5edc664b298b6a89449ab205df.jpg'

// ── Phase visual state type ────────────────────────────────────────────────────

interface PhaseVisual {
  // Which image is "front" (opacity 1)
  frontImage:    'sample' | 'shape'
  // CSS filter applied to the front image
  imageFilter:   string
  // Opacity of the front image itself
  imageOpacity:  number
  // Show ghost copies (Sample state only)
  showGhosts:    boolean
  // Plum wash overlay opacity (Signature state)
  plumOpacity:   number
  // Aperture mark opacity at corner (Signature state)
  apertureOpacity: number
}

const PHASE_VISUALS: PhaseVisual[] = [
  // 0 — Sense: idea before it exists
  {
    frontImage:      'sample',
    imageFilter:     'blur(40px) grayscale(100%)',
    imageOpacity:    0.35,
    showGhosts:      false,
    plumOpacity:     0,
    apertureOpacity: 0,
  },
  // 1 — Sample: multiple candidates
  {
    frontImage:      'sample',
    imageFilter:     'none',
    imageOpacity:    1,
    showGhosts:      true,
    plumOpacity:     0,
    apertureOpacity: 0,
  },
  // 2 — Shape: the chosen image, being refined
  {
    frontImage:      'shape',
    imageFilter:     'none',
    imageOpacity:    1,
    showGhosts:      false,
    plumOpacity:     0,
    apertureOpacity: 0,
  },
  // 3 — Stage: final presentation
  {
    frontImage:      'shape',
    imageFilter:     'none',
    imageOpacity:    1,
    showGhosts:      false,
    plumOpacity:     0,
    apertureOpacity: 0,
  },
  // 4 — Signature: identity saved
  {
    frontImage:      'shape',
    imageFilter:     'none',
    imageOpacity:    1,
    showGhosts:      false,
    plumOpacity:     0.08,
    apertureOpacity: 1,
  },
]

// ── Props ──────────────────────────────────────────────────────────────────────

interface PhaseScrollViewerProps {
  // Phase names + copy passed from the server component
  phases: { name: string; body: string }[]
}

// ── Component ──────────────────────────────────────────────────────────────────

export function PhaseScrollViewer({ phases }: PhaseScrollViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const phaseRefs    = useRef<(HTMLLIElement | null)[]>([])

  // Observe each phase <li> — when it enters the viewport, mark it active
  useEffect(() => {
    const observers: IntersectionObserver[] = []

    phases.forEach((_, i) => {
      const el = phaseRefs.current[i]
      if (!el) return

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              setActiveIndex(i)
            }
          })
        },
        {
          // Trigger when the element crosses the middle third of the viewport
          rootMargin: '-25% 0px -25% 0px',
          threshold:  0,
        }
      )

      observer.observe(el)
      observers.push(observer)
    })

    return () => observers.forEach(o => o.disconnect())
  }, [phases])

  const visual = PHASE_VISUALS[activeIndex] ?? PHASE_VISUALS[0]

  // Is the shape image "on top"?
  const shapeOnTop  = visual.frontImage === 'shape'
  const TRANSITION  = 'opacity 700ms ease, filter 700ms ease'

  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: '1fr 1fr',
      gap:                 '4rem',
      alignItems:          'start',
    }}>

      {/* ── Left: sticky image viewer ────────────────────────────────────────── */}
      <div style={{
        position:  'sticky',
        top:       '20vh',
        alignSelf: 'start',
      }}>
        {/* Image stack container */}
        <div style={{
          position:     'relative',
          aspectRatio:  '1 / 1',
          borderRadius: '0.75rem',
          overflow:     'hidden',
          background:   '#14151C',
        }}>

          {/* ── Sample image layer ─────────────────────────────────────────── */}
          <img
            src={SAMPLE_URL}
            alt=""
            aria-hidden="true"
            style={{
              position:   'absolute',
              inset:      0,
              width:      '100%',
              height:     '100%',
              objectFit:  'cover',
              opacity:    shapeOnTop ? 0 : visual.imageOpacity,
              filter:     shapeOnTop ? 'none' : visual.imageFilter,
              transition: TRANSITION,
            }}
          />

          {/* ── Ghost copies (Sample state) ──────────────────────────────── */}
          {/* Ghost A — offset up-right */}
          <img
            src={SAMPLE_URL}
            alt=""
            aria-hidden="true"
            style={{
              position:   'absolute',
              inset:      0,
              width:      '100%',
              height:     '100%',
              objectFit:  'cover',
              transform:  'translate(8px, -8px)',
              opacity:    visual.showGhosts && !shapeOnTop ? 0.18 : 0,
              transition: 'opacity 700ms ease, transform 700ms ease',
            }}
          />
          {/* Ghost B — offset down-left */}
          <img
            src={SAMPLE_URL}
            alt=""
            aria-hidden="true"
            style={{
              position:   'absolute',
              inset:      0,
              width:      '100%',
              height:     '100%',
              objectFit:  'cover',
              transform:  'translate(-6px, 6px)',
              opacity:    visual.showGhosts && !shapeOnTop ? 0.12 : 0,
              transition: 'opacity 700ms ease, transform 700ms ease',
            }}
          />

          {/* ── Shape image layer — crossfades in from Phase 2 ───────────── */}
          <img
            src={SHAPE_URL}
            alt="The Fox Librarian — final shaped image"
            style={{
              position:   'absolute',
              inset:      0,
              width:      '100%',
              height:     '100%',
              objectFit:  'cover',
              opacity:    shapeOnTop ? visual.imageOpacity : 0,
              filter:     'none',
              transition: TRANSITION,
            }}
          />

          {/* ── Plum wash overlay (Signature state) ──────────────────────── */}
          <div style={{
            position:         'absolute',
            inset:            0,
            background:       '#6B3552',
            opacity:          visual.plumOpacity,
            transition:       'opacity 700ms ease',
            pointerEvents:    'none',
            mixBlendMode:     'color',
          }} />

          {/* ── Aperture mark corner (Signature state) ────────────────────── */}
          <div style={{
            position:      'absolute',
            bottom:        '1rem',
            right:         '1rem',
            opacity:       visual.apertureOpacity,
            transition:    'opacity 900ms ease',
            pointerEvents: 'none',
          }}>
            <ApertureMark
              style={{ width: '2.5rem', height: '2.5rem' }}
              color="rgba(237,231,218,0.7)"
            />
          </div>
        </div>

        {/* Phase name label below image */}
        <p style={{
          fontFamily:    'var(--font-utility)',
          fontSize:      '0.6875rem',
          fontWeight:    500,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color:         'var(--noea-verdigris)',
          marginTop:     '1rem',
          transition:    'opacity 400ms ease',
        }}>
          {phases[activeIndex]?.name ?? ''}
        </p>
      </div>

      {/* ── Right: scrollable phase list ─────────────────────────────────────── */}
      <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {phases.map((phase, i) => (
          <li
            key={phase.name}
            ref={el => { phaseRefs.current[i] = el }}
            style={{
              paddingBottom: i < phases.length - 1 ? '3.5rem' : 0,
              marginBottom:  i < phases.length - 1 ? '3.5rem' : 0,
              borderBottom:  i < phases.length - 1
                ? '1px solid var(--noea-bone-border)'
                : 'none',
              opacity:    activeIndex === i ? 1 : 0.45,
              transition: 'opacity 400ms ease',
            }}
          >
            {/* Step number */}
            <span
              className="font-utility"
              style={{
                display:      'block',
                fontSize:     '0.6875rem',
                fontWeight:   500,
                color:        'var(--noea-verdigris)',
                letterSpacing:'0.06em',
                marginBottom: '0.5rem',
              }}
            >
              {String(i + 1).padStart(2, '0')}
            </span>

            {/* Phase name */}
            <h3 style={{
              fontFamily:   'var(--font-body)',
              fontSize:     '1rem',
              fontWeight:   600,
              color:        'var(--noea-bone-text)',
              marginBottom: '0.5rem',
              letterSpacing:'-0.01em',
            }}>
              {phase.name}
            </h3>

            {/* Phase description */}
            <p style={{
              fontFamily: 'var(--font-body)',
              fontSize:   '0.9375rem',
              lineHeight: 1.65,
              color:      'var(--noea-bone-muted)',
            }}>
              {phase.body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}
