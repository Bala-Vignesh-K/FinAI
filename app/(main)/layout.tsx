"use client"

import type React from "react"
import { BottomNavbar } from "@/components/main/bottom-navbar"
import { GmailStatusChecker } from "@/components/main/gmail-status-checker"
import PageTransition from "@/components/page-transition"
import { useEffect, useState } from "react"

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    // Detect iOS using Capacitor or user agent
    const checkPlatform = () => {
      // Check if running in Capacitor
      if (typeof window !== "undefined") {
        // Check for iOS using user agent
        const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
        setIsIOS(isIOSDevice)
      }
    }
    checkPlatform()
  }, [])
  // </CHANGE>

  return (
    <div className={`flex h-screen flex-col pt-safe overflow-hidden ${isIOS ? "pt-10" : ""}`}>
      <GmailStatusChecker />
      <main className="flex-1 overflow-y-auto pb-16">
        <PageTransition>{children}</PageTransition>
      </main>
      <BottomNavbar />
    </div>
  )
}
