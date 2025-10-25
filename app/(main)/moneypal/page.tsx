"use client"

import type React from "react"

import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { Chatbox } from "@/components/main/chatbox"
import { Bot, Info, AlertTriangle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useSearchParams } from "next/navigation"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import { toast } from "sonner"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"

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
        fetch("/api/log-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: data.user.id, page_visited: "moneypal" }),
        }).catch((err) => console.error("Failed to log visit:", err))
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
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-2 sm:p-4 bg-background/95 backdrop-blur-xl flex-shrink-0">
        <div className="w-10" /> {/* Spacer for centering */}
        <div className="text-center">
          <h1 className="text-lg font-bold cred-heading">{activeAI?.name}</h1>
          <p className="text-xs text-muted-foreground">{activeAI?.description}</p>
        </div>
        <div className="w-10 flex justify-end">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                <Info className="h-3 w-3 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-3 text-xs" align="end">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-3 w-3 text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-xs mb-1">Important Disclaimer</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    MoneyPal provides general financial education and guidance only. This is not personalized investment
                    advice, tax advice, or professional financial planning.
                  </p>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Chat Area */}
      <div className="p-2 sm:p-4 overflow-hidden" style={{ height: "calc(100dvh - 80px - 120px)" }}>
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
