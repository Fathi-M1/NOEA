// app/(protected)/settings/page.tsx
// Account settings — display name update, email display.

import { redirect }        from 'next/navigation'
import { createClient }    from '@/lib/supabase/server'
import { getUser }         from '@/services/user.service'
import { PageShell }       from '@/components/shared/PageShell'
import { SettingsForm }    from '@/features/settings/SettingsForm'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (!authUser) redirect('/login')

  const userProfile = await getUser(authUser.id).catch(() => null)

  return (
    <PageShell>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account</p>
      </div>

      <div className="max-w-md">
        <SettingsForm
          userId={authUser.id}
          email={authUser.email ?? ''}
          displayName={userProfile?.display_name ?? ''}
        />
      </div>
    </PageShell>
  )
}
