import { createClient }         from '@/lib/supabase/server'
import { getUserProjects }      from '@/services/project.service'
import { ProjectCard }          from '@/features/projects/ProjectCard'
import { NewProjectButton }     from '@/features/projects/NewProjectButton'
import { CardEntranceWrapper }  from '@/components/shared/CardEntranceWrapper'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const projects = user ? await getUserProjects(20).catch(() => []) : []

  // ── Batch fetch thumbnail URLs ─────────────────────────────────────────────
  const thumbnails: Record<string, string | null> = {}

  if (projects.length > 0) {
    const projectIds = projects.map(p => p.id)

    type ImgRow = { project_id: string; image_url: string; created_at: string }

    const { data: selectedImages } = await supabase
      .from('generated_images')
      .select('project_id, image_url, created_at')
      .in('project_id', projectIds)
      .eq('is_selected', true)
      .order('created_at', { ascending: false })
      .returns<ImgRow[]>()

    for (const img of selectedImages ?? []) {
      if (!thumbnails[img.project_id]) thumbnails[img.project_id] = img.image_url
    }

    const missingIds = projectIds.filter(id => !thumbnails[id])
    if (missingIds.length > 0) {
      const { data: anyImages } = await supabase
        .from('generated_images')
        .select('project_id, image_url, created_at')
        .in('project_id', missingIds)
        .order('created_at', { ascending: false })
        .returns<ImgRow[]>()

      for (const img of anyImages ?? []) {
        if (!thumbnails[img.project_id]) thumbnails[img.project_id] = img.image_url
      }
    }
  }

  const displayName = user?.user_metadata?.display_name as string | undefined
  const firstName   = displayName?.split(' ')[0] ?? null

  const greeting = firstName
    ? `Ready to create something new, ${firstName}?`
    : 'Ready to create something new?'

  return (
    <div style={{ padding: '16px clamp(24px, 4vw, 48px) 32px', minHeight: '100vh' }}>

      {/* ── Grain overlay ──────────────────────────────────────────────────── */}
      <div className="grain-overlay" aria-hidden="true">
        <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" style={{ display: 'block' }}>
          <filter id="noea-grain-app">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#noea-grain-app)" />
        </svg>
      </div>

      {/* ── Centered hero header ────────────────────────────────────────────── */}
      <div style={{
        textAlign:     'center',
        paddingTop:    '0.5rem',
        paddingBottom: projects.length === 0 ? '1rem' : '1.25rem',
        display:       'flex',
        flexDirection: 'column',
        alignItems:    'center',
        gap:           '0.5rem',
      }}>
        {/* Circle mark logo set to full opacity */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-circle.png"
          alt=""
          aria-hidden="true"
          style={{
            width:        '48px',
            height:       '48px',
            objectFit:    'contain',
            opacity:      1,
            display:      'block',
            marginBottom: '0rem',
          }}
        />
        <p style={{
          fontFamily:    'var(--font-utility)',
          fontSize:      '11px',
          fontWeight:    500,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color:         'var(--noea-ink-muted)',
          margin:        0,
        }}>
          Dashboard
        </p>
        <h1
          className="font-display"
          style={{
            fontSize:   'clamp(1.25rem, 2.5vw, 2rem)',
            fontWeight: 500,
            color:      'var(--noea-ink-text)',
            margin:     0,
            lineHeight: 1.2,
          }}
        >
          {greeting}
        </h1>
        <p style={{
          fontFamily: 'var(--font-body)',
          fontSize:   '13px',
          color:      'var(--noea-ink-muted)',
          margin:     0,
          maxWidth:   '44ch',
        }}>
          {projects.length === 0
            ? 'Each project you complete builds your creative Signature — the AI model of your unique visual style.'
            : `${projects.length} project${projects.length === 1 ? '' : 's'} in progress.`}
        </p>
        <div style={{ marginTop: '0.25rem' }}>
          <NewProjectButton />
        </div>
      </div>

      {/* ── Empty state ─────────────────────────────────────────────────────── */}
      {projects.length === 0 && (
        <div style={{
          display:        'flex',
          flexDirection:  'column',
          alignItems:     'center',
          justifyContent: 'center',
          borderRadius:   '16px',
          border:         '1px dashed rgba(243,238,228,0.12)',
          padding:        '3rem 2rem',
          textAlign:      'center',
          gap:            '0.75rem',
          marginTop:      '1rem',
        }}>
          <span style={{ fontSize: '2rem', userSelect: 'none', opacity: 0.3 }}>✦</span>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--noea-ink-muted)', maxWidth: '36ch', margin: 0 }}>
            No projects yet — start your first one above.
          </p>
        </div>
      )}

      {/* ── Project grid ────────────────────────────────────────────────────── */}
      {projects.length > 0 && (
        <CardEntranceWrapper style={{
          display:             'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap:                 '20px',
        }}>
          {projects.map((project, i) => (
            <ProjectCard
              key={project.id}
              project={project}
              thumbnailUrl={thumbnails[project.id] ?? null}
              data-entrance="true"
              data-entrance-delay={i * 60}
            />
          ))}
        </CardEntranceWrapper>
      )}
    </div>
  )
}