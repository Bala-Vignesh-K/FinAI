import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { encryptToken } from "@/lib/crypto"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get("code")
  const error = searchParams.get("error")
  const state = searchParams.get("state")
  const platform = searchParams.get("platform")

  if (error) {
    console.error("OAuth error:", error)
    return NextResponse.redirect(new URL("/onboarding/step-3?error=access_denied", request.url))
  }

  if (!code) {
    console.error("No authorization code received")
    return NextResponse.redirect(new URL("/onboarding/step-3?error=no_code", request.url))
  }

  const supabase = createClient()

  try {
    // Get Google OAuth credentials
    const clientId =
      platform === "android"
        ? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID_ANDROID
        : platform === "ios"
          ? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID_IOS
          : process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    const clientSecret = process.env.GOOGLE_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth credentials not configured")
    }

    // Exchange authorization code for tokens
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
        redirect_uri:
          platform === "android" || platform === "ios"
            ? "com.unmay.moneypal://oauth"
            : `${new URL(request.url).origin}/api/auth/google/callback`,
      }),
    })

    const tokens = await tokenResponse.json()

    if (!tokenResponse.ok) {
      console.error("Token exchange failed:", tokens)
      throw new Error(tokens.error_description || "Failed to exchange code for tokens")
    }

    // IMPORTANT: Check if we received a refresh token
    if (!tokens.refresh_token) {
      console.warn("No refresh token received. User may need to re-authorize.")
      // This can happen if user has already authorized the app before
      // We'll still store the access token but it will expire
    }

    // Get user info from Google
    const userInfoResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    })

    const userInfo = await userInfoResponse.json()

    if (!userInfoResponse.ok) {
      console.error("Failed to get user info:", userInfo)
      throw new Error("Failed to get user information from Google")
    }

    // Get current user from Supabase
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Failed to get current user:", userError)
      return NextResponse.redirect(new URL("/onboarding/step-2?error=not_authenticated", request.url))
    }

    // Calculate token expiration time (usually 1 hour from now)
    const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000)

    let encryptedAccessToken: string
    let encryptedRefreshToken: string | null = null

    try {
      encryptedAccessToken = encryptToken(tokens.access_token)
      if (tokens.refresh_token) {
        encryptedRefreshToken = encryptToken(tokens.refresh_token)
      }
    } catch (encryptionError) {
      console.error("Token encryption failed, storing as plaintext temporarily:", encryptionError)
      // Fallback to plaintext if encryption fails (for backward compatibility)
      encryptedAccessToken = tokens.access_token
      encryptedRefreshToken = tokens.refresh_token || null
    }

    // Store credentials in Supabase with enhanced data
    const credentialData = {
      user_id: user.id,
      provider: "gmail",
      access_token: encryptedAccessToken, // Store encrypted access token (or plaintext as fallback)
      refresh_token: encryptedRefreshToken, // Store encrypted refresh token (or plaintext as fallback)
      token_type: tokens.token_type || "Bearer",
      expires_at: expiresAt.toISOString(),
      scope:
        tokens.scope || "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email",
      email: userInfo.email,
      // Add metadata for better tracking
      last_refreshed: new Date().toISOString(),
      is_offline_access: !!tokens.refresh_token, // Track if we have offline access
    }

    const { error: insertError } = await supabase.from("user_credentials").upsert(credentialData, {
      onConflict: "user_id,provider",
    })

    if (insertError) {
      console.error("Failed to store credentials:", insertError)
      throw new Error("Failed to store Gmail credentials")
    }

    console.log("Gmail credentials stored successfully for user:", user.id)
    console.log("Offline access granted:", !!tokens.refresh_token)

    // Redirect with success
    return NextResponse.redirect(new URL("/onboarding/step-3?success=connected", request.url))
  } catch (error: any) {
    console.error("OAuth callback error:", error)
    return NextResponse.redirect(
      new URL(
        `/onboarding/step-3?error=token_exchange_failed&message=${encodeURIComponent(error.message)}`,
        request.url,
      ),
    )
  }
}
