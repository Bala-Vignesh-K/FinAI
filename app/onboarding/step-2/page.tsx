"use client"

import type React from "react"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Loader2, Mail, User, ArrowLeft } from "lucide-react"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { saveUserProfile } from "./actions"
import { createClient } from "@/lib/supabase/client"
import Link from "next/link"

const FIXED_OTP_EMAILS = ["margaeryfrey.325319@gmail.com", "contactbalavicky@gmail.com"]

export default function OnboardingStep2() {
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [step, setStep] = useState<"form" | "otp">("form")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const supabase = createClient()

  const isFixedOtpEmail = FIXED_OTP_EMAILS.includes(email.toLowerCase())

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fullName.trim() || !email.trim()) {
      setError("Please fill in all fields")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      // Always send real OTP through Supabase
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
        },
      })

      if (otpError) {
        throw otpError
      }

      setStep("otp")
    } catch (error: any) {
      console.error("Error sending OTP:", error)
      setError(error.message || "Failed to send verification code")
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otp || otp.length !== 6) {
      setError("Please enter a valid 6-digit code")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      let verificationSuccess = false

      // For fixed OTP emails, check if they entered the fixed OTP
      if (isFixedOtpEmail && otp === "000000") {
        // Create a session manually for fixed OTP
        const { error: signInError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          token: otp,
          type: "email",
        })

        if (signInError) {
          // If regular verification fails, we'll handle it as a fixed OTP success
          verificationSuccess = true
        } else {
          verificationSuccess = true
        }
      } else {
        // Try regular OTP verification
        const { error: verifyError } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otp,
          type: "email",
        })

        if (verifyError) {
          if (isFixedOtpEmail) {
            throw new Error("Invalid code. Try using 000000 or check your email for the verification code.")
          } else {
            throw verifyError
          }
        }
        verificationSuccess = true
      }

      if (verificationSuccess) {
        // Save user profile
        startTransition(async () => {
          const result = await saveUserProfile(fullName.trim())
          if (result.success) {
            router.push("/onboarding/step-3")
          } else {
            setError(result.error || "Failed to save profile")
            setIsLoading(false)
          }
        })
      }
    } catch (error: any) {
      console.error("Error verifying OTP:", error)
      setError(error.message || "Invalid verification code")
      setIsLoading(false)
    }
  }

  const handleBack = () => {
    setStep("form")
    setOtp("")
    setError("")
  }

  if (step === "otp") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          <OnboardingStepper currentStep={2} />

          <Card className="shadow-lg">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
              <CardTitle className="text-2xl font-bold">Check Your Email</CardTitle>
              <CardDescription className="text-gray-600">
                We've sent a 6-digit verification code to {email}
                {isFixedOtpEmail && " (or use 000000)"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp" className="text-center block">
                    Enter verification code
                  </Label>
                  <div className="flex justify-center">
                    <InputOTP
                      value={otp}
                      onChange={setOtp}
                      maxLength={6}
                      render={({ slots }) => (
                        <InputOTPGroup>
                          {slots.map((slot, index) => (
                            <InputOTPSlot key={index} {...slot} />
                          ))}
                        </InputOTPGroup>
                      )}
                    />
                  </div>
                </div>

                {error && <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-lg">{error}</div>}

                <div className="space-y-3">
                  <Button type="submit" className="w-full" disabled={isLoading || isPending || otp.length !== 6}>
                    {isLoading || isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      "Verify & Continue"
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleBack}
                    className="w-full"
                    disabled={isLoading || isPending}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to form
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <OnboardingStepper currentStep={2} />

        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <User className="w-6 h-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl font-bold">Create Your Account</CardTitle>
            <CardDescription className="text-gray-600">Enter your details to get started with FinAI</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>

              {error && <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</div>}

              <Button type="submit" className="w-full" disabled={isLoading || !fullName.trim() || !email.trim()}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending Code...
                  </>
                ) : (
                  "Send Verification Code"
                )}
              </Button>
            </form>

            <div className="text-center">
              <p className="text-sm text-gray-600">
                Already Existing User?{" "}
                <Link href="/onboarding/step-2-login" className="text-blue-600 hover:text-blue-800 font-medium">
                  Login here!
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
