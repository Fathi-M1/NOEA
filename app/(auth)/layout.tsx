import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      height:         '100vh',
      width:          '100vw',
      overflow:       'hidden',
      background:     'var(--noea-ink)',
      color:          'var(--noea-ink-text)',
      fontFamily:     'var(--font-body)',
      display:        'flex',
      flexDirection:  'column',
    }}>

      {/* Minimal top bar */}
      <header style={{
        height:         '52px',
        flexShrink:     0,
        display:        'flex',
        alignItems:     'center',
        padding:        '0 1.5rem',
        borderBottom:   '1px solid rgba(237,231,218,0.08)',
        background:     'rgba(20,21,28,0.92)',
        backdropFilter: 'blur(12px)',
      }}>
        <Link href="/" aria-label="NOEA home" style={{ display: 'flex', alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="NOEA" style={{ height: '100px', width: 'auto', display: 'block' }} />
        </Link>
      </header>

      {/* Centered form panel */}
      <main style={{
        flex:           1,
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        padding:        '1rem',
      }}>
        <div style={{ width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Centered Brand Moment */}
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="NOEA" style={{ height: '84px', width: 'auto', opacity: 0.95 }} />
            <p style={{
              fontFamily: 'var(--font-body)',
              fontSize:   '12px',
              color:      'var(--noea-ink-muted)',
              margin:     0,
            }}>
              Your AI creative partner
            </p>
          </div>

          {/* Form card */}
          <div style={{
            background:   'var(--noea-ink-surface)',
            border:       '1px solid rgba(237,231,218,0.10)',
            borderRadius: '16px',
            padding:      '1.25rem 1.5rem',
          }}>
            {children}
          </div>

        </div>
      </main>
    </div>
  )
}