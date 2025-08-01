"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { Mail, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { checkUserGmailIntegration, authenticateFixedUser } from "../step-2/actions"
import Link from "next/link"

// Simple OTP input component to avoid chunk loading issues
function OTPInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const handleInputChange = (index: number, digit: string) => {
    if (digit.length > 1) return // Prevent multiple characters

    const newValue = value.split("")
    newValue[index] = digit
    const newOTP = newValue.join("").slice(0, 6)
    onChange(newOTP)

    // Auto-focus next input
    if (digit && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`)
      nextInput?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`)
      prevInput?.focus()
    }
  }

  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length: 6 }).map((_, index) => (
        <input
          key={index}
          id={`otp-${index}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={value[index] || ""}
          onChange={(e) => handleInputChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          className="w-12 h-12 text-lg font-semibold text-center border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800 rounded-md focus:outline-none focus:ring-2 focus:ring-money-green-500"
        />
      ))}
    </div>
  )
}

const FIXED_OTP_EMAILS = ["contactbalavicky@gmail.com", "margaeryfrey.325319@gmail.com"]

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSendOTP = async () => {
    if (!email) {
      setError("Please enter your email address")
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address")
      return
    }

    setLoading(true)
    setError("")

    try {
      // For fixed emails, skip sending actual OTP
      if (FIXED_OTP_EMAILS.includes(email)) {
        console.log("Skipping OTP send for fixed email:", email)
        setOtpSent(true)
        setLoading(false)
        return
      }

      const supabase = createClient()

      console.log("Attempting to send OTP to:", email)

      const { data, error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: false, // Don't create new users on login page
          emailRedirectTo: undefined,
        },
      })

      console.log("Supabase OTP response:", { data, error })

      if (error) {
        console.error("Supabase OTP error:", error)
        setError(`Failed to send verification code: ${error.message}`)
      } else {
        console.log("OTP sent successfully")
        setOtpSent(true)
      }
    } catch (error: any) {
      console.error("Unexpected error sending OTP:", error)
      setError(`Unexpected error: ${error.message || "Failed to send OTP"}`)
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      setError("Please enter the complete 6-digit OTP")
      return
    }

    setLoading(true)
    setError("")

    try {
      const supabase = createClient()

      console.log("Attempting to verify OTP for:", email)

      // Handle fixed emails with fixed OTP
      if (FIXED_OTP_EMAILS.includes(email) && otp === "123456") {
        console.log("Processing fixed email authentication:", email)

        // Authenticate the fixed user with their specific user ID
        const authResult = await authenticateFixedUser(email)

        if (!authResult.success) {
          setError(`Authentication failed: ${authResult.error}`)
          setLoading(false)
          return
        }

        console.log("Fixed user authenticated successfully with user ID:", authResult.userId)

        // Set the session in the client-side Supabase instance
        if (authResult.sessionData) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: authResult.sessionData.access_token,
            refresh_token: authResult.sessionData.refresh_token,
          })

          if (sessionError) {
            console.error("Error setting session:", sessionError)
            setError(`Session error: ${sessionError.message}`)
            setLoading(false)
            return
          }
        }

        // Force a page refresh to ensure the session is properly loaded
        window.location.href = "/dashboard"
        return
      }

      // Regular OTP verification for other users
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "email",
      })

      console.log("Supabase verify response:", { data, error })

      if (error) {
        console.error("OTP verification error:", error)
        setError(`Verification failed: ${error.message}`)
        setLoading(false)
        return
      }

      // Check if user has Gmail integration
      const gmailCheck = await checkUserGmailIntegration()

      if (gmailCheck.hasGmail) {
        // Existing user with Gmail - go to dashboard
        router.push("/dashboard")
      } else {
        // Existing user without Gmail - continue to Gmail integration
        router.push("/onboarding/step-3")
      }
    } catch (error: any) {
      console.error("Unexpected error verifying OTP:", error)
      setError(`Verification error: ${error.message || "Failed to verify OTP"}`)
      setLoading(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="relative text-center">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4 h-8 w-8">
          <Link href="/onboarding/step-1">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex justify-center mb-4">
          <div className="p-3 bg-money-green-100 dark:bg-money-green-900/30 rounded-full">
            <Mail className="h-8 w-8 text-money-green-600" />
          </div>
        </div>
        <CardTitle className="text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          {otpSent ? "Verify Your Email" : "Welcome Back"}
        </CardTitle>
        <CardDescription>
          {otpSent ? `We've sent a verification code to ${email}` : "Enter your email to login to FinAI"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-md">
            {error}
          </div>
        )}

        {!otpSent ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Button
              onClick={handleSendOTP}
              disabled={loading}
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
            >
              {loading ? "Sending..." : "Send Verification Code"}
            </Button>
            <div className="text-center">
              <Link
                href="/onboarding/step-2"
                className="text-sm text-money-green-600 hover:text-money-green-700 dark:text-money-green-400 dark:hover:text-money-green-300"
              >
                New User? Sign up here!
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification Code</Label>
              <OTPInput value={otp} onChange={setOtp} />
            </div>
            <Button
              onClick={handleVerifyOTP}
              disabled={loading || otp.length !== 6}
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
            >
              {loading ? "Verifying..." : "Verify & Continue"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setOtpSent(false)
                setOtp("")
                setError("")
              }}
              className="w-full bg-transparent"
            >
              Change Email Address
            </Button>
          </div>
        )}

        <OnboardingStepper currentStep={2} totalSteps={5} />
      </CardContent>
    </Card>
  )
}
