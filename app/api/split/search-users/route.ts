import { NextResponse } from "next/server"
import { createClient as createAdmin } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

// GET /api/split/search-users?q=899
// Auth required. Searches user_profiles.mobile_number using partial match.
// Returns only full_name and mobile_number (no user_id exposure).
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get("q") || "").trim()
    if (!q) return NextResponse.json({ users: [] }, { status: 200 })

    // Validate session using the SSR client (reads cookies automatically).
    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Use Admin client for cross-tenant read with strict payload.
    const admin = createAdmin(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    const { data, error } = await admin
      .from("user_profiles")
      .select("full_name,mobile_number")
      .ilike("mobile_number", `%${q}%`)
      .order("full_name", { ascending: true })
      .limit(25)

    if (error) throw error

    // Return public fields only.
    return NextResponse.json(
      {
        users: (data || []).map((u) => ({
          full_name: u.full_name ?? "",
          mobile_number: u.mobile_number ?? "",
        })),
      },
      { status: 200 },
    )
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
