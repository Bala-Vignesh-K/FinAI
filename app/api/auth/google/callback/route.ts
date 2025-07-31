import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { track } from "@vercel/analytics/server"

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const origin = requestUrl.origin

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // Track successful Gmail authentication
      track("Gmail Auth Success", { userId: data.user.id })

      // Store the access token and refresh token
      const session = data.session
      if (session?.provider_token && session?.provider_refresh_token) {
        await supabase.from("user_credentials").upsert({
          user_id: data.user.id,
          provider: "gmail",
          access_token: session.provider_token,
          refresh_token: session.provider_refresh_token,
          expires_at: new Date(Date.now() + 3600 * 1000).toISOString(), // 1 hour from now
        })
      }
    } else {
      track("Gmail Auth Failed", { error: error?.message })
    }
  }

  // URL to redirect to after sign up process completes
  return NextResponse.redirect(`${origin}/onboarding/processing`)
}
