"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { User, Mail, Calendar, Shield, Trash2, ArrowLeft, Settings, Edit2, Check, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { ThemeToggle } from "@/components/theme-toggle-button"
import { useRouter } from "next/navigation"
import { DeleteAccountDialog } from "@/components/main/delete-account-dialog"
import { ProfileGmailPopup } from "@/components/main/profile-gmail-popup"
import { LogoutPopup } from "@/components/main/logout-popup"
import { MobileOAuthHandler } from "@/components/main/mobile-oauth-handler"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import { isMobileApp } from "@/lib/platform-config"

interface UserProfile {
  full_name: string | null
  mobile_number: string | null
  email: string | null
  created_at: string | null
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [roastMode, setRoastMode] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [gmailIntegrationComplete, setGmailIntegrationComplete] = useState(false)
  const [connectedGmails, setConnectedGmails] = useState<string[]>([])
  const [showGmailPopup, setShowGmailPopup] = useState(false)
  const [gmailPopupSuccessState, setGmailPopupSuccessState] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [showLogoutPopup, setShowLogoutPopup] = useState(false)
  const [editingFullName, setEditingFullName] = useState(false)
  const [editingMobileNumber, setEditingMobileNumber] = useState(false)
  const [tempFullName, setTempFullName] = useState("")
  const [tempMobileNumber, setTempMobileNumber] = useState("")
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const supabase = createClient()

  // OAuth success/error handlers for mobile
  const handleOAuthSuccess = (email: string) => {
    console.log("OAuth successful for email:", email)
    setGmailIntegrationComplete(true)
    setShowGmailPopup(true)
    setGmailPopupSuccessState(true)
    setIsConnecting(false)
  }

  const handleOAuthError = (errorMessage: string) => {
    console.error("OAuth error:", errorMessage)
    setIsConnecting(false)
    // You could add error state handling here if needed
  }

  const router = useRouter()

  const updateUserProfile = async (field: "full_name" | "mobile_number", value: string) => {
    if (!userId) return false

    try {
      const { error } = await supabase
        .from("user_profiles")
        .update({ [field]: value })
        .eq("user_id", userId)

      if (error) {
        console.error(`Error updating ${field}:`, error)
        return false
      }

      setProfile((prev) => (prev ? { ...prev, [field]: value } : null))
      return true
    } catch (error) {
      console.error(`Error updating ${field}:`, error)
      return false
    }
  }

  const handleFullNameEdit = () => {
    setTempFullName(profile?.full_name || "")
    setEditingFullName(true)
  }

  const handleFullNameSave = async () => {
    const success = await updateUserProfile("full_name", tempFullName)
    if (success) {
      setEditingFullName(false)
    }
  }

  const handleFullNameCancel = () => {
    setTempFullName("")
    setEditingFullName(false)
  }

  const handleMobileNumberEdit = () => {
    setTempMobileNumber(profile?.mobile_number || "")
    setEditingMobileNumber(true)
  }

  const handleMobileNumberSave = async () => {
    const success = await updateUserProfile("mobile_number", tempMobileNumber)
    if (success) {
      setEditingMobileNumber(false)
    }
  }

  const handleMobileNumberCancel = () => {
    setTempMobileNumber("")
    setEditingMobileNumber(false)
  }

  const checkGmailIntegration = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_credentials")
        .select("scope, access_token, refresh_token, email")
        .eq("user_id", currentUserId)

      if (error || !data || data.length === 0) {
        setGmailIntegrationComplete(false)
        setConnectedGmails([])
        return
      }

      const requiredScopes = [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
        "openid",
      ]

      const validGmails = data
        .filter((credential) => {
          const userScopes = credential.scope ? credential.scope.split(" ").filter((scope) => scope.trim() !== "") : []
          const hasAllScopes = requiredScopes.every((scope) => userScopes.includes(scope))
          const hasValidTokens =
            credential.access_token &&
            credential.refresh_token &&
            credential.access_token.trim() !== "" &&
            credential.refresh_token.trim() !== ""
          return hasAllScopes && hasValidTokens
        })
        .map((credential) => credential.email)
        .filter((email): email is string => email !== null && email !== undefined)

      if (validGmails.length > 0) {
        setGmailIntegrationComplete(true)
        setConnectedGmails(validGmails)
      } else {
        setGmailIntegrationComplete(false)
        setConnectedGmails([])
      }
    } catch (error) {
      console.error("Error checking Gmail integration:", error)
      setGmailIntegrationComplete(false)
      setConnectedGmails([])
    }
  }

  const checkOAuthSuccess = () => {
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get("success") === "connected") {
      setGmailIntegrationComplete(true)
      setShowGmailPopup(true)
      setGmailPopupSuccessState(true)

      const newUrl = window.location.pathname
      window.history.replaceState({}, "", newUrl)
    }
  }

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      // Don't clear onboarding_completed - user has already seen onboarding
      // Just redirect to login page for returning users
      router.push("/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  const handleConnectGmail = async () => {
    // Use proper platform detection like onboarding
    if (isMobileApp()) {
      // For mobile, the MobileOAuthHandler will handle this
      return
    }

    // Web platform - get current user and redirect with userId
    try {
      setIsConnecting(true)

      const {
        data: { user },
        error: userError,
      } = await getCurrentUser()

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

  const fetchUserPreferences = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_state")
        .select("user_preferences")
        .eq("user_id", currentUserId)
        .single()

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching user preferences:", error)
        return
      }

      if (!data || !data.user_preferences || Object.keys(data.user_preferences).length === 0) {
        await updateUserPreferences(currentUserId, { roast_mode: true })
        setRoastMode(true)
      } else {
        const roastModeValue = data.user_preferences.roast_mode !== undefined ? data.user_preferences.roast_mode : true
        setRoastMode(roastModeValue)

        if (data.user_preferences.roast_mode === undefined) {
          await updateUserPreferences(currentUserId, { ...data.user_preferences, roast_mode: true })
        }
      }
    } catch (error) {
      console.error("Error in fetchUserPreferences:", error)
      setRoastMode(true)
    }
  }

  const updateUserPreferences = async (currentUserId: string, preferences: any) => {
    try {
      const { error } = await supabase.from("user_state").upsert(
        {
          user_id: currentUserId,
          user_preferences: preferences,
        },
        {
          onConflict: "user_id",
        },
      )

      if (error) {
        console.error("Error updating user preferences:", error)
      }
    } catch (error) {
      console.error("Error in updateUserPreferences:", error)
    }
  }

  const handleRoastModeToggle = async (checked: boolean) => {
    if (!userId) return

    setRoastMode(checked)

    const { data } = await supabase.from("user_state").select("user_preferences").eq("user_id", userId).single()

    const currentPreferences = data?.user_preferences || {}
    const updatedPreferences = { ...currentPreferences, roast_mode: checked }

    await updateUserPreferences(userId, updatedPreferences)
  }

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await getCurrentUser()

        if (userError || !user) {
          setShowLogoutPopup(true)
          setLoading(false)
          return
        }

        if (user) {
          setUserId(user.id)

          fetch("/api/log-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user_id: user.id, page_visited: "profile" }),
          }).catch((err) => console.error("Failed to log visit:", err))

          const { data: profileData } = await supabase
            .from("user_profiles")
            .select("full_name, mobile_number")
            .eq("user_id", user.id)
            .single()

          setProfile({
            full_name: profileData?.full_name || null,
            mobile_number: profileData?.mobile_number || null,
            email: user.email || null,
            created_at: user.created_at || null,
          })

          await fetchUserPreferences(user.id)

          checkOAuthSuccess()

          const urlParams = new URLSearchParams(window.location.search)
          if (urlParams.get("success") !== "connected") {
            await checkGmailIntegration(user.id)
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error)
        setShowLogoutPopup(true)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [supabase])

  // Add deep link event listeners for mobile OAuth
  useEffect(() => {
    if (!isMobileApp()) return

    const handleOAuthSuccessEvent = (event: CustomEvent) => {
      setStatus("success")
      // Extract email from the deep link URL
      try {
        const url = new URL(event.detail.url)
        const email = url.searchParams.get("email")
        if (email) {
          handleOAuthSuccess(decodeURIComponent(email))
        }
      } catch (error) {
        console.error("Failed to parse OAuth success URL:", error)
        handleOAuthSuccess("user@example.com") // Fallback
      }
    }

    const handleOAuthErrorEvent = (event: CustomEvent) => {
      setStatus("error")
      // Extract error from the deep link URL
      try {
        const url = new URL(event.detail.url)
        const error = url.searchParams.get("error")
        if (error) {
          handleOAuthError(decodeURIComponent(error))
        }
      } catch (parseError) {
        console.error("Failed to parse OAuth error URL:", parseError)
        handleOAuthError("Unknown error occurred")
      }
    }

    // Add event listeners for global OAuth events
    window.addEventListener("oauth-success", handleOAuthSuccessEvent as EventListener)
    window.addEventListener("oauth-error", handleOAuthErrorEvent as EventListener)

    return () => {
      window.removeEventListener("oauth-success", handleOAuthSuccessEvent as EventListener)
      window.removeEventListener("oauth-error", handleOAuthErrorEvent as EventListener)
    }
  }, [])

  const getInitials = (name: string | null) => {
    if (!name) return "U"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Not available"
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (showLogoutPopup) {
    return <LogoutPopup isOpen={showLogoutPopup} onClose={() => setShowLogoutPopup(false)} />
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-2 sm:p-4 max-w-4xl space-y-6 pb-24">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard")} className="flex items-center">
            <ArrowLeft className="h-4 w-4 mr-2" />
          </Button>
          <h1 className="text-3xl font-bold">Profile</h1>
        </div>
      </div>

      <Card className="card-enhanced bg-gradient-to-br from-background to-muted/20">
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="text-lg font-semibold bg-money-green-100 text-money-green-700">
                {getInitials(profile?.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <CardTitle className="text-2xl">{profile?.full_name || "Name not provided"}</CardTitle>
              <CardDescription className="flex items-center">
                <Mail className="h-4 w-4 mr-2" />
                {profile?.email || "Email not available"}
              </CardDescription>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  <Shield className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card className="card-enhanced bg-gradient-to-br from-background to-muted/20">
        <CardHeader>
          <CardTitle className="flex items-center">
            <User className="h-5 w-5 mr-2" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Full Name</label>
              {editingFullName ? (
                <div className="flex items-center space-x-2">
                  <Input
                    value={tempFullName}
                    onChange={(e) => setTempFullName(e.target.value)}
                    className="text-sm"
                    placeholder="Enter full name"
                  />
                  <Button size="sm" variant="ghost" onClick={handleFullNameSave}>
                    <Check className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleFullNameCancel}>
                    <X className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-sm">{profile?.full_name || "Not provided"}</p>
                  <Button size="sm" variant="ghost" onClick={handleFullNameEdit}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Mobile Number</label>
              {editingMobileNumber ? (
                <div className="flex items-center space-x-2">
                  <Input
                    value={tempMobileNumber}
                    onChange={(e) => setTempMobileNumber(e.target.value)}
                    className="text-sm"
                    placeholder="Enter mobile number"
                  />
                  <Button size="sm" variant="ghost" onClick={handleMobileNumberSave}>
                    <Check className="h-4 w-4 text-green-600" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleMobileNumberCancel}>
                    <X className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-sm">{profile?.mobile_number || "Not provided"}</p>
                  <Button size="sm" variant="ghost" onClick={handleMobileNumberEdit}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Email Address</label>
              <p className="text-sm">{profile?.email || "Not available"}</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Member Since</label>
              <p className="text-sm flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                {formatDate(profile?.created_at)}
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Account Status</label>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Active
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="card-enhanced bg-gradient-to-br from-background to-muted/20">
        <CardHeader>
          <CardTitle>Connected Services</CardTitle>
          <CardDescription>Manage your connected accounts and integrations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 rounded-full">
                  <Mail className="h-4 w-4 text-red-600" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Gmail Integration</p>
                  {connectedGmails.length > 0 ? (
                    <div className="space-y-1">
                      {connectedGmails.map((email, index) => (
                        <p key={index} className="text-sm text-muted-foreground">
                          {email}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Connect to enable expense tracking</p>
                  )}
                </div>
              </div>
              {gmailIntegrationComplete ? (
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  Connected
                </Badge>
              ) : isMobileApp() ? (
                <MobileOAuthHandler
                  onSuccess={handleOAuthSuccess}
                  onError={handleOAuthError}
                  variant="button"
                  className="bg-green-600 hover:bg-green-700 text-white border-green-600"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Connect Gmail
                </MobileOAuthHandler>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleConnectGmail}
                  disabled={isConnecting}
                  className="bg-green-600 hover:bg-green-700 text-white border-green-600"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  {isConnecting ? "Connecting..." : "Connect Gmail"}
                </Button>
              )}
            </div>

            {gmailIntegrationComplete && (
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-full">
                    <Mail className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Connect Another Gmail</p>
                    <p className="text-sm text-muted-foreground">Add additional Gmail account for expense tracking</p>
                  </div>
                </div>
                {isMobileApp() ? (
                  <MobileOAuthHandler
                    onSuccess={handleOAuthSuccess}
                    onError={handleOAuthError}
                    variant="button"
                    className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                  >
                    <span className="text-lg mr-2">+</span>
                    Connect
                  </MobileOAuthHandler>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleConnectGmail}
                    disabled={isConnecting}
                    className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                  >
                    <span className="text-lg mr-2">+</span>
                    {isConnecting ? "Connecting..." : "Connect"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="card-enhanced bg-gradient-to-br from-background to-muted/20">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Settings className="h-5 w-5 mr-2" />
            User Preferences
          </CardTitle>
          <CardDescription>Customize your MoneyPal experience</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Roast Mode</p>
              <p className="text-sm text-muted-foreground">Enable sarcastic and humorous responses from MoneyPal</p>
            </div>
            <Switch checked={roastMode} onCheckedChange={handleRoastModeToggle} />
          </div>

          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Switch Theme</p>
              <p className="text-sm text-muted-foreground">Choose between light and dark mode</p>
            </div>
            <div className="flex items-center space-x-2">
              <ThemeToggle />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="card-enhanced bg-gradient-to-br from-background to-muted/20">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Sign Out</p>
              <p className="text-sm text-muted-foreground">Sign out of your MoneyPal account on this device.</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              Sign Out
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-red-600">Delete Account</p>
              <p className="text-sm text-muted-foreground">Permanently delete your account and all associated data.</p>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <DeleteAccountDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        userEmail={profile?.email || ""}
      />

      {showGmailPopup && (
        <ProfileGmailPopup
          isOpen={showGmailPopup}
          onClose={() => {
            setShowGmailPopup(false)
            setGmailPopupSuccessState(false)
          }}
          userId={userId}
          initialSuccessState={gmailPopupSuccessState}
        />
      )}

      <LogoutPopup isOpen={showLogoutPopup} onClose={() => setShowLogoutPopup(false)} />
    </div>
  )
}
