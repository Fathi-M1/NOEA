'use client'

// features/shape/SteeringControls.tsx
// The steering parameter panel for the Shape phase.
// Styled with NOEA design tokens — noea-select, noea-slider.

import type { SteeringParams } from '@/interfaces/IImageGenerator'

const STYLE_OPTIONS = [
  '', 'Photorealistic', 'Cinematic', 'Watercolor', 'Oil Painting',
  'Illustration', 'Sketch', 'Abstract', 'Minimalist', 'Surrealist', 'Anime',
]

const COMPOSITION_OPTIONS = [
  '', 'Rule of thirds', 'Centered symmetry', 'Diagonal leading lines',
  'Wide establishing shot', 'Close-up portrait', "Bird's eye view",
  "Worm's eye view", 'Golden ratio',
]

const LIGHTING_OPTIONS = [
  '', 'Natural daylight', 'Golden hour', 'Blue hour', 'Dramatic side-light',
  'Soft diffused', 'Hard contrast', 'Neon glow', 'Candlelight', 'Moonlight',
]

const PALETTE_OPTIONS = [
  '', 'Warm golden tones', 'Cool blues & greens', 'Earth tones',
  'High contrast B&W', 'Pastel spectrum', 'Vivid saturated', 'Desaturated muted',
  'Monochromatic', 'Complementary',
]

interface SteeringControlsProps {
  value:     SteeringParams
  onChange:  (updated: SteeringParams) => void
  disabled?: boolean
}

export function SteeringControls({ value, onChange, disabled = false }: SteeringControlsProps) {
  function update<K extends keyof SteeringParams>(key: K, val: SteeringParams[K]) {
    onChange({ ...value, [key]: val })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Group 1: Treatment ────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <GroupLabel>Treatment</GroupLabel>

        <SelectControl
          label="Style"
          options={STYLE_OPTIONS}
          value={value.style ?? ''}
          onChange={v => update('style', v || undefined)}
          disabled={disabled}
        />

        <SelectControl
          label="Composition"
          options={COMPOSITION_OPTIONS}
          value={value.composition ?? ''}
          onChange={v => update('composition', v || undefined)}
          disabled={disabled}
        />
      </div>

      <GroupDivider />

      {/* ── Group 2: Atmosphere ───────────────────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <GroupLabel>Atmosphere</GroupLabel>

        <SelectControl
          label="Lighting"
          options={LIGHTING_OPTIONS}
          value={value.lighting ?? ''}
          onChange={v => update('lighting', v || undefined)}
          disabled={disabled}
        />

        <SelectControl
          label="Color Palette"
          options={PALETTE_OPTIONS}
          value={value.colorPalette ?? ''}
          onChange={v => update('colorPalette', v || undefined)}
          disabled={disabled}
        />
      </div>

      <GroupDivider />

      {/* ── Group 3: Parameters ───────────────────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <GroupLabel>Parameters</GroupLabel>

        <SliderControl
          label="Creativity"
          hint="Low → closer to prompt · High → more experimental"
          value={value.creativityLevel ?? 50}
          onChange={v => update('creativityLevel', v)}
          disabled={disabled}
        />

        <SliderControl
          label="Detail"
          hint="Low → painterly, loose · High → sharp, intricate"
          value={value.detail ?? 70}
          onChange={v => update('detail', v)}
          disabled={disabled}
        />
      </div>
    </div>
  )
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontFamily:    'var(--font-utility)',
      fontSize:      '10px',
      fontWeight:    500,
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      color:         'rgba(237,231,218,0.35)',
      margin:        0,
    }}>
      {children}
    </p>
  )
}

function GroupDivider() {
  return <div style={{ height: '1px', background: 'rgba(243,238,228,0.06)' }} />
}

interface SelectControlProps {
  label:    string
  options:  string[]
  value:    string
  onChange: (v: string) => void
  disabled: boolean
}

function SelectControl({ label, options, value, onChange, disabled }: SelectControlProps) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', alignItems: 'center', gap: '12px' }}>
      <label style={{
        fontFamily:   'var(--font-utility)',
        fontSize:     '11px',
        fontWeight:   500,
        letterSpacing:'0.04em',
        textTransform:'uppercase',
        color:        'rgba(237,231,218,0.55)',
        overflow:     'hidden',
        textOverflow: 'ellipsis',
        whiteSpace:   'nowrap',
      }}>
        {label}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        className="noea-select"
      >
        {options.map(opt => (
          <option key={opt} value={opt}>
            {opt || '— unchanged —'}
          </option>
        ))}
      </select>
    </div>
  )
}

interface SliderControlProps {
  label:    string
  hint:     string
  value:    number
  onChange: (v: number) => void
  disabled: boolean
}

function SliderControl({ label, hint, value, onChange, disabled }: SliderControlProps) {
  const fillPct = `${value}%`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label style={{
          fontFamily:   'var(--font-utility)',
          fontSize:     '11px',
          fontWeight:   500,
          letterSpacing:'0.04em',
          textTransform:'uppercase',
          color:        'rgba(237,231,218,0.55)',
        }}>
          {label}
        </label>
        <span style={{ fontFamily: 'var(--font-utility)', fontSize: '11px', color: 'var(--noea-verdigris)', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        disabled={disabled}
        className="noea-slider noea-slider-track-fill"
        style={{ ['--fill' as string]: fillPct } as React.CSSProperties}
      />

      <p style={{ fontFamily: 'var(--font-utility)', fontSize: '10px', color: 'rgba(237,231,218,0.30)', lineHeight: 1.5 }}>
        {hint}
      </p>
    </div>
  )
}
