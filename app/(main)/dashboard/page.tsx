"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DollarSign, TrendingUp, TrendingDown, Target, Plus, Eye } from "lucide-react"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { MonthPicker } from "@/components/main/month-picker"
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item"
import { SwipeableGoalCard } from "@/components/main/swipeable-goal-card"
import { AddTransactionDialog } from "@/components/main/add-transaction-dialog"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { ViewGoalDialog } from "@/components/main/view-goal-dialog"
import { NotificationPopup } from "@/components/main/notification-popup"
import { GmailStatusChecker } from "@/components/main/gmail-status-checker"
import { useGmailAuth } from "@/contexts/gmail-auth-context"
import { createClient } from "@/lib/supabase/client"
import { track } from "@vercel/analytics"

interface Transaction {
  id: string
  amount: number
  description: string
  category: string
  date: string
  type: "income" | "expense"
  manual_entry?: boolean
}

interface Goal {
  id: string
  title: string
  target_amount: number
  current_amount: number
  target_date: string
  category: string
  description?: string
}

interface FinancialSummary {
  totalIncome: number
  totalExpenses: number
  netIncome: number
  savingsRate: number
}

export default function DashboardPage() {
  const [selectedMonth, setSelectedMonth] = useState(new Date())
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [summary, setSummary] = useState<FinancialSummary>({
    totalIncome: 0,
    totalExpenses: 0,
    netIncome: 0,
    savingsRate: 0,
  })
  const [loading, setLoading] = useState(true)
  const [showAddTransaction, setShowAddTransaction] = useState(false)
  const [showAllTransactions, setShowAllTransactions] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)
  const [activeTab, setActiveTab] = useState("overview")

  const { isAuthenticated } = useGmailAuth()
  const supabase = createClient()

  useEffect(() => {
    fetchDashboardData()
  }, [selectedMonth])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1)
      const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0)

      // Fetch transactions
      const { data: transactionsData, error: transactionsError } = await supabase
        .from("transactions")
        .select("*")
        .gte("date", startOfMonth.toISOString())
        .lte("date", endOfMonth.toISOString())
        .order("date", { ascending: false })

      if (transactionsError) throw transactionsError

      // Fetch goals
      const { data: goalsData, error: goalsError } = await supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false })

      if (goalsError) throw goalsError

      setTransactions(transactionsData || [])
      setGoals(goalsData || [])

      // Calculate summary
      const totalIncome =
        transactionsData?.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0) || 0
      const totalExpenses =
        transactionsData?.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0) || 0
      const netIncome = totalIncome - totalExpenses
      const savingsRate = totalIncome > 0 ? (netIncome / totalIncome) * 100 : 0

      setSummary({
        totalIncome,
        totalExpenses,
        netIncome,
        savingsRate,
      })
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleTabChange = (value: string) => {
    setActiveTab(value)
    track("dashboard_tab_change", { tab: value })
  }

  const handleAddTransaction = () => {
    setShowAddTransaction(true)
    track("add_transaction_click", { source: "dashboard" })
  }

  const handleViewAllTransactions = () => {
    setShowAllTransactions(true)
    track("view_all_transactions_click")
  }

  const handleGoalClick = (goal: Goal) => {
    setSelectedGoal(goal)
    track("goal_click", { goalId: goal.id, goalTitle: goal.title })
  }

  const recentTransactions = transactions.slice(0, 5)
  const activeGoals = goals.slice(0, 3)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 pb-20 space-y-6">
      <GmailStatusChecker />
      <NotificationPopup />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's your financial overview.</p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Income</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${summary.totalIncome.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">${summary.totalExpenses.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Income</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${summary.netIncome >= 0 ? "text-green-600" : "text-red-600"}`}>
              ${summary.netIncome.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
            <Target className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{summary.savingsRate.toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Spending Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Spending Breakdown</CardTitle>
                <CardDescription>Your expenses by category this month</CardDescription>
              </CardHeader>
              <CardContent>
                <DoughnutChart transactions={transactions.filter((t) => t.type === "expense")} />
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Transactions</CardTitle>
                  <CardDescription>Your latest financial activity</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={handleViewAllTransactions}>
                  <Eye className="h-4 w-4 mr-2" />
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {recentTransactions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No transactions found for this month</p>
                    <Button variant="outline" className="mt-4 bg-transparent" onClick={handleAddTransaction}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Transaction
                    </Button>
                  </div>
                ) : (
                  recentTransactions.map((transaction) => (
                    <SwipeableTransactionItem
                      key={transaction.id}
                      transaction={transaction}
                      onUpdate={fetchDashboardData}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>All Transactions</CardTitle>
                <CardDescription>
                  {transactions.length} transactions for{" "}
                  {selectedMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                </CardDescription>
              </div>
              <Button onClick={handleAddTransaction}>
                <Plus className="h-4 w-4 mr-2" />
                Add Transaction
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No transactions found for this month</p>
                  <Button variant="outline" className="mt-4 bg-transparent" onClick={handleAddTransaction}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Transaction
                  </Button>
                </div>
              ) : (
                transactions.map((transaction) => (
                  <SwipeableTransactionItem
                    key={transaction.id}
                    transaction={transaction}
                    onUpdate={fetchDashboardData}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Financial Goals</CardTitle>
              <CardDescription>Track your progress towards your financial objectives</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeGoals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No goals set yet</p>
                  <Button variant="outline" className="mt-4 bg-transparent">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Goal
                  </Button>
                </div>
              ) : (
                activeGoals.map((goal) => (
                  <SwipeableGoalCard
                    key={goal.id}
                    goal={goal}
                    onClick={() => handleGoalClick(goal)}
                    onUpdate={fetchDashboardData}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <AddTransactionDialog
        open={showAddTransaction}
        onOpenChange={setShowAddTransaction}
        onSuccess={fetchDashboardData}
      />

      <AllTransactionsPopup
        open={showAllTransactions}
        onOpenChange={setShowAllTransactions}
        transactions={transactions}
        onUpdate={fetchDashboardData}
      />

      {selectedGoal && (
        <ViewGoalDialog
          goal={selectedGoal}
          open={!!selectedGoal}
          onOpenChange={(open) => !open && setSelectedGoal(null)}
          onUpdate={fetchDashboardData}
        />
      )}
    </div>
  )
}
