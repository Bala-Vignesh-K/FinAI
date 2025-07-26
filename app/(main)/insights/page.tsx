"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Calendar, TrendingUp, TrendingDown, DollarSign, PieChart, BarChart3, MessageCircle } from "lucide-react"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { AllTransactionsPopup } from "@/components/main/all-transactions-popup"
import { Chatbox } from "@/components/main/chatbox"
import { formatCurrency } from "@/lib/utils"

interface Transaction {
  id: string
  description: string
  amount: number
  category: string
  date: string
  account: string
  type: "debit" | "credit"
}

interface CategoryData {
  name: string
  amount: number
  percentage: number
  color: string
  transactions: Transaction[]
}

interface SpendingInsight {
  title: string
  description: string
  type: "warning" | "info" | "success"
  amount?: number
  percentage?: number
}

export default function InsightsPage() {
  const [selectedMonth, setSelectedMonth] = useState("Jul 2025")
  const [showAllTransactions, setShowAllTransactions] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Mock data - replace with actual API calls
  const [totalSpent] = useState(19164.74)
  const [monthlyChange] = useState(-8.5)
  const [categoryData] = useState<CategoryData[]>([
    {
      name: "Food & Dining",
      amount: 5749.42,
      percentage: 30,
      color: "#FF6B6B",
      transactions: [],
    },
    {
      name: "Shopping",
      amount: 4791.18,
      percentage: 25,
      color: "#4ECDC4",
      transactions: [],
    },
    {
      name: "Transportation",
      amount: 3832.95,
      percentage: 20,
      color: "#45B7D1",
      transactions: [],
    },
    {
      name: "Entertainment",
      amount: 2874.71,
      percentage: 15,
      color: "#96CEB4",
      transactions: [],
    },
    {
      name: "Others",
      amount: 1916.47,
      percentage: 10,
      color: "#FFEAA7",
      transactions: [],
    },
  ])

  const [insights] = useState<SpendingInsight[]>([
    {
      title: "High Food Spending",
      description: "Your food expenses are 23% higher than last month",
      type: "warning",
      amount: 5749.42,
      percentage: 23,
    },
    {
      title: "Transportation Savings",
      description: "You saved 15% on transportation this month",
      type: "success",
      amount: 3832.95,
      percentage: -15,
    },
    {
      title: "Weekend Spending Pattern",
      description: "Most of your shopping happens on weekends",
      type: "info",
    },
  ])

  const [transactions] = useState<Transaction[]>([
    {
      id: "1",
      description: "Groceries",
      amount: -2500,
      category: "Food & Dining",
      date: "2025-07-25",
      account: "Account •••• 5880",
      type: "debit",
    },
    {
      id: "2",
      description: "RSP*Instamart",
      amount: -547,
      category: "Groceries",
      date: "2025-07-25",
      account: "Card •••• 1166",
      type: "debit",
    },
    {
      id: "3",
      description: "Green Trends",
      amount: -254,
      category: "Others",
      date: "2025-07-25",
      account: "Account •••• 5880",
      type: "debit",
    },
    {
      id: "4",
      description: "Swiggy",
      amount: -438,
      category: "Food & Dining",
      date: "2025-07-25",
      account: "Account Unknown",
      type: "debit",
    },
  ])

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [])

  const chartData = categoryData.map((category) => ({
    name: category.name,
    value: category.amount,
    color: category.color,
  }))

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white p-2 sm:p-4">
        <div className="max-w-md mx-auto space-y-4">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-800 rounded mb-2"></div>
            <div className="h-4 bg-gray-800 rounded mb-6"></div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="h-24 bg-gray-800 rounded"></div>
              <div className="h-24 bg-gray-800 rounded"></div>
            </div>
            <div className="h-80 bg-gray-800 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white p-2 sm:p-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Spending Insights</h1>
          <p className="text-gray-400">Your spending patterns for {selectedMonth}</p>
        </div>

        {/* Month Selector */}
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-full bg-gray-900 border-gray-700">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-green-500" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent className="bg-gray-900 border-gray-700">
            <SelectItem value="Jul 2025">Jul 2025</SelectItem>
            <SelectItem value="Jun 2025">Jun 2025</SelectItem>
            <SelectItem value="May 2025">May 2025</SelectItem>
          </SelectContent>
        </Select>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-500">{formatCurrency(totalSpent)}</div>
              <div className="text-sm text-gray-400">Total Spent</div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-1">
                {monthlyChange < 0 ? (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                ) : (
                  <TrendingUp className="h-4 w-4 text-green-500" />
                )}
                <span className={`text-sm ${monthlyChange < 0 ? "text-red-500" : "text-green-500"}`}>
                  {Math.abs(monthlyChange)}%
                </span>
              </div>
              <div className="text-sm text-gray-400">vs Last Month</div>
            </CardContent>
          </Card>
        </div>

        {/* Category Breakdown */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-green-500" />
              Category Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <DoughnutChart data={chartData} centerText={formatCurrency(totalSpent)} centerSubtext="Total Spent" />
            </div>

            <div className="space-y-3">
              {categoryData.map((category, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                    <span className="text-sm">{category.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">{formatCurrency(category.amount)}</div>
                    <div className="text-xs text-gray-400">{category.percentage}%</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Spending Insights */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-green-500" />
              Spending Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {insights.map((insight, index) => (
              <div key={index} className="p-3 rounded-lg bg-gray-800">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium">{insight.title}</h4>
                  <Badge
                    variant={
                      insight.type === "warning" ? "destructive" : insight.type === "success" ? "default" : "secondary"
                    }
                    className="text-xs"
                  >
                    {insight.type}
                  </Badge>
                </div>
                <p className="text-sm text-gray-400 mb-2">{insight.description}</p>
                {insight.amount && (
                  <div className="flex items-center gap-2 text-sm">
                    <DollarSign className="h-4 w-4" />
                    <span>{formatCurrency(insight.amount)}</span>
                    {insight.percentage && (
                      <span
                        className={`flex items-center gap-1 ${
                          insight.percentage > 0 ? "text-red-500" : "text-green-500"
                        }`}
                      >
                        {insight.percentage > 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {Math.abs(insight.percentage)}%
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Transactions</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllTransactions(true)}
                className="text-green-500 hover:text-green-400"
              >
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {transactions.slice(0, 3).map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-800">
                <div className="flex-1">
                  <div className="font-medium">{transaction.description}</div>
                  <div className="text-sm text-gray-400">{transaction.category}</div>
                  <div className="text-xs text-gray-500">{transaction.account}</div>
                </div>
                <div className="text-right">
                  <div className={`font-medium ${transaction.type === "debit" ? "text-red-500" : "text-green-500"}`}>
                    {formatCurrency(Math.abs(transaction.amount))}
                  </div>
                  <div className="text-xs text-gray-400">{new Date(transaction.date).toLocaleDateString()}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Insights AI Button */}
        <Button onClick={() => setShowChat(true)} className="w-full bg-green-600 hover:bg-green-700 text-white">
          <MessageCircle className="h-4 w-4 mr-2" />
          Insights AI
        </Button>

        {/* All Transactions Popup */}
        {showAllTransactions && (
          <AllTransactionsPopup
            isOpen={showAllTransactions}
            onClose={() => setShowAllTransactions(false)}
            transactions={transactions}
            month={selectedMonth}
          />
        )}

        {/* Chat Interface */}
        {showChat && (
          <Chatbox
            isOpen={showChat}
            onClose={() => setShowChat(false)}
            chatType="insights"
            title="Insights AI"
            subtitle="Get insights about your spending patterns"
          />
        )}
      </div>
    </div>
  )
}
