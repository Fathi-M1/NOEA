// app/api/user/profile/route.ts
// PATCH /api/user/profile — update the authenticated user's display name.

import { NextResponse }    from 'next/server'
import { createClient }    from '@/lib/supabase/server'
import { updateProfile }   from '@/services/user.service'
import type { ApiError }   from '@/types/api.types'

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    const err: ApiError = { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }
    return NextResponse.json(err, { status: 401 })
  }

  let body: { displayName?: string }
  try {
    body = await request.json() as { displayName?: string }
  } catch {
    const err: ApiError = { success: false, error: { code: 'INVALID_JSON', message: 'Invalid JSON' } }
    return NextResponse.json(err, { status: 400 })
  }

  const displayName = typeof body.displayName === 'string'
    ? body.displayName.trim().slice(0, 100)
    : undefined

  try {
    const updated = await updateProfile(user.id, { display_name: displayName ?? null })
    return NextResponse.json({ success: true, data: { displayName: updated.display_name } })
  } catch (err) {
    const msg: ApiError = { success: false, error: { code: 'DB_ERROR', message: String(err) } }
    return NextResponse.json(msg, { status: 500 })
  }
}
