"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Send, Bot, User, Loader2 } from "lucide-react"
import { track } from "@vercel/analytics"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
}

interface ChatboxProps {
  title: string
  placeholder?: string
  apiEndpoint: string
  systemPrompt?: string
}

export function Chatbox({ title, placeholder = "Type your message...", apiEndpoint, systemPrompt }: ChatboxProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    track("Chat Message Sent", {
      endpoint: apiEndpoint,
      messageLength: input.length,
    })

    try {
      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input.trim(),
          history: messages,
          systemPrompt,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const data = await response.json()

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.message || "I apologize, but I couldn't process your request.",
        role: "assistant",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Chat error:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "I'm sorry, I encountered an error. Please try again.",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const renderMessageContent = (content: string) => {
    // Check if content contains table data
    if (content.includes("|") && content.includes("---")) {
      const lines = content.split("\n")
      const tableStart = lines.findIndex((line) => line.includes("---"))

      if (tableStart > 0) {
        const beforeTable = lines.slice(0, tableStart - 1).join("\n")
        const tableLines = lines.slice(tableStart - 1)
        const afterTableIndex = tableLines.findIndex((line, index) => index > 2 && !line.trim().startsWith("|"))

        const tableContent = afterTableIndex > 0 ? tableLines.slice(0, afterTableIndex) : tableLines
        const afterTable = afterTableIndex > 0 ? tableLines.slice(afterTableIndex).join("\n") : ""

        return (
          <div className="space-y-4">
            {beforeTable && <p className="whitespace-pre-wrap">{beforeTable}</p>}
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse border border-gray-300">
                {tableContent.map((line, index) => {
                  if (index === 1 && line.includes("---")) return null // Skip separator row

                  const cells = line.split("|").filter((cell) => cell.trim())
                  const isHeader = index === 0

                  return (
                    <tr key={index} className={isHeader ? "bg-gray-50" : ""}>
                      {cells.map((cell, cellIndex) => {
                        const CellComponent = isHeader ? "th" : "td"
                        return (
                          <CellComponent key={cellIndex} className="border border-gray-300 px-3 py-2 text-left">
                            {cell.trim()}
                          </CellComponent>
                        )
                      })}
                    </tr>
                  )
                })}
              </table>
            </div>
            {afterTable && <p className="whitespace-pre-wrap">{afterTable}</p>}
          </div>
        )
      }
    }

    return <p className="whitespace-pre-wrap">{content}</p>
  }

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Start a conversation to get personalized financial insights!</p>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {message.role === "assistant" && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  {renderMessageContent(message.content)}
                  <div className="text-xs opacity-70 mt-2">{message.timestamp.toLocaleTimeString()}</div>
                </div>
                {message.role === "user" && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="border-t p-4">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  )
}
