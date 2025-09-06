import type React from "react"
import { BottomNavbar } from "@/components/main/bottom-navbar"
import { GmailStatusChecker } from "@/components/main/gmail-status-checker"

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col pt-safe pb-safe">
      <GmailStatusChecker />
      <main className="flex-1 pb-16">
        {/* Adjusted padding-bottom to match new navbar height */}
        {children}
      </main>
      <BottomNavbar />
    </div>
  )
}
