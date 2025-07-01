"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { User, Mail, Calendar, Settings, Shield, Smartphone } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface UserProfile {
  full_name: string | null
  email: string | null
  created_at: string | null
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          // Get user profile from user_profiles table
          const { data: profileData } = await supabase
            .from("user_profiles")
            .select("full_name")
            .eq("user_id", user.id)
            .single()

          setProfile({
            full_name: profileData?.full_name || null,
            email: user.email || null,
            created_at: user.created_at || null,
          })
        }
      } catch (error) {
        console.error("Error fetching profile:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [supabase])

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

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-gradient-to-br from-background to-muted/20">
        <div className="container mx-auto p-4 space-y-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="h-32 bg-muted rounded"></div>
            <div className="h-48 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto p-4 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-[#036704]">Profile</h1>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        </div>

        {/* Profile Header */}
        <Card className="card-enhanced">
          <CardContent className="p-6">
            <div className="flex items-center space-x-6">
              <Avatar className="h-20 w-20 border-4 border-[#036704]/20">
                <AvatarFallback className="text-xl font-bold bg-[#036704] text-white">
                  {getInitials(profile?.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-2xl font-bold">{profile?.full_name || "Not provided"}</h2>
                <p className="text-muted-foreground">{profile?.email || "Not provided"}</p>
                <div className="flex items-center space-x-2 mt-2">
                  <Badge variant="secondary" className="bg-[#036704]/10 text-[#036704]">
                    <Calendar className="h-3 w-3 mr-1" />
                    Joined {formatDate(profile?.created_at)}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Details */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="card-enhanced">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <User className="mr-2 h-5 w-5 text-[#036704]" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-muted/30">
                <span className="text-sm font-medium text-muted-foreground">Full Name</span>
                <span className="font-medium">{profile?.full_name || "Not provided"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-muted/30">
                <span className="text-sm font-medium text-muted-foreground">Email Address</span>
                <span className="font-medium">{profile?.email || "Not provided"}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm font-medium text-muted-foreground">Member Since</span>
                <span className="font-medium">{formatDate(profile?.created_at)}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="card-enhanced">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <Shield className="mr-2 h-5 w-5 text-[#036704]" />
                Account Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-muted/30">
                <span className="text-sm font-medium text-muted-foreground">Email Verification</span>
                <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Verified</Badge>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-muted/30">
                <span className="text-sm font-medium text-muted-foreground">Two-Factor Auth</span>
                <Badge variant="outline">Not Enabled</Badge>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm font-medium text-muted-foreground">Login Method</span>
                <div className="flex items-center space-x-1">
                  <Mail className="h-3 w-3" />
                  <span className="text-sm">Email OTP</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Connected Services */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center text-lg font-semibold">
              <Smartphone className="mr-2 h-5 w-5 text-[#036704]" />
              Connected Services
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <Mail className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="font-medium">Gmail Integration</p>
                  <p className="text-sm text-muted-foreground">Automatic expense tracking from emails</p>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Connected</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
