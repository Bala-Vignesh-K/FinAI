import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@supabase/supabase-js"

export async function POST(request: NextRequest) {
  try {
    const { groupId, memberMobiles } = await request.json()

    const supabase = createClient()

    // Get current user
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

    // Get user profiles for selected mobile numbers
    const { data: selectedUsers, error: usersError } = await serviceClient
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .in("mobile_number", memberMobiles)

    if (usersError) {
      console.error("Users fetch error:", usersError)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    if (!selectedUsers || selectedUsers.length === 0) {
      return NextResponse.json({ error: "No users found" }, { status: 404 })
    }

    // Prepare members array
    const members = selectedUsers.map((selectedUser) => ({
      group_id: groupId,
      user_id: selectedUser.id,
      user_name: selectedUser.full_name,
      mobile_number: selectedUser.mobile_number,
      added_by: user.id,
      joined_at: new Date().toISOString(),
    }))

    // Insert members
    const { error: membersError } = await serviceClient.from("split_group_members").insert(members)

    if (membersError) {
      console.error("Members insert error:", membersError)
      return NextResponse.json({ error: "Failed to add members" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Added ${selectedUsers.length} member(s) to group`,
    })
  } catch (error) {
    console.error("Add member error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
