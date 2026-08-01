'use client'

// features/projects/ProjectRenameInput.tsx
// Inline editable project title.
//
// Behaviour:
//   • Click the title to enter edit mode — shows a borderless text input
//   • Press Enter or blur → PATCH /api/projects/[id] with { title }
//   • Press Escape → cancel without saving
//   • Shows a faint "✎" pencil icon on hover
//   • While saving: dims to 60% opacity
//   • On error: restores previous title and shows a brief error indicator

import { useState, useRef, useEffect, useCallback } from 'react'
import { Pencil, Check, X } from 'lucide-react'

interface ProjectRenameInputProps {
  projectId: string
  title:     string
  className?: string
}

export function ProjectRenameInput({
  projectId,
  title:     initialTitle,
  className = '',
}: ProjectRenameInputProps) {
  const [isEditing, setIsEditing]   = useState(false)
  const [value,     setValue]       = useState(initialTitle)
  const [saving,    setSaving]      = useState(false)
  const [error,     setError]       = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing) {
      inputRef.current?.select()
    }
  }, [isEditing])

  // ── Save ──────────────────────────────────────────────────────────────────
  const save = useCallback(async () => {
    const trimmed = value.trim()
    if (!trimmed || trimmed === initialTitle) {
      setValue(initialTitle)
      setIsEditing(false)
      return
    }

    setSaving(true)
    setError(false)

    try {
      const resp = await fetch(`/api/projects/${projectId}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ title: trimmed }),
      })

      if (!resp.ok) {
        setValue(initialTitle)
        setError(true)
        // Clear error after 2s
        setTimeout(() => setError(false), 2000)
      }
    } catch {
      setValue(initialTitle)
      setError(true)
      setTimeout(() => setError(false), 2000)
    } finally {
      setSaving(false)
      setIsEditing(false)
    }
  }, [value, initialTitle, projectId])

  // ── Cancel ─────────────────────────────────────────────────────────────────
  const cancel = useCallback(() => {
    setValue(initialTitle)
    setIsEditing(false)
    setError(false)
  }, [initialTitle])

  // ── Keyboard handler ───────────────────────────────────────────────────────
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter')  { e.preventDefault(); void save() }
    if (e.key === 'Escape') { e.preventDefault(); cancel() }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  if (isEditing) {
    return (
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={e => setValue(e.target.value)}
          onBlur={() => void save()}
          onKeyDown={handleKeyDown}
          maxLength={100}
          disabled={saving}
          className={[
            'text-2xl font-bold tracking-tight bg-transparent border-b-2',
            'border-foreground/30 focus:border-foreground outline-none',
            'transition-all min-w-0 flex-1',
            saving ? 'opacity-60' : '',
            error   ? 'border-destructive text-destructive' : '',
            className,
          ].join(' ')}
          aria-label="Rename project"
        />
        {/* Confirm / cancel micro-buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onMouseDown={e => { e.preventDefault(); void save() }}
            className="flex items-center justify-center h-6 w-6 rounded text-foreground/50 hover:text-foreground hover:bg-foreground/8 transition-colors"
            aria-label="Confirm rename"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={e => { e.preventDefault(); cancel() }}
            className="flex items-center justify-center h-6 w-6 rounded text-foreground/50 hover:text-foreground hover:bg-foreground/8 transition-colors"
            aria-label="Cancel rename"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => { setValue(initialTitle); setIsEditing(true) }}
      className={[
        'group flex items-center gap-2 text-left',
        'outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 rounded-sm',
        error ? 'text-destructive' : '',
      ].join(' ')}
      title="Click to rename"
      aria-label={`Project title: ${initialTitle}. Click to rename.`}
    >
      <span className={[
        'text-2xl font-bold tracking-tight',
        className,
      ].join(' ')}>
        {value}
      </span>
      <Pencil className="h-3.5 w-3.5 text-foreground/25 group-hover:text-foreground/50 transition-colors shrink-0 mt-1" />
    </button>
  )
}
