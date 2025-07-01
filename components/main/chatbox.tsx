"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Paperclip, Send, Bot, User } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

interface ChatboxProps {
  placeholder?: string
  initialMessages?: ChatMessage[]
}

export function Chatbox({ placeholder = "Ask FinAI anything...", initialMessages = [] }: ChatboxProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [inputValue, setInputValue] = useState("")

  const handleSendMessage = () => {
    if (inputValue.trim() === "") return

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputValue,
      sender: "user",
    }

    // Simulate AI response
    const aiResponse: ChatMessage = {
      id: (Date.now() + 1).toString(),
      text: `I understand you're asking about "${inputValue}". Let me help you with that financial query.`,
      sender: "ai",
    }

    setMessages((prev) => [...prev, newMessage, aiResponse])
    setInputValue("")
  }

  return (
    <Card className="flex h-full flex-col cred-card">
      <ScrollArea className="flex-1 p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`flex items-start space-x-2 max-w-[80%] ${msg.sender === "user" ? "flex-row-reverse space-x-reverse" : ""}`}
            >
              <div className={`p-2 rounded-full ${msg.sender === "user" ? "bg-green-500" : "bg-muted"}`}>
                {msg.sender === "user" ? (
                  <User className="h-4 w-4 text-white" />
                ) : (
                  <Bot className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <div
                className={`rounded-2xl px-4 py-2 text-sm ${
                  msg.sender === "user" ? "bg-green-500 text-white" : "bg-muted text-foreground"
                }`}
              >
                {msg.text}
              </div>
            </div>
          </div>
        ))}
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Start a conversation with FinAI!</p>
          </div>
        )}
      </ScrollArea>

      <div className="flex items-center gap-2 border-t p-4 bg-muted/20">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:bg-muted/50">
          <Paperclip className="h-5 w-5" />
          <span className="sr-only">Attach file</span>
        </Button>
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
          placeholder={placeholder}
          className="flex-1 border-0 bg-background/50 focus-visible:ring-1 focus-visible:ring-green-500"
        />
        <Button
          onClick={handleSendMessage}
          size="icon"
          className="cred-button bg-green-500 hover:bg-green-600 text-white"
        >
          <Send className="h-5 w-5" />
          <span className="sr-only">Send message</span>
        </Button>
      </div>
    </Card>
  )
}
