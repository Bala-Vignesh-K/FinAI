"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { FileText, Target, Calendar } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface SetupCard {
  id: string
  title: string
  completed: boolean
  icon: React.ReactNode
  message: string
  redirectTo: string
}

interface OnboardingBannerProps {
  userId: string
}

export default function OnboardingBanner({ userId }: OnboardingBannerProps) {
  const [cards, setCards] = useState<SetupCard[]>([
    {
      id: "financial_details",
      title: "Review your financial details",
      completed: false,
      icon: <FileText className="h-5 w-5" />,
      message: "Set up my finances",
      redirectTo: "/finai",
    },
    {
      id: "emergency_fund",
      title: "Set an emergency fund",
      completed: false,
      icon: <Target className="h-5 w-5" />,
      message: "I want to set up my emergency fund goal",
      redirectTo: "/goals",
    },
    {
      id: "budgets",
      title: "Set your weekly and monthly budgets",
      completed: false,
      icon: <Calendar className="h-5 w-5" />,
      message: "I want to create my budgets",
      redirectTo: "/finai",
    },
  ])
  const [completionPercentage, setCompletionPercentage] = useState(0)
  const [isVisible, setIsVisible] = useState(true)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    checkSetupProgress()
  }, [userId])

  const checkSetupProgress = async () => {
    try {
      const { data: userState, error: stateError } = await supabase
        .from("user_state")
        .select("financial_baselines, user_budgets")
        .eq("user_id", userId)
        .single()

      const { data: goals, error: goalsError } = await supabase
        .from("goals")
        .select("id")
        .eq("user_id", userId)
        .limit(1)

      if (stateError && stateError.code !== "PGRST116") {
        console.error("Error fetching user state:", stateError)
        return
      }

      if (goalsError) {
        console.error("Error fetching goals:", goalsError)
        return
      }

      const financialBaselines = userState?.financial_baselines || {}
      const userBudgets = userState?.user_budgets || {}
      const hasGoals = goals && goals.length > 0

      const updatedCards = cards.map((card) => {
        switch (card.id) {
          case "financial_details":
            return {
              ...card,
              completed: !!(userState?.financial_baselines && Object.keys(financialBaselines).length > 0),
            }
          case "emergency_fund":
            return { ...card, completed: hasGoals }
          case "budgets":
            return {
              ...card,
              completed: !!(userState?.user_budgets && Object.keys(userBudgets).length > 0),
            }
          default:
            return card
        }
      })

      setCards(updatedCards)

      const completedCount = updatedCards.filter((card) => card.completed).length
      const percentage = Math.round((completedCount / updatedCards.length) * 100)
      setCompletionPercentage(percentage)

      if (percentage === 100) {
        setIsVisible(false)
      }
    } catch (error) {
      console.error("Error checking setup progress:", error)
    }
  }

  const handleCardClick = async (card: SetupCard) => {
    if (card.completed) return

    const autoId = crypto.randomUUID()
    const url = `${card.redirectTo}?autoSend=${encodeURIComponent(card.message)}&autoId=${autoId}`
    router.push(url)
  }

  if (!isVisible) {
    return null
  }

  const circumference = 2 * Math.PI * 16 // radius = 16
  const strokeDasharray = circumference
  const strokeDashoffset = circumference - (completionPercentage / 100) * circumference

  return (
    <Card className="cred-card mb-4">
      <CardContent className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <svg className="w-10 h-10 transform -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="16" fill="none" className="stroke-muted-foreground/20" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    className="stroke-blue-500"
                    strokeWidth="3"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-blue-500">{completionPercentage}%</span>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold">Complete your setup</h3>
                <p className="text-sm text-muted-foreground">
                  You're {completionPercentage}% set up! Complete these steps to unlock smart insights.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-2">
            {cards
              .filter((card, index) => index === 0)
              .map((card) => (
                <div
                  key={card.id}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-all duration-300 ${
                    card.completed
                      ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                      : "bg-muted/30 border-muted-foreground/20 hover:bg-muted/50 hover:border-muted-foreground/40"
                  }`}
                  onClick={() => handleCardClick(card)}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`p-2.5 rounded-lg ${
                        card.completed
                          ? "bg-green-100 dark:bg-green-800/30 text-green-600 dark:text-green-400"
                          : "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {card.icon}
                    </div>
                    <div className="flex-1">
                      <h4 className={`font-semibold ${card.completed ? "text-green-700 dark:text-green-300" : ""}`}>
                        {card.title}
                      </h4>
                      <p
                        className={`text-sm ${card.completed ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}
                      >
                        {card.completed ? "Completed" : "Click to get started"}
                      </p>
                    </div>
                    {card.completed && (
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
