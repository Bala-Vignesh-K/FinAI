import { createClient } from "./client"
import { isTestUserSession, TEST_USER_DATA, getTestUserId } from "../test-user"

export async function getCurrentUser() {
  // Check if this is a test user session
  if (isTestUserSession()) {
    return {
      data: {
        user: TEST_USER_DATA,
      },
      error: null,
    }
  }

  // Normal Supabase auth flow
  const supabase = createClient()
  const result = await supabase.auth.getUser()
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
