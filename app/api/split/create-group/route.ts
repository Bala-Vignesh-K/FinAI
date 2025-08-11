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

      // Add each selected user to members array (avoid duplicating creator)
      selectedUsers?.forEach((selectedUser) => {
        if (selectedUser.id !== user.id) {
          members.push({
            group_id: group.id,
            user_id: selectedUser.id,
            user_name: selectedUser.full_name,
            mobile_number: selectedUser.mobile_number,
            added_by: user.id,
          })
        }
      })
    }

    // Insert all members with error handling
    const { error: membersError } = await serviceClient.from("split_group_members").insert(members)

    if (membersError) {
      console.error("Members insert error:", membersError)

      // If it's a foreign key constraint error, provide a more specific message
      if (membersError.code === "23503" && membersError.message.includes("user_id_fkey")) {
        // Try to insert only the creator to see if that works
        const { error: creatorOnlyError } = await serviceClient.from("split_group_members").insert([
          {
            group_id: group.id,
            user_id: user.id,
            user_name: creatorProfile?.full_name || "Unknown",
            mobile_number: creatorProfile?.mobile_number || "",
            added_by: user.id,
          },
        ])

        if (creatorOnlyError) {
          return NextResponse.json(
            { error: "Database constraint error. Please run the FK update script first." },
            { status: 500 },
          )
        }

        return NextResponse.json({
          success: true,
          group: {
            id: group.id,
            name: group.name,
            description: group.description,
          },
          warning: "Group created but some members could not be added due to database constraints.",
        })
      }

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
