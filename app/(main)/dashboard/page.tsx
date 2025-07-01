import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Banknote, Target, ArrowDownCircle, ArrowUpCircle, Gift } from "lucide-react"
import { DashboardHeader } from "@/components/main/dashboard-header"

// Sample Data
const accountBalances = [
  {
    name: "Savings Account",
    balance: "₹1,50,000",
    icon: <Banknote className="text-blue-400" />,
    cardType: "financial-card-blue",
  },
  {
    name: "Credit Card",
    balance: "-₹25,000",
    icon: <Banknote className="text-red-400" />,
    cardType: "financial-card-orange",
  },
  {
    name: "Investment Portfolio",
    balance: "₹5,00,000",
    icon: <Banknote className="text-green-400" />,
    cardType: "financial-card-green",
  },
]

const userGoals = [
  { name: "Vacation Fund", progress: 60, target: "₹1,00,000", icon: <Target className="text-purple-400" /> },
  { name: "Emergency Fund", progress: 80, target: "₹2,00,000", icon: <Target className="text-orange-400" /> },
]

const recentSpends = [
  { name: "Zomato Order", amount: "₹450", category: "Food", icon: <ArrowDownCircle className="text-red-400" /> },
  { name: "Salary Credit", amount: "₹75,000", category: "Income", icon: <ArrowUpCircle className="text-green-400" /> },
  {
    name: "Myntra Shopping",
    amount: "₹2,500",
    category: "Shopping",
    icon: <ArrowDownCircle className="text-red-400" />,
  },
]

export default function DashboardPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <DashboardHeader />

      {/* Notification Banner */}
      <div className="px-4 pt-4">
        <div className="notification-banner">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-full">
                <Gift className="h-4 w-4 text-green-400" />
              </div>
              <div>
                <p className="text-sm font-semibold">Monthly insights ready!</p>
                <p className="text-xs text-muted-foreground">View your spending analysis</p>
              </div>
            </div>
            <Button size="sm" className="cred-button bg-green-500 hover:bg-green-600 text-white">
              View
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-4 space-y-6">
        {/* Account Balances */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Money Matters</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              view all
            </Button>
          </div>

          <div className="space-y-3">
            {accountBalances.map((acc, idx) => (
              <div key={idx} className={`financial-card ${acc.cardType}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-white/10 rounded-lg">{acc.icon}</div>
                    <div>
                      <p className="text-white/80 text-sm">{acc.name}</p>
                      <p className="text-white text-lg font-bold amount-display">{acc.balance}</p>
                    </div>
                  </div>
                  <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                    View
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Goals Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Your Goals</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              view all
            </Button>
          </div>

          <div className="grid gap-4">
            {userGoals.map((goal, idx) => (
              <Card key={idx} className="cred-card">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="circular-icon w-10 h-10">{goal.icon}</div>
                      <div>
                        <p className="font-semibold">{goal.name}</p>
                        <p className="text-sm text-muted-foreground">Target: {goal.target}</p>
                      </div>
                    </div>
                    <Badge className="cred-pill bg-green-500/10 text-green-600 border-green-500/20">
                      {goal.progress}%
                    </Badge>
                  </div>
                  <div className="cred-progress h-2">
                    <div
                      className="h-full transition-all duration-500 ease-out"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold cred-heading">Recent Activity</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              view all
            </Button>
          </div>

          <Card className="cred-card">
            <CardContent className="p-4 space-y-3">
              {recentSpends.map((spend, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-background rounded-lg shadow-sm">{spend.icon}</div>
                    <div>
                      <p className="font-semibold text-sm">{spend.name}</p>
                      <p className="text-xs text-muted-foreground">{spend.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold amount-display ${spend.category === "Income" ? "text-green-500" : "text-red-500"}`}
                    >
                      {spend.amount}
                    </p>
                    <p className="text-xs text-muted-foreground">just now</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
