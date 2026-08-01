import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'

type UserRow    = Database['public']['Tables']['users']['Row']
type UserUpdate = Database['public']['Tables']['users']['Update']
type ProfileRow = Database['public']['Tables']['creative_profiles']['Row']
type ProfileInsert = Database['public']['Tables']['creative_profiles']['Insert']

export type { UserRow, ProfileRow }

export async function getUser(userId: string): Promise<UserRow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .returns<UserRow[]>()
    .maybeSingle()

  if (error) throw new Error(`getUser: ${error.message}`)
  return data
}

export async function updateProfile(
  userId: string,
  updates: Pick<UserUpdate, 'display_name' | 'avatar_url'>
): Promise<UserRow> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('users')
    .update(updates as never)
    .eq('id', userId)
    .select('*')
    .returns<UserRow[]>()
    .single()

  if (error) throw new Error(`updateProfile: ${error.message}`)
  return data
}

export async function getOrCreateCreativeProfile(userId: string): Promise<ProfileRow> {
  const supabase = await createClient()

  const { data: existing } = await supabase
    .from('creative_profiles')
    .select('*')
    .eq('user_id', userId)
    .returns<ProfileRow[]>()
    .maybeSingle()

  if (existing) return existing

  const insert: ProfileInsert = {
    user_id:                 userId,
    style_preferences:       [],
    theme_preferences:       [],
    color_preferences:       [],
    composition_preferences: [],
    mood_preferences:        [],
    constraint_preferences:  [],
    signature_strength:      0,
  }

  const { data: created, error } = await supabase
    .from('creative_profiles')
    .insert(insert as never)
    .select('*')
    .returns<ProfileRow[]>()
    .single()

  if (error) throw new Error(`getOrCreateCreativeProfile: ${error.message}`)
  return created
}

export async function getCreativeProfile(userId: string): Promise<ProfileRow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('creative_profiles')
    .select('*')
    .eq('user_id', userId)
    .returns<ProfileRow[]>()
    .maybeSingle()

  if (error) throw new Error(`getCreativeProfile: ${error.message}`)
  return data
}
