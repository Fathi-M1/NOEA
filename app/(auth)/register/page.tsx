'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signup } from '@/app/actions/auth'

export default function RegisterPage() {
  const [error,   setError]   = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    const formData = new FormData(event.currentTarget)
    const result   = await signup(formData)
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Heading */}
      <div style={{ marginBottom: '4px' }}>
        <h1 style={{
          fontFamily: 'var(--font-body)',
          fontSize:   '18px',
          fontWeight: 600,
          color:      'var(--noea-ink-text)',
          margin:     '0 0 6px',
        }}>
          Create your account
        </h1>
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize:   '13px',
          color:      'var(--noea-ink-muted)',
          margin:     0,
        }}>
          Start building your creative Signature
        </p>
      </div>

      {/* Fields */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <label
            htmlFor="email"
            style={{
              display:       'block',
              fontFamily:    'var(--font-utility)',
              fontSize:      '11px',
              fontWeight:    500,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color:         'rgba(237,231,218,0.60)',
              marginBottom:  '7px',
            }}
          >
            Email
          </label>
          <input
            id="email" name="email" type="email"
            placeholder="you@example.com"
            required autoComplete="email"
            className="noea-input"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            style={{
              display:       'block',
              fontFamily:    'var(--font-utility)',
              fontSize:      '11px',
              fontWeight:    500,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color:         'rgba(237,231,218,0.60)',
              marginBottom:  '7px',
            }}
          >
            Password
          </label>
          <input
            id="password" name="password" type="password"
            placeholder="At least 6 characters"
            required autoComplete="new-password" minLength={6}
            className="noea-input"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          borderRadius: '8px',
          background:   'rgba(180,40,40,0.10)',
          border:       '1px solid rgba(180,40,40,0.25)',
          padding:      '10px 14px',
          fontFamily:   'var(--font-body)',
          fontSize:     '13px',
          color:        '#E57373',
        }}>
          {error}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={loading}
        style={{
          width:         '100%',
          height:        '44px',
          background:    loading ? 'var(--noea-verdigris-hover)' : 'var(--noea-verdigris)',
          color:         '#FFFFFF',
          fontFamily:    'var(--font-body)',
          fontSize:      '14px',
          fontWeight:    500,
          border:        'none',
          borderRadius:  '8px',
          cursor:        loading ? 'not-allowed' : 'pointer',
          opacity:       loading ? 0.7 : 1,
          transition:    'background 150ms ease, opacity 150ms ease',
          letterSpacing: '0.01em',
        }}
      >
        {loading ? 'Creating account…' : 'Create account'}
      </button>

      {/* Switch */}
      <p style={{
        textAlign:  'center',
        fontFamily: 'var(--font-body)',
        fontSize:   '13px',
        color:      'var(--noea-ink-muted)',
        margin:     0,
      }}>
        Already have an account?{' '}
        <Link
          href="/login"
          style={{
            color:          'var(--noea-ink-text)',
            fontWeight:     500,
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          }}
        >
          Sign in
        </Link>
      </p>
    </form>
  )
}
