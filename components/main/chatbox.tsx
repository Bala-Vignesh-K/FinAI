"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Paperclip, Send } from "lucide-react"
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
      text: `Echo: ${inputValue}`,
      sender: "ai",
    }
    setMessages((prev) => [...prev, newMessage, aiResponse])
    setInputValue("")
  }

  return (
    <div className="flex h-full flex-col rounded-lg border bg-card shadow-sm">
      <ScrollArea className="flex-1 p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[70%] rounded-lg px-3 py-2 text-sm ${
                msg.sender === "user" ? "bg-[#036704] text-white" : "bg-muted"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground py-8">No messages yet. Start a conversation!</div>
        )}
      </ScrollArea>
      <div className="flex items-center gap-2 border-t p-3">
        <Button variant="ghost" size="icon" className="text-muted-foreground">
          <Paperclip className="h-5 w-5" />
          <span className="sr-only">Attach file</span>
        </Button>
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button onClick={handleSendMessage} size="icon" className="bg-[#036704] hover:bg-[#025a03] text-white">
          <Send className="h-5 w-5" />
          <span className="sr-only">Send message</span>
        </Button>
      </div>
    </div>
  )
}
