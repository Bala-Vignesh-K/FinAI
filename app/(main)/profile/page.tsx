"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  UserCircle,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Briefcase,
  IndianRupee,
  Bell,
  Shield,
  Smartphone,
  LogOut,
  Edit,
  ChevronLeft,
  Moon,
  Sun,
} from "lucide-react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

interface UserProfile {
  full_name: string | null
  email: string | null
}

export default function ProfilePage() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [userProfile, setUserProfile] = useState<UserProfile>({ full_name: null, email: null })
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  // Ensure component is mounted before rendering theme-dependent content
  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          // Get user profile from user_profiles table
          const { data: profile } = await supabase
            .from("user_profiles")
            .select("full_name")
            .eq("user_id", user.id)
            .single()

          setUserProfile({
            full_name: profile?.full_name || null,
            email: user.email || null,
          })
        }
      } catch (error) {
        console.error("Error fetching user profile:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchUserProfile()
  }, [supabase])

  const toggleTheme = () => {
    console.log("Current theme:", theme) // Debug log
    const newTheme = theme === "light" ? "dark" : "light"
    console.log("Setting theme to:", newTheme) // Debug log
    setTheme(newTheme)
  }

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      // Redirect to onboarding after successful sign out
      router.push("/onboarding/step-1")
    } catch (error: any) {
      console.error("Error signing out:", error.message)
      // Fallback: redirect anyway
      router.push("/onboarding/step-1")
    }
  }

  const getInitials = (name: string | null) => {
    if (!name) return "U"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  if (!mounted) {
    return null // Prevent hydration mismatch
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-background/95 backdrop-blur-enhanced">
        <Button asChild variant="ghost" size="icon">
          <Link href="/dashboard">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <h1 className="text-xl font-bold text-[#036704]">Profile</h1>
        <Button variant="ghost" size="icon">
          <Edit className="h-5 w-5" />
        </Button>
      </div>

      <div className="container mx-auto p-4 space-y-6 pb-24">
        {/* Profile Info Card */}
        <Card className="card-enhanced">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <Avatar className="h-24 w-24 shadow-lg">
                <AvatarImage src="/placeholder.svg?height=96&width=96" alt="Profile" />
                <AvatarFallback className="bg-[#036704] text-white text-2xl">
                  {loading ? <UserCircle className="h-12 w-12" /> : getInitials(userProfile.full_name)}
                </AvatarFallback>
              </Avatar>
            </div>
            <CardTitle className="text-2xl font-bold">
              {loading ? "Loading..." : userProfile.full_name || "User"}
            </CardTitle>
            <CardDescription className="font-medium">Premium Member</CardDescription>
            <Badge className="w-fit mx-auto mt-2 bg-[#036704] hover:bg-[#025a03] shadow-sm">Verified Account</Badge>
          </CardHeader>
        </Card>

        {/* Personal Information */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <UserCircle className="h-5 w-5 text-[#036704]" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="font-medium">
                  Full Name
                </Label>
                <Input
                  id="fullName"
                  value={loading ? "Loading..." : userProfile.full_name || "Not provided"}
                  readOnly
                  className="input-enhanced"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="font-medium">
                  Email
                </Label>
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    value={loading ? "Loading..." : userProfile.email || "Not provided"}
                    readOnly
                    className="input-enhanced"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="font-medium">
                  Phone Number
                </Label>
                <div className="flex items-center space-x-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <Input id="phone" value="+91 98765 43210" readOnly className="input-enhanced" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dob" className="font-medium">
                  Date of Birth
                </Label>
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <Input id="dob" value="15/08/1990" readOnly className="input-enhanced" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Financial Information */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <IndianRupee className="h-5 w-5 text-[#036704]" />
              Financial Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="salary" className="font-medium">
                  Monthly Salary
                </Label>
                <Input id="salary" value="₹75,000" readOnly className="input-enhanced" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="salaryDay" className="font-medium">
                  Salary Day
                </Label>
                <Input id="salaryDay" value="5th of every month" readOnly className="input-enhanced" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="occupation" className="font-medium">
                  Occupation
                </Label>
                <div className="flex items-center space-x-2">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  <Input id="occupation" value="Software Engineer" readOnly className="input-enhanced" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location" className="font-medium">
                  Location
                </Label>
                <div className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <Input id="location" value="Bangalore, India" readOnly className="input-enhanced" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* App Preferences */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Smartphone className="h-5 w-5 text-[#036704]" />
              App Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="font-medium">Push Notifications</Label>
                <p className="text-sm text-muted-foreground">Receive spending alerts and goal updates</p>
              </div>
              <Switch defaultChecked className="data-[state=checked]:bg-[#036704]" />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="font-medium">Email Notifications</Label>
                <p className="text-sm text-muted-foreground">Weekly financial summaries and tips</p>
              </div>
              <Switch defaultChecked className="data-[state=checked]:bg-[#036704]" />
            </div>
            <Separator />
            <button
              className="flex items-center justify-between w-full p-4 border rounded-xl bg-muted/20 cursor-pointer hover:bg-muted/30 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#036704] focus:ring-offset-2"
              onClick={toggleTheme}
              type="button"
            >
              <div className="space-y-0.5 text-left">
                <div className="text-base font-semibold">App Theme</div>
                <p className="text-sm text-muted-foreground">
                  Currently using {theme === "dark" ? "dark" : "light"} mode
                </p>
              </div>
              <div className="flex items-center justify-center p-3 rounded-xl bg-background border shadow-sm min-w-[56px] h-14">
                {theme === "dark" ? (
                  <Moon className="h-6 w-6 text-foreground" />
                ) : (
                  <Sun className="h-6 w-6 text-foreground" />
                )}
              </div>
            </button>
          </CardContent>
        </Card>

        {/* Security & Privacy */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Shield className="h-5 w-5 text-[#036704]" />
              Security & Privacy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" className="w-full justify-start font-medium hover:bg-muted/50 bg-transparent">
              <Shield className="mr-2 h-4 w-4" />
              Change Password
            </Button>
            <Button variant="outline" className="w-full justify-start font-medium hover:bg-muted/50 bg-transparent">
              <Bell className="mr-2 h-4 w-4" />
              Notification Settings
            </Button>
            <Button variant="outline" className="w-full justify-start font-medium hover:bg-muted/50 bg-transparent">
              <UserCircle className="mr-2 h-4 w-4" />
              Privacy Settings
            </Button>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card className="card-enhanced">
          <CardContent className="pt-6 space-y-3">
            <Button
              onClick={handleSignOut}
              variant="outline"
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 font-medium bg-transparent"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
