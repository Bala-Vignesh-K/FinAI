import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Award, Car, HomeIcon, Plus, TrendingUp } from "lucide-react"
import { Chatbox } from "@/components/main/chatbox"

const goalsData = [
  {
    name: "New Car Fund",
    current: 75000,
    target: 200000,
    icon: <Car className="text-blue-400" />,
    progress: 37.5,
    cardType: "financial-card-blue",
  },
  {
    name: "Downpayment for House",
    current: 350000,
    target: 1000000,
    icon: <HomeIcon className="text-green-400" />,
    progress: 35,
    cardType: "financial-card-green",
  },
  {
    name: "Higher Education",
    current: 120000,
    target: 500000,
    icon: <Award className="text-purple-400" />,
    progress: 24,
    cardType: "financial-card-purple",
  },
]

export default function GoalsPage() {
  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold cred-heading">Financial Goals</h1>
          <p className="text-sm text-muted-foreground">Track your progress towards financial freedom</p>
        </div>
        <Button className="cred-button bg-green-500 hover:bg-green-600 text-white">
          <Plus className="h-4 w-4 mr-2" />
          Add Goal
        </Button>
      </div>

      {/* Goals Overview */}
      <div className="mb-6">
        <Card className="cred-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Progress</p>
                <p className="text-2xl font-bold amount-display">₹5,45,000</p>
                <p className="text-xs text-muted-foreground">of ₹17,00,000 target</p>
              </div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-green-500" />
                <Badge className="cred-pill bg-green-500/10 text-green-600 border-green-500/20">32% Complete</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Goals List */}
      <div className="space-y-4 overflow-y-auto flex-grow mb-4">
        {goalsData.map((goal, idx) => (
          <div key={idx} className={`financial-card ${goal.cardType}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-white/10 rounded-xl">{goal.icon}</div>
                <div>
                  <h3 className="text-white font-semibold">{goal.name}</h3>
                  <p className="text-white/70 text-sm">
                    ₹{goal.current.toLocaleString()} of ₹{goal.target.toLocaleString()}
                  </p>
                </div>
              </div>
              <Badge className="bg-white/20 text-white border-0">{goal.progress}%</Badge>
            </div>

            <div className="mb-4">
              <div className="bg-white/20 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-white h-full transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${goal.progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-white/70 text-xs">₹{(goal.target - goal.current).toLocaleString()} remaining</p>
              <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                Add Money
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Chatbox */}
      <div className="h-[300px] md:h-[400px] sticky bottom-[5rem] left-0 right-0">
        <Chatbox placeholder="Chat about your goals..." />
      </div>
    </div>
  )
}
