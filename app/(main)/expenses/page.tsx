"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Chatbox } from "@/components/main/chatbox"
import { MonthPicker } from "@/components/main/month-picker"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { createClient } from "@/lib/supabase/client"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import {
  PieChart,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  Loader2,
  Bot,
  CreditCard,
  Building2,
  Utensils,
  ShoppingCart,
  ShoppingBag,
  Car,
  Gamepad2,
  Zap,
  Heart,
  GraduationCap,
  Baby,
  Repeat,
  Receipt,
  TrendingUpIcon,
  Gift,
  Banknote,
  ArrowRightLeft,
  PawPrint,
  Package,
  CreditCardIcon,
  Wallet,
  MoreHorizontal,
  RefreshCw,
  Info,
} from "lucide-react"
import { toast } from "sonner"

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
  "Credit Repayment",
  "Cash Withdrawal",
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
  "Credit Repayment": "#6b21a8",
  "Cash Withdrawal": "#92400e",
  Others: "#78716c",
}

const CATEGORY_ICONS: Record<string, any> = {
  "Food & Dining": Utensils,
  Groceries: ShoppingCart,
  Shopping: ShoppingBag,
  Transport: Car,
  Entertainment: Gamepad2,
  Utilities: Zap,
  "Health & Medical": Heart,
  Education: GraduationCap,
  "Kids & Baby": Baby,
  Subscriptions: Repeat,
  "Bills & Dues": Receipt,
  Investments: TrendingUpIcon,
  "Gifts & Donations": Gift,
  Income: Banknote,
  Transfer: ArrowRightLeft,
  Pets: PawPrint,
  Supplies: Package,
  "Credit Repayment": CreditCardIcon,
  "Cash Withdrawal": Wallet,
  Others: MoreHorizontal,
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

interface PaginationState {
  hasMore: boolean
  isLoading: boolean
  offset: number
}

export default function InsightsPage() {
  const currentDate = new Date()
  const currentMonthFormatted = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`
  const [selectedMonth, setSelectedMonth] = useState(currentMonthFormatted)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPopupOpen, setIsPopupOpen] = useState(false)
  const [chartSelectedCategory, setChartSelectedCategory] = useState<string | null>(null)
  const [showCategoryTooltip, setShowCategoryTooltip] = useState(false) // Added state for tooltip visibility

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
  const [totalCredit, setTotalCredit] = useState(0) // Added state for total credit transactions
  const [investmentsSpent, setInvestmentsSpent] = useState(0)

  const [insightsMessages, setInsightsMessages] = useState<ChatMessage[]>([])
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)

  const [pagination, setPagination] = useState<PaginationState>({
    hasMore: true,
    isLoading: false,
    offset: 0,
  })

  const [currentMetricIndex, setCurrentMetricIndex] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const isRefreshingRef = useRef(false)
  const [isRefreshing, setIsRefreshing] = useState(false) // Declared the variable here

  const supabase = createClient()

  const isDebitTransaction = (direction: string): boolean => direction?.toLowerCase() === "debit"
  const isCreditTransaction = (direction: string): boolean => direction?.toLowerCase() === "credit"

  const formatChatHistory = (data: any[] | null, initialMessage: ChatMessage): ChatMessage[] => {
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
  }

  const fetchInsightsChatHistory = async (currentUserId: string, isLoadMore = false) => {
    if (pagination.isLoading) return

    setPagination((prev) => ({ ...prev, isLoading: true }))

    const limit = isLoadMore ? 10 : 5 // Load 5 initially, 10 for load more
    const { data, error } = await supabase
      .from("user_message_pairs")
      .select("message_pair, created_at")
      .eq("user_id", currentUserId)
      .eq("agent", "InsightsAgent")
      .order("created_at", { ascending: false })
      .range(pagination.offset, pagination.offset + limit - 1)

    if (error) {
      console.error("Error fetching insights chat history:", error)
      setPagination((prev) => ({ ...prev, isLoading: false }))
      return
    }

    const hasMore = data.length === limit
    const initialMessage = {
      id: "initial-insights",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai" as const,
    }

    const newMessages = formatChatHistory(data, initialMessage)

    if (isLoadMore) {
      // Prepend new messages (excluding initial message for load more)
      const messagesToAdd = newMessages.slice(1) // Remove initial message
      setInsightsMessages((prev) => [...messagesToAdd, ...prev])
    } else {
      // Initial load
      setInsightsMessages(newMessages)
    }

    setPagination((prev) => ({
      hasMore,
      isLoading: false,
      offset: prev.offset + data.length,
    }))
  }

  const fetchInsightsData = useCallback(
    async (currentUserId: string) => {
      setLoading(true)
      const [year, month] = selectedMonth.split("-").map(Number)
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

      // Calculate net spending: include both debits and credits (refunds), exclude categories that should not impact spend
      const netExpenses = formattedExpenses.filter(
        (e) =>
          VALID_CATEGORIES.includes(e.spend_category as any) &&
          e.spend_category !== "Credit Repayment" &&
          e.spend_category !== "Income" &&
          e.spend_category !== "Investments",
      )

      const netTotal = netExpenses.reduce((sum, exp) => {
        const amount = isDebitTransaction(exp.direction) ? (exp.amount || 0) : -(exp.amount || 0)
        return sum + amount
      }, 0)
      setTotalSpent(netTotal)

      // Calculate credit card and bank account spending (debit-only, excluding non-spend categories)
      const creditCardLast4Numbers = (bankAccounts || []).map((account) => account.credit_card_last4).filter(Boolean)

      let creditCardTotal = 0
      let bankAccountTotal = 0

      formattedExpenses
        .filter(
          (e) =>
            isDebitTransaction(e.direction) &&
            VALID_CATEGORIES.includes(e.spend_category as any) &&
            e.spend_category !== "Credit Repayment" &&
            e.spend_category !== "Income" &&
            e.spend_category !== "Investments",
        )
        .forEach((expense) => {
          const amount = expense.amount || 0
          if (expense.card_last4 && creditCardLast4Numbers.includes(expense.card_last4)) {
            creditCardTotal += amount
          } else {
            bankAccountTotal += amount
          }
        })

      setCreditCardSpent(creditCardTotal)
      setBankAccountSpent(bankAccountTotal)

      // Calculate Investments (debit-only) for current month, shown separately in metrics
      const investmentsDebit = formattedExpenses
        .filter((e) => isDebitTransaction(e.direction) && e.spend_category === "Investments")
        .reduce((sum, e) => sum + (e.amount || 0), 0)
      setInvestmentsSpent(investmentsDebit)

      // Calculate last month total (net: debits - credits, exclude non-spend categories)
      const lastMonthNetExpenses = (lastMonthExpenses || []).filter(
        (e) =>
          VALID_CATEGORIES.includes(e.spend_category as any) &&
          e.spend_category !== "Credit Repayment" &&
          e.spend_category !== "Income" &&
          e.spend_category !== "Investments",
      )
      const lastMonthTotalAmount = lastMonthNetExpenses.reduce((sum, exp) => {
        const amount = isDebitTransaction(exp.direction) ? (exp.amount || 0) : -(exp.amount || 0)
        return sum + amount
      }, 0)
      setLastMonthTotal(lastMonthTotalAmount)

      // Calculate month-over-month change
      if (lastMonthTotalAmount > 0) {
        const changeAmount = netTotal - lastMonthTotalAmount
        const changePercentage = Math.abs((changeAmount / lastMonthTotalAmount) * 100)
        setMonthOverMonthChange({
          percentage: Math.round(changePercentage),
          isIncrease: changeAmount > 0,
        })
      } else if (netTotal > 0) {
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
      
      // Include both debits and credits (refunds) for chart, but exclude non-spend categories
      const allRelevantExpenses = formattedExpenses.filter(
        (e) => 
          VALID_CATEGORIES.includes(e.spend_category as any) &&
          e.spend_category !== "Credit Repayment" &&
          e.spend_category !== "Income" &&
          e.spend_category !== "Investments"
      )

      allRelevantExpenses.forEach((exp) => {
        const category = exp.spend_category
        if (VALID_CATEGORIES.includes(category as any)) {
          // Add debits as positive, subtract credits (refunds) as negative
          const amount = isDebitTransaction(exp.direction) ? (exp.amount || 0) : -(exp.amount || 0)
          categoryTotals[category] = (categoryTotals[category] || 0) + amount
        }
      })

      // Calculate net total for percentage calculations
      const chartNetTotal = allRelevantExpenses.reduce((sum, exp) => {
        const amount = isDebitTransaction(exp.direction) ? (exp.amount || 0) : -(exp.amount || 0)
        return sum + amount
      }, 0)

      const newChartData = Object.entries(categoryTotals)
        .filter(([, amount]) => amount !== 0) // Include both positive and negative amounts
        .map(([name, value]) => ({
          name,
          value: Math.abs(value), // Display absolute value for chart segments
          color: CATEGORY_COLORS[name] || CATEGORY_COLORS["Others"],
          percentage:
            chartNetTotal !== 0
              ? Math.round((Math.abs(value) / Math.abs(chartNetTotal)) * 100)
              : 0,
        }))
        .sort((a, b) => b.value - a.value)

      setChartData(newChartData)

      const creditExpenses = formattedExpenses.filter(
        (e) => isCreditTransaction(e.direction) && VALID_CATEGORIES.includes(e.spend_category as any),
      )
      const totalCreditAmount = creditExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0)
      setTotalCredit(totalCreditAmount)

      setLoading(false)
    },
    [selectedMonth, supabase],
  )

  const loadMoreMessages = () => {
    if (!userId || !pagination.hasMore || pagination.isLoading) return
    fetchInsightsChatHistory(userId, true)
  }

  const handleRefreshTransactions = async () => {
    if (!userId || isRefreshingRef.current) return

    isRefreshingRef.current = true
    setIsRefreshing(true)

    try {
      const apiUrl = `/api/extract-since-last`
      console.log("[v0] Making POST request to:", apiUrl)
      console.log("[v0] Request body: user_id as URL parameter")

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ user_id: userId }),
      })

      console.log("[v0] Response status:", response.status)
      console.log("[v0] Response ok:", response.ok)
      console.log("[v0] Response headers:", Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        console.log("[v0] Response not ok, status:", response.status)
        const errorText = await response.text()
        console.log("[v0] Error response body:", errorText)
        toast.error("Failed to refresh transactions. Please try again.")
        return
      }

      const data = await response.json()
      console.log("[v0] Response body (full):", JSON.stringify(data, null, 2))
      console.log("[v0] Response success value:", data.success)
      console.log("[v0] Response user_id:", data.user_id)
      console.log("[v0] Response emails_processed:", data.emails_processed)
      console.log("[v0] Response transactions_found:", data.transactions_found)
      console.log("[v0] Response transactions_stored:", data.transactions_stored)

      if (data.success === true) {
        toast.success("Transactions refreshed successfully!")
        await fetchInsightsData(userId)
      } else {
        console.log("[v0] API returned success: false")
        toast.error("Failed to refresh transactions. Please try again.")
      }
    } catch (error) {
      console.error("[v0] Error refreshing transactions:", error)
      if (error instanceof Error) {
        console.log("[v0] Error type:", error.name)
        console.log("[v0] Error message:", error.message)
      }
      toast.error("Failed to refresh transactions. Please try again.")
    } finally {
      isRefreshingRef.current = false
      setIsRefreshing(false)
    }
  }

  const handleAddTransaction = async (newTransaction: Partial<Expense>) => {
    if (!userId) return
    const { data, error } = await supabase.from("expenses").insert([newTransaction]).select()
    if (error) {
      toast.error("Failed to add transaction.", { description: error.message })
    } else {
      toast.success("Transaction added successfully!")
      await fetchInsightsData(userId)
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
      await fetchInsightsData(userId)
    }
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!userId) return
    const { error } = await supabase.from("expenses").delete().eq("id", transactionId)
    if (error) {
      toast.error("Failed to delete transaction.", { description: error.message })
    } else {
      toast.success("Transaction deleted successfully!")
      await fetchInsightsData(userId)
    }
  }

  const handleInsightsChatSubmit = async (message: string) => {
    if (!userId || isInsightsLoading) return

    setIsInsightsLoading(true)
    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setInsightsMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/expenses-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      console.log("[v0] Response status:", response.status)
      console.log("[v0] Response ok:", response.ok)

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      console.log("[v0] Response data:", data)

      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setInsightsMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("[v0] Error in insights chat:", error)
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

  const metricsData = [
    {
      title: "Total Spent",
      value: `₹${totalSpent.toLocaleString("en-IN")}`,
      icon: <Receipt className="h-5 w-5" />,
      color: "from-red-500 to-pink-500",
      textColor: "text-red-500",
      bgColor: "bg-red-500/10",
    },
    {
      title: "vs Last Month",
      value: monthOverMonthChange
        ? `${monthOverMonthChange.isIncrease ? "+" : "-"}${monthOverMonthChange.percentage}%`
        : "--%",
      icon: monthOverMonthChange?.isIncrease ? (
        <TrendingUp className="h-5 w-5" />
      ) : (
        <TrendingDown className="h-5 w-5" />
      ),
      color: monthOverMonthChange?.isIncrease ? "from-red-500 to-orange-500" : "from-green-500 to-emerald-500",
      textColor: monthOverMonthChange?.isIncrease ? "text-red-500" : "text-green-500",
      bgColor: monthOverMonthChange?.isIncrease ? "bg-red-500/10" : "bg-green-500/10",
    },
    {
      title: "Credit Cards",
      value: `₹${creditCardSpent.toLocaleString("en-IN")}`,
      icon: <CreditCard className="h-5 w-5" />,
      color: "from-blue-500 to-cyan-500",
      textColor: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Bank Accounts",
      value: `₹${bankAccountSpent.toLocaleString("en-IN")}`,
      icon: <Building2 className="h-5 w-5" />,
      color: "from-green-500 to-teal-500",
      textColor: "text-green-500",
      bgColor: "bg-green-500/10",
    },
    {
      title: "Total Credit",
      value: `₹${totalCredit.toLocaleString("en-IN")}`,
      icon: <TrendingUp className="h-5 w-5" />,
      color: "from-green-500 to-emerald-500",
      textColor: "text-green-500",
      bgColor: "bg-green-500/10",
    },
  ]

  useEffect(() => {
    if (!isAutoPlaying) return

    const interval = setInterval(() => {
      setCurrentMetricIndex((prev) => (prev + 1) % metricsData.length)
    }, 3000) // Change every 3 seconds

    return () => clearInterval(interval)
  }, [metricsData.length, isAutoPlaying])

  useEffect(() => {
    const setupPage = async () => {
      const { data, error } = await getCurrentUser()
      if (error || !data?.user) {
        toast.error("Please log in to continue")
        setLoading(false)
        return
      }

      if (data.user) {
        setUserId(data.user.id)
        await fetchInsightsChatHistory(data.user.id)
      } else {
        setLoading(false)
      }
    }
    setupPage()
  }, [supabase])

  useEffect(() => {
    if (userId) {
      fetchInsightsData(userId)
    }
  }, [userId, selectedMonth, fetchInsightsData])

  return (
    <>
      <div className="container mx-auto p-1 sm:p-4 flex flex-col h-[calc(100vh-5rem)] relative">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold cred-heading">Spending Insights</h1>
            <p className="text-sm text-muted-foreground">Your spending patterns for {selectedMonthName}</p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:flex-none sm:w-48">
              <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
            </div>
            <Button
              onClick={handleRefreshTransactions}
              disabled={isRefreshing}
              size="sm"
              className="bg-orange-500 hover:bg-orange-600 text-white flex-1 sm:flex-none"
            >
              {isRefreshing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Fetching
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Update Expenses
                </>
              )}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex-grow flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-money-green-500" />
          </div>
        ) : (
          <>
            <div className="space-y-3 overflow-y-auto flex-grow mb-4 pr-2">
              <div className="relative h-12 overflow-hidden bg-gradient-to-r from-background via-muted/20 to-background border mb-6 -mx-1 sm:-mx-4">
                <div className="flowing-text-container">
                  {[...Array(3)].map((_, setIndex) => (
                    <div key={setIndex} className="flowing-text-set">
                      <Receipt className="h-4 w-4 text-red-500 inline-block mr-2" />
                      <span className="text-foreground font-semibold">
                        Total spent ₹{totalSpent.toLocaleString("en-IN")}
                      </span>
                      <span className="mx-4 text-muted-foreground">•</span>

                      {monthOverMonthChange?.isIncrease ? (
                        <TrendingUp className="h-4 w-4 text-red-500 inline-block mr-2" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-green-500 inline-block mr-2" />
                      )}
                      <span className="text-foreground font-semibold">
                        vs last month{" "}
                        {monthOverMonthChange
                          ? `${monthOverMonthChange.isIncrease ? "+" : "-"}${monthOverMonthChange.percentage}%`
                          : "--%"}
                      </span>
                      <span className="mx-4 text-muted-foreground">•</span>

                      <CreditCard className="h-4 w-4 text-blue-500 inline-block mr-2" />
                      <span className="text-foreground font-semibold">
                        Total debit via credit cards ₹{creditCardSpent.toLocaleString("en-IN")}
                      </span>
                      <span className="mx-4 text-muted-foreground">•</span>

                      <Building2 className="h-4 w-4 text-green-500 inline-block mr-2" />
                      <span className="text-foreground font-semibold">
                        Total debit from bank accounts ₹{bankAccountSpent.toLocaleString("en-IN")}
                      </span>
                      <span className="mx-4 text-muted-foreground">•</span>

                      <TrendingUp className="h-4 w-4 text-green-500 inline-block mr-2" />
                      <span className="text-foreground font-semibold">
                        Total credit ₹{totalCredit.toLocaleString("en-IN")}
                      </span>
                      <span className="mx-6 text-muted-foreground">•</span>

                      <TrendingUp className="h-4 w-4 text-blue-500 inline-block mr-2" />
                      <span className="text-foreground font-semibold">
                        Investments ₹{investmentsSpent.toLocaleString("en-IN")}
                      </span>
                      <span className="mx-6 text-muted-foreground">•</span>
                    </div>
                  ))}
                </div>
              </div>

              <Card className="cred-card">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-lg font-semibold cred-heading">
                    <div className="flex items-center gap-2">
                      <PieChart className="h-5 w-5 text-green-500" /> Category Breakdown
                    </div>
                    <div className="relative">
                      <button
                        onClick={() => setShowCategoryTooltip(!showCategoryTooltip)}
                        className="p-1 rounded-full hover:bg-muted/50 transition-colors"
                        aria-label="Category breakdown information"
                      >
                        <Info className="h-4 w-4 text-muted-foreground hover:text-foreground transition-colors" />
                      </button>
                      {showCategoryTooltip && (
                        <>
                          <div className="fixed inset-0 z-[5]" onClick={() => setShowCategoryTooltip(false)} />
                          <div className="absolute top-8 right-0 z-10 w-80 p-3 bg-popover border border-border rounded-lg shadow-lg animate-in fade-in-0 zoom-in-95 duration-200">
                            <p className="text-sm text-popover-foreground leading-relaxed">
                              This chart sums all your debit outflows, including credit card bill payments and any
                              debits later cancelled or refunded. Refunds show up separately as credits.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <>
                      <DoughnutChart
                        data={chartData}
                        onSegmentClick={(name) => {
                          setChartSelectedCategory(name)
                          setIsPopupOpen(true)
                        }}
                        showLegend={false}
                      />
                      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {chartData.map((item) => {
                          const IconComponent = CATEGORY_ICONS[item.name] || MoreHorizontal
                          return (
                            <div
                              key={item.name}
                              role="button"
                              aria-label={`View ${item.name} transactions`}
                              className={`text-center p-3 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/30 transition-colors transition-transform active:scale-[0.99] shadow-sm ${
                                chartSelectedCategory === item.name ? "ring-1 ring-money-green-400/40" : ""
                              }`}
                              onClick={() => {
                                setChartSelectedCategory(item.name)
                                setIsPopupOpen(true)
                              }}
                            >
                              <div className="flex items-center justify-center mb-2">
                                <IconComponent className="w-5 h-5" style={{ color: item.color }} />
                              </div>
                              <p className="text-sm font-medium">{item.name}</p>
                              <p className="text-xs text-muted-foreground amount-display">
                                ₹{item.value.toLocaleString("en-IN")} ({item.percentage}%)
                              </p>
                            </div>
                          )
                        })}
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
                    variant="default"
                    size="default"
                    className="bg-money-green-500 hover:bg-money-green-600 text-white font-semibold"
                    onClick={() => { setChartSelectedCategory(null); setIsPopupOpen(true) }}
                  >
                    View all
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2 p-2">
                  {recentExpenses.length > 0 ? (
                    recentExpenses.map((expense) => {
                      const IconComponent = CATEGORY_ICONS[expense.spend_category] || MoreHorizontal
                      return (
                        <div
                          key={expense.id}
                          className="flex items-center justify-between p-3 mx-1 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-background rounded-lg shadow-sm flex items-center justify-center">
                              <IconComponent
                                className="h-4 w-4"
                                style={{ color: CATEGORY_COLORS[expense.spend_category] || CATEGORY_COLORS["Others"] }}
                              />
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
                      )
                    })
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No recent transactions for this month.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {!isChatOpen ? (
              <div className="fixed bottom-20 right-4 z-40 flex items-center space-x-2">
                <span className="text-sm font-medium bg-background/80 backdrop-blur-sm px-3 py-2 rounded-full shadow-lg">
                  InsightsPal
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsChatOpen(true)}
                  className="rounded-full h-14 w-14 shadow-lg bg-green-500 hover:bg-green-600"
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
                    onLoadMore={loadMoreMessages}
                    hasMore={pagination.hasMore}
                    isLoadingMore={pagination.isLoading}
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
        initialCategory={chartSelectedCategory || undefined}
        categoryTotal={
          chartSelectedCategory
            ? allExpenses
                .filter((e) => e.spend_category === chartSelectedCategory && e.spend_category !== "Credit Repayment")
                .reduce((sum, e) => {
                  const amount = isDebitTransaction(e.direction) ? (e.amount || 0) : -(e.amount || 0)
                  return sum + amount
                }, 0)
            : undefined
        }
      />
    </>
  )
}
