'use client'

// features/settings/SettingsForm.tsx
// Account settings form — update display name.

import { useState }     from 'react'
import { Button }       from '@/components/ui/button'
import { Input }        from '@/components/ui/input'
import type { ApiError } from '@/types/api.types'

interface SettingsFormProps {
  userId:      string
  email:       string
  displayName: string
}

export function SettingsForm({ userId: _userId, email, displayName: initialName }: SettingsFormProps) {
  const [displayName, setDisplayName] = useState(initialName)
  const [isSaving,    setIsSaving]    = useState(false)
  const [saved,       setSaved]       = useState(false)
  const [error,       setError]       = useState<string | null>(null)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setIsSaving(true)
    setError(null)
    setSaved(false)

    try {
      const resp = await fetch('/api/user/profile', {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ displayName: displayName.trim() }),
      })

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({})) as { error?: { message?: string } }
        throw new Error(data?.error?.message ?? 'Failed to update profile')
      }

      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={(e) => { void handleSave(e) }} className="space-y-5">
      {/* Email (read-only) */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="settings-email">
          Email
        </label>
        <Input
          id="settings-email"
          type="email"
          value={email}
          disabled
          className="opacity-60 cursor-not-allowed"
        />
        <p className="text-xs text-muted-foreground">Email cannot be changed here.</p>
      </div>

      {/* Display name */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="settings-name">
          Display Name
        </label>
        <Input
          id="settings-name"
          type="text"
          value={displayName}
          onChange={e => { setDisplayName(e.target.value); setSaved(false) }}
          placeholder="Your name"
          maxLength={100}
        />
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Success */}
      {saved && (
        <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-3 text-sm text-green-600">
          Profile updated successfully.
        </div>
      )}

      <Button type="submit" disabled={isSaving} className="w-full">
        {isSaving ? 'Saving…' : 'Save Changes'}
      </Button>
    </form>
  )
}
