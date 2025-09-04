"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TrendingUp } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { BudgetPopup } from "./budget-popup"

interface SpendingSummaryProps {
  userId: string | null
}

interface CategorySpending {
  category: string
  amount: number
}

const TRACKED_CATEGORIES = ["Food & Dining", "Groceries", "Shopping", "Entertainment", "Subscriptions"]

export function SpendingSummary({ userId }: SpendingSummaryProps) {
  const [categorySpending, setCategorySpending] = useState<CategorySpending[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isBudgetPopupOpen, setIsBudgetPopupOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (userId) {
      fetchCategorySpending()
    }
  }, [userId])

  useEffect(() => {
    if (categorySpending.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % categorySpending.length)
      }, 3000)
      return () => clearInterval(interval)
    }
  }, [categorySpending.length])

  const fetchCategorySpending = async () => {
    if (!userId) return

    setLoading(true)
    try {
      const currentDate = new Date()
      const year = currentDate.getFullYear()
      const month = currentDate.getMonth() + 1
      const startDate = new Date(Date.UTC(year, month - 1, 1)).toISOString()
      const endDate = new Date(Date.UTC(year, month, 1)).toISOString()

      const { data: expenses, error } = await supabase
        .from("expenses")
        .select("spend_category, amount, direction")
        .eq("user_id", userId)
        .gte("date", startDate)
        .lt("date", endDate)

      if (error) {
        console.error("Error fetching category spending:", error)
        return
      }

      const debitExpenses = (expenses || []).filter(
        (e) => e.direction?.toLowerCase() === "debit" && TRACKED_CATEGORIES.includes(e.spend_category),
      )

      const categoryTotals: { [key: string]: number } = {}
      debitExpenses.forEach((expense) => {
        const category = expense.spend_category
        categoryTotals[category] = (categoryTotals[category] || 0) + (expense.amount || 0)
      })

      const spendingData = TRACKED_CATEGORIES.map((category) => ({
        category,
        amount: categoryTotals[category] || 0,
      })).filter((item) => item.amount > 0)

      setCategorySpending(spendingData)
    } catch (error) {
      console.error("Error in fetchCategorySpending:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  if (loading || categorySpending.length === 0) {
    return null
  }

  const currentSpending = categorySpending[currentIndex]

  return (
    <>
      <Card className="cred-card bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/30 dark:to-purple-950/30 border-blue-200 dark:border-blue-800">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium">
                  You have spent{" "}
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {formatCurrency(currentSpending.amount)}
                  </span>{" "}
                  on <span className="font-bold text-purple-600 dark:text-purple-400">{currentSpending.category}</span>{" "}
                  this month.
                </p>
                <p className="text-xs text-muted-foreground">Review your budgets here</p>
              </div>
            </div>
            <Button
              size="sm"
              className="bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => setIsBudgetPopupOpen(true)}
            >
              View Budgets
            </Button>
          </div>
        </CardContent>
      </Card>

      <BudgetPopup isOpen={isBudgetPopupOpen} onClose={() => setIsBudgetPopupOpen(false)} userId={userId} />
    </>
  )
}
