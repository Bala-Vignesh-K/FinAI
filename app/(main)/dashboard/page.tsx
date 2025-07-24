"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Banknote, Target, ArrowDownCircle, ArrowUpCircle, Gift, Clock, Mail } from "lucide-react"
import { DashboardHeader } from "@/components/main/dashboard-header"
import { createClient } from "@/lib/supabase/client"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"
import { useRouter } from "next/navigation"
import type React from "react"

// Sample Data for account balances (keeping as is)
const accountBalances = [
  {
    name: "Savings Account",
    balance: "₹1,50,000",
    icon: <Banknote className="text-blue-400" />,
    cardType: "financial-card-blue",
  },
  {
    name: "Credit Card",
    balance: "-₹25,000",
    icon: <Banknote className="text-red-400" />,
    cardType: "financial-card-orange",
  },
  {
    name: "Investment Portfolio",
    balance: "₹5,00,000",
    icon: <Banknote className="text-green-400" />,
    cardType: "financial-card-green",
  },
]

interface RecentExpense {
  id: string
  category: string
  amount: number
  direction: "debit" | "credit"
  account_last4?: string
  card_last4?: string
  created_at: string
}

interface Goal {
  id: string
  name: string
  current_amount: number
  target_amount: number
  icon: React.ReactNode
  card_type: string
  progress: number
}

export default function DashboardPage() {
  const [recentExpenses, setRecentExpenses] = useState<RecentExpense[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [userCreatedAt, setUserCreatedAt] = useState<string | null>(null)
  const [isNewUser, setIsNewUser] = useState(false)
  const [goals, setGoals] = useState<Goal[]>([])
  const supabase = createClient()
  const router = useRouter()

  const fetchRecentExpenses = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("expenses")
      .select("id, category, amount, direction, account_last4, card_last4, created_at")
      .eq("user_id", currentUserId)
      .order("created_at", { ascending: false })
      .limit(4)

    if (error) {
      console.error("Error fetching recent expenses:", error)
      return
    }

    if (data) {
      setRecentExpenses(data)
    }
  }

  const checkIfNewUser = (createdAt: string) => {
    const userCreationDate = new Date(createdAt)
    const now = new Date()
    const hoursSinceCreation = (now.getTime() - userCreationDate.getTime()) / (1000 * 60 * 60)

    // Consider user "new" if they created account within last 24 hours
    return hoursSinceCreation < 24
  }

  const fetchGoals = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", currentUserId)
        .order("updated_at", { ascending: false })
        .limit(2)

      if (error) {
        console.error("Error fetching goals:", error)
        return
      }

      const mappedGoals: Goal[] = data.map((goal, index) => {
        const { icon, card_type } = getGoalIconAndColor(goal.name, index)
        return {
          id: goal.id,
          name: goal.name,
          current_amount: goal.current_amount,
          target_amount: goal.target_amount,
          progress: goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0,
          icon,
          card_type,
        }
      })
      setGoals(mappedGoals)
    } catch (error) {
      console.error("Error in fetchGoals:", error)
    }
  }

  useEffect(() => {
    const setupPage = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        setUserCreatedAt(user.created_at)
        setIsNewUser(checkIfNewUser(user.created_at))
        fetchRecentExpenses(user.id)
        fetchGoals(user.id)
      }
    }
    setupPage()
  }, [supabase])

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const expenseDate = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - expenseDate.getTime()) / (1000 * 60))

    if (diffInMinutes < 60) {
      return diffInMinutes <= 1 ? "just now" : `${diffInMinutes}m ago`
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60)
      return `${hours}h ago`
    } else {
      const days = Math.floor(diffInMinutes / 1440)
      return `${days}d ago`
    }
  }

  const getAccountInfo = (expense: RecentExpense) => {
    if (expense.account_last4) {
      return `Account •••• ${expense.account_last4}`
    } else if (expense.card_last4) {
      return `Card •••• ${expense.card_last4}`
    }
    return ""
  }

  const renderEmptyState = () => {
    if (isNewUser) {
      return (
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Clock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">Processing Your Transactions</h3>
          <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">
            We're analyzing your emails to extract transaction data. This process may take a couple of hours to
            complete.
          </p>
          <div className="flex items-center justify-center space-x-2 text-xs text-muted-foreground">
            <Mail className="h-4 w-4" />
            <span>Email analysis in progress</span>
          </div>
        </div>
      )
    } else {
      return (
        <div className="text-center py-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-full">
              <ArrowDownCircle className="h-8 w-8 text-gray-400" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">No Recent Transactions</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Your transactions will appear here once we process your email data.
          </p>
          <p className="text-xs text-muted-foreground">
            It may take a couple of hours to process your transactions from email.
          </p>
        </div>
      )
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <DashboardHeader />

      {/* Notification Banner */}
      <div className="px-4 pt-4">
        <div className="notification-banner">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-full">
                <Gift className="h-4 w-4 text-green-400" />
              </div>
              <div>
                <p className="text-sm font-semibold">Monthly insights ready!</p>
                <p className="text-xs text-muted-foreground">View your spending analysis</p>
              </div>
            </div>
            <Button size="sm" className="cred-button bg-green-500 hover:bg-green-600 text-white">
              View
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-4 space-y-6">
        {/* Account Balances */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Money Matters</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              view all
            </Button>
          </div>

          <div className="space-y-3">
            {accountBalances.map((acc, idx) => (
              <div key={idx} className={`financial-card ${acc.cardType}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-white/10 rounded-lg">{acc.icon}</div>
                    <div>
                      <p className="text-white/80 text-sm">{acc.name}</p>
                      <p className="text-white text-lg font-bold amount-display">{acc.balance}</p>
                    </div>
                  </div>
                  <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                    View
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Goals Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Your Goals</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => router.push("/goals")}>
              view all
            </Button>
          </div>

          <div className="grid gap-4">
            {goals.length > 0 ? (
              goals.map((goal) => (
                <div key={goal.id} className={`financial-card ${goal.card_type}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-3 bg-white/10 rounded-xl">{goal.icon}</div>
                      <div>
                        <h3 className="text-white font-semibold">{goal.name}</h3>
                        <p className="text-white/70 text-sm">
                          ₹{goal.current_amount.toLocaleString("en-IN")} of ₹
                          {goal.target_amount.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-white/20 text-white border-0">{goal.progress.toFixed(0)}%</Badge>
                  </div>

                  <div className="mb-4">
                    <div className="bg-white/20 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-white h-full transition-all duration-500 ease-out rounded-full"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-white/70 text-xs">
                      ₹{(goal.target_amount - goal.current_amount).toLocaleString("en-IN")} remaining
                    </p>
                    <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                      Add Money
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <Card className="cred-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="circular-icon w-10 h-10">
                        <Target className="text-purple-400" />
                      </div>
                      <div>
                        <p className="font-semibold">No Goals Yet</p>
                        <p className="text-sm text-muted-foreground">Start setting your financial goals</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Recent Activity</h2>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => router.push("/insights")}
            >
              view all
            </Button>
          </div>

          <Card className="cred-card">
            <CardContent className="p-4 space-y-3">
              {recentExpenses.length > 0
                ? recentExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-background rounded-lg shadow-sm">
                          {expense.direction === "credit" ? (
                            <ArrowUpCircle className="h-4 w-4 text-green-400" />
                          ) : (
                            <ArrowDownCircle className="h-4 w-4 text-red-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{expense.category}</p>
                          <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`font-bold amount-display ${
                            expense.direction === "credit" ? "text-green-500" : "text-red-500"
                          }`}
                        >
                          ₹{expense.amount.toLocaleString("en-IN")}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatTimeAgo(expense.created_at)}</p>
                      </div>
                    </div>
                  ))
                : renderEmptyState()}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
