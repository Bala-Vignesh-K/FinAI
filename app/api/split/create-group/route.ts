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

    // Verify current user exists in auth.users
    const { data: currentAuthUser, error: currentAuthError } = await serviceClient.auth.admin.getUserById(user.id)
    if (currentAuthError || !currentAuthUser?.user) {
      return NextResponse.json({ error: "Current user not found in auth system" }, { status: 401 })
    }

    // Get creator's profile
    const { data: creatorProfile } = await serviceClient
      .from("user_profiles")
      .select("id, full_name, mobile_number")
      .eq("id", user.id)
      .limit(1)
      .maybeSingle()

    // Create the group
    const { data: group, error: groupError } = await serviceClient
      .from("split_groups")
      .insert({
        name,
        description,
        created_by: user.id,
      })
      .select()
      .single()

    if (groupError) {
      console.error("Group creation error:", groupError)
      return NextResponse.json({ error: "Failed to create group" }, { status: 500 })
    }

    // Prepare members array starting with creator
    const members = []

    // Add creator first
    members.push({
      group_id: group.id,
      user_id: user.id,
      user_name: creatorProfile?.full_name || "Unknown",
      mobile_number: creatorProfile?.mobile_number || "",
      added_by: user.id,
    })

    // Add selected members
    if (memberMobiles && memberMobiles.length > 0) {
      // Get user profiles for selected mobile numbers
      const { data: selectedUsers, error: usersError } = await serviceClient
        .from("user_profiles")
        .select("id, full_name, mobile_number")
        .in("mobile_number", memberMobiles)

      if (usersError) {
        console.error("Users fetch error:", usersError)
        return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
      }

      // Verify each selected user exists in auth.users before adding
      for (const selectedUser of selectedUsers || []) {
        if (selectedUser.id !== user.id) {
          try {
            const { data: authUser, error: authUserError } = await serviceClient.auth.admin.getUserById(selectedUser.id)
            if (!authUserError && authUser?.user) {
              members.push({
                group_id: group.id,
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
    }

    // Insert all verified members
    const { error: membersError } = await serviceClient.from("split_group_members").insert(members)

    if (membersError) {
      console.error("Members insert error:", membersError)
      return NextResponse.json({ error: "Failed to add members to group" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      group: {
        id: group.id,
        name: group.name,
        description: group.description,
      },
    })
  } catch (error) {
    console.error("Create group error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
