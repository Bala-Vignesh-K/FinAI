"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, PiggyBank, ChevronDown, AlertCircle, Bot } from "lucide-react"
import { Chatbox } from "@/components/main/chatbox"
import { createClient } from "@/lib/supabase/client"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { getGoalIconAndColor } from "@/utils/goal-icon-mapper"
import { SwipeableGoalCard } from "@/components/main/swipeable-goal-card"
import { EditGoalDialog } from "@/components/main/edit-goal-dialog"
import { useToast } from "@/hooks/use-toast"

interface Goal {
  id: string
  name: string
  description?: string | null
  current_amount: number
  target_amount: number
  start_date?: string | null
  due_date?: string | null
  milestones?: any
  last_celebrated_milestones?: any
  icon: React.ReactNode
  card_type: string
  progress: number
}

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

const initialMessage: ChatMessage = {
  id: "initial",
  text: "Hello! I'm your Goals AI. Tell me about a new financial goal you'd like to set up, or ask about your existing ones. For example: 'I want to save ₹50,000 for a vacation in 6 months' or 'Help me plan an emergency fund'.",
  sender: "ai",
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [connectionError, setConnectionError] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null)
  const { toast } = useToast()
  const supabase = createClient()

  const fetchGoals = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false })

      if (error) {
        console.error("Error fetching goals:", error)
        return
      }

      const mappedGoals: Goal[] = data.map((goal, index) => {
        const { icon, card_type } = getGoalIconAndColor(goal.name, index)
        return {
          id: goal.id,
          name: goal.name,
          description: goal.description,
          current_amount: goal.current_amount,
          target_amount: goal.target_amount,
          start_date: goal.start_date,
          due_date: goal.due_date,
          milestones: goal.milestones,
          last_celebrated_milestones: goal.last_celebrated_milestones,
          progress: goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0,
          icon,
          card_type,
        }
      })
      setGoals(mappedGoals)
    } catch (error) {
      console.error("Error in fetchGoals:", error)
    }
  }

  const fetchChatHistory = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_message_pairs")
        .select("message_pair, created_at")
        .eq("user_id", currentUserId)
        .in("agent", ["GoalAdvisorAI", "Goal Tracker"]) // Check both possible agent names
        .order("created_at", { ascending: false })
        .limit(10)

      if (error) {
        console.error("Error fetching chat history:", error)
        return
      }

      if (data && data.length > 0) {
        const chatHistory: ChatMessage[] = [initialMessage] // Start with the initial greeting

        // Reverse to get chronological order (oldest first)
        data.reverse().forEach((record) => {
          if (record.message_pair && typeof record.message_pair === "object") {
            const messagePair = record.message_pair as { user?: string; assistant?: string }

            if (messagePair.user) {
              chatHistory.push({
                id: `user-${record.created_at}`,
                text: messagePair.user,
                sender: "user",
              })
            }

            if (messagePair.assistant) {
              chatHistory.push({
                id: `ai-${record.created_at}`,
                text: messagePair.assistant,
                sender: "ai",
              })
            }
          }
        })

        setMessages(chatHistory)
      }
    } catch (error) {
      console.error("Error in fetchChatHistory:", error)
    }
  }

  useEffect(() => {
    const setupPage = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          setUserId(user.id)
          await fetchGoals(user.id)
          await fetchChatHistory(user.id)
        }
      } catch (error) {
        console.error("Error in setupPage:", error)
      }
    }
    setupPage()
  }, [supabase])

  const handleChatSubmit = async (message: string) => {
    if (!userId || isChatLoading) return

    setIsChatLoading(true)
    setConnectionError(false)

    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setMessages((prev) => [...prev, userMessage])

    try {
      console.log("Sending request to /api/goal-chat with:", { user_id: userId, message })

      const response = await fetch("/api/goal-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      console.log("Response status:", response.status)
      console.log("Response ok:", response.ok)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("API response error:", errorText)
        throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`)
      }

      const data = await response.json()
      console.log("API response data:", data)

      if (data.error) {
        throw new Error(data.error)
      }

      const aiReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text:
          data.reply ||
          "I received your message but couldn't generate a proper response. Could you try rephrasing your goal?",
        sender: "ai",
      }
      setMessages((prev) => [...prev, aiReply])

      // Refresh goals list to show any new goals
      await fetchGoals(userId)
    } catch (error) {
      console.error("Error in goal chat:", error)
      setConnectionError(true)

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "I'm having trouble connecting to the goal tracking service right now. But I can still help you plan your financial goals! What would you like to save for? Please include the amount and timeline.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsChatLoading(false)
    }
  }

  const handleDeleteGoal = async () => {
    if (!goalToDelete) return

    const { error } = await supabase.from("goals").delete().eq("id", goalToDelete.id)

    if (error) {
      console.error("Error deleting goal:", error)
      toast({
        title: "Error",
        description: "Could not delete the goal. Please try again.",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Success",
        description: "Goal deleted successfully.",
      })
      setGoals((prevGoals) => prevGoals.filter((goal) => goal.id !== goalToDelete.id))
    }
    setGoalToDelete(null)
  }

  const handleUpdateGoal = async (updatedGoal: Partial<Goal> & { id: string }) => {
    const { error } = await supabase
      .from("goals")
      .update({
        name: updatedGoal.name,
        description: updatedGoal.description,
        target_amount: updatedGoal.target_amount,
        current_amount: updatedGoal.current_amount,
      })
      .eq("id", updatedGoal.id)

    if (error) {
      console.error("Error updating goal:", error)
      toast({
        title: "Error",
        description: "Could not update the goal. Please try again.",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Success",
        description: "Goal updated successfully.",
      })
      setEditingGoal(null)
      if (userId) {
        await fetchGoals(userId) // Refresh goals list
      }
    }
  }

  const totalCurrent = goals.reduce((sum, goal) => sum + goal.current_amount, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target_amount, 0)
  const totalProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0

  return (
    <div className="container mx-auto p-4 flex flex-col h-[calc(100vh-5rem)] relative">
      <div className="flex-grow overflow-y-auto mb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold cred-heading">Financial Goals</h1>
            <p className="text-sm text-muted-foreground">Track your progress towards financial freedom</p>
          </div>
        </div>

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
        <div className="mb-6">
          <Card className="cred-card">
            <CardContent className="p-4">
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
        <div className="space-y-4">
          {goals.length > 0 ? (
            goals.map((goal) => (
              <SwipeableGoalCard
                key={goal.id}
                onEdit={() => setEditingGoal(goal)}
                onDelete={() => setGoalToDelete(goal)}
              >
                <div className={`financial-card ${goal.card_type}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-3 bg-white/10 rounded-xl">{goal.icon}</div>
                      <div>
                        <h3 className="text-white font-semibold">{goal.name}</h3>
                        <p className="text-white/70 text-sm">
                          ₹{goal.current_amount.toLocaleString("en-IN")} of ₹
                          {goal.target_amount.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-white/20 text-white border-0">{goal.progress.toFixed(0)}%</Badge>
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
                    <p className="text-white/70 text-xs">
                      ₹{(goal.target_amount - goal.current_amount).toLocaleString("en-IN")} remaining
                    </p>
                    <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                      Add Money
                    </Button>
                  </div>
                </div>
              </SwipeableGoalCard>
            ))
          ) : (
            <Card className="cred-card">
              <CardContent className="p-8 text-center">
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

      {/* Chatbox Area */}
      {!isChatOpen ? (
        <div className="fixed bottom-20 right-4 z-40 flex items-center space-x-2">
          <span className="text-sm font-medium bg-background/80 backdrop-blur-sm px-3 py-2 rounded-full shadow-lg">
            Goals AI
          </span>
          <Button
            size="icon"
            className="rounded-full h-14 w-14 shadow-lg bg-green-500 hover:bg-green-600"
            onClick={() => setIsChatOpen(true)}
          >
            <Bot className="h-7 w-7 text-white" />
            <span className="sr-only">Open Goals AI</span>
          </Button>
        </div>
      ) : (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm p-4 pt-12 pb-24 animate-in fade-in-0 slide-in-from-bottom-10 duration-300">
          <div className="relative h-full">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsChatOpen(false)}
              className="absolute top-2 right-2 z-10 bg-background/80 hover:bg-background"
            >
              <ChevronDown className="h-5 w-5" />
              <span className="sr-only">Close Chat</span>
            </Button>
            <Chatbox
              messages={messages}
              onSendMessage={handleChatSubmit}
              isLoading={isChatLoading}
              placeholder="e.g., 'I want to save ₹50,000 for a new phone in 6 months'"
            />
          </div>
        </div>
      )}

      <EditGoalDialog
        goal={editingGoal}
        isOpen={!!editingGoal}
        onClose={() => setEditingGoal(null)}
        onSave={handleUpdateGoal}
      />

      <AlertDialog open={!!goalToDelete} onOpenChange={() => setGoalToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your goal "{goalToDelete?.name}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteGoal} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
