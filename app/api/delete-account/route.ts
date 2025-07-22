import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function DELETE(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const supabase = createClient()

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify the email matches the user's email
    if (user.email !== email) {
      return NextResponse.json({ error: "Email does not match" }, { status: 400 })
    }

    // Delete user data from all tables in the correct order (respecting foreign key constraints)

    // 1. Delete from user_message_pairs (references user_profiles)
    const { error: messagePairsError } = await supabase.from("user_message_pairs").delete().eq("user_id", user.id)

    if (messagePairsError) {
      console.error("Error deleting user_message_pairs:", messagePairsError)
    }

    // 2. Delete from nudges (references user_profiles)
    const { error: nudgesError } = await supabase.from("nudges").delete().eq("user_id", user.id)

    if (nudgesError) {
      console.error("Error deleting nudges:", nudgesError)
    }

    // 3. Delete from user_credentials (references user_profiles)
    const { error: credentialsError } = await supabase.from("user_credentials").delete().eq("user_id", user.id)

    if (credentialsError) {
      console.error("Error deleting user_credentials:", credentialsError)
    }

    // 4. Delete from user_profiles
    const { error: profileError } = await supabase.from("user_profiles").delete().eq("user_id", user.id)

    if (profileError) {
      console.error("Error deleting user_profiles:", profileError)
    }

    // 5. Finally, delete the auth user
    const { error: authDeleteError } = await supabase.auth.admin.deleteUser(user.id)

    if (authDeleteError) {
      console.error("Error deleting auth user:", authDeleteError)
      return NextResponse.json({ error: "Failed to delete account completely" }, { status: 500 })
    }

    return NextResponse.json({ message: "Account deleted successfully" })
  } catch (error) {
    console.error("Error in delete account:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
