import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL as string
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string
const admin = createClient(supabaseUrl, serviceKey)

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const groupId: string = body?.groupId
    const mobile_number: string = (body?.mobile_number || "").trim()
    if (!groupId || !mobile_number)
      return NextResponse.json({ error: "groupId and mobile_number required" }, { status: 400 })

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

    // Resolve user by mobile
    const { data: userProfile, error: uErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("mobile_number", mobile_number)
      .single()
    if (uErr || !userProfile) return NextResponse.json({ error: "User not found" }, { status: 404 })

    // Check if already member
    const { data: existing } = await admin
      .from("split_group_members")
      .select("id")
      .eq("group_id", groupId)
      .eq("user_id", userProfile.id)
      .maybeSingle()
    if (existing) return NextResponse.json({ ok: true, already: true }, { status: 200 })

    const { error: insertErr } = await admin.from("split_group_members").insert({
      group_id: groupId,
      user_id: userProfile.id,
      user_name: userProfile.full_name,
      mobile_number: userProfile.mobile_number,
      added_by: currentUserId,
    })
    if (insertErr) throw insertErr

    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to add member" }, { status: 500 })
  }
}
