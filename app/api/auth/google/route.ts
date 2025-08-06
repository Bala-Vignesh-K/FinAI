import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams
    const platform = params.get("platform") // "android", "ios", or null
    const isMobileFlow = platform === "android" || platform === "ios"

    // 1) Choose redirect URI
    const redirectUri = isMobileFlow
      ? "com.unmay.moneypal://oauth"
      : `${request.nextUrl.origin}/api/auth/google/callback`

    // 2) Choose client ID
    const clientId = isMobileFlow
      ? platform === "android"
        ? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID_ANDROID
        : process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID_IOS
      : process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    if (!clientId) {
      return NextResponse.json({ error: "Google OAuth is not configured" }, { status: 500 })
    }

    // 3) Build the auth URL exactly as before
    const scope = [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/userinfo.email",
    ].join(" ")

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
    url.searchParams.set("client_id", clientId)
    url.searchParams.set("redirect_uri", redirectUri)
    url.searchParams.set("response_type", "code")
    url.searchParams.set("scope", scope)
    url.searchParams.set("access_type", "offline")
    url.searchParams.set("prompt", "consent")
    url.searchParams.set("include_granted_scopes", "true")

    return NextResponse.redirect(url.toString())
  } catch (error) {
    console.error("Google OAuth redirect error:", error)
    return NextResponse.redirect(`${request.nextUrl.origin}/onboarding/step-3?error=oauth_error`)
  }
}
