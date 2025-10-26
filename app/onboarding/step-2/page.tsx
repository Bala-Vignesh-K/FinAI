"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, User, ArrowLeft, Phone } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { checkUserGmailIntegration, saveUserProfile } from "./actions"
import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle-button"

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
          className="w-12 h-12 text-lg font-semibold text-center border-2 border-[#bbbda0] dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400 bg-white dark:bg-gray-800 rounded-md focus:outline-none focus:ring-2 focus:ring-money-green-500"
        />
      ))}
    </div>
  )
}

export default function EmailOTPPage() {
  const [email, setEmail] = useState("")
  const [fullName, setFullName] = useState("")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const [mobileNumber, setMobileNumber] = useState("")

  const handleSendOTP = async () => {
    if (!email || !fullName) {
      setError("Please fill in all required fields")
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address")
      return
    }

    if (mobileNumber && !/^\d{10}$/.test(mobileNumber)) {
      setError("Please enter a valid 10-digit mobile number")
      return
    }

    setLoading(true)
    setError("")

    try {
      const supabase = createClient()

      const { data: existingUser, error: checkError } = await supabase
        .from("user_profiles")
        .select("email")
        .eq("email", email)
        .single()

      if (checkError && checkError.code !== "PGRST116") {
        // PGRST116 is "not found" error, which is what we want for new users
        console.error("Error checking existing user:", checkError)
        setError("Failed to validate email. Please try again.")
        setLoading(false)
        return
      }

      if (existingUser) {
        // User already exists, redirect to login
        setError("Email already exists. Redirecting to login...")
        setTimeout(() => {
          router.push("/login")
        }, 2000)
        setLoading(false)
        return
      }

      console.log("Attempting to send OTP to:", email)

      const { data, error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: undefined, // Ensure no redirect URL conflicts
          data: {
            phone: `+91${mobileNumber}`,
          },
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

      // Save user profile
      const profileResult = await saveUserProfile(fullName, mobileNumber ? `+91${mobileNumber}` : null, email)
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
      console.error("Unexpected error verifying OTP:", error)
      setError(`Verification error: ${error.message || "Failed to verify OTP"}`)
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-0 bg-transparent shadow-none">
      <CardHeader className="relative text-center">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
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
          {otpSent ? `We've sent a verification code to ${email}` : "Enter your details to get started with MoneyPal"}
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
              <Label htmlFor="fullName" className="font-bold">
                Full Name
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-10 border-[#bbbda0] dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400"
                />
              </div>
            </div>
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
            <div className="space-y-2">
              <Label htmlFor="mobileNumber" className="font-bold">
                Mobile Number(optional)
              </Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <div className="absolute left-9 top-2.5 text-sm text-muted-foreground">+91</div>
                <Input
                  id="mobileNumber"
                  type="tel"
                  placeholder="Enter your mobile number"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className="pl-16 border-[#bbbda0] dark:border-money-green-800 focus:border-money-green-500 dark:focus:border-money-green-400"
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

            {/* Added link for existing users */}
            <div className="text-center">
              <p className="text-md text-[#2d4900] dark:text-muted-foreground">
                Already a user?{" "}
                <Link
                  href="/login"
                  className="text-[#2d4900] dark:text-money-green-600 hover:text-money-green-700 font-bold underline"
                >
                  Login here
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
      </CardContent>
    </Card>
  )
}
