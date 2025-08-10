import { NextResponse } from "next/server"
import { createClient as serverClient } from "@/lib/supabase/server"
import { createClient } from "@supabase/supabase-js"
import crypto from "crypto"

function verifyRef(ref: string) {
  const [payload, sig] = ref.split(".")
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const id = Buffer.from(payload, "base64url").toString("utf8")
  const expected = crypto.createHmac("sha256", key).update(id).digest("hex").slice(0, 16)
  if (sig !== expected) return null
  return id
}

export async function POST(req: Request) {
  try {
    const { name, description, memberRefs } = await req.json()
    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 })
    }

    const supaServer = serverClient()
    const {
      data: { user },
    } = await supaServer.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

    // Create group
    const { data: group, error: gErr } = await admin
      .from("split_groups")
      .insert({ name: name.trim(), description: description || null, created_by: user.id })
      .select("id,name")
      .single()
    if (gErr) throw gErr

    // Resolve members by refs -> user_ids
    const refs: string[] = Array.isArray(memberRefs) ? memberRefs : []
    const userIds = refs.map((r) => verifyRef(r)).filter((id): id is string => !!id)

    // Load current user profile
    const { data: me, error: meErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .eq("id", user.id)
      .single()
    if (meErr) throw meErr

    // Load other members by user_id
    let others: any[] = []
    if (userIds.length) {
      const { data, error } = await admin.from("user_profiles").select("id,full_name,mobile_number").in("id", userIds)
      if (error) throw error
      others = data || []
    }

    const rows = [
      {
        group_id: group.id,
        user_id: me.id,
        user_name: me.full_name,
        mobile_number: me.mobile_number,
        added_by: user.id,
      },
      ...others
        .filter((u) => u.id !== me.id)
        .map((u) => ({
          group_id: group.id,
          user_id: u.id,
          user_name: u.full_name,
          mobile_number: u.mobile_number,
          added_by: user.id,
        })),
    ]

    if (rows.length) {
      const { error: mErr } = await admin.from("split_group_members").insert(rows)
      if (mErr) throw mErr
    }

    return NextResponse.json({ ok: true, group: { id: group.id, name: group.name } })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create group" }, { status: 500 })
  }
}
