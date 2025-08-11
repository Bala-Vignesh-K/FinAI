import { NextResponse } from "next/server"
import { createClient as createAdmin } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

export async function POST(req: Request) {
  try {
    // Authenticate request
    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Parse body
    const body = await req.json().catch(() => ({}))
    const name = typeof body?.name === "string" ? body.name.trim() : ""
    const description =
      typeof body?.description === "string" && body.description.trim().length > 0 ? body.description.trim() : null
    const memberMobiles = Array.isArray(body?.memberMobiles)
      ? body.memberMobiles.filter(Boolean).map((m: string) => m.trim())
      : []

    if (!name) return NextResponse.json({ error: "Group name is required" }, { status: 400 })

    const admin = createAdmin(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // Create group
    const { data: group, error: gErr } = await admin
      .from("split_groups")
      .insert({ name, description, created_by: user.id })
      .select("id")
      .single()
    if (gErr) throw gErr
    const groupId = group.id as string

    // Fetch creator profile
    const { data: creatorProfile } = await admin
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .eq("id", user.id)
      .limit(1)
      .maybeSingle()

    const creatorName = creatorProfile?.full_name ?? "Member"
    const creatorMobile = creatorProfile?.mobile_number ?? null

    // Build members to insert - start with creator
    const membersToInsert = [
      {
        group_id: groupId,
        user_id: user.id,
        user_name: creatorName,
        mobile_number: creatorMobile,
        added_by: user.id,
        joined_at: new Date().toISOString(),
      },
    ]

    // Add selected members if any
    if (memberMobiles.length > 0) {
      // Get user profiles for the mobile numbers
      const { data: profiles, error: pErr } = await admin
        .from("user_profiles")
        .select("id, full_name, mobile_number")
        .in("mobile_number", memberMobiles)

      if (pErr) throw pErr

      // Add each valid member
      for (const profile of profiles || []) {
        if (profile.id !== user.id) {
          // Don't duplicate creator
          membersToInsert.push({
            group_id: groupId,
            user_id: profile.id,
            user_name: profile.full_name,
            mobile_number: profile.mobile_number,
            added_by: user.id,
            joined_at: new Date().toISOString(),
          })
        }
      }
    }

    // Insert all members
    const { error: insertErr } = await admin.from("split_group_members").insert(membersToInsert)
    if (insertErr) {
      console.error("Insert error:", insertErr)
      throw insertErr
    }

    return NextResponse.json({ ok: true, groupId }, { status: 200 })
  } catch (e: any) {
    console.error("Create group error:", e)
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
