'use client'

// features/signature/SignaturePanel.tsx
// Displays the creator's full Signature — all observations, strength meter,
// and a per-project "Save to Signature" action.
//
// Used in two contexts:
//   1. /profile page — shows the complete Signature at rest
//   2. /project/[id]/stage — shows the current project's delta + save CTA

import { useState }                   from 'react'
import { Sparkles, Save, RefreshCw }  from 'lucide-react'
import { ObservationCard }            from './ObservationCard'
import type { SignatureObservation, SignatureContext } from '@/types/signature.types'
import type { ApiResponse, ApiError } from '@/types/api.types'

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────

interface SignaturePanelProps {
  observations:      SignatureObservation[]
  signatureStrength: number               // 0.0 – 1.0
  projectId?:        string               // If provided, shows save CTA
  onSaved?:          (context: SignatureContext) => void
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function SignaturePanel({
  observations: initialObs,
  signatureStrength: initialStrength,
  projectId,
  onSaved,
}: SignaturePanelProps) {
  const [observations, setObservations] = useState(initialObs)
  const [strength,     setStrength]     = useState(initialStrength)
  const [isSaving,     setIsSaving]     = useState(false)
  const [saved,        setSaved]        = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const grouped = groupByCategory(observations)

  async function handleSave() {
    if (!projectId || isSaving || saved) return
    setIsSaving(true)
    setErrorMessage(null)

    try {
      const resp = await fetch('/api/signature', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ projectId }),
      })

      const data = await resp.json() as
        | ApiResponse<{ saved: number; context: SignatureContext | null }>
        | ApiError

      if (!data.success) {
        setErrorMessage((data as ApiError).error.message)
        return
      }

      const result = (data as ApiResponse<{ saved: number; context: SignatureContext | null }>).data
      setSaved(true)

      if (result.context) {
        setStrength(result.context.signatureStrength)
        const refreshed: SignatureObservation[] = result.context.observations.map((o, i) => ({
          id:            `ctx-${i}`,
          userId:        '',
          category:      o.category,
          observation:   o.observation,
          weight:        o.confidence,
          evidenceCount: 1,
          confidence:    o.confidence,
          lastSeen:      new Date().toISOString(),
          projectId:     projectId ?? '',
          source:        'selection' as const,
        }))
        setObservations(refreshed)
        onSaved?.(result.context)
      }
    } catch {
      setErrorMessage('Network error. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const pct = Math.round(strength * 100)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Strength meter ─────────────────────────────────────────────────── */}
      <div style={{
        background:   'var(--noea-ink-surface)',
        border:       '1px solid rgba(243,238,228,0.08)',
        borderRadius: '12px',
        padding:      '20px',
        display:      'flex',
        flexDirection:'column',
        gap:          '12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} style={{ color: 'var(--noea-plum)' }} />
            <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: '15px', color: 'var(--noea-ink-text)' }}>
              Your Signature
            </span>
          </div>
          <span style={{ fontFamily: 'var(--font-utility)', fontSize: '13px', color: 'var(--noea-plum)' }}>
            {pct}% strength
          </span>
        </div>

        {/* Animated Plum/Verdigris progress bar */}
        <div style={{
          height:       '8px',
          width:        '100%',
          borderRadius: '4px',
          background:   'rgba(243,238,228,0.08)',
          overflow:     'hidden',
        }}>
          <div
            className="noea-strength-bar"
            style={{
              height:     '100%',
              width:      `${pct}%`,
              borderRadius:'4px',
              background: `linear-gradient(90deg, var(--noea-verdigris), var(--noea-plum))`,
              // CSS animation driven by custom property
              ['--noea-strength-target' as string]: `${pct}%`,
            }}
          />
        </div>

        <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--noea-ink-muted)' }}>
          {observations.length} observation{observations.length !== 1 ? 's' : ''} across{' '}
          {new Set(observations.map(o => o.projectId)).size} project{
            new Set(observations.map(o => o.projectId)).size !== 1 ? 's' : ''
          }
        </p>
      </div>

      {/* ── Save CTA (only when viewing from a project) ─────────────────── */}
      {projectId && (
        <div style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          gap:            '16px',
          background:     'rgba(107,53,82,0.08)',
          border:         '1px solid rgba(107,53,82,0.18)',
          borderRadius:   '12px',
          padding:        '16px',
        }}>
          <div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 500, color: 'var(--noea-ink-text)', marginBottom: '4px' }}>
              Save creative signals to your Signature
            </p>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--noea-ink-muted)' }}>
              Your likes, selections and directions will update your artistic profile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSaving || saved}
            style={{
              display:         'inline-flex',
              alignItems:      'center',
              gap:             '6px',
              padding:         '10px 18px',
              background:      saved ? 'var(--noea-verdigris)' : 'var(--noea-plum)',
              color:           '#FFFFFF',
              fontFamily:      'var(--font-body)',
              fontSize:        '14px',
              fontWeight:      500,
              borderRadius:    '8px',
              border:          'none',
              cursor:          isSaving || saved ? 'default' : 'pointer',
              opacity:         isSaving ? 0.7 : 1,
              whiteSpace:      'nowrap',
              flexShrink:      0,
              transition:      'background 200ms ease',
            }}
          >
            {isSaving ? (
              <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</>
            ) : saved ? (
              <><Sparkles size={14} /> Saved ✓</>
            ) : (
              <><Save size={14} /> Save to Signature</>
            )}
          </button>
        </div>
      )}

      {/* ── Error ───────────────────────────────────────────────────────── */}
      {errorMessage && (
        <div style={{
          background:   'rgba(220,38,38,0.08)',
          border:       '1px solid rgba(220,38,38,0.20)',
          borderRadius: '8px',
          padding:      '12px 16px',
          fontFamily:   'var(--font-body)',
          fontSize:     '13px',
          color:        '#f87171',
        }}>
          {errorMessage}
        </div>
      )}

      {/* ── Empty state ─────────────────────────────────────────────────── */}
      {observations.length === 0 && (
        <div style={{
          background:   'var(--noea-ink-surface)',
          border:       '1px solid rgba(243,238,228,0.08)',
          borderRadius: '12px',
          padding:      '3rem 2rem',
          textAlign:    'center',
          display:      'flex',
          flexDirection:'column',
          alignItems:   'center',
          gap:          '12px',
        }}>
          <Sparkles size={32} style={{ color: 'rgba(243,238,228,0.15)' }} />
          <p style={{ fontFamily: 'var(--font-body)', fontWeight: 500, color: 'rgba(243,238,228,0.40)' }}>
            No Signature yet
          </p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', maxWidth: '36ch' }}>
            Complete a project and save your creative signals to start building your Signature.
          </p>
        </div>
      )}

      {/* ── Observations by category ─────────────────────────────────── */}
      {Object.entries(grouped).map(([category, obs]) => (
        <div key={category} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '10px',
            fontWeight:    500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color:         'rgba(243,238,228,0.40)',
            margin:        0,
          }}>
            {category}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {obs.map(o => (
              <ObservationCard key={o.id} observation={o} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function groupByCategory(
  observations: SignatureObservation[]
): Record<string, SignatureObservation[]> {
  const order = ['style', 'mood', 'composition', 'palette', 'theme', 'constraint']
  const result: Record<string, SignatureObservation[]> = {}

  for (const cat of order) {
    const group = observations.filter(o => o.category === cat)
    if (group.length > 0) {
      result[cat.charAt(0).toUpperCase() + cat.slice(1)] = group
    }
  }
  return result
}
