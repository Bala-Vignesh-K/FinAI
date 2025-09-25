import type React from "react"
import { ThemeToggle } from "@/components/theme-toggle-button"
import PageTransition from "@/components/page-transition"

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative px-0 gap-2 pt-safe pt-12 pb-safe">
      <div className="absolute top-4 right-4 pt-safe">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <PageTransition>{children}</PageTransition>
      </div>
    </div>
  )
}
