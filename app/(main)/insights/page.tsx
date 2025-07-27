"use client"

import { useState, useEffect, useMemo, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, ArrowUp, ArrowDown, AlertCircle, Info } from "lucide-react"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item"

export interface Expense {
  id: string
  user_id: string
  source: string
  timestamp: string
  merchant_name: string
  amount: number
  currency: string
  category: string
  sub_category: string
  direction: "debit" | "credit"
  payment_method: string
  account_last4: string | null
  card_last4: string | null
  created_at: string
  spend_category: string
  manual_entry: boolean
  date: string
  is_manual_entry: boolean
}

function InsightsPageComponent() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [userId, setUserId] = useState<string | null>(null)
  const [isAllTransactionsOpen, setIsAllTransactionsOpen] = useState(false)
  const searchParams = useSearchParams()

  const supabase = createClient()

  useEffect(() => {
    const showTransactions = searchParams.get("showTransactions")
    if (showTransactions === "true") {
      setIsAllTransactionsOpen(true)
    }
  }, [searchParams])

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      } else {
        setIsLoading(false)
        setError("You must be logged in to view insights.")
      }
    }
    getUser()
  }, [supabase])

  useEffect(() => {
    if (userId) {
      fetchExpenses(userId, month)
    }
  }, [userId, month])

  const fetchExpenses = async (currentUserId: string, currentMonth: string) => {
    setIsLoading(true)
    setError(null)

    const startDate = `${currentMonth}-01T00:00:00.000Z`
    const endDate = new Date(new Date(startDate).getFullYear(), new Date(startDate).getMonth() + 1, 1)
      .toISOString()
      .split("T")[0]

    const { data, error } = await supabase
      .from("expenses")
      .select(
        "id, user_id, spend_category, category, amount, direction, account_last4, card_last4, created_at, date, is_manual_entry",
      )
      .eq("user_id", currentUserId)
      .gte("date", startDate)
      .lt("date", endDate)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching expenses:", error)
      setError("Failed to fetch your financial data. Please try again later.")
    } else {
      setExpenses(data as Expense[])
    }
    setIsLoading(false)
  }

  const handleAddTransaction = async (newTransaction: Partial<Expense>) => {
    if (!userId) return
    const { data, error } = await supabase
      .from("expenses")
      .insert([{ ...newTransaction, user_id: userId, manual_entry: true }])
      .select()

    if (error) {
      console.error("Error adding transaction:", error)
    } else if (data) {
      setExpenses([data[0] as Expense, ...expenses])
    }
  }

  const handleEditTransaction = async (
    updatedTransaction: Pick<Expense, "id" | "spend_category" | "category" | "account_last4" | "card_last4">,
  ) => {
    const { data, error } = await supabase
      .from("expenses")
      .update({
        spend_category: updatedTransaction.spend_category,
        category: updatedTransaction.category,
        account_last4: updatedTransaction.account_last4,
        card_last4: updatedTransaction.card_last4,
      })
      .eq("id", updatedTransaction.id)
      .select()

    if (error) {
      console.error("Error updating transaction:", error)
    } else if (data) {
      setExpenses(expenses.map((exp) => (exp.id === updatedTransaction.id ? ({ ...exp, ...data[0] } as Expense) : exp)))
    }
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    const { error } = await supabase.from("expenses").delete().eq("id", transactionId)

    if (error) {
      console.error("Error deleting transaction:", error)
    } else {
      setExpenses(expenses.filter((exp) => exp.id !== transactionId))
    }
  }

  const { totalIncome, totalExpenses, chartData, topCategories } = useMemo(() => {
    const income = expenses.filter((e) => e.direction === "credit").reduce((acc, e) => acc + e.amount, 0)
    const spending = expenses.filter((e) => e.direction === "debit").reduce((acc, e) => acc + e.amount, 0)

    const categoryTotals = expenses
      .filter((e) => e.direction === "debit")
      .reduce(
        (acc, e) => {
          const category = e.spend_category || "Other"
          acc[category] = (acc[category] || 0) + e.amount
          return acc
        },
        {} as Record<string, number>,
      )

    const sortedCategories = Object.entries(categoryTotals)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)

    const chartLabels = sortedCategories.map(([name]) => name)
    const chartValues = sortedCategories.map(([, value]) => value)

    return {
      totalIncome: income,
      totalExpenses: spending,
      chartData: {
        labels: chartLabels,
        datasets: [
          {
            label: "Spending",
            data: chartValues,
            backgroundColor: ["#4F46E5", "#F59E0B", "#10B981", "#EF4444", "#3B82F6"],
            borderColor: "#111827",
            borderWidth: 2,
          },
        ],
      },
      topCategories: sortedCategories,
    }
  }, [expenses])

  const monthOptions = useMemo(() => {
    const options = []
    const today = new Date()
    for (let i = 0; i < 12; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
      options.push({
        value: date.toISOString().slice(0, 7),
        label: date.toLocaleString("default", { month: "long", year: "numeric" }),
      })
    }
    return options
  }, [])

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )
    }

    if (error) {
      return (
        <div className="text-center py-8 text-red-500">
          <AlertCircle className="h-12 w-12 mx-auto mb-4" />
          <p className="font-semibold">An Error Occurred</p>
          <p>{error}</p>
        </div>
      )
    }

    if (expenses.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <Info className="h-12 w-12 mx-auto mb-4" />
          <p className="font-semibold">No Data Available</p>
          <p>We couldn't find any transactions for this month.</p>
        </div>
      )
    }

    return (
      <>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="bg-card/50">
            <CardHeader>
              <CardTitle className="text-base font-medium">Total Income</CardTitle>
              <CardDescription>Money coming in this month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold text-green-400">₹{totalIncome.toLocaleString("en-IN")}</p>
                <ArrowUp className="h-5 w-5 text-green-400" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card/50">
            <CardHeader>
              <CardTitle className="text-base font-medium">Total Expenses</CardTitle>
              <CardDescription>Money going out this month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold text-red-400">₹{totalExpenses.toLocaleString("en-IN")}</p>
                <ArrowDown className="h-5 w-5 text-red-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle>Spending Breakdown</CardTitle>
            <CardDescription>Top 5 spending categories this month.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div className="h-56 w-full">
                <DoughnutChart data={chartData} />
              </div>
              <div className="space-y-2">
                {topCategories.map(([name, value], i) => (
                  <div key={name} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: chartData.datasets[0].backgroundColor[i] }}
                      />
                      <span>{name}</span>
                    </div>
                    <span className="font-medium">₹{value.toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your latest financial activities.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-1">
              {expenses.slice(0, 5).map((expense) => (
                <SwipeableTransactionItem
                  key={expense.id}
                  transaction={expense}
                  onEdit={() => {
                    /* Logic to open edit dialog */
                  }}
                  onDelete={handleDeleteTransaction}
                />
              ))}
            </div>
            <div className="p-4">
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => setIsAllTransactionsOpen(true)}
              >
                View All Transactions
              </Button>
            </div>
          </CardContent>
        </Card>
      </>
    )
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <h1 className="text-2xl font-bold">Financial Insights</h1>
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Select month" />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {renderContent()}
      <AllTransactionsPopup
        isOpen={isAllTransactionsOpen}
        onClose={() => setIsAllTransactionsOpen(false)}
        expenses={expenses}
        month={monthOptions.find((o) => o.value === month)?.label || ""}
        userId={userId}
        onAddTransaction={handleAddTransaction}
        onEditTransaction={handleEditTransaction}
        onDeleteTransaction={handleDeleteTransaction}
      />
    </div>
  )
}

export default function InsightsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      }
    >
      <InsightsPageComponent />
    </Suspense>
  )
}
