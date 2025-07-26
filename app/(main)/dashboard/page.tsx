"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, DollarSign, Target, PiggyBank, CreditCard, ArrowUpRight } from "lucide-react"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { MonthPicker } from "@/components/main/month-picker"
import { createClient } from "@/lib/supabase/client"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"

interface Transaction {
  id: string
  amount: number
  description: string
  category: string
  date: string
  type: "debit" | "credit"
}

interface Goal {
  id: string
  name: string
  target_amount: number
  current_amount: number
  target_date: string
  icon: React.ReactNode
  card_type: string
  progress: number
}

interface CategoryData {
  name: string
  value: number
  color: string
}

export default function DashboardPage() {
  const [selectedMonth, setSelectedMonth] = useState(new Date())
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [categoryData, setCategoryData] = useState<CategoryData[]>([])
  const [totalSpent, setTotalSpent] = useState(0)
  const [totalIncome, setTotalIncome] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return

        setIsLoading(true)

        // Fetch transactions for the selected month
        const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1)
        const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0)

        const { data: transactionData, error: transactionError } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .gte("date", startOfMonth.toISOString().split("T")[0])
          .lte("date", endOfMonth.toISOString().split("T")[0])
          .order("date", { ascending: false })

        if (transactionError) {
          console.error("Error fetching transactions:", transactionError)
        } else {
          setTransactions(transactionData || [])

          // Calculate totals
          const spent =
            transactionData?.filter((t) => t.type === "debit").reduce((sum, t) => sum + Math.abs(t.amount), 0) || 0
          const income = transactionData?.filter((t) => t.type === "credit").reduce((sum, t) => sum + t.amount, 0) || 0

          setTotalSpent(spent)
          setTotalIncome(income)

          // Calculate category breakdown
          const categoryMap = new Map<string, number>()
          transactionData
            ?.filter((t) => t.type === "debit")
            .forEach((t) => {
              const category = t.category || "Other"
              categoryMap.set(category, (categoryMap.get(category) || 0) + Math.abs(t.amount))
            })

          const colors = [
            "#FF6B6B",
            "#4ECDC4",
            "#45B7D1",
            "#96CEB4",
            "#FFEAA7",
            "#DDA0DD",
            "#98D8C8",
            "#F7DC6F",
            "#BB8FCE",
            "#85C1E9",
          ]

          const categoryArray = Array.from(categoryMap.entries())
            .map(([name, value], index) => ({
              name,
              value,
              color: colors[index % colors.length],
            }))
            .sort((a, b) => b.value - a.value)

          setCategoryData(categoryArray)
        }

        // Fetch goals
        const { data: goalData, error: goalError } = await supabase
          .from("goals")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(3)

        if (goalError) {
          console.error("Error fetching goals:", goalError)
        } else {
          const mappedGoals: Goal[] =
            goalData?.map((goal, index) => {
              const { icon, card_type } = getGoalIconAndColor(goal.name, index)
              return {
                ...goal,
                progress: goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0,
                icon,
                card_type,
              }
            }) || []
          setGoals(mappedGoals)
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [selectedMonth, supabase])

  const monthlyChange = totalIncome - totalSpent
  const isPositive = monthlyChange >= 0

  if (isLoading) {
    return (
      <div className="container mx-auto p-2 sm:p-4 space-y-4">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-2 sm:p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold cred-heading">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Your financial overview</p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="cred-card">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Spent</p>
                <p className="text-lg font-bold amount-display text-red-600">₹{totalSpent.toLocaleString("en-IN")}</p>
              </div>
              <div className="p-2 bg-red-500/10 rounded-lg">
                <TrendingDown className="h-4 w-4 text-red-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="cred-card">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Income</p>
                <p className="text-lg font-bold amount-display text-green-600">
                  ₹{totalIncome.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-2 bg-green-500/10 rounded-lg">
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="cred-card">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Net Change</p>
                <p className={`text-lg font-bold amount-display ${isPositive ? "text-green-600" : "text-red-600"}`}>
                  {isPositive ? "+" : ""}₹{monthlyChange.toLocaleString("en-IN")}
                </p>
              </div>
              <div className={`p-2 rounded-lg ${isPositive ? "bg-green-500/10" : "bg-red-500/10"}`}>
                <DollarSign className={`h-4 w-4 ${isPositive ? "text-green-500" : "text-red-500"}`} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="cred-card">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active Goals</p>
                <p className="text-lg font-bold amount-display">{goals.length}</p>
              </div>
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Target className="h-4 w-4 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Spending Breakdown */}
        <Card className="cred-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Spending Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            {categoryData.length > 0 ? (
              <DoughnutChart data={categoryData} />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <div className="text-center">
                  <CreditCard className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No spending data for this month</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Goals Progress */}
        <Card className="cred-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Recent Goals</CardTitle>
              <Button variant="ghost" size="sm" className="text-xs">
                View All <ArrowUpRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            {goals.length > 0 ? (
              <div className="space-y-3">
                {goals.map((goal) => (
                  <div key={goal.id} className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30">
                    <div className="p-2 bg-primary/10 rounded-lg">{goal.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{goal.name}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                          <div
                            className="bg-green-500 h-1.5 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(goal.progress, 100)}%` }}
                          />
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {goal.progress.toFixed(0)}%
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        ₹{goal.current_amount.toLocaleString("en-IN")} of ₹{goal.target_amount.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-muted-foreground">
                <div className="text-center">
                  <PiggyBank className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No goals set yet</p>
                  <p className="text-xs">Start by creating your first financial goal</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="cred-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
            <Button variant="ghost" size="sm" className="text-xs">
              View All <ArrowUpRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          {transactions.length > 0 ? (
            <div className="space-y-2">
              {transactions.slice(0, 5).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center space-x-3">
                    <div
                      className={`p-2 rounded-lg ${
                        transaction.type === "credit" ? "bg-green-500/10" : "bg-red-500/10"
                      }`}
                    >
                      {transaction.type === "credit" ? (
                        <TrendingUp className="h-4 w-4 text-green-500" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{transaction.description}</p>
                      <p className="text-xs text-muted-foreground">{transaction.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold text-sm ${
                        transaction.type === "credit" ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {transaction.type === "credit" ? "+" : "-"}₹{Math.abs(transaction.amount).toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(transaction.date).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              <div className="text-center">
                <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No transactions for this month</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
