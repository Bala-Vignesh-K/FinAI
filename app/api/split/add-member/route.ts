import { NextResponse } from "next/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

// Body: { groupId: string, mobile_number: string }
// - Authenticates requester
// - Resolves mobile_number -> user_id, full_name via admin client (server-side only)
// - Inserts row into split_group_members (group_id, user_id, user_name, mobile_number, added_by)
export async function POST(req: Request) {
  try {
    const supabase = createServerSupabase()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { groupId, mobile_number } = (await req.json()) as {
      groupId?: string
      mobile_number?: string
    }

    if (!groupId || !mobile_number) {
      return NextResponse.json({ error: "Missing groupId or mobile_number" }, { status: 400 })
    }

    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // Find the target user by mobile number
    const { data: profile, error: profileErr } = await admin
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .eq("mobile_number", mobile_number)
      .single()

    if (profileErr || !profile) {
      return NextResponse.json({ error: "User not found for given mobile number" }, { status: 404 })
    }

    // Verify the user has an auth account to satisfy FK constraint
    try {
      const { data: authUser, error: authErr } = await admin.auth.admin.getUserById(profile.id)
      if (authErr || !authUser?.user) {
        return NextResponse.json({ error: "User account not found" }, { status: 404 })
      }
    } catch {
      return NextResponse.json({ error: "User account not found" }, { status: 404 })
    }

    // Prevent duplicates
    const { data: existing, error: existsErr } = await admin
      .from("split_group_members")
      .select("id")
      .eq("group_id", groupId)
      .eq("user_id", profile.id)
      .maybeSingle()

    if (existsErr) {
      return NextResponse.json({ error: existsErr.message }, { status: 500 })
    }
    if (existing) {
      return NextResponse.json({ ok: true, message: "Already a member" }, { status: 200 })
    }

    const { error: insertErr } = await admin.from("split_group_members").insert({
      group_id: groupId,
      user_id: profile.id,
      user_name: profile.full_name, // Use full_name from user_profiles, not email
      mobile_number: profile.mobile_number, // Store mobile_number from user_profiles
      added_by: user.id,
      joined_at: new Date().toISOString(),
    })

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to add member" }, { status: 500 })
  }
}
