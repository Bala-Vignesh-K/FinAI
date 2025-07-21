"use client"

import { createContext, useContext, useState, useCallback, type ReactNode } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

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
    // On successful reconnection, Google redirects back, and we can re-check the status.
    window.location.href = "/api/auth/google"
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
