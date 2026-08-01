// app/(protected)/history/page.tsx
// The creator's full project history — all projects, filterable by status.
// Bug 4 fix: restyled cards emphasize "Last edited" timestamp and shape iteration count.

import { redirect }              from 'next/navigation'
import Link                      from 'next/link'
import { createClient }          from '@/lib/supabase/server'
import { getUserProjects }        from '@/services/project.service'
import { HistoryCard }           from '@/features/projects/HistoryCard'
import { CardEntranceWrapper }   from '@/components/shared/CardEntranceWrapper'
import type { Database }         from '@/types/database.types'

type ProjectStatus = Database['public']['Enums']['project_status']

const STATUS_FILTERS: { label: string; value: ProjectStatus | 'all' }[] = [
  { label: 'All',       value: 'all'      },
  { label: 'Active',    value: 'active'   },
  { label: 'Completed', value: 'completed'},
  { label: 'Draft',     value: 'draft'    },
  { label: 'Archived',  value: 'archived' },
]

interface HistoryPageProps {
  searchParams: Promise<{ status?: string }>
}

export default async function HistoryPage({ searchParams }: HistoryPageProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { status: statusParam } = await searchParams
  const activeFilter = (STATUS_FILTERS.find(f => f.value === statusParam)?.value) ?? 'all'

  const projects = await getUserProjects(
    50,
    activeFilter !== 'all' ? activeFilter : undefined
  ).catch(() => [])

  // Batch-fetch thumbnails
  type ImgRow = { project_id: string; image_url: string; phase: string }
  const thumbnails: Record<string, string | null> = {}
  const shapeCounts: Record<string, number> = {}

  if (projects.length > 0) {
    const projectIds = projects.map(p => p.id)

    const { data: thumbRows } = await supabase
      .from('generated_images')
      .select('project_id, image_url, phase')
      .in('project_id', projectIds)
      .eq('is_selected', true)
      .order('created_at', { ascending: false })
      .returns<ImgRow[]>()

    for (const r of thumbRows ?? []) {
      if (!thumbnails[r.project_id]) thumbnails[r.project_id] = r.image_url
    }

    // Count shape-phase iterations per project
    const { data: shapeRows } = await supabase
      .from('generated_images')
      .select('project_id')
      .in('project_id', projectIds)
      .eq('phase', 'shape')
      .returns<{ project_id: string }[]>()

    for (const r of shapeRows ?? []) {
      shapeCounts[r.project_id] = (shapeCounts[r.project_id] ?? 0) + 1
    }
  }

  return (
    <div style={{ padding: 'clamp(24px, 4vw, 48px)', minHeight: '100vh' }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <p style={{
            fontFamily:    'var(--font-utility)',
            fontSize:      '11px',
            fontWeight:    500,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color:         'var(--noea-ink-muted)',
            marginBottom:  '0.5rem',
          }}>
            History
          </p>
          <h1 style={{
            fontFamily: 'var(--font-body)',
            fontSize:   '24px',
            fontWeight: 600,
            color:      'var(--noea-ink-text)',
            margin:     0,
          }}>
            All projects
          </h1>
        </div>

        <Link
          href="/workspace"
          style={{
            display:        'inline-flex',
            alignItems:     'center',
            gap:            '6px',
            height:         '36px',
            padding:        '0 16px',
            background:     'var(--noea-verdigris)',
            color:          '#FFFFFF',
            fontFamily:     'var(--font-body)',
            fontSize:       '14px',
            fontWeight:     500,
            borderRadius:   '8px',
            textDecoration: 'none',
            whiteSpace:     'nowrap',
            flexShrink:     0,
          }}
        >
          + New project
        </Link>
      </div>

      {/* ── Filter pills ───────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {STATUS_FILTERS.map(f => {
          const active = activeFilter === f.value
          return (
            <Link
              key={f.value}
              href={f.value === 'all' ? '/history' : `/history?status=${f.value}`}
              style={{
                display:        'inline-flex',
                alignItems:     'center',
                padding:        '6px 16px',
                borderRadius:   '8px',
                fontFamily:     'var(--font-body)',
                fontSize:       '13px',
                fontWeight:     active ? 500 : 400,
                textDecoration: 'none',
                background:     active ? 'var(--noea-verdigris)' : 'var(--noea-ink-surface)',
                color:          active ? '#FFFFFF' : 'rgba(243,238,228,0.60)',
                border:         active ? 'none' : '1px solid rgba(243,238,228,0.08)',
                transition:     'background 150ms ease, color 150ms ease',
              }}
            >
              {f.label}
            </Link>
          )
        })}
      </div>

      {/* ── Count ──────────────────────────────────────────────────────────── */}
      <p style={{
        fontFamily:   'var(--font-utility)',
        fontSize:     '12px',
        color:        'var(--noea-ink-muted)',
        marginBottom: '1.5rem',
      }}>
        {projects.length} project{projects.length !== 1 ? 's' : ''}
        {activeFilter !== 'all' ? ` · ${activeFilter}` : ''}
      </p>

      {/* ── Grid ───────────────────────────────────────────────────────────── */}
      {projects.length > 0 ? (
        <CardEntranceWrapper style={{
          display:             'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap:                 '20px',
        }}>
          {projects.map((project, i) => (
            <HistoryCard
              key={project.id}
              project={project}
              thumbnailUrl={thumbnails[project.id] ?? null}
              shapeIterations={shapeCounts[project.id] ?? 0}
              data-entrance="true"
              data-entrance-delay={i * 60}
            />
          ))}
        </CardEntranceWrapper>
      ) : (
        <div style={{
          borderRadius: '12px',
          border:       '1px solid rgba(243,238,228,0.08)',
          background:   'var(--noea-ink-surface)',
          padding:      '4rem 2rem',
          textAlign:    'center',
          display:      'flex',
          flexDirection:'column',
          alignItems:   'center',
          gap:          '1rem',
        }}>
          <p style={{ fontFamily: 'var(--font-body)', fontWeight: 500, color: 'rgba(243,238,228,0.50)' }}>
            No projects found
          </p>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--noea-ink-muted)' }}>
            {activeFilter !== 'all'
              ? `You have no ${activeFilter} projects.`
              : 'Start your first creative project.'}
          </p>
          <Link
            href="/workspace"
            style={{
              display:        'inline-flex',
              alignItems:     'center',
              padding:        '8px 20px',
              borderRadius:   '8px',
              border:         '1px solid rgba(243,238,228,0.16)',
              fontFamily:     'var(--font-body)',
              fontSize:       '14px',
              fontWeight:     500,
              color:          'var(--noea-ink-text)',
              textDecoration: 'none',
            }}
          >
            Start a project →
          </Link>
        </div>
      )}
    </div>
  )
}
