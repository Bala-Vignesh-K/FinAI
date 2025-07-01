"use client"

import { Chatbox } from "@/components/main/chatbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Bot, Target, BarChart3, Sparkles } from "lucide-react"

const quickActions = [
  { label: "Budget Analysis", icon: <BarChart3 className="h-4 w-4" />, color: "bg-blue-500/10 text-blue-600" },
  { label: "Goal Planning", icon: <Target className="h-4 w-4" />, color: "bg-purple-500/10 text-purple-600" },
  { label: "Expense Tips", icon: <Sparkles className="h-4 w-4" />, color: "bg-orange-500/10 text-orange-600" },
]

export default function FinAIPage() {
  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="circular-icon w-12 h-12">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold cred-heading">FinAI Assistant</h1>
            <p className="text-sm text-muted-foreground">Your personal finance AI companion</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 mt-4">
          {quickActions.map((action, index) => (
            <Badge
              key={index}
              className={`cred-pill ${action.color} border-0 cursor-pointer hover:scale-105 transition-transform`}
            >
              {action.icon}
              <span className="ml-1">{action.label}</span>
            </Badge>
          ))}
        </div>
      </div>

      <Tabs defaultValue="general" className="flex flex-col flex-grow">
        <TabsList className="grid w-full grid-cols-3 mb-4 bg-muted/50 p-1 rounded-xl">
          <TabsTrigger
            value="general"
            className="data-[state=active]:bg-green-500 data-[state=active]:text-white rounded-lg transition-all"
          >
            General
          </TabsTrigger>
          <TabsTrigger
            value="goals"
            className="data-[state=active]:bg-green-500 data-[state=active]:text-white rounded-lg transition-all"
          >
            Goals AI
          </TabsTrigger>
          <TabsTrigger
            value="insights"
            className="data-[state=active]:bg-green-500 data-[state=active]:text-white rounded-lg transition-all"
          >
            Insights AI
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="flex-grow">
          <Chatbox placeholder="Ask FinAI anything about your finances..." />
        </TabsContent>

        <TabsContent value="goals" className="flex-grow">
          <Chatbox
            placeholder="Discuss your financial goals..."
            initialMessages={[
              { id: "1", text: "Welcome to Goals AI! How can I help you plan your financial future?", sender: "ai" },
            ]}
          />
        </TabsContent>

        <TabsContent value="insights" className="flex-grow">
          <Chatbox
            placeholder="Get deeper insights into your spending..."
            initialMessages={[
              {
                id: "1",
                text: "Insights AI here. What would you like to analyze about your spending patterns?",
                sender: "ai",
              },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
