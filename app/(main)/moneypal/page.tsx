"use client"

import type React from "react"

import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { Chatbox } from "@/components/main/chatbox"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Bot, Target, BarChart3, AlertTriangle, Menu } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useSearchParams } from "next/navigation"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import { toast } from "sonner"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

interface PaginationState {
  hasMore: boolean
  isLoading: boolean
  offset: number
}

const chatTypes = [
  {
    id: "general",
    name: "MoneyPal",
    icon: <Bot className="h-5 w-5" />,
    description: "General financial guidance",
  },
  { id: "goals", name: "GoalsPal", icon: <Target className="h-5 w-5" />, description: "Financial goal planning" },
  { id: "insights", name: "InsightsPal", icon: <BarChart3 className="h-5 w-5" />, description: "Spending analysis" },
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
    {
      id: "initial-goals",
      text: "This is your GoalsPal! How can I help you plan your financial future?",
      sender: "ai",
    },
  ])
  const [insightsMessages, setInsightsMessages] = useState<ChatMessage[]>([
    {
      id: "initial-insights",
      text: "InsightsPal here. What would you like to analyze about your spending patterns?",
      sender: "ai",
    },
  ])
  const [isGeneralLoading, setIsGeneralLoading] = useState(false)
  const [isGoalsLoading, setIsGoalsLoading] = useState(false)
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isSetupComplete, setIsSetupComplete] = useState(false)

  const [generalPagination, setGeneralPagination] = useState<PaginationState>({
    hasMore: true,
    isLoading: false,
    offset: 0,
  })
  const [goalsPagination, setGoalsPagination] = useState<PaginationState>({
    hasMore: true,
    isLoading: false,
    offset: 0,
  })
  const [insightsPagination, setInsightsPagination] = useState<PaginationState>({
    hasMore: true,
    isLoading: false,
    offset: 0,
  })

  const supabase = useMemo(() => createClient(), [])
  const lastMessageRef = useRef<{ content: string; ts: number } | null>(null)
  const inFlightRef = useRef(false)
  const autoSendRanRef = useRef(false)
  const searchParams = useSearchParams()

  const BOTTOM_SAFE_PX = 104 // navbar height + FAB + buffer

  const newId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`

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
    pagination: PaginationState,
    setPagination: React.Dispatch<React.SetStateAction<PaginationState>>,
    isLoadMore = false,
  ) => {
    if (pagination.isLoading) return

    setPagination((prev) => ({ ...prev, isLoading: true }))

    const limit = isLoadMore ? 10 : 5 // Load 5 initially, 10 for load more
    const { data, error } = await supabase
      .from("user_message_pairs")
      .select("message_pair, created_at")
      .eq("user_id", currentUserId)
      .eq("agent", agent)
      .order("created_at", { ascending: false })
      .range(pagination.offset, pagination.offset + limit - 1)

    if (error) {
      console.error(`Error fetching ${agent} chat history:`, error)
      setPagination((prev) => ({ ...prev, isLoading: false }))
      return
    }

    const hasMore = data.length === limit
    const newMessages = formatChatHistory(data, initialMessage)

    if (isLoadMore) {
      // Prepend new messages (excluding initial message for load more)
      const messagesToAdd = newMessages.slice(1) // Remove initial message
      setMessages((prev) => [...messagesToAdd, ...prev])
    } else {
      // Initial load
      setMessages(newMessages)
    }

    setPagination((prev) => ({
      hasMore,
      isLoading: false,
      offset: prev.offset + data.length,
    }))
  }

  const fetchGeneralChatHistory = async (
    currentUserId: string,
    setMessages: (messages: ChatMessage[]) => void,
    initialMessage: ChatMessage,
    pagination: PaginationState,
    setPagination: React.Dispatch<React.SetStateAction<PaginationState>>,
    isLoadMore = false,
  ) => {
    if (pagination.isLoading) return

    setPagination((prev) => ({ ...prev, isLoading: true }))

    const limit = isLoadMore ? 10 : 5 // Load 5 initially, 10 for load more
    const { data, error } = await supabase
      .from("user_message_pairs")
      .select("message_pair, created_at")
      .eq("user_id", currentUserId)
      .order("created_at", { ascending: false })
      .range(pagination.offset, pagination.offset + limit - 1)

    if (error) {
      console.error("Error fetching general chat history:", error)
      setPagination((prev) => ({ ...prev, isLoading: false }))
      return
    }

    const hasMore = data.length === limit
    const newMessages = formatChatHistory(data, initialMessage)

    if (isLoadMore) {
      // Prepend new messages (excluding initial message for load more)
      const messagesToAdd = newMessages.slice(1) // Remove initial message
      setMessages((prev) => [...messagesToAdd, ...prev])
    } else {
      // Initial load
      setMessages(newMessages)
    }

    setPagination((prev) => ({
      hasMore,
      isLoading: false,
      offset: prev.offset + data.length,
    }))
  }

  const safeSend = useCallback(
    async (
      message: string,
      endpoint: string,
      setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>,
      setLoading: (v: boolean) => void,
    ) => {
      const now = Date.now()

      // Hard guard against bursts + accidental double calls
      if (inFlightRef.current) return
      if (
        lastMessageRef.current &&
        lastMessageRef.current.content === message &&
        now - lastMessageRef.current.ts < 1500
      ) {
        // same message within 1.5s → drop
        return
      }

      inFlightRef.current = true
      lastMessageRef.current = { content: message, ts: now }

      setLoading(true)
      const userMsg: ChatMessage = { id: newId(), text: message, sender: "user" }
      setMessages((prev) => [...prev, userMsg])

      try {
        const idempotencyKey = `finai:${endpoint}:${userId ?? "nouser"}:${message}`

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: userId, message, idempotency_key: idempotencyKey }),
        })
        if (!res.ok) throw new Error("API request failed")
        const data = await res.json()

        const aiMsg: ChatMessage = { id: newId(), text: data.reply, sender: "ai" }
        setMessages((prev) => [...prev, aiMsg])
      } catch (e) {
        console.error(e)
        setMessages((prev) => [
          ...prev,
          { id: newId(), text: "Sorry, I couldn't process that. Please try again.", sender: "ai" },
        ])
      } finally {
        setLoading(false)
        // release very shortly after to avoid same-tick double calls
        setTimeout(() => {
          inFlightRef.current = false
        }, 50)
      }
    },
    [userId],
  )

  const handleGeneralChatSubmit = useCallback(
    (message: string) => safeSend(message, "/api/finadvisor-chat", setGeneralMessages, setIsGeneralLoading),
    [safeSend],
  )
  const handleGoalsChatSubmit = useCallback(
    (message: string) => safeSend(message, "/api/goal-chat", setGoalsMessages, setIsGoalsLoading),
    [safeSend],
  )
  const handleInsightsChatSubmit = useCallback(
    (message: string) => safeSend(message, "/api/expenses-chat", setInsightsMessages, setIsInsightsLoading),
    [safeSend],
  )

  const loadMoreGeneralMessages = () => {
    if (!userId || !generalPagination.hasMore || generalPagination.isLoading) return
    fetchGeneralChatHistory(
      userId,
      setGeneralMessages,
      {
        id: "initial-general",
        text: "Hello! I'm your personal finance assistant. I can help you understand your spending patterns, create budgets, track expenses, and provide general financial guidance. Feel free to ask me anything about managing your money!",
        sender: "ai",
      },
      generalPagination,
      setGeneralPagination,
      true,
    )
  }

  const loadMoreGoalsMessages = () => {
    if (!userId || !goalsPagination.hasMore || goalsPagination.isLoading) return
    fetchChatHistory(
      userId,
      "GoalAdvisorAI",
      setGoalsMessages,
      {
        id: "initial-goals",
        text: "Welcome to Goals AI! How can I help you plan your financial future?",
        sender: "ai",
      },
      goalsPagination,
      setGoalsPagination,
      true,
    )
  }

  const loadMoreInsightsMessages = () => {
    if (!userId || !insightsPagination.hasMore || insightsPagination.isLoading) return
    fetchChatHistory(
      userId,
      "InsightsAgent",
      setInsightsMessages,
      {
        id: "initial-insights",
        text: "Insights AI here. What would you like to analyze about your spending patterns?",
        sender: "ai",
      },
      insightsPagination,
      setInsightsPagination,
      true,
    )
  }

  useEffect(() => {
    const setupPage = async () => {
      const { data, error } = await getCurrentUser()
      if (error || !data?.user) {
        toast.error("Please log in to continue")
        return
      }

      if (data.user) {
        setUserId(data.user.id)
        await Promise.all([
          fetchGeneralChatHistory(
            data.user.id,
            setGeneralMessages,
            {
              id: "initial-general",
              text: "Hello! I'm your personal finance assistant. I can help you understand your spending patterns, create budgets, track expenses, and provide general financial guidance. Feel free to ask me anything about managing your money!",
              sender: "ai",
            },
            generalPagination,
            setGeneralPagination,
          ),
          fetchChatHistory(
            data.user.id,
            "GoalAdvisorAI",
            setGoalsMessages,
            {
              id: "initial-goals",
              text: "Welcome to Goals AI! How can I help you plan your financial future?",
              sender: "ai",
            },
            goalsPagination,
            setGoalsPagination,
          ),
          fetchChatHistory(
            data.user.id,
            "InsightsAgent",
            setInsightsMessages,
            {
              id: "initial-insights",
              text: "Insights AI here. What would you like to analyze about your spending patterns?",
              sender: "ai",
            },
            insightsPagination,
            setInsightsPagination,
          ),
        ])
        setIsSetupComplete(true)
      }
    }
    setupPage()
  }, []) // ← empty deps

  useEffect(() => {
    if (!userId || !isSetupComplete) return

    const autoSendMessage = searchParams.get("autoSend")
    if (!autoSendMessage) return

    const token = searchParams.get("autoId") || autoSendMessage

    const key = `finai:auto:${userId}:general:${token}`

    if (sessionStorage.getItem(key)) {
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", window.location.pathname)
      }
      return
    }

    sessionStorage.setItem(key, "1")

    const t = setTimeout(() => {
      handleGeneralChatSubmit(autoSendMessage)
      window.history.replaceState({}, "", window.location.pathname)
    }, 500)

    return () => clearTimeout(t)
  }, [userId, isSetupComplete, handleGeneralChatSubmit])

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
        return "Ask MoneyPal anything about your finances..."
    }
  }

  const getCurrentLoadMore = () => {
    switch (activeChat) {
      case "goals":
        return loadMoreGoalsMessages
      case "insights":
        return loadMoreInsightsMessages
      default:
        return loadMoreGeneralMessages
    }
  }

  const getCurrentPagination = () => {
    switch (activeChat) {
      case "goals":
        return goalsPagination
      case "insights":
        return insightsPagination
      default:
        return generalPagination
    }
  }

  const activeAI = chatTypes.find((chat) => chat.id === activeChat)

  return (
    <div className="flex flex-col h-[100dvh]">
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
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold cred-heading">MoneyPal</h2>
                    <p className="text-xs text-muted-foreground">Your AI companion</p>
                  </div>
                </div>
              </div>

              {/* AI Models Section */}
              <div className="p-4 space-y-4">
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
              </div>

              {/* Disclaimer */}
              <div className="mt-auto p-4 border-t border-border/50">
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs text-yellow-700 dark:text-yellow-300">
                      <p className="font-medium mb-1">Important Disclaimer</p>
                      <p>
                        MoneyPal provides general financial education and guidance only. This is not personalized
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
      <div
        className="flex-grow min-h-0 p-2 sm:p-4"
        style={{
          // Reserve space for the bottom navbar + floating action button + iOS safe area
          paddingBottom: `calc(${BOTTOM_SAFE_PX}px + env(safe-area-inset-bottom))`,
        }}
      >
        <Chatbox
          messages={getCurrentMessages()}
          onSendMessage={getCurrentHandler()}
          isLoading={getCurrentLoading()}
          placeholder={getCurrentPlaceholder()}
          onLoadMore={getCurrentLoadMore()}
          hasMore={getCurrentPagination().hasMore}
          isLoadingMore={getCurrentPagination().isLoading}
        />
      </div>
    </div>
  )
}
