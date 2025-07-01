"use server"

import { createClient } from "@/lib/supabase/server"

export async function checkUserGmailIntegration() {
  try {
    const supabase = createClient()

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Error getting user:", userError)
      return { hasGmail: false, error: "User not authenticated" }
    }

    // Check if the user has Gmail credentials in the user_credentials table
    const { data: credentials, error: credentialsError } = await supabase
      .from("user_credentials")
      .select("*")
      .eq("user_id", user.id)
      .eq("provider", "gmail")
      .single()

    if (credentialsError && credentialsError.code !== "PGRST116") {
      // PGRST116 is "no rows returned" error
      console.error("Error checking Gmail credentials:", credentialsError)
      return { hasGmail: false, error: "Failed to check Gmail integration" }
    }

    // Return true if credentials exist and have a valid access_token
    const hasGmail =
      !!credentials && !!credentials.access_token && credentials.access_token !== "INVALID_TOKEN_NEEDS_REAUTH"

    console.log("User Gmail integration check:", { userId: user.id, hasGmail })

    return { hasGmail, error: null }
  } catch (error) {
    console.error("Error in checkUserGmailIntegration:", error)
    return { hasGmail: false, error: "Internal server error" }
  }
}

export async function saveUserProfile(fullName: string) {
  try {
    const supabase = createClient()

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Error getting user:", userError)
      return { success: false, error: "User not authenticated" }
    }

    // Insert or update user profile
    const { error: profileError } = await supabase.from("user_profiles").upsert(
      {
        user_id: user.id,
        full_name: fullName,
      },
      {
        onConflict: "user_id",
      },
    )

    if (profileError) {
      console.error("Error saving user profile:", profileError)
      return { success: false, error: "Failed to save profile" }
    }

    return { success: true, error: null }
  } catch (error) {
    console.error("Error in saveUserProfile:", error)
    return { success: false, error: "Internal server error" }
  }
}
