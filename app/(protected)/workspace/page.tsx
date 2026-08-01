import { createClient }        from '@/lib/supabase/server'
import { getCreativeProfile }  from '@/services/user.service'
import { getProject }          from '@/services/project.service'
import { PageShell }           from '@/components/shared/PageShell'
import { PhaseStrip }          from '@/components/shared/PhaseStrip'
import { SensePanel }          from '@/features/sense/SensePanel'

interface WorkspacePageProps {
  searchParams: Promise<{ projectId?: string }>
}

export default async function WorkspacePage({ searchParams }: WorkspacePageProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { projectId: resumeProjectId } = await searchParams

  let resumeTitle: string | null = null
  if (resumeProjectId && user) {
    const existing = await getProject(resumeProjectId).catch(() => null)
    if (existing && existing.user_id === user.id) {
      resumeTitle = existing.title
    }
  }

  const activeProjectId = resumeTitle ? resumeProjectId! : null

  const hasSignature = user
    ? !!(await getCreativeProfile(user.id).catch(() => null))
    : false

  return (
    <PageShell>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1.5rem', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <h1 style={{ fontFamily: 'var(--font-body)', fontSize: '22px', fontWeight: 600, color: 'var(--noea-ink-text)', margin: 0 }}>
              {resumeTitle ? resumeTitle : 'New Project'}
            </h1>
            {hasSignature && (
              <span style={{
                display:       'inline-flex',
                alignItems:    'center',
                gap:           '5px',
                border:        '1px solid rgba(107,53,82,0.40)',
                background:    'rgba(107,53,82,0.10)',
                borderRadius:  '99px',
                padding:       '3px 10px',
                fontFamily:    'var(--font-utility)',
                fontSize:      '11px',
                color:         'rgba(237,231,218,0.75)',
              }}>
                ✦ Signature Active
              </span>
            )}
          </div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--noea-ink-muted)', margin: 0 }}>
            {resumeTitle
              ? 'Continue your creative brief.'
              : 'Describe your creative intent. NOEA will build your Creative Brief.'}
          </p>
        </div>

        {/* Phase strip */}
        <div style={{ flexShrink: 0 }}>
          <PhaseStrip currentPhase="Sense" />
        </div>
      </div>

      {/* Fix 9: centered max-width container, not left-anchored full-width */}
      <div style={{ maxWidth: '900px', margin: '0 auto', width: '100%' }}>
        <SensePanel projectId={activeProjectId} />
      </div>
    </PageShell>
  )
}
