'use client'

// features/sample/GenerationProgress.tsx
// Animated loading state shown while the 4 images are being generated.
// Styled with NOEA design tokens: Ink surface tiles, Verdigris ping indicators.

import { useEffect, useState } from 'react'

const SLOT_LABELS = ['Variation A', 'Variation B', 'Variation C', 'Variation D']

interface GenerationProgressProps {
  count?: number
}

export function GenerationProgress({ count = 4 }: GenerationProgressProps) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setElapsed(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const elapsedLabel = elapsed < 60
    ? `${elapsed}s`
    : `${Math.floor(elapsed / 60)}m ${elapsed % 60}s`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} data-entrance="true">

      {/* Header */}
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: '16px', color: 'var(--noea-ink-text)', marginBottom: '4px' }}>
          Generating your candidates…
        </p>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
          FLUX.1 Kontext Pro is rendering {count} unique variations
        </p>
      </div>

      {/* Shimmer tile grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            style={{
              position:     'relative',
              aspectRatio:  '1 / 1',
              overflow:     'hidden',
              borderRadius: '10px',
              background:   'var(--noea-ink-surface)',
              border:       '1px solid rgba(243,238,228,0.06)',
            }}
          >
            {/* Shimmer sweep */}
            <div
              className="skeleton-shimmer"
              style={{
                position:       'absolute',
                inset:          0,
                animationDelay: `${i * 180}ms`,
                // Override skeleton-shimmer colors to Ink tones
                background:     `linear-gradient(
                  90deg,
                  rgba(31,33,43,0) 0%,
                  rgba(44,46,58,0.5) 50%,
                  rgba(31,33,43,0) 100%
                )`,
                backgroundSize: '200% 100%',
              }}
            />

            {/* Slot label */}
            <div style={{
              position:   'absolute',
              bottom:     0, left: 0, right: 0,
              padding:    '8px 12px',
              background: 'linear-gradient(to top, rgba(20,21,28,0.6) 0%, transparent 100%)',
            }}>
              <p style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(237,231,218,0.35)' }}>
                {SLOT_LABELS[i] ?? `Variation ${i + 1}`}
              </p>
            </div>

            {/* Verdigris ping indicator */}
            <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
              <span style={{ position: 'relative', display: 'flex', width: '8px', height: '8px' }}>
                <span style={{
                  position:        'absolute',
                  inset:           0,
                  borderRadius:    '50%',
                  background:      'var(--noea-verdigris)',
                  opacity:         0.6,
                  animation:       'ping 1.4s cubic-bezier(0,0,0.2,1) infinite',
                  animationDelay:  `${i * 280}ms`,
                }} />
                <span style={{
                  position:     'relative',
                  display:      'inline-flex',
                  width:        '8px',
                  height:       '8px',
                  borderRadius: '50%',
                  background:   'rgba(79,122,108,0.50)',
                }} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'var(--noea-ink-muted)', fontVariantNumeric: 'tabular-nums' }}>
          {elapsed > 0 ? elapsedLabel : '—'}
        </span>
        <span style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'rgba(237,231,218,0.30)', animation: 'pulse 2s ease-in-out infinite' }}>
          Typically 15–30 seconds
        </span>
      </div>
    </div>
  )
}
