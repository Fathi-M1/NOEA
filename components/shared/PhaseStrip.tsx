'use client'

// components/shared/PhaseStrip.tsx
// Fix 10: Consistent 5-phase circular progress indicator.
// 5 small circular checkboxes, top-right of content area:
//   - Completed phases: filled Verdigris circle with a white check mark
//   - Current phase: outlined Verdigris circle (hollow)
//   - Upcoming phases: faded Bone circle

import React from 'react'

const PHASES = ['Sense', 'Sample', 'Shape', 'Stage', 'Signature'] as const
type PhaseName = (typeof PHASES)[number]

interface PhaseStripProps {
  currentPhase: PhaseName
}

function phaseIndex(name: PhaseName): number {
  return PHASES.indexOf(name)
}

export function PhaseStrip({ currentPhase }: PhaseStripProps) {
  const current = phaseIndex(currentPhase)

  return (
    <div
      style={{
        display:    'flex',
        alignItems: 'center',
        gap:        '6px',
        flexShrink: 0,
      }}
      aria-label={`Phase ${current + 1} of ${PHASES.length}: ${currentPhase}`}
    >
      {PHASES.map((phase, i) => {
        const isCompleted = i < current
        const isActive    = i === current
        // upcoming = i > current

        return (
          <div
            key={phase}
            title={phase}
            style={{
              position:       'relative',
              width:          '20px',
              height:         '20px',
              borderRadius:   '50%',
              flexShrink:     0,
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              // Completed: Verdigris solid fill
              // Active: transparent fill, Verdigris border
              // Upcoming: Bone 15% fill, Bone 20% border
              background: isCompleted
                ? 'var(--noea-verdigris)'
                : isActive
                  ? 'transparent'
                  : 'rgba(237,231,218,0.06)',
              border: isCompleted
                ? '2px solid var(--noea-verdigris)'
                : isActive
                  ? '2px solid var(--noea-verdigris)'
                  : '2px solid rgba(237,231,218,0.18)',
              transition: 'background 300ms ease, border-color 300ms ease',
            }}
          >
            {/* Checkmark for completed phases */}
            {isCompleted && (
              <svg
                width="10"
                height="8"
                viewBox="0 0 10 8"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M1 4L3.5 6.5L9 1"
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            {/* Active phase: inner Verdigris dot */}
            {isActive && (
              <div style={{
                width:        '6px',
                height:       '6px',
                borderRadius: '50%',
                background:   'var(--noea-verdigris)',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}
