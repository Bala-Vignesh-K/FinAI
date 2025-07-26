import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowUpRight, IndianRupee } from "lucide-react"
import Link from "next/link"
import { DoughnutChart } from "@/components/main/doughnut-chart"
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item"
import { SwipeableGoalCard } from "@/components/main/swipeable-goal-card"
import { DashboardHeader } from "@/components/main/dashboard-header"

export default async function DashboardPage() {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return redirect("/login")
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("full_name, monthly_income")
    .eq("user_id", user.id)
    .single()

  const { data: transactions, error: transactionsError } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", user.id)
    .order("timestamp", { ascending: false })
    .limit(5)

  const { data: goals, error: goalsError } = await supabase
    .from("goals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const totalSpent = transactions?.reduce((acc, t) => acc + (t.type === "expense" ? t.amount : 0), 0) || 0
  const totalIncome = transactions?.reduce((acc, t) => acc + (t.type === "income" ? t.amount : 0), 0) || 0
  const accountBalance = totalIncome - totalSpent

  const categoryData = transactions
    ?.filter((t) => t.type === "expense")
    .reduce(
      (acc, t) => {
        const category = t.category || "Uncategorized"
        if (!acc[category]) {
          acc[category] = 0
        }
        acc[category] += t.amount
        return acc
      },
      {} as Record<string, number>,
    )

  const chartData = categoryData
    ? Object.entries(categoryData).map(([label, value]) => ({
        label,
        value,
      }))
    : []

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <DashboardHeader userName={profile?.full_name} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Account Balance</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{accountBalance.toLocaleString("en-IN")}</div>
            <p className="text-xs text-muted-foreground">Based on your transactions</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent (This Month)</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalSpent.toLocaleString("en-IN")}</div>
            <p className="text-xs text-muted-foreground">+20.1% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Investment Portfolio</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Coming Soon!</div>
            <p className="text-xs text-muted-foreground">Track your investments</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Income</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{profile?.monthly_income?.toLocaleString("en-IN") || "Not set"}</div>
            <p className="text-xs text-muted-foreground">As per your profile</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Spending Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            {chartData.length > 0 ? (
              <DoughnutChart data={chartData} />
            ) : (
              <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground">No spending data available.</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Link href="/insights?showTransactions=true" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {transactions && transactions.length > 0 ? (
              transactions.map((transaction) => (
                <SwipeableTransactionItem key={transaction.id} transaction={transaction} />
              ))
            ) : (
              <div className="text-center text-muted-foreground py-8">No recent transactions.</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-green-600/10 border-green-600/20">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-green-800 dark:text-green-300">Monthly insights ready</CardTitle>
            <p className="text-sm text-green-700 dark:text-green-400">Your financial summary for July is here.</p>
          </div>
          <Link href="/insights">
            <Button variant="ghost" className="text-green-800 dark:text-green-300 hover:bg-green-600/20">
              View
            </Button>
          </Link>
        </CardHeader>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold">Your Goals</h2>
          <Link href="/goals" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals && goals.length > 0 ? (
            goals.slice(0, 3).map((goal) => <SwipeableGoalCard key={goal.id} goal={goal} />)
          ) : (
            <Card className="md:col-span-2 lg:col-span-3">
              <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                <p className="mb-2 text-muted-foreground">You haven't set any goals yet.</p>
                <Link href="/goals">
                  <Button>Create a Goal</Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
