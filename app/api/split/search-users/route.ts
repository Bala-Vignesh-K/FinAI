import { NextResponse, type NextRequest } from "next/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

// This route performs a partial search on user_profiles.mobile_number.
// Security:
// - We authenticate the requester using the server Supabase client (reads cookies).
// - We return only full_name and mobile_number to the client.
// - We DO NOT expose user_id to the client. Downstream inserts resolve user_id on the server.
export async function GET(req: NextRequest) {
  try {
    const supabase = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser()

    if (authErr || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const q = (searchParams.get("q") || "").trim()
    if (!q) return NextResponse.json({ users: [] }, { status: 200 })

    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    const { data, error } = await admin
      .from("user_profiles")
      .select("full_name,mobile_number")
      .ilike("mobile_number", `%${q}%`)
      .order("mobile_number", { ascending: true })
      .limit(25)

    if (error) throw error

    // Do not include user_id here. We resolve IDs server-side when adding members/creating groups.
    return NextResponse.json({ users: data ?? [] }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
