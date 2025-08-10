import { NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"

// GET /api/split/my-groups
// Returns split_groups where the requester is a member (via split_group_members).
export async function GET() {
  try {
    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    const { data: groups, error } = await admin
      .from("split_groups")
      .select("id,name,description")
      .in(
        "id",
        // subquery emulation with 2 requests: first get group_ids, then fetch groups
        (await admin.from("split_group_members").select("group_id").eq("user_id", user.id)).data?.map(
          (r: any) => r.group_id,
        ) || [],
      )

    if (error) throw error

    return NextResponse.json({ groups: groups || [] }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to fetch groups" }, { status: 500 })
  }
}
