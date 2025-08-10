import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL as string
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string
const admin = createClient(supabaseUrl, serviceKey)

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const name: string = (body?.name || "").trim()
    const description: string | null = body?.description ?? null
    const memberMobiles: string[] = Array.isArray(body?.memberMobiles) ? body.memberMobiles : []

    if (!name) return NextResponse.json({ error: "Group name is required" }, { status: 400 })

    // Auth
    const accessToken =
      cookies().get("sb-access-token")?.value ||
      cookies().get("supabase-auth-token")?.value ||
      cookies().get("sb-access-token.0")?.value ||
      ""
    if (!accessToken) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { data: auth, error: authErr } = await admin.auth.getUser(accessToken)
    if (authErr || !auth?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const currentUserId = auth.user.id

    // Create group
    const { data: group, error: gErr } = await admin
      .from("split_groups")
      .insert({ name, description, created_by: currentUserId })
      .select("id")
      .single()
    if (gErr) throw gErr

    // Resolve members by mobile_number
    const mobilesSet = new Set(memberMobiles.filter(Boolean).map((m) => m.trim()))
    // Ensure creator is a member too
    const { data: meProfile } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("id", currentUserId)
      .single()

    const membersToInsert: any[] = []
    if (meProfile) {
      membersToInsert.push({
        group_id: group.id,
        user_id: meProfile.id,
        user_name: meProfile.full_name,
        mobile_number: meProfile.mobile_number,
        added_by: currentUserId,
      })
      // prevent duplicate if creator's mobile is also in the selection
      if (meProfile.mobile_number) mobilesSet.delete(meProfile.mobile_number)
    }

    if (mobilesSet.size > 0) {
      const { data: candidates, error: mErr } = await admin
        .from("user_profiles")
        .select("id,full_name,mobile_number")
        .in("mobile_number", Array.from(mobilesSet))
      if (mErr) throw mErr

      for (const u of candidates || []) {
        membersToInsert.push({
          group_id: group.id,
          user_id: u.id,
          user_name: u.full_name,
          mobile_number: u.mobile_number,
          added_by: currentUserId,
        })
      }
    }

    if (membersToInsert.length > 0) {
      const { error: insertErr } = await admin.from("split_group_members").insert(membersToInsert)
      if (insertErr) throw insertErr
    }

    return NextResponse.json({ ok: true, groupId: group.id }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
