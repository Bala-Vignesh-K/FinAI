"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, Mail, Sparkles } from "lucide-react"
import { useRouter } from "next/navigation"

export default function ProcessingPage() {
  const router = useRouter()

  useEffect(() => {
    // Auto-redirect to dashboard after 10 seconds
    const timer = setTimeout(() => {
      router.push("/dashboard")
    }, 10000)

    return () => clearTimeout(timer)
  }, [router])

  const handleGoToDashboard = () => {
    router.push("/dashboard")
  }

  return (
    <Card className="w-full">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-24 h-24 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center">
            <Clock className="h-12 w-12 text-money-green-600 dark:text-money-green-400 animate-pulse" />
          </div>
        </div>
        <CardTitle className="text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          Processing Your Data
        </CardTitle>
        <CardDescription className="text-center">
          We're analyzing your emails to provide personalized financial insights
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold text-center">What's happening now?</h3>
            <p className="text-sm text-center text-muted-foreground">
              Our AI is reading through your emails from the past 10 days to identify transactions, subscriptions, and
              spending patterns.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="p-4 border rounded-lg bg-muted/20">
              <div className="flex items-center space-x-3 mb-2">
                <Mail className="h-5 w-5 text-blue-500" />
                <h4 className="font-semibold text-sm">Email Analysis</h4>
              </div>
              <p className="text-xs text-muted-foreground">
                Scanning receipts, bills, and transaction confirmations from your inbox
              </p>
            </div>

            <div className="p-4 border rounded-lg bg-muted/20">
              <div className="flex items-center space-x-3 mb-2">
                <Sparkles className="h-5 w-5 text-purple-500" />
                <h4 className="font-semibold text-sm">AI Insights</h4>
              </div>
              <p className="text-xs text-muted-foreground">
                Generating personalized spending insights and financial recommendations
              </p>
            </div>
          </div>

          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700/50 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              <span className="font-semibold text-sm text-yellow-700 dark:text-yellow-300">Processing Time</span>
            </div>
            <p className="text-xs text-yellow-700 dark:text-yellow-300">
              This process may take a couple of hours to complete. You can start using FinAI now, and we'll notify you
              when your insights are ready!
            </p>
          </div>
        </div>

        <Button onClick={handleGoToDashboard} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          Continue to Dashboard
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          You'll be automatically redirected in a few seconds...
        </p>
      </CardContent>
    </Card>
  )
}
