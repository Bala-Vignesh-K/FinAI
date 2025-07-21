"use client"

import { useEffect } from "react"
import { useGmailAuth } from "@/contexts/gmail-auth-context"
import { usePathname } from "next/navigation"

export function GmailStatusChecker() {
  const { checkTokenStatus } = useGmailAuth()
  const pathname = usePathname()

  useEffect(() => {
    // Run check on initial load and on navigation
    checkTokenStatus()
  }, [checkTokenStatus, pathname])

  return null // This component does not render anything
}
