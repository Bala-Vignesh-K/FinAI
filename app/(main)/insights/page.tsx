"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Chatbox } from "@/components/main/chatbox"
import { MonthPicker } from "@/components/main/month-picker"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { OverspendCard } from "@/components/main/overspend-card"
import { PieChart, ShoppingBag, Car, Utensils, Plane, TrendingUp, ChevronUp, ChevronDown } from "lucide-react"

// Sample data for the doughnut chart
const chartData = [
  { name: "Food & Dining", value: 15000, color: "#f97316", percentage: 35 },
  { name: "Shopping", value: 12000, color: "#3b82f6", percentage: 28 },
  { name: "Transport", value: 8000, color: "#22c55e", percentage: 19 },
  { name: "Entertainment", value: 5000, color: "#a855f7", percentage: 12 },
  { name: "Others", value: 2500, color: "#f59e0b", percentage: 6 },
]

// Sample overspend data
const overspendData = [
  {
    category: "Fashion",
    percentage: 22,
    amount: 8500,
    icon: <ShoppingBag className="h-4 w-4 text-purple-400" />,
    tips: [
      "Try the 24-hour rule: Wait a day before making non-essential purchases",
      "Set a monthly fashion budget and stick to it",
      "Unsubscribe from promotional emails to reduce temptation",
      "Shop from your closet first - you might rediscover forgotten items",
    ],
  },
  {
    category: "Food Delivery",
    percentage: 18,
    amount: 6200,
    icon: <Utensils className="h-4 w-4 text-orange-400" />,
    tips: [
      "Plan your meals for the week to reduce impulse orders",
      "Cook in batches and freeze portions for busy days",
      "Set a weekly limit for food delivery apps",
      "Try cooking one new recipe each week to make home cooking exciting",
    ],
  },
  {
    category: "Transport",
    percentage: -8,
    amount: 4200,
    icon: <Car className="h-4 w-4 text-blue-400" />,
    tips: [
      "Great job on reducing transport costs!",
      "Consider carpooling or public transport for further savings",
      "Walk or cycle for short distances to save money and stay healthy",
      "Plan your trips efficiently to minimize fuel costs",
    ],
  },
]

export default function InsightsPage() {
  const currentDate = new Date()
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [isChatExpanded, setIsChatExpanded] = useState(false)

  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)] relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold cred-heading">Spending Insights</h1>
          <p className="text-sm text-muted-foreground">Understand your spending patterns</p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="cred-card">
          <CardContent className="p-3 text-center">
            <p className="text-lg font-bold amount-display text-red-500">₹42,500</p>
            <p className="text-xs text-muted-foreground">Total Spent</p>
          </CardContent>
        </Card>
        <Card className="cred-card">
          <CardContent className="p-3 text-center">
            <div className="flex items-center justify-center space-x-1">
              <TrendingUp className="h-3 w-3 text-red-500" />
              <p className="text-lg font-bold amount-display text-red-500">+12%</p>
            </div>
            <p className="text-xs text-muted-foreground">vs Last Month</p>
          </CardContent>
        </Card>
        <Card className="cred-card">
          <CardContent className="p-3 text-center">
            <p className="text-lg font-bold amount-display text-green-500">₹7,500</p>
            <p className="text-xs text-muted-foreground">Budget Left</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 overflow-y-auto flex-grow mb-4">
        {/* Doughnut Chart */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold cred-heading">
              <PieChart className="h-5 w-5 text-green-500" />
              Category Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DoughnutChart data={chartData} />
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {chartData.map((item, index) => (
                <div key={index} className="text-center p-3 bg-muted/20 rounded-xl">
                  <div className="w-4 h-4 rounded-full mx-auto mb-2" style={{ backgroundColor: item.color }} />
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground amount-display">₹{item.value.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Spending Alerts */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold cred-heading">
              <Plane className="h-5 w-5 text-green-500" />
              Spending Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {overspendData.map((item, index) => (
                <OverspendCard
                  key={index}
                  category={item.category}
                  percentage={item.percentage}
                  amount={item.amount}
                  icon={item.icon}
                  tips={item.tips}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chatbox */}
      <div
        className={`${
          isChatExpanded ? "fixed inset-0 z-50 bg-background p-4 pt-12 pb-24" : "h-[250px]"
        } transition-all duration-300`}
      >
        <div className="relative h-full">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsChatExpanded(!isChatExpanded)}
            className="absolute top-2 right-2 z-10 bg-background/80 hover:bg-background"
          >
            {isChatExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
          <Chatbox placeholder="Ask about your spending habits..." />
        </div>
      </div>
    </div>
  )
}
