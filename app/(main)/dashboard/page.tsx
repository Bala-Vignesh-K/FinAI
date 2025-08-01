"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { PlusCircle, TrendingUp, TrendingDown, DollarSign, Target, Clock, MoreHorizontal, Calendar } from "lucide-react"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { MonthPicker } from "@/components/main/month-picker"
import { AddTransactionDialog } from "@/components/main/add-transaction-dialog"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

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
}

interface Account {
  id: string
  bank_name: string
  account_type: string
  balance: number
}

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isNewUser, setIsNewUser] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date())
  const [showAllTransactions, setShowAllTransactions] = useState(false)
  const [showAddTransaction, setShowAddTransaction] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchDashboardData()
  }, [selectedMonth])

  const fetchDashboardData = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push("/")
        return
      }

      // Check if user is new (created within last 24 hours)
      const userCreatedAt = new Date(user.created_at)
      const now = new Date()
      const hoursDiff = (now.getTime() - userCreatedAt.getTime()) / (1000 * 60 * 60)
      setIsNewUser(hoursDiff < 24)

      // Fetch transactions for selected month
      const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1)
      const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0)

      const { data: transactionsData } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .gte("date", startOfMonth.toISOString().split("T")[0])
        .lte("date", endOfMonth.toISOString().split("T")[0])
        .order("date", { ascending: false })

      // Fetch goals
      const { data: goalsData } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      // Fetch accounts
      const { data: accountsData } = await supabase.from("accounts").select("*").eq("user_id", user.id)

      setTransactions(transactionsData || [])
      setGoals(goalsData || [])
      setAccounts(accountsData || [])
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)

  const totalExpenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)

  const netIncome = totalIncome - totalExpenses

  const recentTransactions = transactions.slice(0, 5)

  const handleTransactionUpdate = (updatedTransaction: Transaction) => {
    setTransactions((prev) => prev.map((t) => (t.id === updatedTransaction.id ? updatedTransaction : t)))
  }

  const handleTransactionDelete = (transactionId: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== transactionId))
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's your financial overview.</p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Income</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{totalIncome.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">₹{totalExpenses.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Income</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netIncome >= 0 ? "text-green-600" : "text-red-600"}`}>
              ₹{netIncome.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Spending Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length > 0 ? (
              <DoughnutChart transactions={transactions.filter((t) => t.type === "expense")} />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No expense data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Goals Progress */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Goals Progress</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => router.push("/goals")}>
              View All
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {goals.length > 0 ? (
              goals.slice(0, 3).map((goal) => {
                const progress = (goal.current_amount / goal.target_amount) * 100
                return (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{goal.title}</span>
                      <span className="text-sm text-muted-foreground">
                        ₹{goal.current_amount.toLocaleString()} / ₹{goal.target_amount.toLocaleString()}
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8">
                <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No goals set yet</p>
                <Button onClick={() => router.push("/goals")}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create Your First Goal
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Your Accounts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Your Accounts</CardTitle>
          <Button variant="ghost" size="sm">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          {accounts.length > 0 ? (
            <div className="space-y-4">
              {accounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h3 className="font-medium">{account.bank_name}</h3>
                    <p className="text-sm text-muted-foreground">{account.account_type}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">₹{account.balance.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              {isNewUser ? (
                <div className="flex flex-col items-center space-y-4">
                  <Clock className="h-12 w-12 text-blue-500" />
                  <div className="space-y-2">
                    <h3 className="font-medium">Processing Your Account Details</h3>
                    <p className="text-sm text-muted-foreground max-w-md">
                      We're analyzing your emails to extract your account details. This process may take a couple of
                      hours to complete.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-4">
                  <DollarSign className="h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No bank accounts linked yet</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Activity</CardTitle>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowAllTransactions(true)}>
              View All
            </Button>
            <Button size="sm" onClick={() => setShowAddTransaction(true)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Transaction
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentTransactions.length > 0 ? (
            <div className="space-y-2">
              {recentTransactions.map((transaction) => (
                <SwipeableTransactionItem
                  key={transaction.id}
                  transaction={transaction}
                  onUpdate={handleTransactionUpdate}
                  onDelete={handleTransactionDelete}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              {isNewUser ? (
                <div className="flex flex-col items-center space-y-4">
                  <Clock className="h-12 w-12 text-blue-500" />
                  <div className="space-y-2">
                    <h3 className="font-medium">Processing Your Transactions</h3>
                    <p className="text-sm text-muted-foreground max-w-md">
                      We're analyzing your emails to extract your transaction history. This process may take a couple of
                      hours to complete.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-4">
                  <Calendar className="h-12 w-12 text-muted-foreground" />
                  <p className="text-muted-foreground">No transactions found for this month</p>
                  <Button onClick={() => setShowAddTransaction(true)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Your First Transaction
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <AddTransactionDialog
        open={showAddTransaction}
        onOpenChange={setShowAddTransaction}
        onTransactionAdded={(transaction) => {
          setTransactions((prev) => [transaction, ...prev])
          setShowAddTransaction(false)
        }}
      />

      <AllTransactionsPopup
        open={showAllTransactions}
        onOpenChange={setShowAllTransactions}
        transactions={transactions}
        onTransactionUpdate={handleTransactionUpdate}
        onTransactionDelete={handleTransactionDelete}
      />
    </div>
  )
}
