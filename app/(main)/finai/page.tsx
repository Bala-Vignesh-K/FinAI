"use client"

import { useState, useEffect } from "react"
import { Chatbox } from "@/components/main/chatbox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Bot, Target, BarChart3, Sparkles, AlertTriangle, Menu } from "lucide-react"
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

const chatTypes = [
  {
    id: "general",
    name: "General FinAI",
    icon: <Bot className="h-5 w-5" />,
    description: "General financial guidance",
  },
  { id: "goals", name: "Goals AI", icon: <Target className="h-5 w-5" />, description: "Financial goal planning" },
  { id: "insights", name: "Insights AI", icon: <BarChart3 className="h-5 w-5" />, description: "Spending analysis" },
]

export default function FinAIPage() {
  const [activeChat, setActiveChat] = useState("general")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [generalMessages, setGeneralMessages] = useState<ChatMessage[]>([
    {
      id: "initial-general",
      text: "Hello! I'm your personal finance assistant. I can help you understand your spending patterns, create budgets, track expenses, and provide general financial guidance. Feel free to ask me anything about managing your money!",
      sender: "ai",
    },
  ])
  const [goalsMessages, setGoalsMessages] = useState<ChatMessage[]>([
    { id: "initial-goals", text: "Welcome to Goals AI! How can I help you plan your financial future?", sender: "ai" },
  ])
  const [insightsMessages, setInsightsMessages] = useState<ChatMessage[]>([
    {
      id: "initial-insights",
      text: "Insights AI here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    },
  ])
  const [isGeneralLoading, setIsGeneralLoading] = useState(false)
  const [isGoalsLoading, setIsGoalsLoading] = useState(false)
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClient()

  const formatChatHistory = (data: any[] | null, initialMessage: ChatMessage): ChatMessage[] => {
    const chatHistory: ChatMessage[] = [initialMessage]
    if (data && data.length > 0) {
      data.reverse().forEach((record) => {
        if (record.message_pair && typeof record.message_pair === "object") {
          const messagePair = record.message_pair as { user?: string; assistant?: string }
          if (messagePair.user) {
            chatHistory.push({ id: `user-${record.created_at}`, text: messagePair.user, sender: "user" })
          }
          if (messagePair.assistant) {
            chatHistory.push({ id: `ai-${record.created_at}`, text: messagePair.assistant, sender: "ai" })
          }
        }
      })
    }
    return chatHistory
  }

  const fetchChatHistory = async (
    currentUserId: string,
    agent: string,
    setMessages: (messages: ChatMessage[]) => void,
    initialMessage: ChatMessage,
  ) => {
    const { data, error } = await supabase
      .from("user_message_pairs")
      .select("message_pair, created_at")
      .eq("user_id", currentUserId)
      .eq("agent", agent)
      .order("created_at", { ascending: false })
      .limit(5)

    if (error) {
      console.error(`Error fetching ${agent} chat history:`, error)
      return
    }
    setMessages(formatChatHistory(data, initialMessage))
  }

  useEffect(() => {
    const setupPage = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        fetchChatHistory(user.id, "FinAdvisorAgent", setGeneralMessages, {
          id: "initial-general",
          text: "Hello! I'm your personal finance assistant. I can help you understand your spending patterns, create budgets, track expenses, and provide general financial guidance. Feel free to ask me anything about managing your money!",
          sender: "ai",
        })
        fetchChatHistory(user.id, "GoalAdvisorAI", setGoalsMessages, {
          id: "initial-goals",
          text: "Welcome to Goals AI! How can I help you plan your financial future?",
          sender: "ai",
        })
        fetchChatHistory(user.id, "InsightsAgent", setInsightsMessages, {
          id: "initial-insights",
          text: "Insights AI here. What would you like to analyze about your spending patterns?",
          sender: "ai",
        })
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
      const response = await fetch("/api/finadvisor-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setGeneralMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in finadvisor chat:", error)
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
      const response = await fetch("/api/insights-chat", {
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

  const getCurrentMessages = () => {
    switch (activeChat) {
      case "goals":
        return goalsMessages
      case "insights":
        return insightsMessages
      default:
        return generalMessages
    }
  }

  const getCurrentHandler = () => {
    switch (activeChat) {
      case "goals":
        return handleGoalsChatSubmit
      case "insights":
        return handleInsightsChatSubmit
      default:
        return handleGeneralChatSubmit
    }
  }

  const getCurrentLoading = () => {
    switch (activeChat) {
      case "goals":
        return isGoalsLoading
      case "insights":
        return isInsightsLoading
      default:
        return isGeneralLoading
    }
  }

  const getCurrentPlaceholder = () => {
    switch (activeChat) {
      case "goals":
        return "Discuss your financial goals..."
      case "insights":
        return "Get deeper insights into your spending..."
      default:
        return "Ask FinAI anything about your finances..."
    }
  }

  const activeAI = chatTypes.find((chat) => chat.id === activeChat)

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
              <div className="p-2 sm:p-4 border-b border-border/50">
                <div className="flex items-center space-x-3">
                  <div className="circular-icon w-10 h-10">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold cred-heading">FinAI Assistant</h2>
                    <p className="text-xs text-muted-foreground">Your AI companion</p>
                  </div>
                </div>
              </div>

              {/* AI Models Section */}
              <div className="p-2 sm:p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3">AI Assistants</h3>
                  <div className="space-y-2">
                    {chatTypes.map((chat) => (
                      <Button
                        key={chat.id}
                        variant={activeChat === chat.id ? "default" : "ghost"}
                        className={`w-full justify-start h-auto p-3 ${
                          activeChat === chat.id ? "bg-green-500 hover:bg-green-600 text-white" : "hover:bg-muted/50"
                        }`}
                        onClick={() => {
                          setActiveChat(chat.id)
                          setSidebarOpen(false)
                        }}
                      >
                        <div className="flex items-center space-x-3">
                          {chat.icon}
                          <div className="text-left">
                            <p className="font-medium text-sm">{chat.name}</p>
                            <p className="text-xs opacity-70">{chat.description}</p>
                          </div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-3">Quick Actions</h3>
                  <div className="space-y-2">
                    {quickActions.map((action, index) => (
                      <Badge
                        key={index}
                        className={`w-full justify-start cred-pill ${action.color} border-0 cursor-pointer hover:scale-105 transition-transform p-3 h-auto`}
                      >
                        {action.icon}
                        <span className="ml-2">{action.label}</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="mt-auto p-2 sm:p-4 border-t border-border/50">
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs text-yellow-700 dark:text-yellow-300">
                      <p className="font-medium mb-1">Important Disclaimer</p>
                      <p>
                        FinAI provides general financial education and guidance only. This is not personalized
                        investment advice, tax advice, or professional financial planning. Always consult with qualified
                        financial advisors for investment decisions and major financial planning.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <div className="text-center">
          <h1 className="text-lg font-bold cred-heading">{activeAI?.name}</h1>
          <p className="text-xs text-muted-foreground">{activeAI?.description}</p>
        </div>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Chat Area */}
      <div className="flex-grow min-h-0 p-2 sm:p-4">
        <Chatbox
          messages={getCurrentMessages()}
          onSendMessage={getCurrentHandler()}
          isLoading={getCurrentLoading()}
          placeholder={getCurrentPlaceholder()}
        />
      </div>
    </div>
  )
}
