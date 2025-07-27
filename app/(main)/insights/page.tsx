"use client"

import { Suspense, useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, PlusCircle, Download } from "lucide-react"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { AddTransactionDialog } from "@/components/main/add-transaction-dialog"
import { EditTransactionDialog } from "@/components/main/edit-transaction-dialog"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { RingChartPlaceholder } from "@/components/main/ring-chart-placeholder"
import { MonthPicker } from "@/components/main/month-picker"
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item"

type Transaction = {
  id: string
  user_id: string
  category: string
  amount: number
  timestamp: string
  description: string | null
  direction: "debit" | "credit"
  source: string
  manual_entry: boolean
}

type ChartData = {
  labels: string[]
  datasets: {
    data: number[]
    backgroundColor: string[]
  }[]
}

function InsightsPageComponent() {
  const searchParams = useSearchParams()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [chartData, setChartData] = useState<ChartData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAllTransactionsOpen, setIsAllTransactionsOpen] = useState(false)
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClient()

  const fetchTransactions = useCallback(
    async (userId: string, date: Date) => {
      setIsLoading(true)
      const firstDay = new Date(date.getFullYear(), date.getMonth(), 1)
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0)

      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", userId)
        .gte("timestamp", firstDay.toISOString())
        .lte("timestamp", lastDay.toISOString())
        .order("timestamp", { ascending: false })

      if (error) {
        console.error("Error fetching transactions:", error)
        setTransactions([])
      } else {
        setTransactions(data as Transaction[])
      }
      setIsLoading(false)
    },
    [supabase],
  )

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        fetchTransactions(user.id, currentMonth)
      }
    }
    getUser()
  }, [currentMonth, fetchTransactions, supabase])

  useEffect(() => {
    if (searchParams.get("showTransactions") === "true") {
      setIsAllTransactionsOpen(true)
    }
  }, [searchParams])

  useEffect(() => {
    if (transactions.length > 0) {
      const spendingData = transactions
        .filter((t) => t.direction === "debit")
        .reduce(
          (acc, curr) => {
            acc[curr.category] = (acc[curr.category] || 0) + curr.amount
            return acc
          },
          {} as Record<string, number>,
        )

      const sortedSpending = Object.entries(spendingData).sort(([, a], [, b]) => b - a)
      const top5 = sortedSpending.slice(0, 5)
      const otherAmount = sortedSpending.slice(5).reduce((acc, [, amount]) => acc + amount, 0)

      const labels = top5.map(([category]) => category)
      const data = top5.map(([, amount]) => amount)

      if (otherAmount > 0) {
        labels.push("Others")
        data.push(otherAmount)
      }

      setChartData({
        labels,
        datasets: [
          {
            data,
            backgroundColor: ["#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#6B7280"],
          },
        ],
      })
    } else {
      setChartData(null)
    }
  }, [transactions])

  const handleTransactionUpdate = () => {
    if (userId) {
      fetchTransactions(userId, currentMonth)
    }
  }

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction)
  }

  const handleDelete = async (transactionId: string) => {
    const { error } = await supabase.from("transactions").delete().eq("id", transactionId)
    if (error) {
      console.error("Error deleting transaction:", error)
    } else {
      handleTransactionUpdate()
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="p-4 border-b">
        <h1 className="text-lg font-semibold">Insights</h1>
      </header>
      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        <MonthPicker currentMonth={currentMonth} onMonthChange={setCurrentMonth} />

        <Card>
          <CardHeader>
            <CardTitle>Spending Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <RingChartPlaceholder />
            ) : chartData && chartData.datasets[0].data.length > 0 ? (
              <DoughnutChart data={chartData} />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No spending data for this month.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setIsAllTransactionsOpen(true)}>
              View All
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : transactions.length > 0 ? (
              <div className="space-y-2">
                {transactions.slice(0, 5).map((transaction) => (
                  <SwipeableTransactionItem
                    key={transaction.id}
                    transaction={transaction}
                    onEdit={() => handleEdit(transaction)}
                    onDelete={() => handleDelete(transaction.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No transactions found for this month.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <footer className="p-4 border-t flex items-center justify-between gap-2">
        <Button className="flex-1" onClick={() => setIsAddTransactionOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Transaction
        </Button>
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </footer>

      {userId && (
        <>
          <AllTransactionsPopup
            isOpen={isAllTransactionsOpen}
            onClose={() => setIsAllTransactionsOpen(false)}
            month={currentMonth.toLocaleString("default", { month: "long", year: "numeric" })}
            userId={userId}
            onAddTransaction={() => setIsAddTransactionOpen(true)}
            onEditTransaction={handleEdit}
            onDeleteTransaction={handleDelete}
          />
          <AddTransactionDialog
            isOpen={isAddTransactionOpen}
            onClose={() => setIsAddTransactionOpen(false)}
            onTransactionAdded={handleTransactionUpdate}
            userId={userId}
          />
          {editingTransaction && (
            <EditTransactionDialog
              isOpen={!!editingTransaction}
              onClose={() => setEditingTransaction(null)}
              onTransactionUpdated={handleTransactionUpdate}
              transaction={editingTransaction}
            />
          )}
        </>
      )}
    </div>
  )
}

export default function InsightsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <InsightsPageComponent />
    </Suspense>
  )
}
