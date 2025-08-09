import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(_req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: members, error } = await supabase
      .from("split_group_members")
      .select(
        "user_id, role, users: user_id ( id ), profile: user_profiles!inner(full_name, email, mobile_number, user_id)",
      )
      .eq("group_id", params.groupId)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    const shaped = (members || []).map((m: any) => ({
      user_id: m.user_id,
      role: m.role,
      full_name: m.profile?.full_name ?? null,
      email: m.profile?.email ?? null,
      mobile_number: m.profile?.mobile_number ?? null,
    }))

    return NextResponse.json({ members: shaped })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: { params: { groupId: string } }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { user_id } = await req.json()
    if (!user_id) return NextResponse.json({ error: "user_id required" }, { status: 400 })

    // Verify caller is admin of this group
    const { data: me, error: meErr } = await supabase
      .from("split_group_members")
      .select("role")
      .eq("group_id", params.groupId)
      .eq("user_id", user.id)
      .single()
    if (meErr || !me || me.role !== "admin") {
      return NextResponse.json({ error: "Only admins can add members" }, { status: 403 })
    }

    const { error } = await supabase
      .from("split_group_members")
      .insert({ group_id: params.groupId, user_id, role: "member" })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
