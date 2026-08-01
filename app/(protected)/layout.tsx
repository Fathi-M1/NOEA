import { redirect }        from 'next/navigation'
import { createClient }    from '@/lib/supabase/server'
import { getUserProjects } from '@/services/project.service'
import { AppSidebar }      from '@/components/shared/AppSidebar'

// Fix 12: force-dynamic ensures sidebar project list re-fetches on every
// navigation, so new projects appear immediately after creation without
// needing a manual reload.
export const dynamic = 'force-dynamic'

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // ── Fetch recent projects for sidebar list ────────────────────────────────
  // Limit 10 for the sidebar. This is display-only — page-level data fetching
  // is still handled by each individual page component.
  const recentProjects = await getUserProjects(10).catch(() => [])

  // Batch-fetch the most recent thumbnail for each project
  type ImgRow = { project_id: string; image_url: string }
  const { data: thumbRows } = await supabase
    .from('generated_images')
    .select('project_id, image_url')
    .in('project_id', recentProjects.map(p => p.id))
    .eq('is_selected', true)
    .order('created_at', { ascending: false })
    .returns<ImgRow[]>()

  // map: projectId → first selected image URL
  const thumbMap: Record<string, string | null> = {}
  for (const row of thumbRows ?? []) {
    if (!thumbMap[row.project_id]) thumbMap[row.project_id] = row.image_url
  }

  const projectsWithThumbs = recentProjects.map(p => ({
    ...p,
    thumbnailUrl: thumbMap[p.id] ?? null,
  }))

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--noea-ink)' }}>
      {/* Sidebar */}
      <AppSidebar email={user.email ?? ''} projects={projectsWithThumbs} />

      {/* Main content area — offset matches sidebar width via CSS */}
      <main className="noea-main-content">
        {children}
      </main>
    </div>
  )
}
