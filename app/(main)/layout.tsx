import type React from "react"
import { BottomNavbar } from "@/components/main/bottom-navbar"

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 pb-20">
        {" "}
        {/* padding-bottom to avoid overlap with navbar */}
        {children}
      </main>
      <BottomNavbar />
    </div>
  )
}
