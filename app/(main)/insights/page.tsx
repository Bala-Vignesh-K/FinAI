"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Chatbox } from "@/components/main/chatbox"
import { MonthPicker } from "@/components/main/month-picker"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { OverspendCard } from "@/components/main/overspend-card"
import { PieChart, ShoppingBag, Car, Utensils, Plane, CreditCard } from "lucide-react"

// Sample data for the doughnut chart
const chartData = [
  { name: "Food & Dining", value: 15000, color: "#FF6B6B", percentage: 35 },
  { name: "Shopping", value: 12000, color: "#4ECDC4", percentage: 28 },
  { name: "Transport", value: 8000, color: "#45B7D1", percentage: 19 },
  { name: "Entertainment", value: 5000, color: "#96CEB4", percentage: 12 },
  { name: "Others", value: 2500, color: "#FFEAA7", percentage: 6 },
]

// Sample overspend data
const overspendData = [
  {
    category: "Fashion",
    percentage: 22,
    amount: 8500,
    icon: <ShoppingBag className="h-4 w-4 text-purple-500" />,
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
    icon: <Utensils className="h-4 w-4 text-orange-500" />,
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
    icon: <Car className="h-4 w-4 text-blue-500" />,
    tips: [
      "Great job on reducing transport costs!",
      "Consider carpooling or public transport for further savings",
      "Walk or cycle for short distances to save money and stay healthy",
      "Plan your trips efficiently to minimize fuel costs",
    ],
  },
  {
    category: "Subscriptions",
    percentage: 15,
    amount: 2800,
    icon: <CreditCard className="h-4 w-4 text-green-500" />,
    tips: [
      "Review all your subscriptions and cancel unused ones",
      "Share family plans with friends or family members",
      "Look for annual plans that offer discounts",
      "Set reminders to review subscriptions quarterly",
    ],
  },
]

export default function InsightsPage() {
  // Set default to current month
  const currentDate = new Date()
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)

  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)] bg-gradient-to-br from-background to-muted/20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-3xl font-bold text-[#036704]">Spending Insights</h1>
        <MonthPicker selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} />
      </div>

      <div className="space-y-6 overflow-y-auto flex-grow mb-4">
        {/* Doughnut Chart */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <PieChart className="h-5 w-5 text-[#036704]" />
              Category Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DoughnutChart data={chartData} />
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {chartData.map((item, index) => (
                <div key={index} className="text-center p-3 bg-muted/20 rounded-lg">
                  <div className="w-4 h-4 rounded-full mx-auto mb-2" style={{ backgroundColor: item.color }} />
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">₹{item.value.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Overspend Cards */}
        <Card className="card-enhanced">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Plane className="h-5 w-5 text-[#036704]" />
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

      <div className="h-[300px] md:h-[400px] sticky bottom-[5rem] left-0 right-0">
        <Chatbox placeholder="Ask about your spending habits..." />
      </div>
    </div>
  )
}
