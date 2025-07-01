"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { ShieldCheck, DatabaseZap, AlertCircle, Mail, CheckCircle, ArrowLeft, User } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { checkUserGmailIntegration, saveUserProfile } from "./actions"
import Link from "next/link"

export default function EmailOTPPage() {
  const [email, setEmail] = useState("")
  const [fullName, setFullName] = useState("")
  const [otp, setOtp] = useState("")
  const [step, setStep] = useState<"email" | "otp">("email")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const router = useRouter()
  const supabase = createClient()

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault()

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
        },
      })

      if (error) throw error

      setSuccess("OTP sent to your email! Please check your inbox.")
      setStep("otp")
    } catch (error: any) {
      setError(error?.message || "Failed to send OTP. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault()

    setLoading(true)
    setError("")

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "email",
      })

      if (error) throw error

      if (data?.user) {
        // Save user profile with full name
        if (fullName.trim()) {
          const { success: profileSuccess, error: profileError } = await saveUserProfile(fullName.trim())
          if (!profileSuccess) {
            console.error("Failed to save user profile:", profileError)
          }
        }

        // A user is considered "new" if their account was created in the last 60 seconds.
        const isNewUser = new Date().getTime() - new Date(data.user.created_at).getTime() < 60 * 1000
        console.log("User verification:", { isNewUser, userId: data.user.id, createdAt: data.user.created_at })

        if (isNewUser) {
          // New user: continue with the standard onboarding flow.
          console.log("New user detected, continuing to step 3")
          router.push("/onboarding/step-3")
        } else {
          // Existing user: check if they have already connected Gmail.
          console.log("Existing user detected, checking Gmail integration")
          const { hasGmail, error: checkError } = await checkUserGmailIntegration()
          console.log("Gmail integration check result:", { hasGmail, error: checkError })

          if (checkError) {
            // If the check fails, default to the Gmail page to be safe.
            console.error("Gmail check error:", checkError)
            setError("Could not verify your account status. Proceeding to Gmail connection step.")
            router.push("/onboarding/step-3")
            return
          }

          if (hasGmail) {
            // Existing user with Gmail connected: go straight to the dashboard.
            console.log("User has Gmail connected, redirecting to dashboard")
            router.push("/dashboard")
          } else {
            // Existing user without Gmail: prompt them to connect.
            console.log("User does not have Gmail connected, redirecting to step 3")
            router.push("/onboarding/step-3")
          }
        }
      } else {
        // Fallback if user data is not available for some reason.
        throw new Error("Could not retrieve user session. Please try again.")
      }
    } catch (error: any) {
      console.error("OTP verification error:", error)
      setError(error?.message || "Invalid verification code. Please try again.")
      setLoading(false) // Only set loading to false on error, as we navigate away on success.
    }
  }

  const handleResendOTP = async () => {
    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
        },
      })

      if (error) throw error

      setSuccess("New OTP sent to your email!")
    } catch (error: any) {
      setError(error?.message || "Failed to resend OTP. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="relative">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4 h-8 w-8">
          <Link href="/onboarding/step-1">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <CardTitle className="text-center text-2xl font-bold">
          {step === "email" ? "Welcome to FinAI!" : "Verify Your Email"}
        </CardTitle>
        <CardDescription className="text-center">
          {step === "email"
            ? "Enter your details to get started with secure authentication"
            : `We've sent a 6-digit code to ${email}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="border-green-200 bg-green-50 dark:bg-green-900/30">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700 dark:text-green-300">{success}</AlertDescription>
          </Alert>
        )}

        {step === "email" ? (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="input-enhanced pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="input-enhanced pl-10"
                />
              </div>
              <p className="text-xs text-muted-foreground">We'll send you a secure 6-digit code to verify your email</p>
            </div>

            <Button
              type="submit"
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send Verification Code"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification Code</Label>
              <Input
                id="otp"
                type="text"
                placeholder="Enter 6-digit code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                maxLength={6}
                className="input-enhanced text-center text-lg tracking-widest"
              />
              <p className="text-xs text-muted-foreground text-center">Check your email for the verification code</p>
            </div>

            <Button
              type="submit"
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
              disabled={loading || otp.length !== 6}
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </Button>

            <div className="text-center space-y-2">
              <Button
                type="button"
                variant="link"
                onClick={() => setStep("email")}
                className="text-sm text-muted-foreground"
              >
                Change email address
              </Button>
              <Button
                type="button"
                variant="link"
                onClick={handleResendOTP}
                disabled={loading}
                className="text-sm text-money-green-600 hover:text-money-green-700"
              >
                Resend code
              </Button>
            </div>
          </form>
        )}

        <OnboardingStepper currentStep={2} totalSteps={5} />
      </CardContent>
      <CardFooter className="flex flex-col space-y-4">
        <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground pt-2">
          <div className="flex items-center space-x-1">
            <DatabaseZap className="h-4 w-4" />
            <span>RBI-AA Compliant</span>
          </div>
          <div className="flex items-center space-x-1">
            <ShieldCheck className="h-4 w-4" />
            <span>DPDP Ready</span>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
