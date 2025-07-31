"use client"

import { useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send, Bot, User, Loader2 } from "lucide-react"
import { useChat } from "ai/react"
import { track } from "@vercel/analytics"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface ChatboxProps {
  endpoint: string
  title: string
  placeholder?: string
  systemPrompt?: string
}

export function Chatbox({ endpoint, title, placeholder = "Ask me anything...", systemPrompt }: ChatboxProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: endpoint,
    initialMessages: systemPrompt
      ? [
          {
            id: "system",
            role: "system",
            content: systemPrompt,
          },
        ]
      : [],
    onFinish: () => {
      track("chat_message_sent", { endpoint, title })
    },
  })

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  const renderMessageContent = (content: string) => {
    // Check if content contains table data (simple heuristic)
    if (content.includes("|") && content.includes("---")) {
      const lines = content.split("\n")
      const tableLines = lines.filter((line) => line.includes("|"))

      if (tableLines.length > 1) {
        const headers = tableLines[0]
          .split("|")
          .map((h) => h.trim())
          .filter((h) => h)
        const rows = tableLines.slice(2).map((line) =>
          line
            .split("|")
            .map((cell) => cell.trim())
            .filter((cell) => cell),
        )

        return (
          <div className="space-y-2">
            {lines
              .filter((line) => !line.includes("|") && !line.includes("---"))
              .map((line, idx) => (
                <p key={idx} className="text-sm">
                  {line}
                </p>
              ))}
            <Table>
              <TableHeader>
                <TableRow>
                  {headers.map((header, idx) => (
                    <TableHead key={idx}>{header}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, rowIdx) => (
                  <TableRow key={rowIdx}>
                    {row.map((cell, cellIdx) => (
                      <TableCell key={cellIdx}>{cell}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )
      }
    }

    // Regular text content
    return content.split("\n").map((line, idx) => (
      <p key={idx} className="text-sm mb-2 last:mb-0">
        {line}
      </p>
    ))
  }

  const visibleMessages = messages.filter((m) => m.role !== "system")

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 px-4" ref={scrollAreaRef}>
          <div className="space-y-4 pb-4">
            {visibleMessages.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Start a conversation to get personalized financial insights!</p>
              </div>
            )}
            {visibleMessages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {message.role === "assistant" && (
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 ${
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  {renderMessageContent(message.content)}
                </div>
                {message.role === "user" && (
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                </div>
                <div className="bg-muted rounded-lg px-3 py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="p-4 border-t">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={handleInputChange}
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
