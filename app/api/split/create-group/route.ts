import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const name: string = (body?.name || "").trim()
    const description: string | null = body?.description || null
    const memberMobiles: string[] = Array.isArray(body?.memberMobiles) ? body.memberMobiles : []

    if (!name) return NextResponse.json({ error: "Group name is required" }, { status: 400 })

    // Auth user
    const cookieStore = cookies()
    const supa = createServerClient(cookieStore)
    const {
      data: { user },
    } = await supa.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

    // Create group
    const { data: group, error: gErr } = await admin
      .from("split_groups")
      .insert({ name, description, created_by: user.id })
      .select("id,name")
      .single()
    if (gErr) throw gErr

    // Resolve current user's mobile and name
    const { data: me, error: meErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("id", user.id)
      .single()
    if (meErr) throw meErr

    // Prepare members (include creator)
    const addMobiles = [...new Set([...(memberMobiles || [])])].filter(Boolean)
    // Resolve mobiles -> users
    const membersToInsert: any[] = [
      {
        group_id: group.id,
        user_id: me.id,
        user_name: me.full_name,
        mobile_number: me.mobile_number,
        added_by: user.id,
      },
    ]

    if (addMobiles.length > 0) {
      const { data: usersByMobile, error: uErr } = await admin
        .from("user_profiles")
        .select("id,full_name,mobile_number")
        .in("mobile_number", addMobiles)
      if (uErr) throw uErr
      ;(usersByMobile || []).forEach((u) => {
        if (u.id !== me.id) {
          membersToInsert.push({
            group_id: group.id,
            user_id: u.id,
            user_name: u.full_name,
            mobile_number: u.mobile_number,
            added_by: user.id,
          })
        }
      })
    }

    if (membersToInsert.length > 0) {
      const { error: mErr } = await admin.from("split_group_members").insert(membersToInsert)
      if (mErr) throw mErr
    }

    return NextResponse.json({ ok: true, group: { id: group.id, name: group.name } })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
