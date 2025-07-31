import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { track } from "@vercel/analytics/server"

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  // Track Gmail authentication attempt
  track("Gmail Auth Initiated")

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      scopes: "https://www.googleapis.com/auth/gmail.readonly",
      redirectTo: `${request.nextUrl.origin}/api/auth/google/callback`,
    },
  })

  if (error) {
    console.error("OAuth error:", error)
    return NextResponse.redirect(`${request.nextUrl.origin}/onboarding/step-1?error=oauth_failed`)
  }

  return NextResponse.redirect(data.url)
}
