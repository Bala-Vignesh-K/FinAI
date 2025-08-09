import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const id = req.nextUrl.searchParams.get("id")

    if (id) {
      // Single group
      const { data: group, error } = await supabase
        .from("split_groups")
        .select("id,name,created_at")
        .eq("id", id)
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ group })
    }

    // Groups where user is a member
    const { data, error } = await supabase
      .from("split_groups")
      .select("id,name,created_at")
      .in("id", supabase.from("split_group_members").select("group_id").eq("user_id", user.id) as any)
    // work around: fetch via join
    if (error) {
      // fallback join
      const { data: groups, error: jerr } = await supabase
        .from("split_groups")
        .select("id,name,created_at")
        .order("created_at", { ascending: false })
      if (jerr) return NextResponse.json({ error: jerr.message }, { status: 400 })
      // filter by membership
      const { data: mems } = await supabase.from("split_group_members").select("group_id").eq("user_id", user.id)
      const ids = new Set((mems || []).map((m) => m.group_id))
      return NextResponse.json({ groups: (groups || []).filter((g) => ids.has(g.id)) })
    }
    return NextResponse.json({ groups: data || [] })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { name } = await req.json()
    if (!name || !name.trim()) return NextResponse.json({ error: "Name is required" }, { status: 400 })

    const { data: group, error } = await supabase
      .from("split_groups")
      .insert({ name, created_by: user.id })
      .select()
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    // creator becomes admin member
    await supabase.from("split_group_members").insert({ group_id: group.id, user_id: user.id, role: "admin" })

    return NextResponse.json({ group })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
