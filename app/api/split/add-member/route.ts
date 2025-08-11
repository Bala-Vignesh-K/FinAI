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

    if (!memberMobiles || memberMobiles.length === 0) {
      return NextResponse.json({ error: "No members to add" }, { status: 400 })
    }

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
      return NextResponse.json({ error: "No valid users found" }, { status: 400 })
    }

    // Check if users are already members
    const { data: existingMembers } = await serviceClient
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .in(
        "user_id",
        selectedUsers.map((u) => u.id),
      )

    const existingUserIds = new Set(existingMembers?.map((m) => m.user_id) || [])

    // Filter out existing members
    const newMembers = selectedUsers
      .filter((user) => !existingUserIds.has(user.id))
      .map((user) => ({
        group_id: groupId,
        user_id: user.id,
        user_name: user.full_name,
        mobile_number: user.mobile_number,
        added_by: user.id,
      }))

    if (newMembers.length === 0) {
      return NextResponse.json({ error: "All selected users are already members" }, { status: 400 })
    }

    // Insert new members
    const { error: insertError } = await serviceClient.from("split_group_members").insert(newMembers)

    if (insertError) {
      console.error("Add member error:", insertError)

      if (insertError.code === "23503" && insertError.message.includes("user_id_fkey")) {
        return NextResponse.json(
          { error: "Database constraint error. Please run the FK update script first." },
          { status: 500 },
        )
      }

      return NextResponse.json({ error: "Failed to add members" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      addedCount: newMembers.length,
    })
  } catch (error) {
    console.error("Add member error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
