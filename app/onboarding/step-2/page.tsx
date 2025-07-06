"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { Mail, User, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { checkUserGmailIntegration, saveUserProfile } from "./actions"
import Link from "next/link"

export default function EmailOTPPage() {
  const [email, setEmail] = useState("")
  const [fullName, setFullName] = useState("")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  // Initialize Supabase client with error handling
  const [supabase, setSupabase] = useState(() => {
    try {
      return createClient()
    } catch (error) {
      console.error("Failed to initialize Supabase client:", error)
      return null
    }
  })

  const handleSendOTP = async () => {
    if (!email || !fullName) {
      setError("Please fill in all fields")
      return
    }

    if (!supabase) {
      setError("Service temporarily unavailable. Please try again later.")
      return
    }

    setLoading(true)
    setError("")

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
        },
      })

      if (error) {
        setError(error.message)
      } else {
        setOtpSent(true)
      }
    } catch (error: any) {
      setError(error.message || "Failed to send OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async () => {
    if (!otp) {
      setError("Please enter the OTP")
      return
    }

    if (!supabase) {
      setError("Service temporarily unavailable. Please try again later.")
      return
    }

    setLoading(true)
    setError("")

    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "email",
      })

      if (error) {
        setError(error.message)
        setLoading(false)
        return
      }

      // Save user profile
      const profileResult = await saveUserProfile(fullName)
      if (!profileResult.success) {
        console.error("Failed to save profile:", profileResult.error)
      }

      // Check if user has Gmail integration
      const gmailCheck = await checkUserGmailIntegration()

      if (gmailCheck.hasGmail) {
        // Existing user with Gmail - go to dashboard
        router.push("/dashboard")
      } else {
        // New user or existing user without Gmail - continue to Gmail integration
        router.push("/onboarding/step-3")
      }
    } catch (error: any) {
      setError(error.message || "Failed to verify OTP")
      setLoading(false)
    }
  }

  // Show error state if Supabase client failed to initialize
  if (!supabase) {
    return (
      <Card className="w-full">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-red-600">Service Unavailable</CardTitle>
          <CardDescription>
            We're experiencing technical difficulties. Please try again later or contact support.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button asChild className="w-full bg-transparent" variant="outline">
            <Link href="/onboarding/step-1">Go Back</Link>
          </Button>
        </CardContent>
      </Card>
    )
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
          {otpSent ? "Verify Your Email" : "Enter Your Details"}
        </CardTitle>
        <CardDescription>
          {otpSent ? `We've sent a verification code to ${email}` : "Enter your details to get started with FinAI"}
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
              <Label htmlFor="fullName">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-10"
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
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification Code</Label>
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                  <InputOTPGroup className="gap-2">
                    <InputOTPSlot
                      index={0}
                      className="w-12 h-12 text-lg font-semibold border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800"
                    />
                    <InputOTPSlot
                      index={1}
                      className="w-12 h-12 text-lg font-semibold border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800"
                    />
                    <InputOTPSlot
                      index={2}
                      className="w-12 h-12 text-lg font-semibold border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800"
                    />
                    <InputOTPSlot
                      index={3}
                      className="w-12 h-12 text-lg font-semibold border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800"
                    />
                    <InputOTPSlot
                      index={4}
                      className="w-12 h-12 text-lg font-semibold border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800"
                    />
                    <InputOTPSlot
                      index={5}
                      className="w-12 h-12 text-lg font-semibold border-2 border-money-green-200 dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800"
                    />
                  </InputOTPGroup>
                </InputOTP>
              </div>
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

        <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground">
          <span>🔒 Secure & Encrypted</span>
          <span>📧 No Spam</span>
          <span>⚡ Instant Verification</span>
        </div>

        <OnboardingStepper currentStep={2} totalSteps={5} />
      </CardContent>
    </Card>
  )
}
