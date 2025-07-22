"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Chatbox } from "@/components/main/chatbox"
import { MonthPicker } from "@/components/main/month-picker"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { createClient } from "@/lib/supabase/client"
import { PieChart, TrendingUp, ChevronDown, Loader2, ArrowDownCircle, ArrowUpCircle, Bot } from "lucide-react"

// Valid category values from the database - EXACT MATCH
const VALID_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Transport",
  "Entertainment",
  "Utilities",
  "Health & Medical",
  "Education",
  "Kids & Baby",
  "Subscriptions",
  "Bills & Dues",
  "Investments",
  "Gifts & Donations",
  "Income",
  "Others",
] as const

const CATEGORY_COLORS = {
  "Food & Dining": "#f97316",
  Groceries: "#fb923c",
  Shopping: "#3b82f6",
  Transport: "#22c55e",
  Entertainment: "#a855f7",
  Utilities: "#6366f1",
  "Health & Medical": "#ec4899",
  Education: "#10b981",
  "Kids & Baby": "#f472b6",
  Subscriptions: "#8b5cf6",
  "Bills & Dues": "#ef4444",
  Investments: "#0ea5e9",
  "Gifts & Donations": "#d946ef",
  Income: "#14b8a6",
  Others: "#78716c",
}

interface Expense {
  id: string
  spend_category: string
  amount: number
  direction: string
  account_last4?: string
  card_last4?: string
  created_at: string
  date: string
  category: string
}

interface ChartData {
  name: string
  value: number
  color: string
  percentage: number
}

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

export default function InsightsPage() {
  const currentDate = new Date()
  const currentMonthFormatted = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`
  const [selectedMonth, setSelectedMonth] = useState(currentMonthFormatted)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPopupOpen, setIsPopupOpen] = useState(false)

  const [chartData, setChartData] = useState<ChartData[]>([])
  const [totalSpent, setTotalSpent] = useState(0)
  const [lastMonthTotal, setLastMonthTotal] = useState(0)
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([])
  const [allExpenses, setAllExpenses] = useState<Expense[]>([])

  const [insightsMessages, setInsightsMessages] = useState<ChatMessage[]>([
    {
      id: "initial-insights",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    },
  ])
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)

  const supabase = createClient()

  // Helper function to check if direction is debit (case-insensitive)
  const isDebitTransaction = (direction: string): boolean => {
    return direction?.toLowerCase() === "debit"
  }

  // Helper function to check if direction is credit (case-insensitive)
  const isCreditTransaction = (direction: string): boolean => {
    return direction?.toLowerCase() === "credit"
  }

  useEffect(() => {
    const setupPage = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        console.log("User ID:", user.id)
      } else {
        setLoading(false)
        console.log("No user found")
      }
    }
    setupPage()
  }, [supabase])

  useEffect(() => {
    const fetchInsightsChatHistory = async (currentUserId: string) => {
      const { data, error } = await supabase
        .from("user_message_pairs")
        .select("message_pair, created_at")
        .eq("user_id", currentUserId)
        .eq("agent", "InsightsAgent")
        .order("created_at", { ascending: false })
        .limit(5)

      if (error) {
        console.error("Error fetching insights chat history:", error)
        return
      }

      const initialMessage: ChatMessage = {
        id: "initial-insights",
        text: "Insights AI here. What would you like to analyze about your spending patterns?",
        sender: "ai",
      }
      const chatHistory: ChatMessage[] = [initialMessage]

      if (data && data.length > 0) {
        data.reverse().forEach((record) => {
          if (record.message_pair && typeof record.message_pair === "object") {
            const messagePair = record.message_pair as { user?: string; assistant?: string }
            if (messagePair.user) {
              chatHistory.push({ id: `user-${record.created_at}`, text: messagePair.user, sender: "user" })
            }
            if (messagePair.assistant) {
              chatHistory.push({ id: `ai-${record.created_at}`, text: messagePair.assistant, sender: "ai" })
            }
          }
        })
      }
      setInsightsMessages(chatHistory)
    }

    if (userId) {
      fetchInsightsChatHistory(userId)
    }
  }, [userId, supabase])

  const handleInsightsChatSubmit = async (message: string) => {
    if (!userId || isInsightsLoading) return

    setIsInsightsLoading(true)
    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setInsightsMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/insights-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setInsightsMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in insights chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        sender: "ai",
      }
      setInsightsMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsInsightsLoading(false)
    }
  }

  useEffect(() => {
    const fetchInsightsData = async () => {
      if (!userId) return
      setLoading(true)

      const [year, month] = selectedMonth.split("-").map(Number)

      // Calculate date range for the selected month
      const startDate = new Date(Date.UTC(year, month - 1, 1)).toISOString()
      const endDate = new Date(Date.UTC(year, month, 1)).toISOString()

      console.log("Fetching expenses for date range:", {
        selectedMonth,
        startDate: new Date(startDate).toLocaleDateString(),
        endDate: new Date(endDate).toLocaleDateString(),
      })

      // Fetch expenses for the selected month
      const { data: expenses, error: fetchError } = await supabase
        .from("expenses")
        .select("id, spend_category, category, amount, direction, account_last4, card_last4, created_at, date")
        .eq("user_id", userId)
        .gte("date", startDate)
        .lt("date", endDate)
        .order("created_at", { ascending: false })

      if (fetchError) {
        console.error("Error fetching expenses:", fetchError)
        setLoading(false)
        return
      }

      console.log("Raw expenses data:", expenses)
      console.log("Expenses found:", expenses?.length || 0)

      if (expenses && expenses.length > 0) {
        // Log sample data to understand the structure
        console.log("Sample expense:", expenses[0])
        console.log("Available categories in data:", [...new Set(expenses.map((e) => e.spend_category))])
        console.log("Available directions in data:", [...new Set(expenses.map((e) => e.direction))])
        console.log("Direction case analysis:", {
          directions: expenses.map((e) => ({ original: e.direction, lowercase: e.direction?.toLowerCase() })),
          debitCount: expenses.filter((e) => isDebitTransaction(e.direction)).length,
          creditCount: expenses.filter((e) => isCreditTransaction(e.direction)).length,
        })
      }

      const formattedExpenses = expenses || []

      setAllExpenses(formattedExpenses)
      setRecentExpenses(formattedExpenses.slice(0, 4))

      // Filter for DEBIT transactions only (case-insensitive) and valid categories
      const debitExpenses = formattedExpenses.filter((e) => {
        const isDebit = isDebitTransaction(e.direction)
        const hasValidCategory = VALID_CATEGORIES.includes(e.spend_category as any)

        console.log("Expense filter check:", {
          id: e.id,
          category: e.spend_category,
          direction: e.direction,
          directionLower: e.direction?.toLowerCase(),
          amount: e.amount,
          isDebit,
          hasValidCategory,
          included: isDebit && hasValidCategory,
        })

        return isDebit && hasValidCategory
      })

      console.log("Debit expenses after filtering:", debitExpenses)
      console.log("Debit expenses count:", debitExpenses.length)

      // Calculate total spent (debit only)
      const total = debitExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0)
      setTotalSpent(total)

      console.log("Total spent calculation:", {
        debitExpensesCount: debitExpenses.length,
        totalSpent: total,
        amounts: debitExpenses.map((e) => e.amount),
      })

      // Group by spend_category and sum amounts
      const categoryTotals: { [key: string]: number } = {}

      debitExpenses.forEach((exp) => {
        const category = exp.spend_category
        if (VALID_CATEGORIES.includes(category as any)) {
          if (!categoryTotals[category]) {
            categoryTotals[category] = 0
          }
          categoryTotals[category] += exp.amount || 0
        }
      })

      console.log("Category totals:", categoryTotals)

      // Create chart data from category totals
      const newChartData = Object.entries(categoryTotals)
        .filter(([, amount]) => amount > 0)
        .map(([name, value]) => ({
          name,
          value,
          color: CATEGORY_COLORS[name] || CATEGORY_COLORS["Others"],
          percentage: total > 0 ? Math.round((value / total) * 100) : 0,
        }))
        .sort((a, b) => b.value - a.value)

      console.log("Final chart data:", newChartData)
      console.log("Chart data validation:", {
        chartDataLength: newChartData.length,
        hasValidData: newChartData.length > 0 && newChartData.some((item) => item.value > 0),
        totalValue: newChartData.reduce((sum, item) => sum + item.value, 0),
      })

      setChartData(newChartData)
      setLoading(false)
    }

    if (userId) {
      fetchInsightsData()
    }
  }, [selectedMonth, userId, supabase])

  const formatTimeAgo = (dateString: string) => {
    const now = new Date()
    const expenseDate = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - expenseDate.getTime()) / (1000 * 60))

    if (diffInMinutes < 60) return diffInMinutes <= 1 ? "just now" : `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  const getAccountInfo = (expense: Expense) => {
    if (expense.account_last4) return `Account •••• ${expense.account_last4}`
    if (expense.card_last4) return `Card •••• ${expense.card_last4}`
    return "General"
  }

  const selectedMonthName = new Date(selectedMonth + "-02").toLocaleString("default", {
    month: "long",
    year: "numeric",
  })

  return (
    <>
      <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)] relative">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold cred-heading">Spending Insights</h1>
            <p className="text-sm text-muted-foreground">Your spending patterns for {selectedMonthName}</p>
          </div>
          <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
        </div>

        {loading ? (
          <div className="flex-grow flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-money-green-500" />
          </div>
        ) : (
          <>
            <div className="space-y-6 overflow-y-auto flex-grow mb-4 pr-2">
              <div className="grid grid-cols-2 gap-3 mb-6">
                <Card className="cred-card">
                  <CardContent className="p-3 text-center">
                    <p className="text-lg font-bold amount-display text-red-500">
                      ₹{totalSpent.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">Total Spent</p>
                  </CardContent>
                </Card>
                <Card className="cred-card">
                  <CardContent className="p-3 text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <TrendingUp className="h-3 w-3 text-red-500" />
                      <p className="text-lg font-bold amount-display text-red-500">--%</p>
                    </div>
                    <p className="text-xs text-muted-foreground">vs Last Month</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="cred-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold cred-heading">
                    <PieChart className="h-5 w-5 text-green-500" />
                    Category Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <>
                      <DoughnutChart data={chartData} />
                      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {chartData.map((item) => (
                          <div
                            key={item.name}
                            className="text-center p-3 bg-muted/20 rounded-xl hover:bg-muted/30 transition-colors"
                          >
                            <div
                              className="w-4 h-4 rounded-full mx-auto mb-2"
                              style={{ backgroundColor: item.color }}
                            />
                            <p className="text-sm font-medium">{item.name}</p>
                            <p className="text-xs text-muted-foreground amount-display">
                              ₹{item.value.toLocaleString("en-IN")} ({item.percentage}%)
                            </p>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground">
                      <p>No spending data for this month.</p>
                      <p className="text-xs mt-2">
                        Found {allExpenses.length} total transactions,{" "}
                        {allExpenses.filter((e) => isDebitTransaction(e.direction)).length} debits
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="cred-card">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg font-semibold cred-heading">Recent Activity</CardTitle>
                  <Button
                    variant="link"
                    size="sm"
                    className="text-money-green-500"
                    onClick={() => setIsPopupOpen(true)}
                  >
                    View all
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {recentExpenses.length > 0 ? (
                    recentExpenses.map((expense) => (
                      <div
                        key={expense.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-background rounded-lg shadow-sm">
                            {isCreditTransaction(expense.direction) ? (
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
                              isCreditTransaction(expense.direction) ? "text-green-500" : "text-red-500"
                            }`}
                          >
                            ₹{expense.amount.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatTimeAgo(expense.created_at)}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No recent transactions for this month.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Chatbox Area */}
            {!isChatOpen ? (
              <div className="fixed bottom-20 right-4 z-40 flex items-center space-x-2">
                <span className="text-sm font-medium bg-background/80 backdrop-blur-sm px-3 py-2 rounded-full shadow-lg">
                  Insights AI
                </span>
                <Button
                  size="icon"
                  className="rounded-full h-14 w-14 shadow-lg bg-green-500 hover:bg-green-600"
                  onClick={() => setIsChatOpen(true)}
                >
                  <Bot className="h-7 w-7 text-white" />
                  <span className="sr-only">Open Insights AI</span>
                </Button>
              </div>
            ) : (
              <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm p-4 pt-12 pb-24 animate-in fade-in-0 slide-in-from-bottom-10 duration-300">
                <div className="relative h-full">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsChatOpen(false)}
                    className="absolute top-2 right-2 z-10 bg-background/80 hover:bg-background"
                  >
                    <ChevronDown className="h-5 w-5" />
                    <span className="sr-only">Close Chat</span>
                  </Button>
                  <Chatbox
                    messages={insightsMessages}
                    onSendMessage={handleInsightsChatSubmit}
                    isLoading={isInsightsLoading}
                    placeholder="Ask about your spending habits..."
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <AllTransactionsPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        expenses={allExpenses}
        month={selectedMonthName}
      />
    </>
  )
}
