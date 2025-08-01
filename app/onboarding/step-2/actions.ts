export async function authenticateFixedUser(email: string) {
  try {
    const supabase = createClient()

    // Map of fixed emails to their user IDs
    const FIXED_EMAIL_USER_MAP = {
      "contactbalavicky@gmail.com": "e987df59-759e-47e4-a43b-bc0d18b82742",
      "margaeryfrey.325319@gmail.com": "margaery-user-id-here", // Add the actual user ID for this email
    }

    const userId = FIXED_EMAIL_USER_MAP[email as keyof typeof FIXED_EMAIL_USER_MAP]

    if (!userId) {
      return { success: false, error: "User not found" }
    }

    // Sign in the user using their email (this will create a proper session)
    const { data, error } = await supabase.auth.signInWithOtp({
      email: email,
      options: {
        shouldCreateUser: false,
      },
    })

    if (error) {
      console.error("Error signing in fixed user:", error)
      return { success: false, error: error.message }
    }

    return { success: true, userId }
  } catch (error: any) {
    console.error("Unexpected error in authenticateFixedUser:", error)
    return { success: false, error: error.message }
  }
}
