"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { SplashScreen } from "@capacitor/splash-screen"
import { isMobileApp } from "@/lib/platform-config"

export function useAuthCheck() {
  const [isChecking, setIsChecking] = useState(true)
  const router = useRouter()
  const pathname = usePathname()
  const isMobile = isMobileApp()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("🔐 Checking authentication status...")
        console.log("Current pathname:", pathname)

        const authenticatedRoutes = ["/dashboard", "/expenses", "/goals", "/split", "/moneypal", "/profile"]

        // Check if current path is an authenticated route or a sub-route
        const isOnAuthenticatedRoute = authenticatedRoutes.some(
          (route) => pathname === route || pathname.startsWith(route + "/"),
        )

        // Dynamically import Supabase client
        const { createClient } = await import("@/lib/supabase/client")
        const supabase = createClient()

        // Check if user has a valid session
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) {
          console.error("Auth check error:", error)
        }

        // Check if this is first time user (no onboarding completed flag)
        const hasCompletedOnboarding = localStorage.getItem("onboarding_completed")

        console.log("Session:", session ? "✅ Valid" : "❌ None")
        console.log("Onboarding completed:", hasCompletedOnboarding || "No")
        console.log("Is on authenticated route:", isOnAuthenticatedRoute)

        // Determine where to route
        if (session) {
          // User is logged in
          if (isOnAuthenticatedRoute) {
            // User is already on an authenticated page, don't redirect
            console.log("✅ User on authenticated page, staying put")
          } else if (pathname === "/" || pathname === "/login") {
            // User is on landing/login, redirect to dashboard
            console.log("✅ User authenticated, routing to dashboard")
            router.replace("/dashboard")
          } else if (pathname.startsWith("/onboarding")) {
            // They need to complete the onboarding flow
            console.log("📱 User on onboarding, allowing flow to continue")
            // Don't redirect, let them complete onboarding
          }
        } else if (!hasCompletedOnboarding) {
          // First time user - let them go through onboarding
          console.log("📱 First time user, allowing onboarding flow")
          // Don't navigate, let them go through onboarding naturally
          if (pathname === "/") {
            router.replace("/onboarding/step-1")
          }
        } else if (!session && hasCompletedOnboarding) {
          // Returning user who is logged out
          if (isOnAuthenticatedRoute) {
            // User is trying to access authenticated page without session, redirect to login
            console.log("🔓 Unauthenticated user on protected route, routing to login")
            router.replace("/login")
          } else if (pathname === "/") {
            // User on landing page, redirect to login
            console.log("🔓 Returning user logged out, routing to login")
            router.replace("/login")
          }
        }
      } catch (error) {
        console.error("Auth check failed:", error)
        // On error, default to landing page only if on root
        if (pathname === "/") {
          router.replace("/")
        }
      } finally {
        setIsChecking(false)

        // Hide splash screen after routing decision
        if (isMobile) {
          setTimeout(async () => {
            try {
              await SplashScreen.hide({ fadeOutDuration: 300 })
              console.log("✅ Splash screen hidden")
            } catch (error) {
              console.error("Error hiding splash:", error)
            }
          }, 100)
        }
      }
    }

    checkAuth()
  }, [router, pathname, isMobile])

  return { isChecking }
}
