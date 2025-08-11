import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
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

    // Verify user has permission to add members to this group
    const { data: groupMember, error: memberError } = await serviceClient
      .from("split_group_members")
      .select("group_id")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle()

    if (memberError || !groupMember) {
      return NextResponse.json({ error: "You are not a member of this group" }, { status: 403 })
    }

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

    // Check which users are already members
    const { data: existingMembers, error: existingError } = await serviceClient
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .in("user_id", selectedUsers?.map((u) => u.id) || [])

    if (existingError) {
      console.error("Existing members check error:", existingError)
      return NextResponse.json({ error: "Failed to check existing members" }, { status: 500 })
    }

    const existingUserIds = new Set(existingMembers?.map((m) => m.user_id) || [])

    // Prepare new members array
    const newMembers = []

    // Verify each selected user exists in auth.users and is not already a member
    for (const selectedUser of selectedUsers || []) {
      if (!existingUserIds.has(selectedUser.id)) {
        try {
          const { data: authUser, error: authUserError } = await serviceClient.auth.admin.getUserById(selectedUser.id)
          if (!authUserError && authUser?.user) {
            newMembers.push({
              group_id: groupId,
              user_id: selectedUser.id,
              user_name: selectedUser.full_name,
              mobile_number: selectedUser.mobile_number,
              added_by: user.id,
            })
          } else {
            console.log(`User ${selectedUser.id} not found in auth.users, skipping`)
          }
        } catch (error) {
          console.log(`Error verifying user ${selectedUser.id}, skipping:`, error)
        }
      }
    }

    if (newMembers.length === 0) {
      return NextResponse.json({ error: "No new members to add" }, { status: 400 })
    }

    // Insert new members
    const { error: insertError } = await serviceClient.from("split_group_members").insert(newMembers)

    if (insertError) {
      console.error("Members insert error:", insertError)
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
