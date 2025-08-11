import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const { name, description, memberMobiles } = await request.json()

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

    // Get creator's profile from user_profiles table
    const { data: creatorProfile, error: creatorError } = await serviceClient
      .from("user_profiles")
      .select("user_id, full_name, mobile_number")
      .eq("user_id", user.id)
      .single()

    if (creatorError || !creatorProfile) {
      console.error("Creator profile error:", creatorError)
      return NextResponse.json({ error: "Creator profile not found" }, { status: 400 })
    }

    // Create the group
    const { data: group, error: groupError } = await serviceClient
      .from("split_groups")
      .insert({
        name: name.trim(),
        description: description?.trim() || null,
        created_by: user.id,
      })
      .select()
      .single()

    if (groupError || !group) {
      console.error("Group creation error:", groupError)
      return NextResponse.json({ error: "Failed to create group" }, { status: 500 })
    }

    // Prepare members array starting with creator
    const members = [
      {
        group_id: group.id,
        user_id: creatorProfile.user_id,
        user_name: creatorProfile.full_name,
        mobile_number: creatorProfile.mobile_number,
        added_by: user.id,
      },
    ]

    // Add selected members if any
    if (memberMobiles && memberMobiles.length > 0) {
      // Get user profiles for selected mobile numbers
      const { data: selectedUsers, error: usersError } = await serviceClient
        .from("user_profiles")
        .select("user_id, full_name, mobile_number")
        .in("mobile_number", memberMobiles)

      if (usersError) {
        console.error("Selected users fetch error:", usersError)
        // Continue with just creator if member fetch fails
      } else if (selectedUsers && selectedUsers.length > 0) {
        // Add selected members to the members array
        selectedUsers.forEach((selectedUser) => {
          members.push({
            group_id: group.id,
            user_id: selectedUser.user_id,
            user_name: selectedUser.full_name,
            mobile_number: selectedUser.mobile_number,
            added_by: user.id,
          })
        })
      }
    }

    // Insert all members
    const { error: membersError } = await serviceClient.from("split_group_members").insert(members)

    if (membersError) {
      console.error("Members insert error:", membersError)
      // Try to delete the created group if member insertion fails
      await serviceClient.from("split_groups").delete().eq("id", group.id)
      return NextResponse.json({ error: "Failed to add members to group" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      group: {
        id: group.id,
        name: group.name,
        description: group.description,
        memberCount: members.length,
      },
    })
  } catch (error) {
    console.error("Create group error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
