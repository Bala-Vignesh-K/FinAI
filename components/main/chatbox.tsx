"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Paperclip, Send, Bot, User, Loader2 } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

interface ChatboxProps {
  messages?: ChatMessage[]
  onSendMessage?: (message: string) => Promise<void>
  isLoading?: boolean
  placeholder?: string
  initialMessages?: ChatMessage[]
}

export function Chatbox({
  messages: controlledMessages,
  onSendMessage,
  isLoading: controlledIsLoading,
  placeholder = "Ask FinAI anything...",
  initialMessages = [],
}: ChatboxProps) {
  const [inputValue, setInputValue] = useState("")
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Determine if the component is controlled or uncontrolled
  const isControlled = controlledMessages !== undefined

  // Internal state for when the component is uncontrolled
  const [internalMessages, setInternalMessages] = useState<ChatMessage[]>(initialMessages)
  const [internalIsLoading, setInternalIsLoading] = useState(false)

  const messages = isControlled ? controlledMessages : internalMessages
  const isLoading = isControlled ? (controlledIsLoading ?? false) : internalIsLoading

  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: "smooth",
      })
    }
  }, [messages])

  const handleSend = async () => {
    if (inputValue.trim() === "" || isLoading) return

    const messageToSend = inputValue
    setInputValue("")

    if (isControlled && onSendMessage) {
      await onSendMessage(messageToSend)
    } else {
      // Uncontrolled behavior (mock response)
      setInternalIsLoading(true)
      setInternalMessages((prev) => [...prev, { id: Date.now().toString(), text: messageToSend, sender: "user" }])

      setTimeout(() => {
        const aiResponse: ChatMessage = {
          id: (Date.now() + 1).toString(),
          text: `This is a mock response for: "${messageToSend}".`,
          sender: "ai",
        }
        setInternalMessages((prev) => [...prev, aiResponse])
        setInternalIsLoading(false)
      }, 1000)
    }
  }

  return (
    <Card className="flex h-full flex-col cred-card">
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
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
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex items-start space-x-2 max-w-[80%]">
                <div className="p-2 rounded-full bg-muted">
                  <Bot className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="rounded-2xl px-4 py-2 text-sm bg-muted text-foreground flex items-center">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span>Thinking...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="flex items-center gap-2 border-t p-4 bg-muted/20">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:bg-muted/50">
          <Paperclip className="h-5 w-5" />
          <span className="sr-only">Attach file</span>
        </Button>
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSend()}
          placeholder={placeholder}
          disabled={isLoading}
          className="flex-1 border-0 bg-background/50 focus-visible:ring-1 focus-visible:ring-green-500"
        />
        <Button
          onClick={handleSend}
          size="icon"
          disabled={isLoading || !inputValue.trim()}
          className="cred-button bg-green-500 hover:bg-green-600 text-white"
        >
          {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          <span className="sr-only">Send message</span>
        </Button>
      </div>
    </Card>
  )
}
