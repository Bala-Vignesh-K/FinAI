"use server"

import { createClient } from "@/lib/supabase/server"

export async function checkUserGmailIntegration() {
  try {
    let supabase
    try {
      supabase = createClient()
    } catch (clientError: any) {
      return { hasGmail: false, error: "Failed to initialize database connection" }
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return { hasGmail: false, error: "User not authenticated" }
    }

    const { data: credentials, error: credentialsError } = await supabase
      .from("user_credentials")
      .select("*")
      .eq("user_id", user.id)
      .eq("provider", "gmail")
      .single()

    if (credentialsError) {
      // If no credentials found, that's not an error - just means no Gmail integration
      if (credentialsError.code === "PGRST116") {
        return { hasGmail: false, error: null }
      }
      return { hasGmail: false, error: credentialsError.message }
    }

    // Check if credentials are valid (not marked as invalid)
    const hasValidGmail =
      credentials && credentials.access_token && credentials.access_token !== "INVALID_TOKEN_NEEDS_REAUTH"

    return { hasGmail: hasValidGmail, error: null }
  } catch (error: any) {
    return { hasGmail: false, error: error.message }
  }
}

export async function saveUserProfile(
  fullName: string,
  mobileNumber: string | null = null,
  email: string | null = null,
) {
  try {
    let supabase
    try {
      supabase = createClient()
    } catch (clientError: any) {
      return { success: false, error: "Failed to initialize database connection" }
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: "User not authenticated" }
    }

    // Check if profile already exists
    const { data: existingProfile, error: checkError } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("user_id", user.id)
      .single()

    if (checkError && checkError.code !== "PGRST116") {
      // PGRST116 means no rows found, which is expected for new users
      return { success: false, error: checkError.message }
    }

    if (existingProfile) {
      // Profile exists, update it
      const { error: updateError } = await supabase
        .from("user_profiles")
        .update({
          full_name: fullName,
          mobile_number: mobileNumber,
          email: email,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)

      if (updateError) {
        return { success: false, error: updateError.message }
      }
    } else {
      // Profile doesn't exist, insert new one
      const { error: insertError } = await supabase.from("user_profiles").insert({
        user_id: user.id,
        full_name: fullName,
        mobile_number: mobileNumber,
        email: email,
      })

      if (insertError) {
        return { success: false, error: insertError.message }
      }
    }

    return { success: true, error: null }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
