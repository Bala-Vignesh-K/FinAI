"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Award, Car, HomeIcon, TrendingUp, PiggyBank, ChevronUp, ChevronDown } from "lucide-react"
import { Chatbox } from "@/components/main/chatbox"
import { createClient } from "@/lib/supabase/client"

interface Goal {
  id: string
  name: string
  current_amount: number
  target_amount: number
  icon: React.ReactNode
  card_type: string
  progress: number
}

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

const goalVisuals = [
  { icon: <Car className="text-blue-400" />, card_type: "financial-card-blue" },
  { icon: <HomeIcon className="text-green-400" />, card_type: "financial-card-green" },
  { icon: <Award className="text-purple-400" />, card_type: "financial-card-purple" },
  { icon: <PiggyBank className="text-orange-400" />, card_type: "financial-card-orange" },
]

const initialMessage: ChatMessage = {
  id: "initial",
  text: "Hello! I'm your Goals AI. Tell me about a new financial goal you'd like to set up, or ask about your existing ones.",
  sender: "ai",
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [isChatExpanded, setIsChatExpanded] = useState(false)
  const supabase = createClient()

  const fetchGoals = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("goals")
      .select("*")
      .eq("user_id", currentUserId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching goals:", error)
      return
    }

    const mappedGoals: Goal[] = data.map((goal, index) => ({
      id: goal.id,
      name: goal.name,
      current_amount: goal.current_amount,
      target_amount: goal.target_amount,
      progress: goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0,
      ...goalVisuals[index % goalVisuals.length], // Cycle through visuals
    }))
    setGoals(mappedGoals)
  }

  const fetchChatHistory = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("user_message_pairs")
      .select("message_pair, created_at")
      .eq("user_id", currentUserId)
      .eq("agent", "GoalAdvisorAI") // Changed to GoalAdvisorAI
      .order("created_at", { ascending: false })
      .limit(10) // Changed from 5 to 10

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
  }

  useEffect(() => {
    const setupPage = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        fetchGoals(user.id)
        fetchChatHistory(user.id) // Fetch chat history
      }
    }
    setupPage()
  }, [supabase])

  const handleChatSubmit = async (message: string) => {
    if (!userId || isChatLoading) return

    setIsChatLoading(true)
    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/goal-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) throw new Error("API request failed")

      const data = await response.json()
      const aiReply: ChatMessage = { id: (Date.now() + 1).toString(), text: data.reply, sender: "ai" }
      setMessages((prev) => [...prev, aiReply])

      // Refresh goals list to show any new goals
      await fetchGoals(userId)
    } catch (error) {
      console.error("Error in goal chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I couldn't process that. Please try again.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsChatLoading(false)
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

        {/* Goals Overview */}
        <div className="mb-6">
          <Card className="cred-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Progress</p>
                  <p className="text-2xl font-bold amount-display">₹{totalCurrent.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">of ₹{totalTarget.toLocaleString()} target</p>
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
          {goals.map((goal) => (
            <div key={goal.id} className={`financial-card ${goal.card_type}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-white/10 rounded-xl">{goal.icon}</div>
                  <div>
                    <h3 className="text-white font-semibold">{goal.name}</h3>
                    <p className="text-white/70 text-sm">
                      ₹{goal.current_amount.toLocaleString()} of ₹{goal.target_amount.toLocaleString()}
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
                  ₹{(goal.target_amount - goal.current_amount).toLocaleString()} remaining
                </p>
                <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                  Add Money
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chatbox */}
      <div
        className={`${
          isChatExpanded ? "fixed inset-0 z-50 bg-background p-4 pt-12 pb-24" : "h-[250px]"
        } transition-all duration-300`}
      >
        <div className="relative h-full">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsChatExpanded(!isChatExpanded)}
            className="absolute top-2 right-2 z-10 bg-background/80 hover:bg-background"
          >
            {isChatExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
          <Chatbox
            messages={messages}
            onSendMessage={handleChatSubmit}
            isLoading={isChatLoading}
            placeholder="e.g., 'I want to save for a new phone'"
          />
        </div>
      </div>
    </div>
  )
}
