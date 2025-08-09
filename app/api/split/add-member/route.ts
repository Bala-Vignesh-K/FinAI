import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const groupId: string = body?.groupId
    const mobile: string = body?.mobile_number
    if (!groupId || !mobile)
      return NextResponse.json({ error: "groupId and mobile_number are required" }, { status: 400 })

    const cookieStore = cookies()
    const supa = createServerClient(cookieStore)
    const {
      data: { user },
    } = await supa.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

    // Ensure requester is a member of the group
    const { data: meMember, error: mmErr } = await admin
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .maybeSingle()
    if (mmErr) throw mmErr
    if (!meMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    // Resolve mobile -> user
    const { data: target, error: tErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("mobile_number", mobile)
      .single()
    if (tErr) return NextResponse.json({ error: "User not found" }, { status: 404 })

    // Check if already member
    const { data: existing } = await admin
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .eq("user_id", target.id)
      .maybeSingle()
    if (existing) return NextResponse.json({ ok: true }) // idempotent

    const { error: insErr } = await admin.from("split_group_members").insert({
      group_id: groupId,
      user_id: target.id,
      user_name: target.full_name,
      mobile_number: target.mobile_number,
      added_by: user.id,
    })
    if (insErr) throw insErr

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to add member" }, { status: 500 })
  }
}
