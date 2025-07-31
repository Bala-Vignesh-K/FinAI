"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Chatbox } from "@/components/main/chatbox"
import { Bot, Lightbulb, TrendingUp, Target } from "lucide-react"
import { track } from "@vercel/analytics"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

export default function FinAIPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    track("FinAI Page Viewed")

    // Add welcome message
    const welcomeMessage: ChatMessage = {
      id: "welcome",
      text: "Hello! I'm your AI financial advisor. I can help you with budgeting, investment advice, financial planning, and answer any money-related questions you have. What would you like to know?",
      sender: "ai",
    }
    setMessages([welcomeMessage])
  }, [])

  const handleSendMessage = async (message: string) => {
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: message,
      sender: "user",
    }

    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    try {
      const response = await fetch("/api/finadvisor-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const data = await response.json()

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: data.message || "I'm sorry, I couldn't process your request.",
        sender: "ai",
      }

      setMessages((prev) => [...prev, aiMessage])
    } catch (error) {
      console.error("Error:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I encountered an error. Please try again.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const quickActions = [
    {
      title: "Budget Planning",
      description: "Get help creating a personalized budget",
      icon: Target,
      prompt: "Help me create a monthly budget plan",
    },
    {
      title: "Investment Advice",
      description: "Learn about investment strategies",
      icon: TrendingUp,
      prompt: "What are some good investment options for beginners?",
    },
    {
      title: "Financial Tips",
      description: "Get personalized money-saving tips",
      icon: Lightbulb,
      prompt: "Give me some tips to save money on daily expenses",
    },
  ]

  const handleQuickAction = (prompt: string) => {
    handleSendMessage(prompt)
  }

  return (
    <div className="flex h-screen">
      <div className="flex-1 container mx-auto p-4 pb-20 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Bot className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">MoneyPal AI</h1>
                <p className="text-muted-foreground">Your personal AI financial advisor</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>Get started with these common questions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action, index) => {
                const Icon = action.icon
                return (
                  <div
                    key={index}
                    className="p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleQuickAction(action.prompt)}
                  >
                    <div className="flex items-start space-x-3">
                      <Icon className="h-5 w-5 text-primary mt-0.5" />
                      <div>
                        <h4 className="font-medium text-sm">{action.title}</h4>
                        <p className="text-xs text-muted-foreground">{action.description}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Features */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">What I Can Help With</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• Budget planning and optimization</li>
                <li>• Investment strategies and advice</li>
                <li>• Debt management solutions</li>
                <li>• Savings goal planning</li>
                <li>• Financial education and tips</li>
                <li>• Expense analysis and insights</li>
                <li>• Retirement planning guidance</li>
                <li>• Tax optimization strategies</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="w-96 border-l bg-background chatbox-container">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Chat with MoneyPal</h2>
          <p className="text-sm text-muted-foreground">Ask me anything about your finances</p>
        </div>
        <div className="h-[calc(100vh-120px)]">
          <Chatbox
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            placeholder="Ask me about your finances..."
          />
        </div>
      </div>
    </div>
  )
}
