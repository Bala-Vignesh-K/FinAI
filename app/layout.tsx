import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { GmailAuthProvider } from "@/contexts/gmail-auth-context"
import { ReconnectGmailDialog } from "@/components/main/reconnect-gmail-dialog"
import { Analytics } from "@vercel/analytics/react"
import { Suspense } from "react"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "FinAI - Your Personal Finance Assistant",
  description: "Track expenses, manage goals, and get AI-powered financial insights.",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <GmailAuthProvider>
            <Suspense fallback={null}>
              {children}
              <Toaster />
              <ReconnectGmailDialog />
            </Suspense>
            <Analytics />
          </GmailAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
