import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const state = searchParams.get("state")

  if (!code) {
    console.error("No authorization code received")
    return NextResponse.redirect(`${origin}/onboarding/step-3?error=no_code`)
  }

  try {
    // Exchange authorization code for access token
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        code,
        grant_type: "authorization_code",
        redirect_uri: `${origin}/api/auth/google/callback`,
      }),
    })

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      console.error("Token exchange failed:", errorText)
      return NextResponse.redirect(`${origin}/onboarding/step-3?error=token_exchange_failed`)
    }

    const tokenData = await tokenResponse.json()
    const { access_token, refresh_token, expires_in } = tokenData

    if (!access_token) {
      console.error("No access token received")
      return NextResponse.redirect(`${origin}/onboarding/step-3?error=no_access_token`)
    }

    // Get user info from Gmail API instead of userinfo
    const gmailProfileResponse = await fetch("https://gmail.googleapis.com/gmail/v1/profile/me", {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    })

    if (!gmailProfileResponse.ok) {
      const errorText = await gmailProfileResponse.text()
      console.error("Failed to fetch Gmail profile:", errorText)
      return NextResponse.redirect(`${origin}/onboarding/step-3?error=profile_fetch_failed`)
    }

    const gmailProfile = await gmailProfileResponse.json()

    if (!gmailProfile.emailAddress) {
      console.error("No email address in Gmail profile")
      return NextResponse.redirect(`${origin}/onboarding/step-3?error=no_email`)
    }

    const userInfo = {
      email: gmailProfile.emailAddress,
    }

    // Store credentials in Supabase
    const supabase = createClient()

    const { error: insertError } = await supabase.from("user_credentials").upsert(
      {
        email: userInfo.email,
        access_token,
        refresh_token,
        expires_at: new Date(Date.now() + expires_in * 1000).toISOString(),
        scope: "https://www.googleapis.com/auth/gmail.readonly",
        token_type: "Bearer",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "email",
      },
    )

    if (insertError) {
      console.error("Failed to store credentials:", insertError)
      return NextResponse.redirect(`${origin}/onboarding/step-3?error=storage_failed`)
    }

    console.log("Gmail credentials stored successfully for:", userInfo.email)

    // Redirect back to step 3 with success
    return NextResponse.redirect(`${origin}/onboarding/step-3?success=true&email=${encodeURIComponent(userInfo.email)}`)
  } catch (error) {
    console.error("OAuth callback error:", error)
    return NextResponse.redirect(`${origin}/onboarding/step-3?error=callback_failed`)
  }
}
