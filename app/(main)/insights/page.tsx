"use client"

import { useState, useEffect } from "react"
import { Chatbox } from "@/components/main/chatbox"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { BarChart3, AlertTriangle, Menu, TrendingUp, PieChart, DollarSign } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

// Format chat history from database
const formatChatHistory = (chatHistory: any[]): ChatMessage[] => {
  return chatHistory.flatMap((chat, index) => [
    {
      id: `user-${index}`,
      text: chat.user_message,
      sender: "user" as const,
    },
    {
      id: `ai-${index}`,
      text: chat.ai_response,
      sender: "ai" as const,
    },
  ])
}

// Fetch insights chat history
const fetchInsightsChatHistory = async (userId: string) => {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("insights_chat_history")
    .select("user_message, ai_response, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })

  if (error) {
    console.error("Error fetching insights chat history:", error)
    return []
  }

  return data || []
}

export default function InsightsPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    },
  ])
  const [isLoading, setIsLoading] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setUser(user)

      if (user) {
        // Fetch chat history
        const chatHistory = await fetchInsightsChatHistory(user.id)
        if (chatHistory.length > 0) {
          const formattedHistory = formatChatHistory(chatHistory)
          setMessages([
            {
              id: "1",
              text: "Insights AI here. What would you like to analyze about your spending patterns?",
              sender: "ai",
            },
            ...formattedHistory,
          ])
        }
      }
    }
    getUser()
  }, [supabase])

  const handleSendMessage = async (message: string) => {
    if (!user) return

    setIsLoading(true)

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: message,
      sender: "user",
    }
    setMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/insights-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          userId: user.id,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const data = await response.json()

      // Add AI response
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: data.response,
        sender: "ai",
      }
      setMessages((prev) => [...prev, aiMessage])
    } catch (error) {
      console.error("Error sending message:", error)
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

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="flex items-center justify-between p-2 sm:p-4 border-b border-border/50 bg-background/95 backdrop-blur-xl">
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <div className="flex flex-col h-full bg-background">
              {/* Sidebar Header */}
              <div className="p-4 border-b border-border/50">
                <div className="flex items-center space-x-3">
                  <div className="circular-icon w-10 h-10">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold cred-heading">Insights AI</h2>
                    <p className="text-xs text-muted-foreground">Spending analysis</p>
                  </div>
                </div>
              </div>

              {/* Features Section */}
              <div className="p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3">What I can analyze</h3>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg">
                      <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <div className="text-left">
                        <p className="font-medium text-sm">Spending Trends</p>
                        <p className="text-xs opacity-70">Monthly and category patterns</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg">
                      <PieChart className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <div className="text-left">
                        <p className="font-medium text-sm">Category Breakdown</p>
                        <p className="text-xs opacity-70">Where your money goes</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg">
                      <DollarSign className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      <div className="text-left">
                        <p className="font-medium text-sm">Budget Analysis</p>
                        <p className="text-xs opacity-70">Compare spending vs budget</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="mt-auto p-4 border-t border-border/50">
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs text-yellow-700 dark:text-yellow-300">
                      <p className="font-medium mb-1">Data Analysis</p>
                      <p>
                        Insights are based on your transaction data and spending patterns. Results may vary based on
                        data completeness and accuracy.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <div className="text-center">
          <h1 className="text-lg font-bold cred-heading">Insights AI</h1>
          <p className="text-xs text-muted-foreground">Spending analysis</p>
        </div>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Chat Area */}
      <div className="flex-grow min-h-0 p-2 sm:p-4">
        <Chatbox
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          placeholder="Get deeper insights into your spending..."
        />
      </div>
    </div>
  )
}
