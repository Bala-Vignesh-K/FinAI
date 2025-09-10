export const TEST_USER_EMAIL = "testuser@gmail.com"
export const TEST_USER_ID = "2f927718-c143-46d4-8a3b-bae60ff47cd0"
export const TEST_USER_OTP = "123456"

// Mock user data for test user
export const TEST_USER_DATA = {
  id: TEST_USER_ID,
  email: TEST_USER_EMAIL,
  user_metadata: {
    email: TEST_USER_EMAIL,
    full_name: "Test User",
  },
  app_metadata: {},
  aud: "authenticated",
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-01T00:00:00.000Z",
}

// Check if current session is test user
export function isTestUserSession(): boolean {
  if (typeof window === "undefined") return false
  return localStorage.getItem("test_user_session") === "true"
}

// Set test user session
export function setTestUserSession(isTestUser: boolean): void {
  if (typeof window === "undefined") return
  if (isTestUser) {
    localStorage.setItem("test_user_session", "true")
    localStorage.setItem("test_user_id", TEST_USER_ID)
  } else {
    localStorage.removeItem("test_user_session")
    localStorage.removeItem("test_user_id")
  }
}

// Get test user ID
export function getTestUserId(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("test_user_id")
}
