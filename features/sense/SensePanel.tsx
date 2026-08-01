'use client'

// features/sense/SensePanel.tsx
// The full Sense phase form — collects creator intent and calls /api/sense.
// On success, shows CreativeBriefPreview in-place.
// Styled with NOEA design tokens.

import { useState }              from 'react'
import { MoodSelector }          from './MoodSelector'
import { StyleSelector }         from './StyleSelector'
import { ReferenceUploader }     from './ReferenceUploader'
import { CreativeBriefPreview }  from './CreativeBriefPreview'
import type { CreativeBrief }    from '@/types/creative-brief.types'
import type { SenseRequest, SenseResponse } from '@/app/api/sense/route'

interface SensePanelProps {
  /** Null means new project; otherwise continues an existing one. */
  projectId?: string | null
}

type Phase = 'input' | 'loading' | 'preview' | 'error'

export function SensePanel({ projectId: initialProjectId = null }: SensePanelProps) {
  // ── Form state ─────────────────────────────────────────────────────────────
  const [projectName,   setProjectName]   = useState('')
  const [prompt,        setPrompt]        = useState('')
  const [mood,          setMood]          = useState('')
  const [style,         setStyle]         = useState('')
  const [theme,         setTheme]         = useState('')
  const [referenceUrls, setReferenceUrls] = useState<string[]>([])
  const [sigInfluence,  setSigInfluence]  = useState(50)

  // ── UI state ───────────────────────────────────────────────────────────────
  const [phase,        setPhase]       = useState<Phase>('input')
  const [brief,        setBrief]       = useState<CreativeBrief | null>(null)
  const [projectId,    setProjectId]   = useState<string | null>(initialProjectId)
  const [briefId,      setBriefId]     = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // ── Submit ─────────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!prompt.trim()) return

    setPhase('loading')
    setErrorMessage(null)

    try {
      const body: SenseRequest = {
        prompt:              prompt.trim(),
        mood,
        style,
        theme,
        referenceImageUrls:  referenceUrls,
        projectId:           projectId ?? undefined,
        projectName:         projectName.trim() || undefined,
        signatureInfluence:  sigInfluence,
      }

      const resp = await fetch('/api/sense', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      })

      const data = await resp.json() as
        | { success: true;  data: SenseResponse }
        | { success: false; error: { code: string; message: string } }

      if (!data.success) {
        setErrorMessage(data.error.message)
        setPhase('error')
        return
      }

      setBrief(data.data.brief)
      setProjectId(data.data.projectId)
      setBriefId(data.data.briefId)
      setPhase('preview')

    } catch {
      setErrorMessage('Network error. Please check your connection and try again.')
      setPhase('error')
    }
  }

  function handleRevise() {
    setPhase('input')
    setBrief(null)
  }

  // ── Loading state ──────────────────────────────────────────────────────────
  if (phase === 'loading') {
    return (
      <div
        style={{
          display:        'flex',
          flexDirection:  'column',
          alignItems:     'center',
          justifyContent: 'center',
          gap:            '24px',
          padding:        '6rem 2rem',
          textAlign:      'center',
        }}
        data-entrance="true"
      >
        {/* Rotating circle mark spinner (rotating placement per logo rule) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-circle.png"
          alt=""
          aria-hidden="true"
          className="noea-logo-spin"
          style={{ width: '48px', height: '48px', objectFit: 'contain', opacity: 0.85 }}
        />
        <div>
          <p style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: '15px', color: 'var(--noea-ink-text)', marginBottom: '6px' }}>
            NOEA is thinking…
          </p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
            IBM Granite is interpreting your creative intent.
          </p>
        </div>
        {/* Staggered dots */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[0, 1, 2].map(i => (
            <span
              key={i}
              style={{
                width:         '6px',
                height:        '6px',
                borderRadius:  '50%',
                background:    'var(--noea-verdigris)',
                display:       'inline-block',
                opacity:       0.4,
                animation:     'pulse 1.2s ease-in-out infinite',
                animationDelay:`${i * 200}ms`,
              }}
            />
          ))}
        </div>
      </div>
    )
  }

  // ── Brief preview ──────────────────────────────────────────────────────────
  if (phase === 'preview' && brief && projectId && briefId) {
    return (
      <CreativeBriefPreview
        brief={brief}
        projectId={projectId}
        onRevise={handleRevise}
      />
    )
  }

  // ── Input form ─────────────────────────────────────────────────────────────
  return (
    <form onSubmit={(e) => { void handleSubmit(e) }} style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* ── Section: Project name ────────────────────────────────────────────── */}
      <FormSection
        step="00"
        title="Project name"
        hint="Give your project a memorable name. Leave blank to auto-generate from your prompt."
        optional
      >
        <input
          id="sense-project-name"
          name="projectName"
          type="text"
          placeholder="e.g. Stormlight Series, Brand Identity 2025…"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          maxLength={100}
          className="noea-input"
        />
      </FormSection>

      <SectionDivider />

      {/* ── Section: Core intent ─────────────────────────────────────────────── */}
      <FormSection
        step="01"
        title="Describe what you want to create"
        hint="Be specific — include mood, subject, setting, and any visual references you have in mind."
        required
      >
        <textarea
          id="sense-prompt"
          name="prompt"
          placeholder="A lone lighthouse on a stormy cliff at dusk, waves crashing below…"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="noea-input"
          style={{ minHeight: '128px' }}
          required
          maxLength={2000}
        />
        <p style={{
          textAlign:  'right',
          fontFamily: 'var(--font-utility)',
          fontSize:   '11px',
          color:      'rgba(237,231,218,0.35)',
          marginTop:  '4px',
        }}>
          {prompt.length} / 2000
        </p>
      </FormSection>

      <SectionDivider />

      {/* ── Section: Theme ───────────────────────────────────────────────────── */}
      <FormSection
        step="02"
        title="Theme"
        hint="The underlying concept or emotional thread running through your work."
        optional
      >
        <input
          id="sense-theme"
          name="theme"
          type="text"
          placeholder="e.g. solitude, resilience, wonder, impermanence…"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          maxLength={200}
          className="noea-input"
        />
      </FormSection>

      <SectionDivider />

      {/* ── Section: Mood ────────────────────────────────────────────────────── */}
      <FormSection
        step="03"
        title="Mood"
        hint="How do you want the viewer to feel?"
        optional
      >
        <MoodSelector value={mood} onChange={setMood} />
      </FormSection>

      <SectionDivider />

      {/* ── Section: Style ───────────────────────────────────────────────────── */}
      <FormSection
        step="04"
        title="Visual Style"
        hint="The aesthetic or artistic treatment you're aiming for."
        optional
      >
        <StyleSelector value={style} onChange={setStyle} />
      </FormSection>

      <SectionDivider />

      {/* ── Section: Reference images ─────────────────────────────────────────── */}
      <FormSection
        step="05"
        title="Reference Images"
        hint="Upload up to 3 images that capture the visual direction you have in mind."
        optional
      >
        <ReferenceUploader
          urls={referenceUrls}
          onUpload={setReferenceUrls}
          projectId={projectId}
        />
      </FormSection>

      <SectionDivider />

      {/* ── Section: Signature Influence ──────────────────────────────────────── */}
      <FormSection
        step="06"
        title="Signature Influence"
        hint="How strongly should your creative identity shape this project? Applies once your Signature has data."
        optional
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(237,231,218,0.65)' }}>
              {sigInfluence <= 20  ? 'Minimal — start fresh'
               : sigInfluence <= 40 ? 'Light — subtle influence'
               : sigInfluence <= 60 ? 'Balanced'
               : sigInfluence <= 80 ? 'Strong — favour my style'
               : 'Maximum — dominant Signature'}
            </span>
            <span style={{ fontFamily: 'var(--font-utility)', fontSize: '12px', color: 'var(--noea-verdigris)', fontVariantNumeric: 'tabular-nums' }}>
              {sigInfluence}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={sigInfluence}
            onChange={e => setSigInfluence(Number(e.target.value))}
            className="noea-slider noea-slider-track-fill"
            style={{ ['--fill' as string]: `${sigInfluence}%` }}
            aria-label="Signature influence level"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(237,231,218,0.25)' }}>Fresh start</span>
            <span style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(237,231,218,0.25)' }}>Full Signature</span>
          </div>
        </div>
      </FormSection>

      {/* ── Error ───────────────────────────────────────────────────────────── */}
      {phase === 'error' && errorMessage && (
        <div style={{
          marginTop:    '24px',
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

      {/* ── Submit ──────────────────────────────────────────────────────────── */}
      <div style={{ marginTop: '2.5rem', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          type="submit"
          disabled={!prompt.trim()}
          style={{
            display:        'inline-flex',
            alignItems:     'center',
            gap:            '6px',
            padding:        '13px 32px',
            background:     'var(--noea-verdigris)',
            color:          '#FFFFFF',
            fontFamily:     'var(--font-body)',
            fontSize:       '14px',
            fontWeight:     500,
            borderRadius:   '8px',
            border:         'none',
            cursor:         !prompt.trim() ? 'not-allowed' : 'pointer',
            opacity:        !prompt.trim() ? 0.45 : 1,
            transition:     'background 180ms ease, opacity 180ms ease',
          }}
          className="noea-btn-primary"
        >
          Generate Brief
        </button>
        <p style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'rgba(237,231,218,0.30)' }}>
          Powered by IBM Granite 3.3 8B Instruct
        </p>
      </div>
    </form>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function SectionDivider() {
  return (
    <div style={{
      margin:     '2rem 0',
      height:     '1px',
      background: 'rgba(243,238,228,0.06)',
    }} />
  )
}

interface FormSectionProps {
  step:      string
  title:     string
  hint?:     string
  required?: boolean
  optional?: boolean
  children:  React.ReactNode
}

function FormSection({ step, title, hint, required, optional, children }: FormSectionProps) {
  return (
    <div style={{
      display:             'grid',
      gridTemplateColumns: '1fr',
      gap:                 '16px',
    }}
    className="noea-form-section"
    >
      {/* Label column */}
      <div style={{ paddingTop: '2px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <p style={{
          fontFamily:    'var(--font-utility)',
          fontSize:      '10px',
          fontWeight:    500,
          letterSpacing: '0.10em',
          textTransform: 'uppercase',
          color:         'rgba(237,231,218,0.30)',
        }}>
          Step {step}
        </p>
        <p style={{
          fontFamily:  'var(--font-body)',
          fontSize:    '14px',
          fontWeight:  600,
          color:       'var(--noea-ink-text)',
          lineHeight:  1.35,
        }}>
          {title}
          {required && <span style={{ marginLeft: '4px', color: '#f87171' }}>*</span>}
          {optional && (
            <span style={{ marginLeft: '6px', fontSize: '12px', fontWeight: 400, color: 'var(--noea-ink-muted)' }}>
              (optional)
            </span>
          )}
        </p>
        {hint && (
          <p style={{
            fontFamily: 'var(--font-body)',
            fontSize:   '12px',
            lineHeight: 1.6,
            color:      'var(--noea-ink-muted)',
          }}>
            {hint}
          </p>
        )}
      </div>

      {/* Input column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {children}
      </div>
    </div>
  )
}
