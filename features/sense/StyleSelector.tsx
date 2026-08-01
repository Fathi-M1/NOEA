'use client'

// features/sense/StyleSelector.tsx
// Chip-based visual style selector — NOEA token styled.
// Label-only pills, no emojis.
// Unselected: Ink surface bg, Bone 15% border
// Selected: Verdigris bg + white text

const STYLES = [
  { value: 'Photorealistic', label: 'Photo' },
  { value: 'Cinematic',      label: 'Cinematic' },
  { value: 'Watercolor',     label: 'Watercolor' },
  { value: 'Illustration',   label: 'Illustration' },
  { value: 'Abstract',       label: 'Abstract' },
  { value: 'Minimalist',     label: 'Minimalist' },
  { value: 'Surrealist',     label: 'Surrealist' },
  { value: 'Oil Painting',   label: 'Oil Paint' },
  { value: 'Digital Art',    label: 'Digital Art' },
  { value: 'Sketch',         label: 'Sketch' },
]

interface StyleSelectorProps {
  value:    string
  onChange: (style: string) => void
}

export function StyleSelector({ value, onChange }: StyleSelectorProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {STYLES.map((style) => {
        const selected = value === style.value
        return (
          <button
            key={style.value}
            type="button"
            onClick={() => onChange(selected ? '' : style.value)}
            data-selected={selected}
            className="noea-chip"
            aria-pressed={selected}
          >
            {style.label}
          </button>
        )
      })}
    </div>
  )
}
