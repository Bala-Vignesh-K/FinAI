"use client"

import type React from "react"
import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { createPortal } from "react-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, PiggyBank, AlertCircle, Bot, ArrowLeft, RotateCcw } from "lucide-react"
import { Chatbox } from "@/components/main/chatbox"
import { createClient } from "@/lib/supabase/client"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"
import { SwipeableGoalCard } from "@/components/main/swipeable-goal-card"
import { EditGoalDialog, type Goal as GoalType } from "@/components/main/edit-goal-dialog"
import { toast } from "sonner"
import { ViewGoalDialog } from "@/components/main/view-goal-dialog"
import { useSearchParams, useRouter } from "next/navigation"
import { GoalCelebration } from "@/components/main/goal-celebration"

interface Goal extends GoalType {
  icon: React.ReactNode
  card_type: string
  progress: number
}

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

const initialMessage: ChatMessage = {
  id: "initial",
  text: "Hello! I'm your Goals AI. Tell me about a new financial goal you'd like to set up, or ask about your existing ones. For example: 'I want to save ₹50,000 for a vacation in 6 months' or 'Help me plan an emergency fund'.",
  sender: "ai",
}

const checkAndResetMonthlyGoals = async (supabase: any, currentUserId: string) => {
  try {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentYear = now.getFullYear()

    // Get all recurring monthly goals
    const { data: recurringGoals, error } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", currentUserId)
      .eq("recurring", true)
      .eq("recurrence_interval", "monthly")

    if (error) {
      console.error("Error fetching recurring goals:", error)
      return
    }

    if (!recurringGoals || recurringGoals.length === 0) return

    // Check each goal to see if it needs to be reset
    for (const goal of recurringGoals) {
      const goalDate = new Date(goal.updated_at || goal.created_at)
      const goalMonth = goalDate.getMonth()
      const goalYear = goalDate.getFullYear()

      // If the goal was last updated in a previous month, reset it
      if (goalYear < currentYear || (goalYear === currentYear && goalMonth < currentMonth)) {
        await supabase
          .from("goals")
          .update({
            current_amount: 0,
            progress: 0,
            updated_at: now.toISOString(),
          })
          .eq("id", goal.id)
      }
    }
  } catch (error) {
    console.error("Error in checkAndResetMonthlyGoals:", error)
  }
}

const useMounted = () => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}

const GoalsPalFloating = ({ isChatOpen, onOpenChat }: { isChatOpen: boolean; onOpenChat: () => void }) => {
  const mounted = useMounted()

  if (!mounted || isChatOpen) return null

  return createPortal(
    <div
      className="fixed bottom-24 right-4 z-[80] flex items-center space-x-2"
      style={{
        bottom: `max(8rem, calc(8rem + env(safe-area-inset-bottom)))`,
        right: `max(1rem, calc(1rem + env(safe-area-inset-right)))`,
      }}
    >
      <span className="text-sm font-medium bg-background/80 backdrop-blur-sm px-3 py-2 rounded-full shadow-lg">
        GoalsPal
      </span>
      <Button
        size="icon"
        className="rounded-full h-14 w-14 shadow-lg bg-green-500 hover:bg-green-600"
        onClick={onOpenChat}
      >
        <Bot className="h-7 w-7 text-white" />
        <span className="sr-only">Open Goals AI</span>
      </Button>
    </div>,
    document.body,
  )
}

export default function GoalsPage() {
  const supabase = useMemo(() => createClient(), [])

  const [goals, setGoals] = useState<Goal[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [connectionError, setConnectionError] = useState(false)
  const [editingGoal, setEditingGoal] = useState<GoalType | null>(null)
  const [viewingGoal, setViewingGoal] = useState<GoalType | null>(null)
  const [swipeResetFunctions, setSwipeResetFunctions] = useState<{ [key: string]: () => void }>({})
  const [celebratingGoal, setCelebratingGoal] = useState<string | null>(null)
  const [completedGoals, setCompletedGoals] = useState<Set<string>>(new Set())
  const [pagination, setPagination] = useState<PaginationState>({
    hasMore: true,
    isLoading: false,
    offset: 0,
  })

  const searchParams = useSearchParams()
  const router = useRouter()

  const lastMessageRef = useRef<string>("")
  const inFlightRef = useRef<boolean>(false)

  const newId = () => {
    try {
      return crypto.randomUUID()
    } catch {
      return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    }
  }

  const safeSend = async (message: string, endpoint = "goal-chat") => {
    if (!userId || !message.trim()) return

    // Prevent identical messages within 3 seconds
    const messageKey = `goals:${endpoint}:${userId}:${message}`
    const lastSent = sessionStorage.getItem(messageKey)
    const now = Date.now()
    if (lastSent && now - Number.parseInt(lastSent) < 3000) {
      console.log("[v0] Blocked duplicate message within 3s")
      return
    }

    // Prevent concurrent sends
    if (inFlightRef.current) {
      console.log("[v0] Blocked concurrent send")
      return
    }

    // Check for identical consecutive messages
    if (lastMessageRef.current === message) {
      console.log("[v0] Blocked identical consecutive message")
      return
    }

    inFlightRef.current = true
    lastMessageRef.current = message
    sessionStorage.setItem(messageKey, now.toString())

    setIsChatLoading(true)
    setConnectionError(false)

    // Add user message to UI
    const userMsg: ChatMessage = { id: newId(), text: message, sender: "user" }
    setMessages((prev) => [...prev, userMsg])

    try {
      const idempotencyKey = `goals:${endpoint}:${userId}:${message}`

      const response = await fetch(`/api/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          user_id: userId,
          message: message,
          idempotency_key: idempotencyKey,
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`)
      }

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      const aiMsg: ChatMessage = {
        id: newId(),
        text:
          data.reply ||
          "I received your message but couldn't generate a proper response. Could you try rephrasing your goal?",
        sender: "ai",
      }
      setMessages((prev) => [...prev, aiMsg])

      await fetchGoals(userId)
    } catch (error) {
      console.error("Error in goal chat:", error)
      setConnectionError(true)

      const errorMessage: ChatMessage = {
        id: newId(),
        text: "Sorry, I'm having trouble processing your request right now. Please try again in a moment.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsChatLoading(false)
      inFlightRef.current = false
    }
  }

  const handleChatSubmit = (message: string) => safeSend(message, "goal-chat")

  const fetchGoals = useCallback(
    async (currentUserId: string) => {
      try {
        await checkAndResetMonthlyGoals(supabase, currentUserId)

        const { data, error } = await supabase
          .from("goals")
          .select("*")
          .eq("user_id", currentUserId)
          .order("created_at", { ascending: false })

        if (error) {
          console.error("Error fetching goals:", error)
          toast.error("Failed to fetch goals.")
          return
        }

        const mappedGoals: Goal[] = data.map((goal, index) => {
          const { icon, card_type } = getGoalIconAndColor(goal.name, index)
          const progress = goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0

          if (progress >= 100 && !completedGoals.has(goal.id)) {
            setCompletedGoals((prev) => new Set([...prev, goal.id]))
            setCelebratingGoal(goal.name)
          }

          return {
            ...goal,
            progress,
            icon,
            card_type,
          }
        })

        const sortedGoals = mappedGoals.sort((a, b) => {
          const aCompleted = a.progress >= 100
          const bCompleted = b.progress >= 100

          if (aCompleted && !bCompleted) return 1
          if (!aCompleted && bCompleted) return -1

          // If both have same completion status, sort by created_at (newest first)
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        })

        setGoals(sortedGoals)
      } catch (error) {
        console.error("Error in fetchGoals:", error)
        toast.error("An unexpected error occurred while fetching goals.")
      }
    },
    [supabase, completedGoals],
  )

  const handleDeleteGoal = async (goalId: string) => {
    const { error } = await supabase.from("goals").delete().eq("id", goalId)
    if (error) {
      console.error("Error deleting goal:", error)
      toast.error("Failed to delete goal.")
    } else {
      toast.success("Goal deleted successfully!")
      if (userId) {
        await fetchGoals(userId)
      }
    }
  }

  const handleUpdateGoal = async (updatedGoal: Partial<GoalType> & { id: string }) => {
    const { error } = await supabase.from("goals").update(updatedGoal).eq("id", updatedGoal.id)

    if (error) {
      console.error("Error updating goal:", error)
      toast.error("Failed to update goal.")
    } else {
      toast.success("Goal updated successfully!")
      if (userId) {
        await fetchGoals(userId)
      }
    }
  }

  const fetchChatHistory = async (currentUserId: string, isLoadMore = false) => {
    if (pagination.isLoading) return

    setPagination((prev) => ({ ...prev, isLoading: true }))

    try {
      const limit = isLoadMore ? 10 : 5 // Load 5 initially, 10 for load more
      const { data, error } = await supabase
        .from("user_message_pairs")
        .select("message_pair, created_at")
        .eq("user_id", currentUserId)
        .in("agent", ["GoalAdvisorAI", "Goal Tracker"])
        .order("created_at", { ascending: false })
        .range(pagination.offset, pagination.offset + limit - 1)

      if (error) {
        console.error("Error fetching chat history:", error)
        setPagination((prev) => ({ ...prev, isLoading: false }))
        return
      }

      const hasMore = data.length === limit

      if (data && data.length > 0) {
        const newChatHistory: ChatMessage[] = []

        // Reverse to get chronological order (oldest first)
        data.reverse().forEach((record) => {
          if (record.message_pair && typeof record.message_pair === "object") {
            const messagePair = record.message_pair as { user?: string; assistant?: string }

            if (messagePair.user) {
              newChatHistory.push({
                id: `user-${record.created_at}`,
                text: messagePair.user,
                sender: "user",
              })
            }

            if (messagePair.assistant) {
              newChatHistory.push({
                id: `ai-${record.created_at}`,
                text: messagePair.assistant,
                sender: "ai",
              })
            }
          }
        })

        if (isLoadMore) {
          // Prepend new messages for load more
          setMessages((prev) => [...newChatHistory, ...prev])
        } else {
          // Initial load - start with greeting then add history
          setMessages([initialMessage, ...newChatHistory])
        }
      } else if (!isLoadMore) {
        // No history, just show initial message
        setMessages([initialMessage])
      }

      setPagination((prev) => ({
        hasMore,
        isLoading: false,
        offset: prev.offset + data.length,
      }))
    } catch (error) {
      console.error("Error in fetchChatHistory:", error)
      setPagination((prev) => ({ ...prev, isLoading: false }))
    }
  }

  const loadMoreMessages = () => {
    if (!userId || !pagination.hasMore || pagination.isLoading) return
    fetchChatHistory(userId, true)
  }

  useEffect(() => {
    const setupPage = async () => {
      try {
        const { data, error } = await getCurrentUser()
        if (error || !data?.user) {
          toast.error("Please log in to continue")
          return
        }

        if (data?.user) {
          setUserId(data.user.id)
          fetch("/api/log-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ user_id: data.user.id, page_visited: "goals" }),
          }).catch((err) => console.error("Failed to log visit:", err))
          await fetchGoals(data.user.id)
          await fetchChatHistory(data.user.id)
        }
      } catch (error) {
        console.error("Error in setupPage:", error)
        toast.error("Please log in to continue")
      }
    }
    setupPage()
  }, [supabase, fetchGoals])

  const totalCurrent = goals.reduce((sum, goal) => sum + goal.current_amount, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target_amount, 0)
  const totalProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0

  const handleGoalClick = (goal: GoalType) => {
    setViewingGoal(goal)
  }

  const handleViewDialogClose = () => {
    setViewingGoal(null)
    if (viewingGoal && swipeResetFunctions[viewingGoal.id]) {
      swipeResetFunctions[viewingGoal.id]()
    }
  }

  const handleEditDialogClose = () => {
    setEditingGoal(null)
    if (editingGoal && swipeResetFunctions[editingGoal.id]) {
      swipeResetFunctions[editingGoal.id]()
    }
  }

  const registerSwipeReset = (goalId: string, resetFn: () => void) => {
    setSwipeResetFunctions((prev) => ({ ...prev, [goalId]: resetFn }))
  }

  return (
    <>
      {celebratingGoal && <GoalCelebration goalName={celebratingGoal} onComplete={() => setCelebratingGoal(null)} />}

      {/* Fixed header (viewport) */}
      <div className="fixed inset-x-0 top-0 z-40 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-2 sm:px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold cred-heading">Financial Goals</h1>
              <p className="text-sm text-muted-foreground">Track your progress towards financial freedom</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main container */}
      <div className="container mx-auto p-2 sm:p-4 pt-20 sm:pt-24 flex flex-col min-h-[calc(100vh-5rem)] relative pb-24">
        <div className="flex-grow overflow-y-auto mb-4">
          {/* Connection Error Alert */}
          {connectionError && (
            <Alert className="mb-4 border-yellow-200 bg-yellow-50 dark:bg-yellow-900/30">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-700 dark:text-yellow-300">
                Goal tracking service is temporarily unavailable. You can still chat about your goals, and I'll provide
                general advice!
              </AlertDescription>
            </Alert>
          )}

          {/* Goals Overview */}
          <div className="mb-4">
            <Card className="cred-card">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Progress</p>
                    <p className="text-2xl font-bold amount-display">₹{totalCurrent.toLocaleString("en-IN")}</p>
                    <p className="text-xs text-muted-foreground">of ₹{totalTarget.toLocaleString("en-IN")} target</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                    <Badge className="cred-pill bg-green-500/10 text-green-600 border-green-500/20">
                      {totalProgress.toFixed(0)}% Complete
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Goals List */}
          <div className="space-y-3">
            {goals.length > 0 ? (
              goals.map((goal) => (
                <SwipeableGoalCard
                  key={goal.id}
                  onEdit={() => setEditingGoal(goal)}
                  onDelete={() => handleDeleteGoal(goal.id)}
                  registerReset={() => {}}
                >
                  <div
                    className={`financial-card ${goal.card_type} cursor-pointer`}
                    onClick={() => handleGoalClick(goal)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="p-3 bg-[#bbbda0] dark:bg-[#e7e8da] rounded-xl text-[#2d4900] [&_svg]:text-[#2d4900] [&_svg]:fill-[#2d4900]">
                          {goal.icon}
                        </div>
                        <div>
                          <h3 className="text-[#2d4900] dark:text-[#2d4900] font-bold">{goal.name}</h3>
                          <p className="text-[#2d4900]/70 dark:text-[#2d4900]/70 text-sm font-semibold">
                            ₹{goal.current_amount.toLocaleString("en-IN")} of ₹
                            {goal.target_amount.toLocaleString("en-IN")}
                          </p>
                          <div className="flex items-center space-x-1 mt-1">
                            {goal.recurring && goal.recurrence_interval === "monthly" ? (
                              <>
                                <RotateCcw className="h-3 w-3 text-[#2d4900]/60 dark:text-[#2d4900]/60" />
                                <span className="text-xs text-[#2d4900]/60 dark:text-[#2d4900]/60 font-medium">
                                  Monthly recurring
                                </span>
                              </>
                            ) : (
                              <span className="text-xs text-[#2d4900]/60 dark:text-[#2d4900]/60 font-medium">
                                One-time goal
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge className="bg-white/20 dark:bg-[#2d4900]/20 text-[#2d4900] dark:text-[#2d4900] border-0 font-semibold">
                        {goal.progress.toFixed(0)}%
                      </Badge>
                    </div>

                    <div className="mb-3">
                      <div className="bg-[#bbbda0] dark:bg-[#bbbda0] rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-[#2d4900] dark:bg-[#2d4900] h-full transition-all duration-500 ease-out rounded-full"
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <p className="text-[#2d4900]/70 dark:text-[#2d4900]/70 text-xs font-medium">
                        ₹{(goal.target_amount - goal.current_amount).toLocaleString("en-IN")} remaining
                      </p>
                      <div className="flex items-center space-x-1 text-[#2d4900]/70 dark:text-[#2d4900]/70">
                        <ArrowLeft className="h-3 w-3" />
                        <span className="text-xs swipe-text-sweep">swipe to edit</span>
                      </div>
                    </div>
                  </div>
                </SwipeableGoalCard>
              ))
            ) : (
              <Card className="cred-card">
                <CardContent className="p-6 text-center">
                  <div className="flex justify-center mb-4">
                    <div className="p-3 bg-muted/20 rounded-full">
                      <PiggyBank className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Goals Yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Start by telling the AI about a financial goal you'd like to achieve!
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Try: "I want to save ₹1,00,000 for an emergency fund" or "Help me save for a vacation"
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Floating button and chat overlay */}
      {/* <GoalsPalFloating isChatOpen={isChatOpen} onOpenChat={() => setIsChatOpen(true)} /> */}

      {/* Chat overlay */}
      {isChatOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] animate-in fade-in-0 slide-in-from-bottom-10 duration-300 px-2">
            <div className="h-full pt-16 pb-28 overflow-hidden">
              <Chatbox
                messages={messages}
                onSendMessage={handleChatSubmit}
                isLoading={isChatLoading}
                placeholder="e.g., 'I want to save ₹50,000 for a new phone in 6 months'"
                onLoadMore={loadMoreMessages}
                hasMore={pagination.hasMore}
                isLoadingMore={pagination.isLoading}
                onClose={() => setIsChatOpen(false)}
              />
            </div>
          </div>,
          document.body,
        )}

      {/* Dialogs */}
      <ViewGoalDialog isOpen={!!viewingGoal} onClose={handleViewDialogClose} goal={viewingGoal} />
      <EditGoalDialog
        isOpen={!!editingGoal}
        onClose={handleEditDialogClose}
        goal={editingGoal}
        onSave={handleUpdateGoal}
      />
    </>
  )
}
