import { NextResponse } from "next/server"
import { createClient as createAdmin } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

// POST /api/split/create-group
// Body: { name: string, description?: string | null, memberMobiles?: string[] }  // also accepts member_mobiles
// Behavior:
// - Auth required.
// - Inserts into split_groups with created_by = auth user id.
// - Resolves each mobile_number to user_id, user_name (from user_profiles.full_name) and mobile_number.
// - Inserts rows into split_group_members for creator + all resolved members.
export async function POST(req: Request) {
  try {
    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const rawName: unknown = body?.name
    const rawDesc: unknown = body?.description
    const rawMembersA: unknown = body?.memberMobiles
    const rawMembersB: unknown = body?.member_mobiles

    const name = typeof rawName === "string" ? rawName.trim() : ""
    const description = typeof rawDesc === "string" && rawDesc.trim().length > 0 ? (rawDesc as string).trim() : null
    const memberMobilesInput: unknown[] = Array.isArray(rawMembersA)
      ? rawMembersA
      : Array.isArray(rawMembersB)
        ? rawMembersB
        : []

    if (!name) return NextResponse.json({ error: "Group name is required" }, { status: 400 })

    const memberMobiles = Array.from(
      new Set(
        (memberMobilesInput as string[])
          .filter(Boolean)
          .map((m) => m.trim())
          .filter((m) => m.length > 0),
      ),
    )

    const admin = createAdmin(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // 1) Create group
    const { data: group, error: gErr } = await admin
      .from("split_groups")
      .insert({ name, description, created_by: user.id })
      .select("id")
      .single()
    if (gErr) throw gErr

    const groupId = group.id as string

    // 2) Fetch creator profile
    const { data: creatorProfile, error: creatorErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("id", user.id)
      .single()
    if (creatorErr) throw creatorErr

    // 3) Fetch selected member profiles (by mobile_number)
    let membersProfiles: { id: string; full_name: string; mobile_number: string }[] = []
    if (memberMobiles.length > 0) {
      const { data: profiles, error: pErr } = await admin
        .from("user_profiles")
        .select("id,full_name,mobile_number")
        .in("mobile_number", memberMobiles)
      if (pErr) throw pErr
      membersProfiles = profiles || []
    }

    // 4) Build payload (dedupe by user_id)
    const insertMap = new Map<string, { user_id: string; user_name: string; mobile_number: string }>()
    insertMap.set(creatorProfile.id, {
      user_id: creatorProfile.id,
      user_name: creatorProfile.full_name,
      mobile_number: creatorProfile.mobile_number,
    })
    for (const u of membersProfiles) {
      insertMap.set(u.id, { user_id: u.id, user_name: u.full_name, mobile_number: u.mobile_number })
    }

    const membersPayload = Array.from(insertMap.values()).map((u) => ({
      group_id: groupId,
      user_id: u.user_id,
      user_name: u.user_name,
      mobile_number: u.mobile_number,
      added_by: user.id,
      joined_at: new Date().toISOString(),
    }))

    if (membersPayload.length > 0) {
      const { error: mErr } = await admin.from("split_group_members").insert(membersPayload)
      if (mErr) throw mErr
    }

    return NextResponse.json({ ok: true, groupId }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
