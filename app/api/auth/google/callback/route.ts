import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { encryptToken } from "@/lib/crypto"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get("code")
  const error = searchParams.get("error")
  const state = searchParams.get("state")

  console.log("[v0] OAuth callback started", { code: !!code, error, state })

  let platform = "web"
  let userId: string | null = null
  let customRedirectUri: string | null = null

  if (state) {
    const stateParams = new URLSearchParams(state)
    platform = stateParams.get("platform") || "web"
    userId = stateParams.get("userId")
    customRedirectUri = stateParams.get("customRedirectUri")
    console.log("[v0] State params parsed", { platform, userId, customRedirectUri })
  }

  if (error) {
    console.error("OAuth error:", error)
    const errorRedirect = customRedirectUri || "/onboarding/step-3?error=access_denied"
    return NextResponse.redirect(new URL(errorRedirect, request.url))
  }

  if (!code) {
    console.error("No authorization code received")
    const errorRedirect = customRedirectUri || "/onboarding/step-3?error=no_code"
    return NextResponse.redirect(new URL(errorRedirect, request.url))
  }

  const supabase = createClient()

  try {
    // Get Google OAuth credentials - use single client ID
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET

    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth credentials not configured")
    }

    const redirectUri = `${new URL(request.url).origin}/api/auth/google/callback`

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
        redirect_uri: redirectUri,
      }),
    })

    const tokens = await tokenResponse.json()

    if (!tokenResponse.ok) {
      console.error("Token exchange failed:", tokens)
      throw new Error(tokens.error_description || "Failed to exchange code for tokens")
    }

    console.log("[v0] Tokens received", {
      hasAccessToken: !!tokens.access_token,
      hasRefreshToken: !!tokens.refresh_token,
      expiresIn: tokens.expires_in,
    })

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

    console.log("[v0] User info received", { email: userInfo.email, id: userInfo.id })

    // Get user - use userId from state parameter for both web and mobile
    let user
    if (userId) {
      user = { id: userId }
      console.log("[v0] Using userId from state", { userId })
    } else {
      // Fallback to session-based user lookup (legacy support)
      const {
        data: { user: sessionUser },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !sessionUser) {
        console.error("Failed to get current user:", userError)
        const errorRedirect = customRedirectUri || "/onboarding/step-3?error=not_authenticated"
        return NextResponse.redirect(new URL(errorRedirect, request.url))
      }
      user = sessionUser
      console.log("[v0] Using session user", { userId: user.id })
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
    } catch (encryptionError: any) {
      console.error("Token encryption failed:", encryptionError)
      throw new Error(`Token encryption failed: ${encryptionError.message}`)
    }

    console.log("[v0] Checking for existing credentials", {
      userId: user.id,
      provider: "gmail",
      email: userInfo.email,
    })

    const { data: existingCredentials } = await supabase
      .from("user_credentials")
      .select("id")
      .eq("user_id", user.id)
      .eq("provider", "gmail")
      .eq("email", userInfo.email)
      .single()

    console.log("[v0] Existing credentials check result", {
      found: !!existingCredentials,
      credentialId: existingCredentials?.id,
    })

    // Store credentials in Supabase with enhanced data
    const credentialData = {
      user_id: user.id,
      provider: "gmail",
      access_token: encryptedAccessToken,
      refresh_token: encryptedRefreshToken,
      token_type: tokens.token_type || "Bearer",
      expires_at: expiresAt.toISOString(),
      scope: tokens.scope || null,
      email: userInfo.email,
      // Add metadata for better tracking
      last_refreshed: new Date().toISOString(),
      is_offline_access: !!tokens.refresh_token, // Track if we have offline access
    }

    console.log("[v0] Credential data prepared", {
      userId: credentialData.user_id,
      email: credentialData.email,
      hasRefreshToken: !!credentialData.refresh_token,
    })

    if (existingCredentials) {
      console.log("[v0] Updating existing credentials")
      const { error: updateError } = await supabase
        .from("user_credentials")
        .update(credentialData)
        .eq("user_id", user.id)
        .eq("provider", "gmail")
        .eq("email", userInfo.email)

      if (updateError) {
        console.error("[v0] Failed to update credentials:", updateError)
        throw new Error("Failed to update Gmail credentials")
      }
      console.log("[v0] Credentials updated successfully")
    } else {
      console.log("[v0] Inserting new credentials")
      const { error: insertError } = await supabase.from("user_credentials").insert(credentialData)

      if (insertError) {
        console.error("[v0] Failed to insert credentials:", insertError)
        throw new Error("Failed to store Gmail credentials")
      }
      console.log("[v0] Credentials inserted successfully")
    }

    // Now handle platform-specific redirects
    if (platform === "android" || platform === "ios") {
      // Mobile platform - redirect to mobile app via deep link
      // Note: The @capacitor/browser should be closed before this redirect
      // to ensure the browser doesn't cover the app
      const mobileRedirectUrl = `com.unmay.moneypal://oauth-success?success=connected&email=${encodeURIComponent(userInfo.email)}`
      console.log("[v0] Redirecting to mobile success page", { mobileRedirectUrl })
      return NextResponse.redirect(mobileRedirectUrl)
    } else {
      const successRedirect = customRedirectUri || "/onboarding/step-3?success=connected"
      console.log("[v0] Redirecting to success page", { successRedirect })
      return NextResponse.redirect(new URL(successRedirect, request.url))
    }
  } catch (error: any) {
    console.error("[v0] OAuth callback error:", error)
    const errorMessage = error.message || "Unknown error occurred"

    // Handle errors based on platform
    if (platform === "android" || platform === "ios") {
      const mobileErrorUrl = `com.unmay.moneypal://oauth-error?error=${encodeURIComponent(errorMessage)}`
      console.log("[v0] Redirecting to mobile error page", { mobileErrorUrl })
      return NextResponse.redirect(mobileErrorUrl)
    } else {
      const errorRedirect =
        customRedirectUri || `/onboarding/step-3?error=connection_failed&message=${encodeURIComponent(errorMessage)}`
      console.log("[v0] Redirecting to error page", { errorRedirect })
      return NextResponse.redirect(new URL(errorRedirect, request.url))
    }
  }
}
