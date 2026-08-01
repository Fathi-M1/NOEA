// app/(protected)/profile/page.tsx
// The creator's profile page — shows Signature observations, strength,
// taste summary, and basic account info.

import { redirect }         from 'next/navigation'
import { createClient }     from '@/lib/supabase/server'
import { getUser }          from '@/services/user.service'
import { SignatureService } from '@/services/signature.service'
import { getTasteSummary }  from '@/services/taste.service'
import { SignaturePanel }   from '@/features/signature/SignaturePanel'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect('/login')

  const [userProfile, observations] = await Promise.all([
    getUser(authUser.id).catch(() => null),
    new SignatureService().getObservations(authUser.id).catch(() => []),
  ])

  const signatureStrength =
    observations.length > 0
      ? observations.reduce((sum, o) => sum + o.confidence * o.weight, 0) /
        observations.reduce((sum, o) => sum + o.weight, 0)
      : 0

  // Feature 1 (Taste): lazy/cached — only calls Granite when stale or missing.
  // Falls back to a templated sentence on any error. Never blocks page load.
  const tasteResult = await getTasteSummary(authUser.id, observations)
    .catch(() => ({
      summary:      `A creator with ${observations.length} signature signals.`,
      fromCache:    false,
      fromFallback: true,
    }))

  const initials = (
    userProfile?.display_name ?? authUser.email ?? 'U'
  ).charAt(0).toUpperCase()

  return (
    <div style={{ padding: 'clamp(24px, 4vw, 48px)', minHeight: '100vh' }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: '2.5rem' }}>
        <p style={{
          fontFamily:    'var(--font-utility)',
          fontSize:      '11px',
          fontWeight:    500,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color:         'var(--noea-ink-muted)',
          marginBottom:  '0.5rem',
        }}>
          Profile
        </p>
        <h1 style={{
          fontFamily: 'var(--font-body)',
          fontSize:   '24px',
          fontWeight: 600,
          color:      'var(--noea-ink-text)',
          margin:     0,
        }}>
          Your creative identity
        </h1>
      </div>

      <div style={{
        display:             'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap:                 'clamp(1.5rem, 4vw, 3rem)',
        alignItems:          'start',
      }}>

        {/* ── Left: account card ─────────────────────────────────────────── */}
        <div style={{
          background:   'var(--noea-ink-surface)',
          border:       '1px solid rgba(243,238,228,0.08)',
          borderRadius: '12px',
          padding:      '20px',
          display:      'flex',
          flexDirection:'column',
          gap:          '16px',
        }}>
          <p style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '10px',
            fontWeight:    500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color:         'rgba(243,238,228,0.40)',
            margin:        0,
          }}>
            Account
          </p>

          {/* Avatar + name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width:           '44px',
              height:          '44px',
              borderRadius:    '50%',
              background:      'var(--noea-verdigris)',
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              fontFamily:      'var(--font-body)',
              fontSize:        '18px',
              fontWeight:      600,
              color:           '#FFFFFF',
              flexShrink:      0,
            }}>
              {initials}
            </div>
            <div>
              <p style={{ fontFamily: 'var(--font-body)', fontWeight: 500, color: 'var(--noea-ink-text)', margin: 0 }}>
                {userProfile?.display_name ?? 'Creator'}
              </p>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--noea-ink-muted)', margin: 0 }}>
                {authUser.email}
              </p>
            </div>
          </div>

          {/* Feature 1: Taste summary ─────────────────────────────────────── */}
          {observations.length > 0 && (
            <div style={{
              paddingTop:   '12px',
              borderTop:    '1px solid rgba(243,238,228,0.08)',
              display:      'flex',
              flexDirection:'column',
              gap:          '6px',
            }}>
              <p style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '10px',
                fontWeight:    500,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color:         'rgba(243,238,228,0.35)',
                margin:        0,
              }}>
                Your taste
              </p>
              {/* Key words rendered in Verdigris, rest in muted Bone */}
              <TasteSentence summary={tasteResult.summary} />
            </div>
          )}

          {/* Stats */}
          <div style={{
            paddingTop:  '12px',
            borderTop:   '1px solid rgba(243,238,228,0.08)',
            display:     'flex',
            flexDirection:'column',
            gap:         '10px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
                Observations
              </span>
              <span style={{ fontFamily: 'var(--font-utility)', fontSize: '13px', fontWeight: 500, color: 'var(--noea-ink-text)' }}>
                {observations.length}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)' }}>
                Signature strength
              </span>
              {/* Bug 3 fix: Bone text on Ink surface — full-opacity for high contrast */}
              <span style={{ fontFamily: 'var(--font-utility)', fontSize: '13px', fontWeight: 600, color: 'var(--noea-ink-text)' }}>
                {Math.round(signatureStrength * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* ── Right: Signature panel ──────────────────────────────────────── */}
        <div style={{ gridColumn: 'span 2' }}>
          <SignaturePanel
            observations={observations}
            signatureStrength={signatureStrength}
          />
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// TasteSentence — render key words in Verdigris
// Highlights words from a curated list of creative vocabulary in Verdigris.
// All other words render in Bone 80% (muted but readable).
// ─────────────────────────────────────────────────────────────────────────────

const VERDIGRIS_WORDS = new Set([
  // Style / mood vocabulary — any of these render accented
  'cinematic', 'editorial', 'abstract', 'minimal', 'minimalist', 'minimal',
  'dark', 'moody', 'warm', 'cool', 'vibrant', 'muted', 'ethereal', 'raw',
  'graphic', 'illustrative', 'textural', 'painterly', 'photographic',
  'atmospheric', 'dramatic', 'subtle', 'bold', 'delicate', 'stark',
  'geometric', 'organic', 'structured', 'fluid', 'layered', 'sparse',
  'monochromatic', 'colorful', 'desaturated', 'high-contrast', 'low-contrast',
  'detailed', 'clean', 'complex', 'simple', 'expressive', 'restrained',
  'melancholic', 'joyful', 'tense', 'serene', 'nostalgic', 'futuristic',
  'natural', 'urban', 'surreal', 'realistic', 'dreamlike', 'grounded',
])

function TasteSentence({ summary }: { summary: string }) {
  const words = summary.split(/(\s+)/)
  return (
    <p style={{
      fontFamily: 'var(--font-body)',
      fontSize:   '13px',
      lineHeight: 1.55,
      color:      'rgba(237,231,218,0.70)',
      margin:     0,
    }}>
      {words.map((token, i) => {
        const clean = token.toLowerCase().replace(/[^a-z-]/g, '')
        const isAccented = VERDIGRIS_WORDS.has(clean)
        if (isAccented) {
          return (
            <span key={i} style={{ color: 'var(--noea-verdigris)', fontWeight: 500 }}>
              {token}
            </span>
          )
        }
        return <span key={i}>{token}</span>
      })}
    </p>
  )
}
