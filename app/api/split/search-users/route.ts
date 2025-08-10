import { NextResponse, type NextRequest } from "next/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

// GET /api/split/search-users?q=899
// Searches user_profiles.mobile_number with a partial match.
// Returns only full_name and mobile_number to the client (no user_id exposure).
export async function GET(req: NextRequest) {
  try {
    // Authenticate requester via server Supabase client (reads cookies)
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

    // Use Admin client to bypass RLS for search (safe because we only return public fields)
    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    const { data, error } = await admin
      .from("user_profiles")
      .select("full_name,mobile_number")
      .ilike("mobile_number", `%${q}%`)
      .order("mobile_number", { ascending: true })
      .limit(25)

    if (error) throw error

    return NextResponse.json({ users: data ?? [] }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
