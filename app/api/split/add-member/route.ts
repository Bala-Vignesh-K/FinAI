import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createServiceClient } from "@supabase/supabase-js"

export async function POST(request: Request) {
  try {
    const { groupId, mobile_number } = await request.json()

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

    if (!mobile_number) {
      return NextResponse.json({ error: "Mobile number is required" }, { status: 400 })
    }

    // Get user profile for the mobile number from user_profiles table
    const { data: selectedUser, error: userError } = await serviceClient
      .from("user_profiles")
      .select("user_id, full_name, mobile_number")
      .eq("mobile_number", mobile_number)
      .single()

    if (userError || !selectedUser) {
      console.error("User fetch error:", userError)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if user is already a member
    const { data: existingMember } = await serviceClient
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .eq("user_id", selectedUser.user_id)
      .single()

    if (existingMember) {
      return NextResponse.json({ error: "User is already a member of this group" }, { status: 400 })
    }

    // Prepare new member data
    const newMember = {
      group_id: groupId,
      user_id: selectedUser.user_id,
      user_name: selectedUser.full_name,
      mobile_number: selectedUser.mobile_number,
      added_by: user.id,
    }

    // Insert new member
    const { error: insertError } = await serviceClient.from("split_group_members").insert(newMember)

    if (insertError) {
      console.error("Add member error:", insertError)
      return NextResponse.json({ error: "Failed to add member" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Member added successfully",
    })
  } catch (error) {
    console.error("Add member error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
