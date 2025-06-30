import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Award, Car, HomeIcon } from "lucide-react"
import { Chatbox } from "@/components/main/chatbox"

const goalsData = [
  { name: "New Car Fund", current: 75000, target: 200000, icon: <Car className="text-blue-500" />, progress: 37.5 },
  {
    name: "Downpayment for House",
    current: 350000,
    target: 1000000,
    icon: <HomeIcon className="text-green-500" />,
    progress: 35,
  },
  {
    name: "Higher Education",
    current: 120000,
    target: 500000,
    icon: <Award className="text-purple-500" />,
    progress: 24,
  },
]

export default function GoalsPage() {
  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)]">
      {" "}
      {/* Adjust height based on navbar */}
      <h1 className="text-3xl font-bold text-[#036704] mb-6">Financial Goals</h1>
      <div className="space-y-6 overflow-y-auto flex-grow mb-4">
        {goalsData.map((goal, idx) => (
          <Card key={idx}>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                {goal.icon}
                <span>{goal.name}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between text-sm text-muted-foreground mb-1">
                <span>₹{goal.current.toLocaleString()}</span>
                <span>Target: ₹{goal.target.toLocaleString()}</span>
              </div>
              <Progress value={goal.progress} className="w-full [&>div]:bg-[#036704]" />
              <p className="text-xs text-right mt-1 text-muted-foreground">{goal.progress}% complete</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="h-[300px] md:h-[400px] sticky bottom-[5rem] left-0 right-0">
        {" "}
        {/* Chatbox takes remaining space */}
        <Chatbox placeholder="Chat about your goals..." />
      </div>
    </div>
  )
}
