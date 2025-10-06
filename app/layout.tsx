import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { GmailAuthProvider } from "@/contexts/gmail-auth-context"
import { Analytics } from "@vercel/analytics/react"
import { Suspense } from "react"
import { DeepLinkInitializer } from "@/components/deep-link-initializer"
import { SessionBootstrap } from "@/components/session-bootstrap"
import { PushNotificationsProvider } from "@/components/push-notifications-provider"
import { AppInitializer } from "@/components/app-initializer"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "MoneyPal - Your Personal Finance Assistant",
  description: "Manage your finances with AI-powered insights and recommendations",
  generator: "v0.app",
  icons: {
    icon: "/moneypal-logo.png",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <base target="_self" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </head>
      <body className={`safe-page ${inter.className}`}>
        <Suspense fallback={null}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
            <GmailAuthProvider>
              <PushNotificationsProvider>
                <DeepLinkInitializer />
                <SessionBootstrap />
                <AppInitializer>
                  {children}
                </AppInitializer>
                <Toaster />
              </PushNotificationsProvider>
            </GmailAuthProvider>
          </ThemeProvider>
        </Suspense>
        <Analytics />
      </body>
    </html>
  )
}
