import { createClient } from "@/lib/supabase/client"
import { decryptToken, encryptToken, isTokenEncrypted } from "@/lib/crypto"

export interface GmailCredentials {
  access_token: string
  refresh_token?: string
  expires_at: string
  email: string
  is_offline_access: boolean
  last_refreshed: string
  token_refresh_count: number
}

export class GmailService {
  private credentials: GmailCredentials | null = null
  private supabase = createClient()

  async getCredentials(userId: string): Promise<GmailCredentials | null> {
    const { data, error } = await this.supabase
      .from("user_credentials")
      .select("access_token, refresh_token, expires_at, email, is_offline_access, last_refreshed, token_refresh_count")
      .eq("user_id", userId)
      .eq("provider", "gmail")
      .single()

    if (error) {
      console.error("Failed to get Gmail credentials:", error)
      return null
    }

    try {
      const decryptedCredentials = {
        ...data,
        access_token:
          data.access_token === "INVALID_TOKEN_NEEDS_REAUTH"
            ? data.access_token
            : isTokenEncrypted(data.access_token)
              ? decryptToken(data.access_token)
              : data.access_token, // Handle legacy unencrypted tokens
        refresh_token: data.refresh_token
          ? isTokenEncrypted(data.refresh_token)
            ? decryptToken(data.refresh_token)
            : data.refresh_token // Handle legacy unencrypted tokens
          : undefined,
      }

      this.credentials = decryptedCredentials
      return decryptedCredentials
    } catch (decryptError) {
      console.error("Failed to decrypt credentials:", decryptError)
      return null
    }
  }

  async refreshToken(userId: string): Promise<boolean> {
    if (!this.credentials?.refresh_token) {
      console.error("No refresh token available for user:", userId)
      return false
    }

    try {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET

      if (!clientId || !clientSecret) {
        throw new Error("Google OAuth credentials not configured")
      }

      console.log("Refreshing Gmail token for user:", userId)

      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: this.credentials.refresh_token,
          grant_type: "refresh_token",
        }),
      })

      const tokens = await response.json()

      if (!response.ok) {
        console.error("Token refresh failed:", tokens)

        // If refresh token is invalid, user needs to re-authorize
        if (tokens.error === "invalid_grant") {
          console.error("Refresh token is invalid. User needs to re-authorize.")
          // Optionally, mark the credentials as invalid
          await this.markCredentialsInvalid(userId)
        }
        return false
      }

      // Calculate new expiration time
      const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000)

      const updateData: any = {
        access_token: encryptToken(tokens.access_token),
        expires_at: expiresAt.toISOString(),
        last_used: new Date().toISOString(),
      }

      // Google sometimes provides a new refresh token
      if (tokens.refresh_token) {
        updateData.refresh_token = encryptToken(tokens.refresh_token)
      }

      const { error } = await this.supabase
        .from("user_credentials")
        .update(updateData)
        .eq("user_id", userId)
        .eq("provider", "gmail")

      if (error) {
        console.error("Failed to update refreshed token:", error)
        return false
      }

      // Update local credentials with decrypted tokens
      this.credentials.access_token = tokens.access_token
      this.credentials.expires_at = expiresAt.toISOString()
      if (tokens.refresh_token) {
        this.credentials.refresh_token = tokens.refresh_token
      }

      console.log("Gmail token refreshed successfully for user:", userId)
      return true
    } catch (error) {
      console.error("Error refreshing token:", error)
      return false
    }
  }

  async markCredentialsInvalid(userId: string): Promise<void> {
    // Mark credentials as needing re-authorization
    await this.supabase
      .from("user_credentials")
      .update({
        is_offline_access: false,
        // Keep the record but mark it as invalid
        access_token: "INVALID_TOKEN_NEEDS_REAUTH",
      })
      .eq("user_id", userId)
      .eq("provider", "gmail")
  }

  async isTokenValid(): Promise<boolean> {
    if (!this.credentials) return false

    const expiresAt = new Date(this.credentials.expires_at)
    const now = new Date()

    // Check if token expires in the next 5 minutes
    return expiresAt.getTime() > now.getTime() + 5 * 60 * 1000
  }

  async getValidAccessToken(userId: string): Promise<string | null> {
    await this.getCredentials(userId)

    if (!this.credentials) return null

    // Check if token is invalid (needs re-auth)
    if (this.credentials.access_token === "INVALID_TOKEN_NEEDS_REAUTH") {
      return null
    }

    if (await this.isTokenValid()) {
      // Update last_used timestamp
      await this.updateLastUsed(userId)
      return this.credentials.access_token
    }

    // Try to refresh token if we have offline access
    if (this.credentials.is_offline_access && this.credentials.refresh_token) {
      const refreshed = await this.refreshToken(userId)
      if (refreshed) {
        await this.updateLastUsed(userId)
        return this.credentials.access_token
      }
    }

    return null
  }

  async updateLastUsed(userId: string): Promise<void> {
    await this.supabase
      .from("user_credentials")
      .update({ last_used: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("provider", "gmail")
  }

  async revokeAccess(userId: string): Promise<boolean> {
    try {
      // Get current credentials
      const credentials = await this.getCredentials(userId)
      if (!credentials) return true // Already revoked

      // Revoke token with Google
      if (credentials.access_token !== "INVALID_TOKEN_NEEDS_REAUTH") {
        await fetch(`https://oauth2.googleapis.com/revoke?token=${credentials.access_token}`, {
          method: "POST",
        })
      }

      // Remove from database
      const { error } = await this.supabase
        .from("user_credentials")
        .delete()
        .eq("user_id", userId)
        .eq("provider", "gmail")

      if (error) {
        console.error("Failed to remove credentials from database:", error)
        return false
      }

      this.credentials = null
      return true
    } catch (error) {
      console.error("Error revoking Gmail access:", error)
      return false
    }
  }

  async getTokenStats(userId: string): Promise<{
    hasOfflineAccess: boolean
    lastRefreshed: string
    refreshCount: number
    lastUsed: string
  } | null> {
    const credentials = await this.getCredentials(userId)
    if (!credentials) return null

    return {
      hasOfflineAccess: credentials.is_offline_access,
      lastRefreshed: credentials.last_refreshed,
      refreshCount: credentials.token_refresh_count,
      lastUsed: credentials.last_refreshed, // Using last_refreshed as proxy for last_used
    }
  }
}

export const gmailService = new GmailService()
