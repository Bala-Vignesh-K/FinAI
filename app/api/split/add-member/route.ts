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

    const { groupId, mobile_number } = await request.json()

    if (!groupId || !mobile_number) {
      return NextResponse.json({ error: "Group ID and mobile number are required" }, { status: 400 })
    }

    // Check if group exists and user has access
    const { data: group, error: groupError } = await supabase
      .from("split_groups")
      .select("id, name")
      .eq("id", groupId)
      .single()

    if (groupError || !group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 })
    }

    // Find user by mobile number
    const { data: userToAdd, error: userError2 } = await supabase
      .from("user_profiles")
      .select("user_id, full_name, mobile_number")
      .eq("mobile_number", mobile_number)
      .single()

    if (userError2 || !userToAdd) {
      return NextResponse.json({ error: "User not found with this mobile number" }, { status: 404 })
    }

    // Check if user is already a member
    const { data: existingMember, error: memberCheckError } = await supabase
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .eq("user_id", userToAdd.user_id)
      .maybeSingle()

    if (memberCheckError) {
      console.error("Member check error:", memberCheckError)
      return NextResponse.json({ error: "Failed to check existing membership" }, { status: 500 })
    }

    if (existingMember) {
      return NextResponse.json({ error: "User is already a member of this group" }, { status: 400 })
    }

    // Add user to group
    const { error: insertError } = await supabase.from("split_group_members").insert({
      group_id: groupId,
      user_id: userToAdd.user_id,
      user_name: userToAdd.full_name,
      mobile_number: userToAdd.mobile_number,
    })

    if (insertError) {
      console.error("Insert member error:", insertError)
      return NextResponse.json({ error: "Failed to add member to group" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      member: {
        user_name: userToAdd.full_name,
        mobile_number: userToAdd.mobile_number,
      },
    })
  } catch (error) {
    console.error("Add member error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
