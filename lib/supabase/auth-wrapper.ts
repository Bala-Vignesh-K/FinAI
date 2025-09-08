import { createClient } from "./client"
import { isTestUserSession, TEST_USER_DATA, getTestUserId } from "../test-user"

export async function getCurrentUser() {
  console.log("[v0] getCurrentUser called")

  // Check if this is a test user session
  if (isTestUserSession()) {
    console.log("[v0] Test user session detected, returning test user data")
    return {
      data: {
        user: TEST_USER_DATA,
      },
      error: null,
    }
  }

  console.log("[v0] Normal user session, calling Supabase auth")
  // Normal Supabase auth flow
  const supabase = createClient()
  const result = await supabase.auth.getUser()
  console.log("[v0] Supabase auth result:", result)
  return result
}

export function getCurrentUserId(): string | null {
  // Check if this is a test user session
  if (isTestUserSession()) {
    return getTestUserId()
  }

  // For normal users, we need to get from Supabase session
  // This is a synchronous fallback - in practice, use getCurrentUser() for async
  return null
}
