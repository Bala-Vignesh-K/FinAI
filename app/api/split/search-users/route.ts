import { NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"

export async function GET(req: Request) {
  try {
    // Authenticate the request
    const supabase = createServerSupabase()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const query = searchParams.get("q")?.trim()

    if (!query) {
      return NextResponse.json({ users: [] }, { status: 200 })
    }

    // Use admin client to search user_profiles
    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // First get user_profiles that match the mobile number search
    const { data: profiles, error } = await admin
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .ilike("mobile_number", `%${query}%`)
      .limit(20)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!profiles || profiles.length === 0) {
      return NextResponse.json({ users: [] }, { status: 200 })
    }

    // Filter to only include users who have auth accounts
    const validUsers = []
    for (const profile of profiles) {
      try {
        const { data: authUser, error: authError } = await admin.auth.admin.getUserById(profile.id)
        if (!authError && authUser?.user) {
          validUsers.push({
            full_name: profile.full_name,
            mobile_number: profile.mobile_number,
          })
        }
      } catch {
        // Skip users without auth accounts
        continue
      }
    }

    return NextResponse.json({ users: validUsers }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
