"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Mail, CheckCircle, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface ProfileGmailPopupProps {
  isOpen: boolean
  onClose: () => void
  userId: string
  initialSuccessState?: boolean
}

export function ProfileGmailPopup({ isOpen, onClose, userId, initialSuccessState = false }: ProfileGmailPopupProps) {
  const [isConnected, setIsConnected] = useState(initialSuccessState)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    if (isOpen && !initialSuccessState) {
      // Check for OAuth success parameter
      const urlParams = new URLSearchParams(window.location.search)
      if (urlParams.get("success") === "connected") {
        setIsConnected(true)
        // Clean up URL
        const newUrl = window.location.pathname
        window.history.replaceState({}, "", newUrl)
      }
    }
  }, [isOpen, initialSuccessState])

  const handleConnectGmail = async () => {
    try {
      setIsConnecting(true)

      const supabase = createClient()
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error("User not authenticated for OAuth")
        setIsConnecting(false)
        return
      }

      const currentUrl = window.location.origin + window.location.pathname + "?success=connected"
      const state = new URLSearchParams({
        platform: "web",
        userId: user.id,
        customRedirectUri: currentUrl,
      }).toString()

      const url = `/api/auth/google?state=${encodeURIComponent(state)}`
      window.location.href = url
    } catch (error) {
      console.error("Error connecting Gmail:", error)
      setIsConnecting(false)
    }
  }

  const handleGoToDashboard = async () => {
    try {
      setIsProcessing(true)

      // Execute extract emails API call
      const response = await fetch("/api/extract-emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId }),
      })

      if (!response.ok) {
        throw new Error("Failed to extract emails")
      }

      // Close popup and redirect to dashboard
      onClose()
      router.push("/dashboard")
    } catch (error) {
      console.error("Error extracting emails:", error)
      setIsProcessing(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" hideCloseButton={isConnected}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isConnected ? (
              <>
                <CheckCircle className="h-5 w-5 text-green-600" />
                Gmail Connected!
              </>
            ) : (
              <>
                <Mail className="h-5 w-5 text-blue-600" />
                Complete Gmail Integration
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {isConnected ? (
            <>
              <p className="text-sm text-muted-foreground text-center">
                Your Gmail account has been successfully connected. Click below to continue to your dashboard.
              </p>
              <Button onClick={handleGoToDashboard} className="w-full" disabled={isProcessing}>
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Go to Dashboard"
                )}
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground text-center">
                Your Gmail integration is incomplete. Please connect your Gmail account to access all features.
              </p>

              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-sm">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Automatic Expense Detection</span>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Smart Categorization</span>
                </div>
              </div>

              <Button
                onClick={handleConnectGmail}
                className="w-full bg-green-600 hover:bg-green-700"
                disabled={isConnecting}
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Connect Gmail Account
                  </>
                )}
              </Button>

              <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground">
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 bg-gray-400 rounded-full flex items-center justify-center">
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                  </div>
                  <span>Bank-level Security</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 bg-gray-400 rounded-full flex items-center justify-center">
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                  </div>
                  <span>Read-only Access</span>
                </div>
              </div>

              {!isConnected && (
                <Button variant="ghost" size="sm" onClick={onClose} className="w-full text-xs">
                  ✕
                </Button>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
