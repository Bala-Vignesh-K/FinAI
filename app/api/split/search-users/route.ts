import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@supabase/supabase-js"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q")

    if (!query || query.length < 1) {
      return NextResponse.json({ users: [] })
    }

    const supabase = createClient()

    // Get current user for authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Create service role client for database operations
    const serviceClient = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    )

    // Search for users by mobile number in user_profiles
    const { data: profiles, error: profilesError } = await serviceClient
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .ilike("mobile_number", `%${query}%`)
      .neq("id", user.id) // Exclude current user
      .limit(10)

    if (profilesError) {
      console.error("Profiles search error:", profilesError)
      return NextResponse.json({ error: "Search failed" }, { status: 500 })
    }

    // Verify these users exist in auth.users to avoid FK constraint issues
    const validUsers = []
    for (const profile of profiles || []) {
      try {
        const { data: authUser, error: authUserError } = await serviceClient.auth.admin.getUserById(profile.id)
        if (!authUserError && authUser?.user) {
          validUsers.push({
            full_name: profile.full_name,
            mobile_number: profile.mobile_number,
          })
        }
      } catch (error) {
        // Skip users that don't exist in auth.users
        console.log(`User ${profile.id} not found in auth.users, skipping`)
      }
    }

    return NextResponse.json({ users: validUsers })
  } catch (error) {
    console.error("Search users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
