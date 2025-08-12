import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { name, description, memberMobiles } = await request.json()

    if (!name?.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 })
    }

    // Get current user's profile
    const { data: currentUserProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name, mobile_number")
      .eq("user_id", user.id)
      .single()

    if (profileError || !currentUserProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    // Create the group
    const { data: group, error: groupError } = await supabase
      .from("split_groups")
      .insert({
        name: name.trim(),
        description: description?.trim() || null,
        created_by: user.id,
      })
      .select()
      .single()

    if (groupError) {
      console.error("Error creating group:", groupError)
      return NextResponse.json({ error: "Failed to create group" }, { status: 500 })
    }

    // Add current user as a member
    const membersToAdd = [
      {
        group_id: group.id,
        user_id: user.id,
        user_name: currentUserProfile.full_name,
        mobile_number: currentUserProfile.mobile_number,
        added_by: user.id,
      },
    ]

    // Add other members if provided
    if (memberMobiles && memberMobiles.length > 0) {
      // Get profiles for the provided mobile numbers
      const { data: memberProfiles, error: memberError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name, mobile_number")
        .in("mobile_number", memberMobiles)

      if (memberError) {
        console.error("Error fetching member profiles:", memberError)
        return NextResponse.json({ error: "Failed to fetch member profiles" }, { status: 500 })
      }

      // Add found members
      for (const profile of memberProfiles || []) {
        membersToAdd.push({
          group_id: group.id,
          user_id: profile.user_id,
          user_name: profile.full_name,
          mobile_number: profile.mobile_number,
          added_by: user.id,
        })
      }
    }

    // Insert all members
    const { error: membersError } = await supabase.from("split_group_members").insert(membersToAdd)

    if (membersError) {
      console.error("Error adding members:", membersError)
      // Clean up the group if member addition fails
      await supabase.from("split_groups").delete().eq("id", group.id)
      return NextResponse.json({ error: "Failed to add members to group" }, { status: 500 })
    }

    return NextResponse.json({ group, message: "Group created successfully" })
  } catch (error) {
    console.error("Error in create-group:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
