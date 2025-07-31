"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send, Loader2 } from "lucide-react"
import { track } from "@vercel/analytics"

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

interface ChatboxProps {
  messages: ChatMessage[]
  onSendMessage: (message: string) => void
  isLoading: boolean
  placeholder?: string
}

export function Chatbox({ messages, onSendMessage, isLoading, placeholder = "Type your message..." }: ChatboxProps) {
  const [inputValue, setInputValue] = useState("")
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim() && !isLoading) {
      track("Chat Message Sent", {
        messageLength: inputValue.length,
        chatType: placeholder.includes("goal") ? "Goals" : placeholder.includes("spending") ? "Insights" : "General",
      })
      onSendMessage(inputValue.trim())
      setInputValue("")
    }
  }

  const parseMarkdown = (text: string): string => {
    // First, check if the text contains JSON table data
    const jsonTableRegex = /\{\s*"table"\s*:\s*\{[^}]+\}\s*\}/g
    let processedText = text

    // Process JSON tables first
    processedText = processedText.replace(jsonTableRegex, (match) => {
      try {
        const jsonData = JSON.parse(match)
        if (jsonData.table && jsonData.table.headers && jsonData.table.rows) {
          const { title, headers, rows, summary } = jsonData.table

          let tableHtml = '<div class="table-container" style="overflow-x: auto; margin: 16px 0;">'

          if (title) {
            tableHtml += `<h4 style="margin-bottom: 12px; font-weight: 600;">${title}</h4>`
          }

          tableHtml += '<table style="width: 100%; border-collapse: collapse; min-width: 400px;">'

          // Headers
          tableHtml += "<thead><tr>"
          headers.forEach((header: string) => {
            tableHtml += `<th style="border: 1px solid #e2e8f0; padding: 8px 12px; background-color: #f8fafc; font-weight: 600; text-align: left;">${header}</th>`
          })
          tableHtml += "</tr></thead>"

          // Rows
          tableHtml += "<tbody>"
          rows.forEach((row: string[]) => {
            tableHtml += "<tr>"
            row.forEach((cell: string) => {
              tableHtml += `<td style="border: 1px solid #e2e8f0; padding: 8px 12px;">${cell}</td>`
            })
            tableHtml += "</tr>"
          })
          tableHtml += "</tbody></table>"

          if (summary) {
            tableHtml += `<p style="margin-top: 12px; font-style: italic; color: #64748b;">${summary}</p>`
          }

          tableHtml += "</div>"
          return tableHtml
        }
      } catch (e) {
        console.error("Error parsing JSON table:", e)
      }
      return match
    })

    // Then process other markdown
    return processedText
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(
        /`(.*?)`/g,
        '<code style="background-color: #f1f5f9; padding: 2px 4px; border-radius: 3px; font-family: monospace;">$1</code>',
      )
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br>")
      .replace(/^(.*)$/, "<p>$1</p>")
  }

  return (
    <div className="flex flex-col h-full bg-background rounded-lg border">
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-lg px-3 py-2 ${
                  message.sender === "user" ? "bg-green-500 text-white" : "bg-muted text-foreground"
                }`}
              >
                <div
                  className="text-sm whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(message.text) }}
                />
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted text-foreground rounded-lg px-3 py-2">
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex space-x-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !inputValue.trim()}>
            <Send className="h-4 w-4" />
            <span className="sr-only">Send message</span>
          </Button>
        </div>
      </form>
    </div>
  )
}
