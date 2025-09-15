import type React from "react"
import { BottomNavbar } from "@/components/main/bottom-navbar"
import { GmailStatusChecker } from "@/components/main/gmail-status-checker"
import PageTransition from "@/components/page-transition"

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col pt-safe pt-12 pb-safe">
      <GmailStatusChecker />
      <main className="flex-1 pb-16">
        <PageTransition>{children}</PageTransition>
      </main>
      <BottomNavbar />
    </div>
  )
}
