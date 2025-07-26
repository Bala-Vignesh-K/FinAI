"use client"

import { useState, useEffect } from "react"
import { Chatbox } from "@/components/main/chatbox"
import { createClient } from "@/lib/supabase/client"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

const initialMessage: ChatMessage = {
  id: "initial",
  text: "Hello! I'm FinAI, your personal financial advisor. I can help you with budgeting, investment advice, financial planning, expense tracking, and answer any money-related questions you have. What would you like to know about your finances today?",
  sender: "ai",
}

export default function FinAIPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const setupPage = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          setUserId(user.id)
          await fetchChatHistory(user.id)
        }
      } catch (error) {
        console.error("Error in setupPage:", error)
      }
    }
    setupPage()
  }, [supabase])

  const fetchChatHistory = async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_message_pairs")
        .select("message_pair, created_at")
        .eq("user_id", currentUserId)
        .in("agent", ["FinAdvisorAI", "Financial Advisor"])
        .order("created_at", { ascending: false })
        .limit(10)

      if (error) {
        console.error("Error fetching chat history:", error)
        return
      }

      if (data && data.length > 0) {
        const chatHistory: ChatMessage[] = [initialMessage]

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

  const handleChatSubmit = async (message: string) => {
    if (!userId || isChatLoading) return

    setIsChatLoading(true)

    const userMessage: ChatMessage = { id: Date.now().toString(), text: message, sender: "user" }
    setMessages((prev) => [...prev, userMessage])

    try {
      const response = await fetch("/api/finadvisor-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ user_id: userId, message: message }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      const aiReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: data.reply || "I'm sorry, I couldn't process your request. Please try again.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, aiReply])
    } catch (error) {
      console.error("Error in FinAI chat:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Sorry, I'm having trouble processing your request right now. Please try again in a moment.",
        sender: "ai",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsChatLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-2 sm:p-4 h-[calc(100vh-5rem)]">
      <div className="h-full">
        <Chatbox
          messages={messages}
          onSendMessage={handleChatSubmit}
          isLoading={isChatLoading}
          placeholder="Ask me anything about your finances..."
        />
      </div>
    </div>
  )
}
