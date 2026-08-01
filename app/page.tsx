// app/page.tsx
// Logged-out landing page — v3 structure.
//
// Sections:
//   1. Header (sticky, exact heights per breakpoint)
//   2. Credibility bar (IBM BOB / Granite / FLUX.1 strip)
//   3. Hero (text only, no bg image, exact padding per breakpoint)
//   4. Value grid (four-column — reuses "How to brief NOEA" copy)
//   5. 5S Framework (pure abstract animation, FrameworkSection component)
//   6. Signature section (existing copy, EntranceObserver)
//   7. Final CTA (existing copy + ApertureMark bookend)
//   8. Footer
//
// Auth: if session exists → redirect to /dashboard immediately.
// Global elements: grain overlay (once), ApertureMark decorative placements.

import { redirect }           from 'next/navigation'
import Link                   from 'next/link'
import { createClient }       from '@/lib/supabase/server'
import { ApertureMark }       from '@/components/landing/ApertureMark'
import { FrameworkSection }   from '@/components/landing/FrameworkVisual'
import { EntranceObserver }   from '@/components/landing/EntranceObserver'
import { ParticleMesh }       from '@/components/landing/ParticleMesh'

// ─────────────────────────────────────────────────────────────────────────────
// Live platform stats
// ─────────────────────────────────────────────────────────────────────────────

interface PlatformStats {
  totalProjects: number
  totalImages:   number
  totalCreators: number
}

async function getPlatformStats(): Promise<PlatformStats> {
  try {
    const supabase = await createClient()
    const [projectsRes, imagesRes, usersRes] = await Promise.all([
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('generated_images').select('id', { count: 'exact', head: true }),
      supabase.from('users').select('id', { count: 'exact', head: true }),
    ])
    return {
      totalProjects: projectsRes.count ?? 0,
      totalImages:   imagesRes.count   ?? 0,
      totalCreators: usersRes.count    ?? 0,
    }
  } catch {
    return { totalProjects: 0, totalImages: 0, totalCreators: 0 }
  }
}

function fmtStat(n: number): string {
  if (n === 0)     return '—'
  if (n >= 10_000) return `${(n / 1000).toFixed(0)}k`
  if (n >= 1_000)  return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

// ─────────────────────────────────────────────────────────────────────────────
// 5-phase data (copy preserved exactly)
// ─────────────────────────────────────────────────────────────────────────────

const PHASES = [
  {
    name: 'Sense',
    body: 'You describe what you want to make — the subject, the mood, the feeling you\'re after. NOEA builds a structured brief. No special syntax required.',
  },
  {
    name: 'Sample',
    body: 'Four distinct images come back from that brief. Not variations on a single output — four different creative directions. You choose the one worth pursuing.',
  },
  {
    name: 'Shape',
    body: 'Steering controls let you push the chosen image further: style, lighting, palette, composition. A direction field lets you name one specific change. You do not rewrite the whole prompt.',
  },
  {
    name: 'Stage',
    body: 'The finished image. Download it. Then decide whether to save this session — your choices, your steers, your instincts — to your Signature.',
  },
  {
    name: 'Signature',
    body: 'What you saved is stored. The next project inherits it. Over time, NOEA\'s understanding of your taste compounds. Each session starts from where the last one left off.',
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// "How to brief NOEA well" copy — reused as value grid (copy preserved exactly)
// ─────────────────────────────────────────────────────────────────────────────

const VALUE_ITEMS = [
  {
    label: 'Describe mood and setting specifically.',
    body:  'Not "a city at night" but "a rain-slicked street seen from above, after midnight, the kind of stillness just before something happens." The more grounded your brief, the more distinct the Sample candidates.',
  },
  {
    label: 'Use the steering sliders — not a new brief.',
    body:  'If an image is close but the palette feels too cold, reach for the colour temperature slider. Rewriting the whole brief from scratch discards the good parts you already have.',
  },
  {
    label: 'The Direction field is for one thing at a time.',
    body:  'Not "darker, more detailed, different lighting, add fog". Pick the single change that matters most. One clear instruction outperforms three competing ones.',
  },
  {
    label: 'Let the Signature work.',
    body:  'On early projects your Signature is sparse. By your third or fourth project, the brief inherits your real preferences. The quality of your inputs now is an investment in every session that follows.',
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default async function LandingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/dashboard')

  const stats = await getPlatformStats()

  return (
    <div
      style={{
        background: 'var(--noea-ink)',
        color:      'var(--noea-ink-text)',
        fontFamily: 'var(--font-body)',
        minHeight:  '100vh',
        position:   'relative',
      }}
    >

      {/* ════════════════════════════════════════════════════════════════════
          GRAIN OVERLAY — fixed, full viewport, once at page root.
          feTurbulence, baseFrequency 0.85, opacity 3%, mix-blend overlay.
      ════════════════════════════════════════════════════════════════════ */}
      <div className="grain-overlay" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" style={{ display: 'block' }}>
          <filter id="noea-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#noea-grain)" />
        </svg>
      </div>


      {/* ════════════════════════════════════════════════════════════════════
          SECTION 1 — HEADER
          Height: 72px desktop/tablet, 56px mobile. sticky, z-50.
          Background: Ink #14151C at 92% opacity, blur(12px).
      ════════════════════════════════════════════════════════════════════ */}
      <header
        className="landing-header"
        style={{
          position:             'sticky',
          top:                  0,
          zIndex:               50,
          background:           'rgba(20,21,28,0.92)',
          backdropFilter:       'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom:         '1px solid rgba(237,231,218,0.08)',
          display:              'flex',
          alignItems:           'center',
          padding:              '0 1.5rem',
        }}
      >
        <div style={{
          maxWidth:       'var(--noea-container)',
          margin:         '0 auto',
          width:          '100%',
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
        }}>
          {/* Logo — 32px desktop/tablet, 26px mobile */}
          <Link href="/" aria-label="NOEA home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="NOEA"
              className="landing-header-logo"
              style={{ display: 'block', height:'100px' ,width: 'auto' }}
            />
          </Link>

          {/* Nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Link href="/login" className="landing-nav-signin">
              Sign in
            </Link>
            {/* Get started — 10px/20px desktop, 8px/16px mobile, 14px */}
            <Link
              href="/register"
              className="btn-verdigris landing-btn-header"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>


      {/* ════════════════════════════════════════════════════════════════════
          SECTION 2 — CREDIBILITY BAR
          Height: 44px desktop/tablet; auto with 12px vertical padding mobile.
          Background: Ink surface #1F212B, 1px bottom border Bone 8%.
          Content: centered, 12px, 0.08em tracking, uppercase, Bone 60%.
      ════════════════════════════════════════════════════════════════════ */}
      <div style={{
        background:   '#1F212B',
        borderBottom: '1px solid rgba(243,238,228,0.08)',
        display:      'flex',
        alignItems:   'center',
        justifyContent:'center',
        minHeight:    '44px',
        padding:      '12px 1.5rem',
      }}>
        <p
          className="font-utility"
          style={{
            fontSize:      '12px',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color:         'rgba(243,238,228,0.60)',
            textAlign:     'center',
            margin:        0,
          }}
        >
          Built with IBM BOB · Powered by IBM Granite &amp; FLUX.1 Kontext Pro
        </p>
      </div>


 {/* ════════════════════════════════════════════════════════════════════
          SECTION 3 — HERO (text only, no background image)
          Padding: Adjusted for compact vertical layout.
          ApertureMark: bleeding off right edge, 5% opacity, slow-rotate.
      ════════════════════════════════════════════════════════════════════ */}
      <section
        className="landing-hero"
        style={{
          position:      'relative',
          overflow:      'hidden',
          paddingLeft:   '1.5rem',
          paddingRight:  '1.5rem',
          paddingTop:    '2rem',   /* Reduced top padding */
          paddingBottom: '2rem',   /* Reduced bottom padding */
          scrollMarginTop: '156px',
          minHeight:     'auto',   /* Removed calc height to prevent giant vertical gaps */
          display:       'flex',
          flexDirection: 'column',
          justifyContent:'center',
        }}
      >
        {/* Particle mesh — fills hero, screen-blended, GPU-composited */}
        <ParticleMesh />

        {/* Circle mark — right bleed, 5% opacity, 120s slow rotation (rotating placement) */}
        <div
          aria-hidden="true"
          style={{
            position:      'absolute',
            right:         '-18vw',
            top:           '50%',
            transform:     'translateY(-50%)',
            zIndex:        0,
            opacity:       0.05,
            width:         'clamp(320px, 60vw, 1100px)',
            height:        'clamp(320px, 60vw, 1100px)',
            pointerEvents: 'none',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-circle.png"
            alt=""
            className="slow-rotate"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        {/* Fix 7: hero text is centered as a block — textAlign center, items centered */}
        <div style={{
          position:       'relative',
          zIndex:         1,
          maxWidth:       'var(--noea-container)',
          margin:         '0 auto',
          width:          '100%',
          textAlign:      'center',
          display:        'flex',
          flexDirection:  'column',
          alignItems:     'center',
        }}>

          {/* Headline — 64px desktop, 48px tablet, 32px mobile, line-height 1.05 */}
          <h1
            className="font-display landing-h1"
            style={{
              fontWeight:    500,
              letterSpacing: '-0.02em',
              color:         'var(--noea-ink-text)',
              marginBottom:  '1rem', /* Reduced bottom margin */
            }}
          >
            Two people.
            <br />
            Same&nbsp;tool.
            <br />
            <em style={{ fontStyle: 'italic', color: 'var(--noea-verdigris)' }}>
              Different&nbsp;work.
            </em>
          </h1>

          {/* Subhead — centered, max-width for readability */}
          <p
            className="landing-subhead"
            style={{
              color:        'rgba(243,238,228,0.75)',
              fontFamily:   'var(--font-body)',
              marginBottom: '1.5rem', /* Reduced bottom margin */
              textAlign:    'center',
            }}
          >
            Most AI tools reset after every session. The output depends entirely
            on whoever wrote the prompt — and then it forgets them.
            NOEA is built to preserve what makes your work yours.
            It builds a persistent Signature from every project you complete
            and uses it to inform every project that follows.
          </p>

          {/* CTA — centered */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            <Link href="/register" className="btn-verdigris landing-btn-hero">
              Start creating
            </Link>
            <Link href="/login" className="btn-ghost-bone" style={{ fontSize: '15px' }}>
              Sign in
            </Link>
          </div>

          {/* Live stats — only when data exists */}
          {(stats.totalCreators > 0 || stats.totalProjects > 0) && (
            <div style={{
              marginTop:      '1.5rem', /* Reduced spacing */
              paddingTop:     '1.5rem',
              borderTop:      '1px solid rgba(237,231,218,0.1)',
              display:        'flex',
              justifyContent: 'center',
              gap:            '2.5rem',
              flexWrap:       'wrap',
            }}>
              {stats.totalCreators > 0 && <StatCell value={fmtStat(stats.totalCreators)} label="Creators" />}
              {stats.totalProjects > 0 && <StatCell value={fmtStat(stats.totalProjects)} label="Projects" />}
              {stats.totalImages   > 0 && <StatCell value={fmtStat(stats.totalImages)}   label="Images generated" />}
            </div>
          )}
        </div>
      </section>
      {/* ════════════════════════════════════════════════════════════════════
          SECTION 4 — VALUE GRID
          Reuses "How to brief NOEA well" copy exactly.
          4-col desktop, 2-col tablet, 1-col mobile.
          Flat, no border, no background container.
      ════════════════════════════════════════════════════════════════════ */}
      {/* Fix 8: alternating section background (Ink surface) + 120px padding + clear visual separation */}
      <section style={{
        paddingLeft:    '1.5rem',
        paddingRight:   '1.5rem',
        paddingTop:     'clamp(7.5rem, 12vw, 9rem)',
        paddingBottom:  'clamp(7.5rem, 12vw, 9rem)',
        background:     'var(--noea-ink-surface)',
        scrollMarginTop:'156px',
        borderTop:      '1px solid rgba(237,231,218,0.06)',
      }}>
        <div style={{ maxWidth: 'var(--noea-container)', margin: '0 auto' }}>
          <EntranceObserver>
            <SectionLabel color="var(--noea-ink-muted)">Getting the most from it</SectionLabel>
            <h2 style={{
              fontFamily:   'var(--font-body)',
              fontSize:     'clamp(1.375rem, 2.5vw, 1.75rem)',
              fontWeight:   600,
              letterSpacing:'-0.015em',
              color:        'var(--noea-ink-text)',
              marginBottom: '0',
            }}>
              How to brief NOEA well
            </h2>
          </EntranceObserver>

          <div className="landing-value-grid">
            {VALUE_ITEMS.map((item, i) => (
              <EntranceObserver key={i} baseDelay={i * 60}>
                {/* Flat item — no border, no card background */}
                <div>
                  <p style={{
                    fontFamily:   'var(--font-body)',
                    fontSize:     '18px',
                    fontWeight:   600,
                    color:        'var(--noea-ink-text)',
                    marginBottom: '0.625rem',
                    letterSpacing:'-0.01em',
                  }}>
                    {item.label}
                  </p>
                  <p style={{
                    fontFamily: 'var(--font-body)',
                    fontSize:   '14px',
                    lineHeight: 1.6,
                    color:      'rgba(243,238,228,0.70)',
                  }}>
                    {item.body}
                  </p>
                </div>
              </EntranceObserver>
            ))}
          </div>
        </div>
      </section>


      {/* ════════════════════════════════════════════════════════════════════
          SECTION 5 — 5S FRAMEWORK
          Bone background. 2-col sticky layout: ApertureMark left, text right.
          IntersectionObserver drives discrete rotation — no 500vh scroll zone.
      ════════════════════════════════════════════════════════════════════ */}
      <section style={{ background: 'var(--noea-bone)', scrollMarginTop: '156px' }}>
        <div
          className="landing-framework-padding"
          style={{ maxWidth: 'var(--noea-container)', margin: '0 auto' }}
        >
          {/* Section header — enters before the sticky scroll zone */}
          <div style={{ paddingTop: 'var(--noea-section-y)', paddingBottom: '3rem' }}>
            <EntranceObserver>
              <SectionLabel color="var(--noea-bone-muted)">How it works</SectionLabel>
              <h2 style={{
                fontFamily:   'var(--font-body)',
                fontSize:     'clamp(1.375rem, 2.5vw, 1.75rem)',
                fontWeight:   600,
                letterSpacing:'-0.015em',
                color:        'var(--noea-bone-text)',
                maxWidth:     '30ch',
              }}>
                Five phases. One creative session.
              </h2>
            </EntranceObserver>
          </div>
        </div>

        {/* FrameworkSection handles its own layout + padding internally */}
        <FrameworkSection phases={PHASES} />

        {/* Bottom breathing room */}
        <div style={{ height: 'var(--noea-section-y)', minHeight: '4rem' }} />
      </section>


      {/* ════════════════════════════════════════════════════════════════════
          SECTION 6 — WHY SIGNATURE MATTERS
      ════════════════════════════════════════════════════════════════════ */}
      <section style={{
        background:      'var(--noea-ink-surface)',
        padding:         'var(--noea-section-y) 1.5rem',
        scrollMarginTop: '156px',
      }}>
        <div style={{
          maxWidth:            'var(--noea-container)',
          margin:              '0 auto',
          display:             'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(26rem, 1fr))',
          gap:                 'clamp(2rem, 6vw, 5rem)',
          alignItems:          'start',
        }}>
          <div>
            <EntranceObserver>
              <SectionLabel color="var(--noea-ink-muted)">What makes it different</SectionLabel>
              <h2
                className="font-display"
                style={{
                  fontSize:     'clamp(1.75rem, 4vw, 2.75rem)',
                  fontWeight:   500,
                  lineHeight:   1.15,
                  letterSpacing:'-0.02em',
                  color:        'var(--noea-ink-text)',
                  marginBottom: '1.5rem',
                }}
              >
                A tool that gets{' '}
                <em style={{ fontStyle: 'italic' }}>better</em>
                {' '}the more you use it.
              </h2>
              <p style={{
                fontSize:   '0.9375rem',
                lineHeight: 1.7,
                color:      'var(--noea-ink-muted)',
                maxWidth:   '52ch',
              }}>
                Most AI image tools are stateless. Every session starts from zero.
                Whatever you discovered in the last one — the lighting treatment
                that worked, the composition you kept coming back to — is gone.
              </p>
            </EntranceObserver>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <EntranceObserver>
              <SignaturePoint
                heading="Your choices are the signal."
                body="Which image you selected. What you liked. Which steering moves you made. NOEA reads all of it."
              />
              <SignaturePoint
                heading="The Signature compounds."
                body="On your first project, the effect is light. By your fifth, the brief inherits a real understanding of your preferences. It narrows the gap between what you imagine and what you get."
              />
              <SignaturePoint
                heading="It stays yours."
                body="Your Signature is tied to your account and only ever used for your own projects. It is not used to train a shared model or influence anyone else's output."
              />
            </EntranceObserver>
          </div>
        </div>
      </section>


      {/* ════════════════════════════════════════════════════════════════════
          SECTION 7 — FINAL CTA
          ApertureMark: left bleed, 5% opacity, 36° offset from hero.
      ════════════════════════════════════════════════════════════════════ */}
      <section style={{ position: 'relative', overflow: 'hidden', padding: 'var(--noea-section-y) 1.5rem', scrollMarginTop: '156px' }}>
        {/* Circle mark — left bleed (rotating placement, fixed rotation angle) */}
        <div
          aria-hidden="true"
          style={{
            position:      'absolute',
            left:          '-20vw',
            top:           '50%',
            transform:     'translateY(-50%) rotate(36deg)',
            zIndex:        0,
            opacity:       0.05,
            width:         'clamp(320px, 60vw, 900px)',
            height:        'clamp(320px, 60vw, 900px)',
            pointerEvents: 'none',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-circle.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>

        <div style={{
          position:     'relative',
          zIndex:       1,
          maxWidth:     'var(--noea-container)',
          margin:       '0 auto',
          textAlign:    'center',
          display:      'flex',
          flexDirection:'column',
          alignItems:   'center',
          gap:          '1.5rem',
        }}>
          <EntranceObserver>
            <h2
              className="font-display"
              style={{
                fontSize:     'clamp(2rem, 5vw, 3.5rem)',
                fontWeight:   500,
                lineHeight:   1.1,
                letterSpacing:'-0.02em',
                color:        'var(--noea-ink-text)',
                maxWidth:     '22ch',
              }}
            >
              Start building your Signature.
            </h2>
            <Link
              href="/register"
              className="btn-verdigris landing-btn-hero"
            >
              Start creating
            </Link>
            <p style={{ fontSize: '0.8125rem', color: 'var(--noea-ink-muted)' }}>
              No credit card required.
            </p>
          </EntranceObserver>
        </div>
      </section>



{/* ════════════════════════════════════════════════════════════════════
          FOOTER — Fix 6: structured columns footer with watermark logo
          Logo + description, Product/Company/Legal columns, bottom bar.
          Tech stack line REMOVED (it appears only in the hero above).
      ════════════════════════════════════════════════════════════════════ */}
      <footer style={{
        position:   'relative',
        overflow:   'hidden',
        borderTop:  '1px solid rgba(237,231,218,0.08)',
        background: 'var(--noea-ink)',
      }}>
        {/* Large low-opacity background logo watermark filling the entire footer span */}
        <div
          aria-hidden="true"
          style={{
            position:      'absolute',
            left:          '50%',
            top:           '50%',
            transform:     'translate(-50%, -50%)',
            width:         '100%',
            maxWidth:      '1200px',
            opacity:       0.04, /* Low opacity watermark */
            pointerEvents: 'none',
            zIndex:        0,
            padding:       '0 1rem',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt=""
            style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
          />
        </div>

        {/* Main footer grid */}
        <div style={{
          position: 'relative',
          zIndex:   1,
          maxWidth: 'var(--noea-container)',
          margin:   '0 auto',
          padding:  '4rem 1.5rem 3rem',
        }}>
          <div className="landing-footer-grid">
            {/* Brand column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="NOEA" style={{ height: '48px', width: 'auto', display: 'block', alignSelf: 'flex-start' }} />
              <p style={{
                fontFamily: 'var(--font-body)',
                fontSize:   '13px',
                lineHeight: 1.6,
                color:      'var(--noea-ink-muted)',
                maxWidth:   '28ch',
                margin:     0,
              }}>
                The AI creative tool that learns your visual style and makes every project start smarter than the last.
              </p>
            </div>

            {/* Product links */}
            <div>
              <p style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '11px',
                fontWeight:    500,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color:         'rgba(237,231,218,0.40)',
                marginBottom:  '1rem',
                margin:        '0 0 1rem',
              }}>
                Product
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[['Features', '#features'], ['Pricing', '#pricing']].map(([label, href]) => (
                  <Link
                    key={label}
                    href={href}
                    style={{
                      fontFamily:     'var(--font-body)',
                      fontSize:       '13px',
                      color:          'var(--noea-ink-muted)',
                      textDecoration: 'none',
                      transition:     'color 150ms ease',
                    }}
                    className="footer-link"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Company links */}
            <div>
              <p style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '11px',
                fontWeight:    500,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color:         'rgba(237,231,218,0.40)',
                margin:        '0 0 1rem',
              }}>
                Company
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[['About', '#about'], ['Contact', '#contact']].map(([label, href]) => (
                  <Link
                    key={label}
                    href={href}
                    style={{
                      fontFamily:     'var(--font-body)',
                      fontSize:       '13px',
                      color:          'var(--noea-ink-muted)',
                      textDecoration: 'none',
                      transition:     'color 150ms ease',
                    }}
                    className="footer-link"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Legal links */}
            <div>
              <p style={{
                fontFamily:    'var(--font-utility)',
                fontSize:      '11px',
                fontWeight:    500,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color:         'rgba(237,231,218,0.40)',
                margin:        '0 0 1rem',
              }}>
                Legal
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[['Privacy', '#privacy'], ['Terms', '#terms']].map(([label, href]) => (
                  <Link
                    key={label}
                    href={href}
                    style={{
                      fontFamily:     'var(--font-body)',
                      fontSize:       '13px',
                      color:          'var(--noea-ink-muted)',
                      textDecoration: 'none',
                      transition:     'color 150ms ease',
                    }}
                    className="footer-link"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{
          position:  'relative',
          zIndex:    1,
          borderTop: '1px solid rgba(237,231,218,0.06)',
        }}>
          <div style={{
            maxWidth:       'var(--noea-container)',
            margin:         '0 auto',
            padding:        '1.25rem 1.5rem',
            display:        'flex',
            justifyContent: 'space-between',
            alignItems:     'center',
            flexWrap:       'wrap',
            gap:            '0.5rem',
          }}>
            <span className="font-utility" style={{ fontSize: '12px', color: 'var(--noea-ink-muted)' }}>
              © 2026 NOEA
            </span>
            <span className="font-utility" style={{ fontSize: '12px', color: 'rgba(237,231,218,0.30)' }}>
              IBM SkillsBuild July Challenge
            </span>
          </div>
        </div>
      </footer>

    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components (landing-only)
// ─────────────────────────────────────────────────────────────────────────────

function SectionLabel({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <p style={{
      fontFamily:    'var(--font-utility)',
      fontSize:      '0.6875rem',
      fontWeight:    500,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      color,
      marginBottom:  '1rem',
    }}>
      {children}
    </p>
  )
}

function StatCell({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-utility" style={{
        fontSize:     '1.75rem',
        fontWeight:   500,
        color:        'var(--noea-ink-text)',
        lineHeight:   1,
        marginBottom: '0.3rem',
        letterSpacing:'-0.02em',
      }}>
        {value}
      </p>
      <p style={{ fontSize: '0.8125rem', color: 'var(--noea-ink-muted)' }}>
        {label}
      </p>
    </div>
  )
}

function SignaturePoint({ heading, body }: { heading: string; body: string }) {
  return (
    <div style={{ paddingLeft: '1.25rem', borderLeft: '2px solid var(--noea-plum)' }}>
      <p style={{
        fontFamily:   'var(--font-body)',
        fontSize:     '0.9375rem',
        fontWeight:   600,
        color:        'var(--noea-ink-text)',
        marginBottom: '0.375rem',
        letterSpacing:'-0.01em',
      }}>
        {heading}
      </p>
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize:   '0.875rem',
        lineHeight: 1.65,
        color:      'var(--noea-ink-muted)',
      }}>
        {body}
      </p>
    </div>
  )
}
