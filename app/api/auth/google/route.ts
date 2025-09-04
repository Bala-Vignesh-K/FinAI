import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams
    const platform = params.get("platform") // "android", "ios", or null
    const userId = params.get("userId") // User ID from mobile app
    const customRedirectUri = params.get("redirect_uri") // Custom redirect URI for dashboard flow
    const state = params.get("state") // Pre-constructed state parameter

    let detectedPlatform = platform
    if (!detectedPlatform) {
      const userAgent = request.headers.get("user-agent") || ""
      if (userAgent.includes("Android")) {
        detectedPlatform = "android"
      } else if (userAgent.includes("iPhone") || userAgent.includes("iPad")) {
        detectedPlatform = "ios"
      } else {
        detectedPlatform = "web"
      }
    }

    const redirectUri = `${request.nextUrl.origin}/api/auth/google/callback`

    // 2) Use single Google client ID
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    if (!clientId) {
      return NextResponse.json({ error: "Google OAuth is not configured" }, { status: 500 })
    }

    // 3) Build the auth URL exactly as before
    const scope = [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/userinfo.email",
      "openid",
    ].join(" ")

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
    url.searchParams.set("client_id", clientId)
    url.searchParams.set("redirect_uri", redirectUri)
    url.searchParams.set("response_type", "code")
    url.searchParams.set("scope", scope)
    url.searchParams.set("access_type", "offline")
    url.searchParams.set("prompt", "consent")
    url.searchParams.set("include_granted_scopes", "true")

    const finalState =
      state ||
      `platform=${detectedPlatform}&timestamp=${Date.now()}${userId ? `&userId=${userId}` : ""}${customRedirectUri ? `&customRedirectUri=${encodeURIComponent(customRedirectUri)}` : ""}`
    url.searchParams.set("state", finalState)

    console.log(`Google OAuth redirect for platform: ${detectedPlatform}`)
    console.log(`Redirect URI: ${redirectUri}`)
    if (userId) {
      console.log(`User ID included in state: ${userId}`)
    }

    return NextResponse.redirect(url.toString())
  } catch (error) {
    console.error("Google OAuth redirect error:", error)
    return NextResponse.redirect(`${request.nextUrl.origin}/onboarding/step-3?error=oauth_error`)
  }
}
