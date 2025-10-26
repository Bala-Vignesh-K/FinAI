"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import Link from "next/link"
import { TEST_USER_EMAIL, TEST_USER_OTP, setTestUserSession } from "@/lib/test-user"

// Simple OTP input component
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

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState("")
  const [isTestUser, setIsTestUser] = useState(false)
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

    if (email === TEST_USER_EMAIL) {
      setIsTestUser(true)
      setOtpSent(true)
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: false, // Don't create new users in login flow
          emailRedirectTo: undefined,
        },
      })

      if (error) {
        console.error("Supabase OTP error:", error)
        if (
          error.message.toLowerCase().includes("signups not allowed") ||
          error.message.toLowerCase().includes("signup") ||
          error.message.toLowerCase().includes("not allowed")
        ) {
          setError("Email address not registered. Please sign up first.")
        } else {
          setError(`Failed to send verification code: ${error.message}`)
        }
      } else {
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

    if (isTestUser && email === TEST_USER_EMAIL) {
      if (otp === TEST_USER_OTP) {
        // Set test user session in localStorage
        setTestUserSession(true)
        // Redirect to dashboard for test user
        router.push("/dashboard")
        return
      } else {
        setError("Invalid OTP for test user")
        setLoading(false)
        return
      }
    }

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "email",
      })

      if (error) {
        console.error("OTP verification error:", error)
        setError(`Verification failed: ${error.message}`)
        setLoading(false)
        return
      }

      setTestUserSession(false)

      // Redirect to dashboard after successful login
      router.push("/dashboard")
    } catch (error: any) {
      console.error("Unexpected error verifying OTP:", error)
      setError(`Verification error: ${error.message || "Failed to verify OTP"}`)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 pt-12">
      <div className="w-full max-w-md space-y-6">
        <div className="relative text-center space-y-4">
          <Button asChild variant="ghost" size="icon" className="absolute top-0 left-0 h-8 w-8">
            <Link href="/onboarding/step-2">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex justify-center">
            <div className="p-3 bg-money-green-100 dark:bg-money-green-900/30 rounded-full">
              <Mail className="h-8 w-8 text-money-green-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-money-green-600 dark:text-money-green-400">
            {otpSent ? "Verify Your Email" : "Welcome Back"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {otpSent ? `We've sent a verification code to ${email}` : "Enter your email to login to MoneyPal"}
          </p>
        </div>

        <div className="space-y-6">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-md">
              {error}
            </div>
          )}

          {!otpSent ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="font-bold">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 border-[#bbbda0] dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400"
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
                <p className="text-md text-[#2d4900] dark:text-muted-foreground">
                  New to MoneyPal?{" "}
                  <Link
                    href="/onboarding/step-2"
                    className="text-[#2d4900] dark:text-money-green-600 hover:text-money-green-700 font-bold underline"
                  >
                    Sign up here
                  </Link>
                </p>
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
                {loading ? "Verifying..." : "Login"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setOtpSent(false)
                  setOtp("")
                  setError("")
                  setIsTestUser(false)
                }}
                className="w-full bg-transparent"
              >
                Change Email Address
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
