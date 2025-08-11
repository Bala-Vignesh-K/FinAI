import { NextResponse } from "next/server"
import { createClient as createAdmin } from "@supabase/supabase-js"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

export async function GET(req: Request) {
  try {
    const supabase = createServerSupabase()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const query = searchParams.get("q")?.trim() || ""

    if (!query) {
      return NextResponse.json({ users: [] }, { status: 200 })
    }

    const admin = createAdmin(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // Search user_profiles by mobile_number (partial match)
    const { data: profiles, error } = await admin
      .from("user_profiles")
      .select("full_name, mobile_number")
      .ilike("mobile_number", `%${query}%`)
      .limit(10)

    if (error) throw error

    return NextResponse.json({ users: profiles || [] }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
