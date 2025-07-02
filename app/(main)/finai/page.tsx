"use client"

import { useState, useEffect } from "react"
import { Chatbox } from "@/components/main/chatbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Bot, Target, BarChart3, Sparkles, AlertTriangle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

const quickActions = [
  { label: "Budget Analysis", icon: <BarChart3 className="h-4 w-4" />, color: "bg-blue-500/10 text-blue-600" },
  { label: "Goal Planning", icon: <Target className="h-4 w-4" />, color: "bg-purple-500/10 text-purple-600" },
  { label: "Expense Tips", icon: <Sparkles className="h-4 w-4" />, color: "bg-orange-500/10 text-orange-600" },
]

export default function FinAIPage() {
  const [generalMessages, setGeneralMessages] = useState<ChatMessage[]>([
    {
      id: "initial",
      text: "Hello! I'm your personal finance assistant. I can help you understand your spending patterns, create budgets, track expenses, and provide general financial guidance. Feel free to ask me anything about managing your money!",
      sender: "ai",
    },
  ])
  const [goalsMessages, setGoalsMessages] = useState<ChatMessage[]>([
    { id: "1", text: "Welcome to Goals AI! How can I help you plan your financial future?", sender: "ai" },
  ])
  const [insightsMessages, setInsightsMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    },
  ])
  const [isGeneralLoading, setIsGeneralLoading] = useState(false)
  const [isGoalsLoading, setIsGoalsLoading] = useState(false)
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const setupPage = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
      }
    }
    setupPage()
  }, [supabase])

  const handleGeneralChatSubmit = async (message: string) => {
    if (!userId || isGeneralLoading) return

    setIsGeneralLoading(true)
    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setGeneralMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/fincoach-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setGeneralMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in fincoach chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        sender: "ai",
      }
      setGeneralMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsGeneralLoading(false)
    }
  }

  const handleGoalsChatSubmit = async (message: string) => {
    if (!userId || isGoalsLoading) return

    setIsGoalsLoading(true)
    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setGoalsMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/goal-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setGoalsMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in goals chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        sender: "ai",
      }
      setGoalsMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsGoalsLoading(false)
    }
  }

  const handleInsightsChatSubmit = async (message: string) => {
    if (!userId || isInsightsLoading) return

    setIsInsightsLoading(true)
    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setInsightsMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/fincoach-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setInsightsMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in insights chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        sender: "ai",
      }
      setInsightsMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsInsightsLoading(false)
    }
  }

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

        <TabsContent value="general" className="flex-grow flex flex-col">
          <div className="flex-grow">
            <Chatbox
              messages={generalMessages}
              onSendMessage={handleGeneralChatSubmit}
              isLoading={isGeneralLoading}
              placeholder="Ask FinAI anything about your finances..."
            />
          </div>
          {/* Disclaimer */}
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-lg">
            <div className="flex items-start space-x-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-yellow-700 dark:text-yellow-300">
                <p className="font-medium mb-1">Important Disclaimer</p>
                <p>
                  FinAI provides general financial education and guidance only. This is not personalized investment
                  advice, tax advice, or professional financial planning. Always consult with qualified financial
                  advisors for investment decisions and major financial planning.
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="goals" className="flex-grow">
          <Chatbox
            messages={goalsMessages}
            onSendMessage={handleGoalsChatSubmit}
            isLoading={isGoalsLoading}
            placeholder="Discuss your financial goals..."
          />
        </TabsContent>

        <TabsContent value="insights" className="flex-grow">
          <Chatbox
            messages={insightsMessages}
            onSendMessage={handleInsightsChatSubmit}
            isLoading={isInsightsLoading}
            placeholder="Get deeper insights into your spending..."
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
