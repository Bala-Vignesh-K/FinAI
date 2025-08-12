import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { name, memberMobiles } = await request.json()

    if (!name?.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 })
    }

    // Get current user's profile - fix the query to use correct field
    const { data: currentUserProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name, mobile_number")
      .eq("user_id", user.id)
      .single()

    if (profileError || !currentUserProfile) {
      console.error("Profile error:", profileError)
      return NextResponse.json({ error: "User profile not found" }, { status: 400 })
    }

    // Create the group
    const { data: group, error: groupError } = await supabase
      .from("split_groups")
      .insert({
        name: name.trim(),
        created_by: user.id,
      })
      .select()
      .single()

    if (groupError) {
      console.error("Group creation error:", groupError)
      return NextResponse.json({ error: "Failed to create group" }, { status: 500 })
    }

    // Add creator as first member
    const membersToAdd = [
      {
        group_id: group.id,
        user_id: currentUserProfile.user_id,
        user_name: currentUserProfile.full_name,
        mobile_number: currentUserProfile.mobile_number,
      },
    ]

    // Add selected members if any
    if (memberMobiles && memberMobiles.length > 0) {
      const { data: selectedUsers, error: usersError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name, mobile_number")
        .in("mobile_number", memberMobiles)

      if (usersError) {
        console.error("Users fetch error:", usersError)
        return NextResponse.json({ error: "Failed to fetch selected users" }, { status: 500 })
      }

      // Add selected users to members list
      selectedUsers?.forEach((userProfile) => {
        // Don't add creator twice
        if (userProfile.user_id !== currentUserProfile.user_id) {
          membersToAdd.push({
            group_id: group.id,
            user_id: userProfile.user_id,
            user_name: userProfile.full_name,
            mobile_number: userProfile.mobile_number,
          })
        }
      })
    }

    // Insert all members
    const { error: membersError } = await supabase.from("split_group_members").insert(membersToAdd)

    if (membersError) {
      console.error("Members insertion error:", membersError)
      // Try to clean up the group if member insertion fails
      await supabase.from("split_groups").delete().eq("id", group.id)
      return NextResponse.json({ error: "Failed to add members to group" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      group: {
        id: group.id,
        name: group.name,
        memberCount: membersToAdd.length,
      },
    })
  } catch (error) {
    console.error("Create group error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
