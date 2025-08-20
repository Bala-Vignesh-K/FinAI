"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Chatbox } from "@/components/main/chatbox"
import { MonthPicker } from "@/components/main/month-picker"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { createClient } from "@/lib/supabase/client"
import { PieChart, TrendingUp, TrendingDown, ChevronDown, Loader2, ArrowDownCircle, ArrowUpCircle, Bot, CreditCard, Building2 } from 'lucide-react'
import { toast } from "sonner"

// Move date calculation outside component to prevent recalculation
const currentDate = new Date()
const currentMonthFormatted = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`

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
  "Transfer",
  "Pets",
  "Supplies",
  "Others",
] as const

const CATEGORY_COLORS: Record<string, string> = {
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
  Transfer: "#f59e0b",
  Pets: "#84cc16",
  Supplies: "#06b6d4",
  Others: "#78716c",
}

export interface Expense {
  id: string
  user_id: string
  spend_category: string
  amount: number
  direction: string
  account_last4?: string | null
  card_last4?: string | null
  created_at: string
  date: string
  category: string
  is_manual_entry?: boolean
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
  const [selectedMonth, setSelectedMonth] = useState(currentMonthFormatted)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPopupOpen, setIsPopupOpen] = useState(false)

  const [chartData, setChartData] = useState<ChartData[]>([])
  const [totalSpent, setTotalSpent] = useState(0)
  const [lastMonthTotal, setLastMonthTotal] = useState(0)
  const [monthOverMonthChange, setMonthOverMonthChange] = useState<{
    percentage: number
    isIncrease: boolean
  } | null>(null)
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([])
  const [allExpenses, setAllExpenses] = useState<Expense[]>([])
  const [creditCardSpent, setCreditCardSpent] = useState(0)
  const [bankAccountSpent, setBankAccountSpent] = useState(0)

  const [insightsMessages, setInsightsMessages] = useState<ChatMessage[]>([
    {
      id: "initial-insights",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    },
  ])
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)

  const supabase = useMemo(() => createClient(), [])
  
  // Add ref to track previous month and prevent unnecessary data fetching
  const previousMonthRef = useRef<string>(currentMonthFormatted)
  const isFirstLoadRef = useRef<boolean>(true)

  const isDebitTransaction = (direction: string): boolean => direction?.toLowerCase() === "debit"
  const isCreditTransaction = (direction: string): boolean => direction?.toLowerCase() === "credit"

  const formatChatHistory = useCallback((data: any[] | null, initialMessage: ChatMessage): ChatMessage[] => {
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
    return chatHistory
  }, [])

  const fetchInsightsChatHistory = useCallback(async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("user_message_pairs")
      .select("message_pair, created_at")
      .eq("user_id", currentUserId)
      .eq("agent", "InsightsAgent")
      .order("created_at", { ascending: false })
      .limit(20)

    if (error) {
      console.error("Error fetching insights chat history:", error)
      return
    }

    const formattedMessages = formatChatHistory(data, {
      id: "initial-insights",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    })

    setInsightsMessages(formattedMessages)
  }, [supabase, formatChatHistory])

  const fetchInsightsData = useCallback(
    async (currentUserId: string, monthToFetch: string) => {
      console.log("📊 fetchInsightsData called for user:", currentUserId, "monthToFetch:", monthToFetch)
      setLoading(true)
      const [year, month] = monthToFetch.split("-").map(Number)
      const startDate = new Date(Date.UTC(year, month - 1, 1)).toISOString()
      const endDate = new Date(Date.UTC(year, month, 1)).toISOString()

      // Calculate last month dates
      const lastMonthDate = new Date(year, month - 2, 1) // month - 2 because month is 1-indexed
      const lastMonthStartDate = new Date(
        Date.UTC(lastMonthDate.getFullYear(), lastMonthDate.getMonth(), 1),
      ).toISOString()
      const lastMonthEndDate = new Date(
        Date.UTC(lastMonthDate.getFullYear(), lastMonthDate.getMonth() + 1, 1),
      ).toISOString()

      // Fetch current month expenses
      const { data: expenses, error } = await supabase
        .from("expenses")
        .select(
          "id, user_id, spend_category, category, amount, direction, account_last4, card_last4, created_at, date, is_manual_entry",
        )
        .eq("user_id", currentUserId)
        .gte("date", startDate)
        .lt("date", endDate)
        .order("date", { ascending: false })

      // Fetch last month expenses
      const { data: lastMonthExpenses, error: lastMonthError } = await supabase
        .from("expenses")
        .select("amount, direction, spend_category")
        .eq("user_id", currentUserId)
        .gte("date", lastMonthStartDate)
        .lt("date", lastMonthEndDate)

      // Fetch bank accounts to get credit card last4 numbers
      const { data: bankAccounts, error: bankAccountsError } = await supabase
        .from("bank_accounts")
        .select("credit_card_last4")
        .eq("user_id", currentUserId)

      if (error) {
        console.error("Error fetching expenses:", error)
        toast.error("Failed to fetch spending data.")
        setLoading(false)
        return
      }

      if (lastMonthError) {
        console.error("Error fetching last month expenses:", lastMonthError)
      }

      if (bankAccountsError) {
        console.error("Error fetching bank accounts:", bankAccountsError)
      }

      const formattedExpenses = (expenses as Expense[]) || []
      setAllExpenses(formattedExpenses)
      setRecentExpenses(formattedExpenses.slice(0, 4))

      // Filter for debit transactions only
      const debitExpenses = formattedExpenses.filter(
        (e) => isDebitTransaction(e.direction) && VALID_CATEGORIES.includes(e.spend_category as any),
      )

      const total = debitExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0)
      setTotalSpent(total)

      // Calculate credit card and bank account spending
      const creditCardLast4Numbers = (bankAccounts || [])
        .map(account => account.credit_card_last4)
        .filter(Boolean)

      let creditCardTotal = 0
      let bankAccountTotal = 0

      debitExpenses.forEach((expense) => {
        if (expense.card_last4 && creditCardLast4Numbers.includes(expense.card_last4)) {
          creditCardTotal += expense.amount || 0
        } else {
          bankAccountTotal += expense.amount || 0
        }
      })

      setCreditCardSpent(creditCardTotal)
      setBankAccountSpent(bankAccountTotal)

      // Calculate last month total (debit transactions only)
      const lastMonthDebitExpenses = (lastMonthExpenses || []).filter(
        (e) => isDebitTransaction(e.direction) && VALID_CATEGORIES.includes(e.spend_category as any),
      )
      const lastMonthTotalAmount = lastMonthDebitExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0)
      setLastMonthTotal(lastMonthTotalAmount)

      // Calculate month-over-month change
      if (lastMonthTotalAmount > 0) {
        const changeAmount = total - lastMonthTotalAmount
        const changePercentage = Math.abs((changeAmount / lastMonthTotalAmount) * 100)
        setMonthOverMonthChange({
          percentage: Math.round(changePercentage),
          isIncrease: changeAmount > 0,
        })
      } else if (total > 0) {
        // If last month was 0 but current month has spending
        setMonthOverMonthChange({
          percentage: 100,
          isIncrease: true,
        })
      } else {
        // Both months are 0
        setMonthOverMonthChange({
          percentage: 0,
          isIncrease: false,
        })
      }

      const categoryTotals: { [key: string]: number } = {}
      debitExpenses.forEach((exp) => {
        const category = exp.spend_category
        if (VALID_CATEGORIES.includes(category as any)) {
          categoryTotals[category] = (categoryTotals[category] || 0) + (exp.amount || 0)
        }
      })

      const newChartData = Object.entries(categoryTotals)
        .filter(([, amount]) => amount > 0)
        .map(([name, value]) => ({
          name,
          value,
          color: CATEGORY_COLORS[name] || CATEGORY_COLORS["Others"],
          percentage: total > 0 ? Math.round((value / total) * 100) : 0,
        }))
        .sort((a, b) => b.value - a.value)

      // Always update chart data - the memoization will handle preventing re-renders
      setChartData(newChartData)
      setLoading(false)
    },
    [supabase], // Now only depends on supabase
  )

  // Remove the memoized chart data since we're fixing the root cause
  // const memoizedChartData = useMemo(() => {
  //   console.log("📊 Memoizing chart data, length:", chartData.length)
  //   return chartData
  // }, [chartData])

  useEffect(() => {
    console.log("🔄 Insights useEffect - setupPage starting")
    console.log("🔄 fetchInsightsChatHistory dependency:", fetchInsightsChatHistory)
    const setupPage = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        console.log("👤 User authenticated, setting up insights chat history")
        setUserId(user.id)
        // Remove the previousMonthRef initialization - it's handled in the useEffect now
        await fetchInsightsChatHistory(user.id)
        // Don't call fetchInsightsData here - it will be called by the other useEffect
      } else {
        setLoading(false)
      }
    }
    setupPage()
  }, [fetchInsightsChatHistory])

  useEffect(() => {
    console.log("📊 Insights data useEffect triggered")
    console.log("📊 userId:", userId)
    console.log("📊 selectedMonth:", selectedMonth)
    console.log("📊 previousMonth:", previousMonthRef.current)
    console.log("📊 isFirstLoad:", isFirstLoadRef.current)
    
    if (userId) {
      // Fetch data if the month changed OR if this is the first load
      if (selectedMonth !== previousMonthRef.current || isFirstLoadRef.current) {
        if (isFirstLoadRef.current) {
          console.log("📊 First load - fetching initial data")
        } else {
          console.log("📊 Month changed from", previousMonthRef.current, "to", selectedMonth, "- fetching new data")
        }
        
        previousMonthRef.current = selectedMonth
        isFirstLoadRef.current = false
        
        // Call fetchInsightsData with current selectedMonth
        const fetchData = async () => {
          await fetchInsightsData(userId, selectedMonth)
        }
        fetchData()
      } else {
        console.log("📊 Month unchanged, skipping data fetch")
      }
    }
  }, [userId, selectedMonth]) // Keep dependencies but add logic to prevent unnecessary fetches

  const handleAddTransaction = async (newTransaction: Partial<Expense>) => {
    if (!userId) return
    const { data, error } = await supabase.from("expenses").insert([newTransaction]).select()
    if (error) {
      toast.error("Failed to add transaction.", { description: error.message })
    } else {
      toast.success("Transaction added successfully!")
      await fetchInsightsData(userId, selectedMonth)
    }
  }

  const handleEditTransaction = async (
    updatedTransaction: Pick<Expense, "id" | "category" | "spend_category" | "account_last4">,
  ) => {
    if (!userId) return
    const { error } = await supabase
      .from("expenses")
      .update({
        category: updatedTransaction.category,
        spend_category: updatedTransaction.spend_category,
        account_last4: updatedTransaction.account_last4,
      })
      .eq("id", updatedTransaction.id)
    if (error) {
      toast.error("Failed to update transaction.", { description: error.message })
    } else {
      toast.success("Transaction updated successfully!")
      await fetchInsightsData(userId, selectedMonth)
    }
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!userId) return
    const { error } = await supabase.from("expenses").delete().eq("id", transactionId)
    if (error) {
      toast.error("Failed to delete transaction.", { description: error.message })
    } else {
      toast.success("Transaction deleted successfully!")
      await fetchInsightsData(userId, selectedMonth)
    }
  }

  const handleInsightsChatSubmit = async (message: string) => {
    if (!userId || isInsightsLoading) return

    console.log("💡 Insights chat submit - starting request")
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
      console.log("✅ Insights chat response received:", data.reply)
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

  const formatTransactionDate = (dateString: string) => {
    const transactionDate = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) {
      return "Today"
    } else if (diffInDays === 1) {
      return "Yesterday"
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`
    } else {
      return transactionDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: transactionDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
      })
    }
  }

  const selectedMonthName = new Date(selectedMonth + "-02").toLocaleString("default", {
    month: "long",
    year: "numeric",
  })

  return (
    <>
      <div className="container mx-auto p-2 sm:p-4 flex flex-col h-[calc(100vh-5rem)] relative">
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
                      {monthOverMonthChange ? (
                        <>
                          {monthOverMonthChange.isIncrease ? (
                            <TrendingUp className="h-3 w-3 text-red-500" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-green-500" />
                          )}
                          <p
                            className={`text-lg font-bold amount-display ${monthOverMonthChange.isIncrease ? "text-red-500" : "text-green-500"}`}
                          >
                            {monthOverMonthChange.isIncrease ? "+" : "-"}
                            {monthOverMonthChange.percentage}%
                          </p>
                        </>
                      ) : (
                        <>
                          <TrendingUp className="h-3 w-3 text-red-500" />
                          <p className="text-lg font-bold amount-display text-red-500">--%</p>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">vs Last Month</p>
                  </CardContent>
                </Card>
              </div>

              {/* Credit Card and Bank Account Spending Breakdown */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <Card className="cred-card">
                  <CardContent className="p-3 text-center">
                    <div className="flex items-center justify-center mb-2">
                      <CreditCard className="h-4 w-4 text-blue-500 mr-1" />
                    </div>
                    <p className="text-lg font-bold amount-display text-blue-500">
                      ₹{creditCardSpent.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">Credit Cards</p>
                  </CardContent>
                </Card>
                <Card className="cred-card">
                  <CardContent className="p-3 text-center">
                    <div className="flex items-center justify-center mb-2">
                      <Building2 className="h-4 w-4 text-green-500 mr-1" />
                    </div>
                    <p className="text-lg font-bold amount-display text-green-500">
                      ₹{bankAccountSpent.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">Bank Accounts</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="cred-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold cred-heading">
                    <PieChart className="h-5 w-5 text-green-500" /> Category Breakdown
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
                            className={`font-bold amount-display ${isCreditTransaction(expense.direction) ? "text-green-500" : "text-red-500"}`}
                          >
                            ₹{expense.amount.toLocaleString("en-IN")}
                          </p>
                          <p className="text-xs text-muted-foreground">{formatTransactionDate(expense.date)}</p>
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
                  InsightsPal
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
              <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm p-2 sm:p-4 pt-12 pb-24 animate-in fade-in-0 slide-in-from-bottom-10 duration-300">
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
        userId={userId}
        onAddTransaction={handleAddTransaction}
        onEditTransaction={handleEditTransaction}
        onDeleteTransaction={handleDeleteTransaction}
      />
    </>
  )
}
