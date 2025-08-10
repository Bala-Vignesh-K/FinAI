import { NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"

// POST /api/split/create-group
// Body: { name: string, description?: string, member_mobiles: string[] }
// Creates a row in split_groups (created_by = current user_id)
// Inserts rows into split_group_members for creator + each member in member_mobiles.
// Uses user_profiles to resolve user_id, full_name, mobile_number.
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string
      description?: string
      member_mobiles?: string[]
    }

    const name = (body.name || "").trim()
    const description = (body.description || "").trim()
    const memberMobiles = Array.from(new Set((body.member_mobiles || []).map((m) => (m || "").trim()))).filter(Boolean)

    if (!name) return NextResponse.json({ error: "Group name is required" }, { status: 400 })

    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // 1) Create group
    const { data: groupRow, error: groupErr } = await admin
      .from("split_groups")
      .insert({ name, description: description || null, created_by: user.id })
      .select("id")
      .single()
    if (groupErr) throw groupErr
    const groupId = groupRow.id as string

    // 2) Resolve members: include creator as a member
    // fetch profiles for unique mobiles + creator's profile by id
    // First fetch by mobiles
    let profileMobiles: { id: string; full_name: string; mobile_number: string }[] = []
    if (memberMobiles.length > 0) {
      const { data: profilesByMobile, error: profilesErr } = await admin
        .from("user_profiles")
        .select("id,full_name,mobile_number")
        .in("mobile_number", memberMobiles)
      if (profilesErr) throw profilesErr
      profileMobiles = profilesByMobile || []
    }

    // Fetch creator profile by id to get name/mobile
    const { data: creatorProfile, error: creatorErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("id", user.id)
      .single()
    if (creatorErr) throw creatorErr

    // Build unique users to insert (dedupe by id)
    const usersToInsertMap = new Map<string, { user_id: string; user_name: string; mobile_number: string }>()
    usersToInsertMap.set(creatorProfile.id, {
      user_id: creatorProfile.id,
      user_name: creatorProfile.full_name,
      mobile_number: creatorProfile.mobile_number,
    })
    for (const p of profileMobiles) {
      usersToInsertMap.set(p.id, { user_id: p.id, user_name: p.full_name, mobile_number: p.mobile_number })
    }

    const membersPayload = Array.from(usersToInsertMap.values()).map((u) => ({
      group_id: groupId,
      user_id: u.user_id,
      user_name: u.user_name,
      mobile_number: u.mobile_number,
      added_by: user.id,
      joined_at: new Date().toISOString(),
    }))

    if (membersPayload.length > 0) {
      const { error: memberErr } = await admin.from("split_group_members").insert(membersPayload)
      if (memberErr) throw memberErr
    }

    return NextResponse.json({ ok: true, groupId }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
