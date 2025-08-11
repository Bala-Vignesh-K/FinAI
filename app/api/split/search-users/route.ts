import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q")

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

    // Search users by mobile number (partial match)
    const { data: users, error } = await supabase
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .ilike("mobile_number", `%${query}%`)
      .neq("id", user.id) // Exclude current user
      .limit(10)

    if (error) {
      console.error("Search error:", error)
      return NextResponse.json({ error: "Search failed" }, { status: 500 })
    }

    return NextResponse.json({
      users: users.map((user) => ({
        full_name: user.full_name,
        mobile_number: user.mobile_number,
      })),
    })
  } catch (error) {
    console.error("Search users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
