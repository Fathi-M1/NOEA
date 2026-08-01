// app/(protected)/project/[id]/page.tsx
// The project workspace page — renders the correct phase component based on
// the project's current_phase. Currently fully implements the Sample phase.
//
// Route: /project/[id]
// Auth: protected — middleware ensures user is logged in.
// Data: loaded server-side, passed as props to client components.

import { notFound, redirect }        from 'next/navigation'
import { createClient }              from '@/lib/supabase/server'
import { getProject }                from '@/services/project.service'
import { getLatestBriefForProject, briefRowToCreativeBrief } from '@/services/brief.service'
import { PageShell }                 from '@/components/shared/PageShell'
import { PhaseStrip }                from '@/components/shared/PhaseStrip'
import { SampleGallery }             from '@/features/sample/SampleGallery'
import { ProjectRenameInput }        from '@/features/projects/ProjectRenameInput'
import type { SampleImageResult }    from '@/app/api/sample/route'
import type { Database }             from '@/types/database.types'

type ProjectPhase = Database['public']['Enums']['project_phase']

// ─────────────────────────────────────────────────────────────────────────────
// Route component
// ─────────────────────────────────────────────────────────────────────────────

interface ProjectPageProps {
  params: Promise<{ id: string }>
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params

  // ── Auth ───────────────────────────────────────────────────────────────────
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // ── Load project ───────────────────────────────────────────────────────────
  const project = await getProject(id).catch(() => null)
  if (!project)               notFound()
  if (project.user_id !== user.id) notFound()  // Treat unauthorised as not-found

  // ── Load brief ─────────────────────────────────────────────────────────────
  const briefRow = await getLatestBriefForProject(id).catch(() => null)
  const brief    = briefRow ? briefRowToCreativeBrief(briefRow) : null

  // No brief yet — Sense was never completed.
  // Send the creator back to the Sense form, carrying the projectId so
  // the form reuses this project instead of creating a new one.
  if (!brief) {
    redirect(`/workspace?projectId=${id}`)
  }

  // Brief exists but phase is still 'sense' — the phase-advance write failed
  // silently. Heal the project forward to 'sample' so the gallery renders.
  let resolvedPhase = project.current_phase
  if (resolvedPhase === 'sense') {
    resolvedPhase = 'sample'
    // Fire-and-forget heal — non-blocking
    void import('@/services/project.service').then(({ updateProjectPhase }) =>
      updateProjectPhase(id, 'sample').catch(() => null)
    )
  }

  // ── Load existing sample images (for session resume) ──────────────────────
  const { data: imageRows } = await supabase
    .from('generated_images')
    .select('*')
    .eq('project_id', id)
    .eq('phase', 'sample')
    .order('created_at', { ascending: true })

  type ImageRow = Database['public']['Tables']['generated_images']['Row']

  const existingImages: SampleImageResult[] = (imageRows ?? []).map((row: ImageRow) => ({
    id:               row.id,
    projectId:        row.project_id,
    imageUrl:         row.image_url,
    provider:         row.provider,
    model:            row.model,
    seed:             row.seed,
    width:            row.width,
    height:           row.height,
    generationParams: row.generation_params as Record<string, unknown>,
  }))

  // ── Build brief summary line ───────────────────────────────────────────────
  const briefSummary = [
    brief.goal,
    brief.mood   ? `${brief.mood} mood`   : null,
    brief.style  ? `${brief.style} style` : null,
  ].filter(Boolean).join(' · ')

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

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
        <PhaseStrip currentPhase="Sample" />
      </div>

      {/* ── Sample phase ─────────────────────────────────────────────────────── */}
      {resolvedPhase === 'sample' && (
        <div className="max-w-2xl">
          <SampleGallery
            projectId={id}
            briefSummary={briefSummary}
            existingImages={existingImages.length > 0 ? existingImages : undefined}
          />
        </div>
      )}

      {/* ── Shape phase — redirect to dedicated route ─────────────────────── */}
      {resolvedPhase === 'shape' && (
        <div className="max-w-2xl">
          {(() => { redirect(`/project/${id}/shape`); return null })()}
        </div>
      )}

      {/* ── Stage / complete — redirect to dedicated route ───────────────────── */}
      {(resolvedPhase === 'stage' || resolvedPhase === 'complete') && (
        <div className="max-w-2xl">
          {(() => { redirect(`/project/${id}/stage`); return null })()}
        </div>
      )}
    </PageShell>
  )
}
