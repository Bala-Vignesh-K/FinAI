import type React from "react"

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative px-0 gap-2 pt-safe pt-12 pb-safe">
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}
