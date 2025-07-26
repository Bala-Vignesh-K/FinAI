"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, BarChart3, Bot, ChevronDown } from "lucide-react"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { MonthPicker } from "@/components/main/month-picker"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { Chatbox } from "@/components/main/chatbox"
import { createClient } from "@/lib/supabase/client"

interface Transaction {
  id: string
  amount: number
  description: string
  category: string
  date: string
  type: "debit" | "credit"
  account_number?: string
  card_number?: string
}

interface CategoryData {
  name: string
  value: number
  color: string
}

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

const initialMessage: ChatMessage = {
  id: "initial",
  text: "Hello! I'm your Insights AI. I can help you understand your spending patterns, analyze your financial habits, and provide personalized recommendations. Ask me about your expenses, savings opportunities, or any financial insights you'd like to explore!",
  sender: "ai",
}

export default function InsightsPage() {
  const [selectedMonth, setSelectedMonth] = useState(new Date())
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categoryData, setCategoryData] = useState<CategoryData[]>([])
  const [totalSpent, setTotalSpent] = useState(0)
  const [previousMonthSpent, setPreviousMonthSpent] = useState(0)
  const [isTransactionsOpen, setIsTransactionsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchInsightsData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return

        setUserId(user.id)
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

          // Calculate total spent (debit transactions)
          const spent =
            transactionData?.filter((t) => t.type === "debit").reduce((sum, t) => sum + Math.abs(t.amount), 0) || 0
          setTotalSpent(spent)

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

        // Fetch previous month data for comparison
        const prevStartOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1)
        const prevEndOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 0)

        const { data: prevTransactionData } = await supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .gte("date", prevStartOfMonth.toISOString().split("T")[0])
          .lte("date", prevEndOfMonth.toISOString().split("T")[0])

        const prevSpent =
          prevTransactionData?.filter((t) => t.type === "debit").reduce((sum, t) => sum + Math.abs(t.amount), 0) || 0
        setPreviousMonthSpent(prevSpent)

        // Fetch chat history
        await fetchChatHistory(user.id)
      } catch (error) {
        console.error("Error fetching insights data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchInsightsData()
  }, [selectedMonth, supabase])

  const fetchChatHistory = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_message_pairs")
        .select("message_pair, created_at")
        .eq("user_id", currentUserId)
        .in("agent", ["InsightsAI", "Insights Advisor"])
        .order("created_at", { ascending: false })
        .limit(10)

      if (error) {
        console.error("Error fetching chat history:", error)
        return
      }

      if (data && data.length > 0) {
        const chatHistory: ChatMessage[] = [initialMessage]

        data.reverse().forEach((record) => {
          if (record.message_pair && typeof record.message_pair === "object") {
            const messagePair = record.message_pair as { user?: string; assistant?: string }

            if (messagePair.user) {
              chatHistory.push({
                id: `user-${record.created_at}`,
                text: messagePair.user,
                sender: "user",
              })
            }

            if (messagePair.assistant) {
              chatHistory.push({
                id: `ai-${record.created_at}`,
                text: messagePair.assistant,
                sender: "ai",
              })
            }
          }
        })

        setMessages(chatHistory)
      }
    } catch (error) {
      console.error("Error in fetchChatHistory:", error)
    }
  }

  const handleChatSubmit = async (message: string) => {
    if (!userId || isChatLoading) return

    setIsChatLoading(true)

    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/insights-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      const aiReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: data.reply || "I'm sorry, I couldn't process your request. Please try again.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in insights chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I'm having trouble processing your request right now. Please try again in a moment.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsChatLoading(false)
    }
  }

  const spendingChange = totalSpent - previousMonthSpent
  const spendingChangePercent = previousMonthSpent > 0 ? (spendingChange / previousMonthSpent) * 100 : 0
  const isSpendingUp = spendingChange > 0

  if (isLoading) {
    return (
      <div className="container mx-auto p-2 sm:p-4 space-y-4">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-64 bg-gray-200 rounded-lg"></div>
            <div className="h-64 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="container mx-auto p-2 sm:p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold cred-heading">Spending Insights</h1>
            <p className="text-sm text-muted-foreground">
              Your spending patterns for {selectedMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </p>
          </div>
          <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Card className="cred-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Spent</p>
                  <p className="text-3xl font-bold amount-display">₹{totalSpent.toLocaleString("en-IN")}</p>
                </div>
                <div className="p-3 bg-red-500/10 rounded-xl">
                  <TrendingDown className="h-6 w-6 text-red-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="cred-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">vs Last Month</p>
                  <div className="flex items-center space-x-2">
                    <p className={`text-2xl font-bold ${isSpendingUp ? "text-red-600" : "text-green-600"}`}>
                      {isSpendingUp ? "+" : ""}₹{Math.abs(spendingChange).toLocaleString("en-IN")}
                    </p>
                    <Badge
                      className={`${
                        isSpendingUp
                          ? "bg-red-500/10 text-red-600 border-red-500/20"
                          : "bg-green-500/10 text-green-600 border-green-500/20"
                      }`}
                    >
                      {isSpendingUp ? "+" : ""}
                      {spendingChangePercent.toFixed(1)}%
                    </Badge>
                  </div>
                </div>
                <div className={`p-3 rounded-xl ${isSpendingUp ? "bg-red-500/10" : "bg-green-500/10"}`}>
                  {isSpendingUp ? (
                    <TrendingUp className="h-6 w-6 text-red-500" />
                  ) : (
                    <TrendingDown className="h-6 w-6 text-green-500" />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Breakdown */}
        <Card className="cred-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Category Breakdown</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {categoryData.length > 0 ? (
              <DoughnutChart data={categoryData} />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <div className="text-center">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No spending data</p>
                  <p className="text-sm">No transactions found for this month</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="cred-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Recent Activity</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsTransactionsOpen(true)}
                disabled={transactions.length === 0}
                className="text-sm"
              >
                View all
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {transactions.length > 0 ? (
              <div className="space-y-3">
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
                        {transaction.type === "credit" ? "+" : "-"}₹
                        {Math.abs(transaction.amount).toLocaleString("en-IN")}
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
                  <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No transactions for this month</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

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
                messages={messages}
                onSendMessage={handleChatSubmit}
                isLoading={isChatLoading}
                placeholder="Ask about your spending patterns, savings tips, or financial insights..."
              />
            </div>
          </div>
        )}
      </div>

      <AllTransactionsPopup
        isOpen={isTransactionsOpen}
        onClose={() => setIsTransactionsOpen(false)}
        transactions={transactions}
        selectedMonth={selectedMonth}
      />
    </>
  )
}
