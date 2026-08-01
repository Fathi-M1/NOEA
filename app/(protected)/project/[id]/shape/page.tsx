// app/(protected)/project/[id]/shape/page.tsx
// The Shape phase page — loads the selected image from Sample and renders
// ShapePanel, which handles all iterative refinement with fal.ai.
//
// Route: /project/[id]/shape
// Auth: protected

import { notFound, redirect }        from 'next/navigation'
import { createClient }              from '@/lib/supabase/server'
import { getProject }                from '@/services/project.service'
import { getLatestBriefForProject, briefRowToCreativeBrief } from '@/services/brief.service'
import { getProjectSelectedImage }   from '@/services/workspace.service'
import { PageShell }                 from '@/components/shared/PageShell'
import { PhaseStrip }                from '@/components/shared/PhaseStrip'
import { ShapePanel }                from '@/features/shape/ShapePanel'
import { ProjectRenameInput }        from '@/features/projects/ProjectRenameInput'

interface ShapePageProps {
  params: Promise<{ id: string }>
}

export default async function ShapePage({ params }: ShapePageProps) {
  const { id } = await params

  // ── Auth ───────────────────────────────────────────────────────────────────
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // ── Load project ───────────────────────────────────────────────────────────
  const project = await getProject(id).catch(() => null)
  if (!project)               notFound()
  if (project.user_id !== user.id) notFound()

  // ── Load brief ─────────────────────────────────────────────────────────────
  const briefRow = await getLatestBriefForProject(id).catch(() => null)
  if (!briefRow) redirect(`/project/${id}`)
  const brief = briefRowToCreativeBrief(briefRow)

  // ── Load selected image ────────────────────────────────────────────────────
  // If no image is selected yet, redirect back to the Sample phase
  const selectedImageRow = await getProjectSelectedImage(id).catch(() => null)
  if (!selectedImageRow) redirect(`/project/${id}`)

  const briefSummary = [
    brief.goal,
    brief.mood   ? `${brief.mood} mood`   : null,
    brief.style  ? `${brief.style} style` : null,
  ].filter(Boolean).join(' · ')

  return (
    <PageShell>
      {/* Project header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <ProjectRenameInput projectId={id} title={project.title} />
            <p className="text-sm text-muted-foreground">
              {brief.enhancedPrompt.slice(0, 120)}
              {brief.enhancedPrompt.length > 120 ? '…' : ''}
            </p>
          </div>
        </div>
        <PhaseStrip currentPhase="Shape" />
      </div>

      {/* Shape panel — Fix 9: max-width centered */}
      <div style={{ maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
        <ShapePanel
          projectId={id}
          initialImageUrl={selectedImageRow.image_url}
          briefSummary={briefSummary}
          briefGoal={brief.goal}
          briefMood={brief.mood}
        />
      </div>
    </PageShell>
  )
}
