"use client"

import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { getOAuthPlatform } from "@/lib/platform-config"

interface GmailAuthContextType {
  isTokenInvalid: boolean
  checkTokenStatus: () => Promise<void>
  reconnectGmail: () => void
}

const GmailAuthContext = createContext<GmailAuthContextType | undefined>(undefined)

export const GmailAuthProvider = ({ children }: { children: ReactNode }) => {
  const [isTokenInvalid, setIsTokenInvalid] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const checkTokenStatus = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setIsTokenInvalid(false)
      return
    }

    const { data: credential, error } = await supabase
      .from("user_credentials")
      .select("access_token")
      .eq("user_id", user.id)
      .eq("provider", "gmail")
      .single()

    if (error && error.code !== "PGRST116") {
      // PGRST116 = no rows found
      console.error("Error fetching gmail credentials:", error)
      return
    }

    // The token is marked as invalid when the refresh token fails.
    if (credential && credential.access_token === "INVALID_TOKEN_NEEDS_REAUTH") {
      setIsTokenInvalid(true)
    } else {
      setIsTokenInvalid(false)
    }
  }, [supabase])

  const reconnectGmail = () => {
    // Get current user and redirect to OAuth with userId
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user }, error }) => {
      if (error || !user) {
        console.error('Failed to get user for OAuth:', error)
        return
      }
      
      // Redirect to OAuth with userId parameter
      window.location.href = `/api/auth/google?platform=web&userId=${user.id}`
    })
  }

  return (
    <GmailAuthContext.Provider value={{ isTokenInvalid, checkTokenStatus, reconnectGmail }}>
      {children}
    </GmailAuthContext.Provider>
  )
}

export const useGmailAuth = () => {
  const context = useContext(GmailAuthContext)
  if (context === undefined) {
    throw new Error("useGmailAuth must be used within a GmailAuthProvider")
  }
  return context
}
