"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Banknote, Target, ArrowDownCircle, ArrowUpCircle, Gift, Clock, Mail } from "lucide-react"
import { DashboardHeader } from "@/components/main/dashboard-header"
import { createClient } from "@/lib/supabase/client"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"
import { useRouter } from "next/navigation"
import type React from "react"
import type { RecentExpense } from "@/types/recent-expense" // Declare RecentExpense type

interface Goal {
  id: string
  name: string
  current_amount: number
  target_amount: number
  icon: React.ReactNode
  card_type: string
  progress: number
}

interface BankAccount {
  id: string
  bank_name: string
  account_type: "bank_account" | "credit_card"
  balance: number
  account_number_last4?: string
  credit_card_last4?: string
}

export default function DashboardPage() {
  const [recentExpenses, setRecentExpenses] = useState<RecentExpense[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [userCreatedAt, setUserCreatedAt] = useState<string | null>(null)
  const [isNewUser, setIsNewUser] = useState(false)
  const [goals, setGoals] = useState<Goal[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)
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

  const fetchBankAccounts = useCallback(
    async (currentUserId: string) => {
      setLoadingAccounts(true)
      try {
        const { data, error } = await supabase
          .from("bank_accounts")
          .select("id, bank_name, account_type, balance, account_number_last4, credit_card_last4")
          .eq("user_id", currentUserId)
          .order("created_at", { ascending: true })

        if (error) {
          throw error
        }
        setBankAccounts(data || [])
      } catch (error) {
        console.error("Error fetching bank accounts:", error)
      } finally {
        setLoadingAccounts(false)
      }
    },
    [supabase],
  )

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
        fetchBankAccounts(user.id) // Fetch initial data

        const channel = supabase
          .channel(`bank_accounts_changes_for_${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "bank_accounts",
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              // Refetch on any change
              fetchBankAccounts(user.id)
            },
          )
          .subscribe()

        return () => {
          supabase.removeChannel(channel)
        }
      } else {
        setLoadingAccounts(false)
      }
    }
    setupPage()
  }, [supabase, fetchBankAccounts])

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
      <div className="px-2 sm:px-4 pt-2 sm:pt-4">
        <div className="notification-banner">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-full">
                <Gift className="h-4 w-4 text-green-400" />
              </div>
              <div>
                <p className="text-sm font-semibold">Meet FinAI!</p>
                <p className="text-xs text-muted-foreground">Your Financial Assistant</p>
              </div>
            </div>
            <Button
              size="sm"
              className="cred-button bg-green-500 hover:bg-green-600 text-white"
              onClick={() => router.push("/finai")}
            >
              View
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-2 sm:p-4 space-y-4">
        {/* Money Matters */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Money Matters</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              view all
            </Button>
          </div>

          {loadingAccounts ? (
            <Card className="cred-card">
              <CardContent className="p-4 text-center text-muted-foreground">Loading your accounts...</CardContent>
            </Card>
          ) : bankAccounts.length > 0 ? (
            <div className="relative h-48">
              {bankAccounts.map((account, idx) => {
                const cardStyles = [
                  "from-gray-800 to-gray-900",
                  "from-blue-800 to-blue-900",
                  "from-purple-800 to-purple-900",
                  "from-green-800 to-green-900",
                ]
                const cardStyle = cardStyles[idx % cardStyles.length]

                return (
                  <div
                    key={account.id}
                    className={`absolute w-full h-40 rounded-2xl p-5 text-white shadow-lg transition-all duration-500 ease-in-out transform hover:-translate-y-2 bg-gradient-to-br ${cardStyle}`}
                    style={{ top: `${idx * 30}px`, zIndex: bankAccounts.length - idx }}
                  >
                    <div className="flex flex-col justify-between h-full">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-lg">{account.bank_name}</p>
                          <p className="text-xs opacity-70">
                            {account.account_type === "credit_card" ? "Credit Card" : "Savings Account"}
                          </p>
                        </div>
                        <Banknote className="w-6 h-6 opacity-50" />
                      </div>
                      <div className="text-left">
                        <p className="text-2xl font-bold tracking-wider">
                          {new Intl.NumberFormat("en-IN", {
                            style: "currency",
                            currency: "INR",
                            minimumFractionDigits: 0,
                          }).format(account.balance)}
                        </p>
                        <p className="text-sm font-mono tracking-widest opacity-80">
                          ••••{" "}
                          {account.account_type === "credit_card"
                            ? account.credit_card_last4
                            : account.account_number_last4}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <Card className="cred-card">
              <CardContent className="p-4 text-center text-muted-foreground">No bank accounts linked yet.</CardContent>
            </Card>
          )}
        </div>

        {/* Goals Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Your Goals</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => router.push("/goals")}>
              view all
            </Button>
          </div>

          <div className="grid gap-3">
            {goals.length > 0 ? (
              goals.map((goal) => (
                <div key={goal.id} className={`financial-card ${goal.card_type}`}>
                  <div className="flex items-center justify-between mb-3">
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

                  <div className="mb-3">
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
        <div className="space-y-3">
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
            <CardContent className="p-2 sm:p-4 space-y-2">
              {recentExpenses.length > 0
                ? recentExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <div className="p-2 bg-background rounded-lg shadow-sm">
                          {expense.direction.toUpperCase() === "CREDIT" ? (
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
                            expense.direction.toUpperCase() === "CREDIT" ? "text-green-500" : "text-red-500"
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
