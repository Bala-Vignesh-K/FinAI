import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@supabase/supabase-js"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q")?.trim()

    if (!query) {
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

    // Search for users by mobile number in user_profiles table
    const { data: users, error: searchError } = await serviceClient
      .from("user_profiles")
      .select("user_id, full_name, mobile_number")
      .ilike("mobile_number", `%${query}%`)
      .neq("user_id", user.id) // Exclude current user
      .limit(10)

    if (searchError) {
      console.error("Search error:", searchError)
      return NextResponse.json({ error: "Search failed" }, { status: 500 })
    }

    // Return only full_name and mobile_number (not user_id for privacy)
    return NextResponse.json({
      users: (users || []).map((user) => ({
        full_name: user.full_name,
        mobile_number: user.mobile_number,
      })),
    })
  } catch (error) {
    console.error("Search users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
