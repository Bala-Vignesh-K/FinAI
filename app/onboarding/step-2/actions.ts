"use server"

import { createClient } from "@/lib/supabase/server"

/**
 * Checks if the currently authenticated user has integrated their Gmail account.
 * This is a server-side function and is safe to use with RLS.
 * @returns An object indicating whether Gmail is connected and any potential error.
 */
export async function checkUserGmailIntegration() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { hasGmail: false, error: "User not authenticated" }
  }

  // Query the user_credentials table to see if a 'gmail' record exists
  const { data, error } = await supabase
    .from("user_credentials")
    .select("id")
    .eq("user_id", user.id)
    .eq("provider", "gmail")
    .maybeSingle()

  if (error) {
    console.error("Error checking user credentials:", error)
    return { hasGmail: false, error: "Database query failed" }
  }

  return { hasGmail: !!data, error: null }
}
