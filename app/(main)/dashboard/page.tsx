import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Banknote, Target, ShoppingCart, ArrowDownCircle, ArrowUpCircle } from "lucide-react"
import { DashboardHeader } from "@/components/main/dashboard-header"

// Sample Data
const accountBalances = [
  { name: "Savings Account", balance: "₹1,50,000", icon: <Banknote className="text-blue-500" /> },
  { name: "Credit Card", balance: "-₹25,000", icon: <Banknote className="text-red-500" /> },
  { name: "Investment Portfolio", balance: "₹5,00,000", icon: <Banknote className="text-green-500" /> },
]

const userGoals = [
  { name: "Vacation Fund", progress: 60, target: "₹1,00,000", icon: <Target className="text-purple-500" /> },
  { name: "Emergency Fund", progress: 80, target: "₹2,00,000", icon: <Target className="text-orange-500" /> },
]

const recentSpends = [
  { name: "Zomato Order", amount: "₹450", category: "Food", icon: <ArrowDownCircle className="text-red-500" /> },
  { name: "Salary Credit", amount: "₹75,000", category: "Income", icon: <ArrowUpCircle className="text-green-500" /> },
  {
    name: "Myntra Shopping",
    amount: "₹2,500",
    category: "Shopping",
    icon: <ArrowDownCircle className="text-red-500" />,
  },
]

export default function DashboardPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-background to-muted/20">
      <DashboardHeader />
      <div className="container mx-auto p-4 space-y-6">
        <div className="space-y-6">
          {/* Account Balances */}
          <Card className="card-enhanced">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <Banknote className="mr-2 h-6 w-6 text-[#036704]" /> Account Balances
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {accountBalances.map((acc, idx) => (
                <Card
                  key={idx}
                  className="flex items-center p-4 space-x-3 bg-muted/30 border-0 shadow-sm hover:shadow-md transition-all duration-200"
                >
                  <div className="p-3 bg-background rounded-xl shadow-sm">{acc.icon}</div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{acc.name}</p>
                    <p className="text-lg font-bold">{acc.balance}</p>
                  </div>
                </Card>
              ))}
            </CardContent>
          </Card>

          {/* User Goals */}
          <Card className="card-enhanced">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <Target className="mr-2 h-6 w-6 text-[#036704]" /> Your Goals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {userGoals.map((goal, idx) => (
                <div
                  key={idx}
                  className="p-4 border rounded-xl bg-muted/20 hover:bg-muted/30 transition-all duration-200"
                >
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-background rounded-lg shadow-sm">{goal.icon}</div>
                      <span className="font-semibold">{goal.name}</span>
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">Target: {goal.target}</span>
                  </div>
                  <Progress value={goal.progress} className="w-full h-2 [&>div]:bg-[#036704] [&>div]:rounded-full" />
                  <p className="text-xs text-right mt-2 font-medium text-muted-foreground">{goal.progress}% complete</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Spends */}
          <Card className="card-enhanced">
            <CardHeader>
              <CardTitle className="flex items-center text-lg font-semibold">
                <ShoppingCart className="mr-2 h-6 w-6 text-[#036704]" /> Recent Transactions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentSpends.map((spend, idx) => (
                <div
                  key={idx}
                  className="flex justify-between items-center p-4 border rounded-xl bg-muted/20 hover:bg-muted/30 transition-all duration-200"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-background rounded-lg shadow-sm">{spend.icon}</div>
                    <div>
                      <p className="font-semibold">{spend.name}</p>
                      <p className="text-xs font-medium text-muted-foreground">{spend.category}</p>
                    </div>
                  </div>
                  <p className={`font-bold text-lg ${spend.category === "Income" ? "text-[#036704]" : "text-red-500"}`}>
                    {spend.amount}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
