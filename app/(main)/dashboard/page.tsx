"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { DashboardHeader } from "@/components/main/dashboard-header"
import { createClient } from "@/lib/supabase/client"
import {
  TrendingUp,
  TrendingDown,
  Target,
  PieChart,
  ArrowUpCircle,
  ArrowDownCircle,
  Eye,
  Plus,
  Wallet,
  CreditCard,
  Banknote,
} from "lucide-react"

interface Goal {
  id: string
  name: string
  target_amount: number
  current_amount: number
  target_date: string
  category: string
  created_at: string
}

interface Expense {
  id: string
  amount: number
  direction: string
  spend_category: string
  category: string
  created_at: string
  account_last4?: string | null
  card_last4?: string | null
  is_manual_entry?: boolean
}

export default function DashboardPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([])
  const [monthlySpending, setMonthlySpending] = useState(0)
  const [monthlyIncome, setMonthlyIncome] = useState(0)
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const accountBalances = [
    { name: "Savings Account", balance: "₹1,25,000", icon: Wallet, color: "text-blue-500" },
    { name: "Credit Card", balance: "₹15,000", icon: CreditCard, color: "text-purple-500" },
    { name: "Investment Portfolio", balance: "Coming Soon!", icon: TrendingUp, color: "text-green-500" },
    { name: "Cash", balance: "₹5,000", icon: Banknote, color: "text-yellow-500" },
  ]

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      } else {
        setLoading(false)
      }
    }
    getUser()
  }, [supabase])

  const fetchDashboardData = useCallback(async () => {
    if (!userId) return

    setLoading(true)

    // Fetch goals
    const { data: goalsData } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(3)

    if (goalsData) {
      setGoals(goalsData)
    }

    // Fetch recent expenses (last 5)
    const { data: expensesData } = await supabase
      .from("expenses")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5)

    if (expensesData) {
      setRecentExpenses(expensesData)
    }

    // Calculate monthly spending and income
    const currentDate = new Date()
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString()
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59).toISOString()

    const { data: monthlyData } = await supabase
      .from("expenses")
      .select("amount, direction")
      .eq("user_id", userId)
      .gte("created_at", startOfMonth)
      .lte("created_at", endOfMonth)

    if (monthlyData) {
      const spending = monthlyData
        .filter((expense) => expense.direction === "debit")
        .reduce((sum, expense) => sum + expense.amount, 0)
      const income = monthlyData
        .filter((expense) => expense.direction === "credit")
        .reduce((sum, expense) => sum + expense.amount, 0)

      setMonthlySpending(spending)
      setMonthlyIncome(income)
    }

    setLoading(false)
  }, [userId, supabase])

  useEffect(() => {
    if (userId) {
      fetchDashboardData()
    }
  }, [userId, fetchDashboardData])

  const getAccountInfo = (expense: Expense) => {
    if (expense.is_manual_entry) {
      return "Manual Entry"
    }
    if (expense.account_last4) {
      return `Account •••• ${expense.account_last4}`
    }
    if (expense.card_last4) {
      return `Card •••• ${expense.card_last4}`
    }
    return "Account Unknown"
  }

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const expenseDate = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - expenseDate.getTime()) / (1000 * 60))

    if (diffInMinutes < 60) {
      return diffInMinutes <= 1 ? "just now" : `${diffInMinutes}m ago`
    }
    if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h ago`
    }
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  const calculateGoalProgress = (goal: Goal) => {
    return Math.min((goal.current_amount / goal.target_amount) * 100, 100)
  }

  const getDaysUntilTarget = (targetDate: string) => {
    const target = new Date(targetDate)
    const today = new Date()
    const diffTime = target.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  if (loading) {
    return (
      <div className="flex flex-col h-screen">
        <DashboardHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader />

      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-20">
        {/* Monthly Insights Banner */}
        <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg">Monthly insights ready!</h3>
                <p className="text-green-100 text-sm">Check your spending patterns</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="bg-white text-green-600 hover:bg-green-50"
                onClick={() => router.push("/insights")}
              >
                <Eye className="h-4 w-4 mr-2" />
                View
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Overview */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="cred-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-xl font-bold text-red-500">₹{monthlySpending.toLocaleString("en-IN")}</p>
                  <p className="text-xs text-muted-foreground">Spent</p>
                </div>
                <TrendingDown className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="cred-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-xl font-bold text-green-500">₹{monthlyIncome.toLocaleString("en-IN")}</p>
                  <p className="text-xs text-muted-foreground">Earned</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Account Balances */}
        <Card className="cred-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold cred-heading flex items-center gap-2">
              <Wallet className="h-5 w-5 text-green-500" />
              Account Balances
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {accountBalances.map((account, index) => {
              const Icon = account.icon
              return (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-background rounded-lg shadow-sm">
                      <Icon className={`h-4 w-4 ${account.color}`} />
                    </div>
                    <span className="font-medium text-sm">{account.name}</span>
                  </div>
                  <span className="font-bold text-sm">{account.balance}</span>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Goals Progress */}
        <Card className="cred-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg font-semibold cred-heading flex items-center gap-2">
              <Target className="h-5 w-5 text-green-500" />
              Goals Progress
            </CardTitle>
            <Button variant="ghost" size="sm" className="text-green-500" onClick={() => router.push("/goals")}>
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {goals.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No goals set yet</p>
                <p className="text-sm">Create your first financial goal</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 bg-transparent"
                  onClick={() => router.push("/goals")}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Goal
                </Button>
              </div>
            ) : (
              goals.map((goal) => {
                const progress = calculateGoalProgress(goal)
                const daysLeft = getDaysUntilTarget(goal.target_date)
                return (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{goal.name}</p>
                        <p className="text-xs text-muted-foreground">
                          ₹{goal.current_amount.toLocaleString("en-IN")} of ₹
                          {goal.target_amount.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={daysLeft > 30 ? "secondary" : daysLeft > 0 ? "destructive" : "default"}>
                          {daysLeft > 0 ? `${daysLeft} days left` : "Overdue"}
                        </Badge>
                      </div>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <p className="text-xs text-muted-foreground text-right">{progress.toFixed(1)}% complete</p>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="cred-card">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg font-semibold cred-heading">Recent Activity</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-green-500"
              onClick={() => router.push("/insights?showTransactions=true")}
            >
              View all
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentExpenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <PieChart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No recent transactions</p>
                <p className="text-sm">Your transactions will appear here</p>
              </div>
            ) : (
              recentExpenses.map((expense) => {
                const isCredit = expense.direction === "credit"
                return (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-background rounded-lg shadow-sm">
                        {isCredit ? (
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
                      <p className={`font-bold text-sm ${isCredit ? "text-green-500" : "text-red-500"}`}>
                        ₹{expense.amount.toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatTimeAgo(expense.created_at)}</p>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
