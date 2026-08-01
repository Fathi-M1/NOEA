'use client'

// features/sense/MoodSelector.tsx
// Chip-based mood selector — NOEA token styled.
// No emojis. Label-only pills.
// Unselected: Ink surface bg, Bone 15% border
// Selected: Verdigris bg + Bone text

const MOODS = [
  'Cinematic', 'Dreamy', 'Bold', 'Melancholic', 'Energetic',
  'Serene', 'Dark', 'Playful', 'Mysterious', 'Romantic',
]

interface MoodSelectorProps {
  value:    string
  onChange: (mood: string) => void
}

export function MoodSelector({ value, onChange }: MoodSelectorProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {MOODS.map((mood) => {
        const selected = value === mood
        return (
          <button
            key={mood}
            type="button"
            onClick={() => onChange(selected ? '' : mood)}
            data-selected={selected}
            className="noea-chip"
            aria-pressed={selected}
          >
            {mood}
          </button>
        )
      })}
    </div>
  )
}
