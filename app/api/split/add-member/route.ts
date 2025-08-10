import { NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"

// POST /api/split/add-member
// Body: { groupId: string, mobile_number: string }
// Requires current user to be a member of the group.
export async function POST(req: Request) {
  try {
    const { groupId, mobile_number } = (await req.json()) as { groupId?: string; mobile_number?: string }
    if (!groupId || !mobile_number) {
      return NextResponse.json({ error: "groupId and mobile_number are required" }, { status: 400 })
    }

    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // Verify current user is a member of the group
    const { data: membership, error: memErr } = await admin
      .from("split_group_members")
      .select("id")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .maybeSingle()
    if (memErr) throw memErr
    if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    // Resolve target user by mobile number
    const { data: target, error: targetErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("mobile_number", mobile_number)
      .single()
    if (targetErr) return NextResponse.json({ error: "User not found" }, { status: 404 })

    // Check if already a member
    const { data: existing, error: existingErr } = await admin
      .from("split_group_members")
      .select("id")
      .eq("group_id", groupId)
      .eq("user_id", target.id)
      .maybeSingle()
    if (existingErr) throw existingErr
    if (existing) return NextResponse.json({ ok: true, alreadyMember: true }, { status: 200 })

    const { error: insertErr } = await admin.from("split_group_members").insert({
      group_id: groupId,
      user_id: target.id,
      user_name: target.full_name,
      mobile_number: target.mobile_number,
      added_by: user.id,
      joined_at: new Date().toISOString(),
    })
    if (insertErr) throw insertErr

    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to add member" }, { status: 500 })
  }
}
