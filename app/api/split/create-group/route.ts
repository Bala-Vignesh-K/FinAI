import { NextResponse } from "next/server"
import { createClient as createAdmin } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

export async function POST(req: Request) {
  try {
    // 1) Authenticate request
    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // 2) Parse and validate body
    const body = await req.json().catch(() => ({}))
    const rawName = body?.name
    const rawDesc = body?.description
    const rawMembersA = body?.memberMobiles
    const rawMembersB = body?.member_mobiles

    const name = typeof rawName === "string" ? rawName.trim() : ""
    const description = typeof rawDesc === "string" && rawDesc.trim().length > 0 ? rawDesc.trim() : null

    const memberMobiles = Array.from(
      new Set(
        (Array.isArray(rawMembersA) ? rawMembersA : Array.isArray(rawMembersB) ? rawMembersB : [])
          .filter(Boolean)
          .map((m: string) => m.trim())
          .filter((m: string) => m.length > 0),
      ),
    )

    if (!name) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 })
    }

    // 3) Admin client for DB writes and unrestricted reads
    const admin = createAdmin(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // 4) Create group (expects exactly one row back)
    const { data: group, error: gErr } = await admin
      .from("split_groups")
      .insert({ name, description, created_by: user.id })
      .select("id")
      .single()
    if (gErr) throw gErr
    const groupId = group.id as string

    // 5) Fetch creator profile safely (avoid .single() errors)
    const { data: creatorProfile, error: creatorProfileErr } = await admin
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .eq("id", user.id)
      .limit(1)
      .maybeSingle()

    // If user has no profile row (or multiple existed historically), proceed with safe fallbacks
    const creatorName =
      creatorProfile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? user.email ?? "Member"
    const creatorMobile = creatorProfile?.mobile_number ?? null

    // 6) Resolve selected members by mobile_number
    let membersProfiles: { id: string; full_name: string; mobile_number: string | null }[] | null = null
    if (memberMobiles.length > 0) {
      const { data: profiles, error: pErr } = await admin
        .from("user_profiles")
        .select("id, full_name, mobile_number")
        .in("mobile_number", memberMobiles)
      if (pErr) throw pErr
      membersProfiles = profiles ?? []
    }

    // 7) Build members payload (dedupe by user_id)
    const map = new Map<string, { user_id: string; user_name: string; mobile_number: string | null }>()

    map.set(user.id, {
      user_id: user.id,
      user_name: creatorName,
      mobile_number: creatorMobile,
    })

    for (const u of membersProfiles || []) {
      // Skip if same as creator
      if (u.id === user.id) continue
      map.set(u.id, {
        user_id: u.id,
        user_name: u.full_name,
        mobile_number: u.mobile_number ?? null,
      })
    }

    const payload = Array.from(map.values()).map((u) => ({
      group_id: groupId,
      user_id: u.user_id,
      user_name: u.user_name,
      mobile_number: u.mobile_number,
      added_by: user.id,
      joined_at: new Date().toISOString(),
    }))

    if (payload.length > 0) {
      const { error: insertErr } = await admin.from("split_group_members").insert(payload)
      if (insertErr) throw insertErr
    }

    return NextResponse.json({ ok: true, groupId }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
