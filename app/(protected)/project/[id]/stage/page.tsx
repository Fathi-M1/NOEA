// app/(protected)/project/[id]/stage/page.tsx
// The Stage phase page — final display of the completed artwork.
// Loads the most recent shape-phase image, the brief, and the user's
// current Signature observations, then renders StagePanel.
//
// Route: /project/[id]/stage
// Auth: protected

import { notFound, redirect }      from 'next/navigation'
import { createClient }            from '@/lib/supabase/server'
import { getProject, updateProjectPhase, completeProject } from '@/services/project.service'
import { getLatestBriefForProject, briefRowToCreativeBrief } from '@/services/brief.service'
import { SignatureService }        from '@/services/signature.service'
import { PageShell }               from '@/components/shared/PageShell'
import { PhaseStrip }              from '@/components/shared/PhaseStrip'
import { StagePanel }              from '@/features/stage/StagePanel'
import { ProjectRenameInput }      from '@/features/projects/ProjectRenameInput'
import type { Database }           from '@/types/database.types'

type ImageRow = Database['public']['Tables']['generated_images']['Row']

interface StagePageProps {
  params: Promise<{ id: string }>
}

export default async function StagePage({ params }: StagePageProps) {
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

  // ── Load final image — prefer shape-phase, fall back to sample-phase ───────
  const { data: imageRows, error: imageError } = await supabase
    .from('generated_images')
    .select('*')
    .eq('project_id', id)
    .order('created_at', { ascending: false })
    .limit(20)

  if (imageError) {
    console.error(`[stage/page] generated_images query failed for project ${id}:`, imageError.message)
  }

  const rows = (imageRows ?? []) as ImageRow[]

  console.log(
    `[stage/page] project ${id} | phase: ${project.current_phase}`,
    `| image rows found: ${rows.length}`,
    `| shape rows: ${rows.filter(r => r.phase === 'shape').length}`,
    `| selected rows: ${rows.filter(r => r.is_selected).length}`
  )

  // Pick most recent shape image, or the selected sample image, or the most recent of anything
  const finalImage =
    rows.find(r => r.phase === 'shape') ??
    rows.find(r => r.is_selected)       ??
    rows[0]

  if (!finalImage) {
    // Log clearly — this is the cause of the "404" cascade
    console.error(
      `[stage/page] No image found for project ${id} — cannot render Stage.`,
      `Project has ${rows.length} total image rows.`,
      `This usually means image saves failed earlier (e.g. fal.ai parse bug).`,
      `Redirecting to Sample phase.`
    )
    redirect(`/project/${id}`)
  }

  // ── Advance project to complete if not already ────────────────────────────
  if (project.current_phase === 'stage') {
    void completeProject(id).catch(err =>
      console.error('[stage/page] completeProject failed:', err)
    )
  }

  // ── Load Signature observations ────────────────────────────────────────────
  const observations = await new SignatureService()
    .getObservations(user.id)
    .catch(() => [])

  const signatureStrength =
    observations.length > 0
      ? observations.reduce((sum, o) => sum + o.confidence * o.weight, 0) /
        observations.reduce((sum, o) => sum + o.weight, 0)
      : 0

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
        <PhaseStrip currentPhase="Stage" />
      </div>

      <StagePanel
        projectId={id}
        finalImageUrl={finalImage.image_url}
        brief={brief}
        observations={observations}
        signatureStrength={signatureStrength}
      />
    </PageShell>
  )
}
