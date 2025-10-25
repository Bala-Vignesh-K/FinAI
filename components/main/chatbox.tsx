"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Loader2, ChevronDown } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChatTable } from "@/components/ui/chat-table"

// External link handler for Capacitor
const handleExternalLink = async (event: Event, url: string) => {
  event.preventDefault()

  // Check if we're in a Capacitor environment
  if (typeof window !== "undefined" && "Capacitor" in window) {
    try {
      const { Browser } = await import("@capacitor/browser")
      await Browser.open({ url })
    } catch (error) {
      console.error("Failed to open external link:", error)
      // Fallback to regular navigation
      window.open(url, "_blank")
    }
  } else {
    // Fallback for web environment
    window.open(url, "_blank")
  }
}

// Make the function globally available for onclick handlers
if (typeof window !== "undefined") {
  ;(window as any).handleExternalLink = handleExternalLink
}

interface ChatMessage {
  id: string
  text: string
  sender: "user" | "ai"
}

interface ChatboxProps {
  messages: ChatMessage[]
  onSendMessage: (message: string) => Promise<void>
  isLoading: boolean
  placeholder?: string
  onLoadMore?: () => void
  hasMore?: boolean
  isLoadingMore?: boolean
  onClose?: () => void
}

// Unicode-safe base64 helper functions
function base64EncodeUnicode(obj: any): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
}

function base64DecodeUnicode(b64: string): any {
  return JSON.parse(decodeURIComponent(escape(atob(b64))))
}

// Comprehensive markdown and LaTeX parser for AI responses
const parseMarkdown = (text: string) => {
  if (!text || typeof text !== "string") {
    return "No content available"
  }

  // First, escape any HTML to prevent XSS
  let processedText = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

  // Handle JSON table objects - must be done before other processing
  processedText = processedText.replace(/\{\s*"table"\s*:\s*\{[\s\S]*?\}\s*\}/g, (match) => {
    try {
      const tableData = JSON.parse(match)
      if (tableData.table && tableData.table.title && tableData.table.headers && tableData.table.rows) {
        // Create a unique placeholder that won't be affected by other processing
        const placeholder = `__TABLE_PLACEHOLDER_${Math.random().toString(36).substr(2, 9)}__`
        // Store the table data as base64 to avoid quote issues
        const tableDataString = base64EncodeUnicode(tableData.table)
        const tableHtml = `<div data-table-b64='${tableDataString}'></div>`
        return placeholder + tableHtml + placeholder
      }
    } catch (e) {
      console.error("Error parsing table JSON:", e)
    }
    return match
  })

  // Handle LaTeX math expressions (block math with \[ ... \])
  processedText = processedText.replace(/\\\[(.*?)\\\]/gs, (match, formula) => {
    const cleanFormula = formula
      .replace(/\\times/g, " × ")
      .replace(/\\div/g, " ÷ ")
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 ÷ $2)")
      .replace(/\\text\{([^}]+)\}/g, "$1")
      .replace(/\{([^}]+)\}/g, "$1")
      .replace(/\\/g, "")
      .trim()
    return `<div class="bg-[#2d4900]/5 dark:bg-blue-900/20 p-3 rounded-lg my-3 font-mono text-sm border-l-4 border-[#2d4900] dark:border-blue-500 leading-relaxed"><strong class="text-[#2d4900] dark:text-blue-300">Formula:</strong> <span class="text-[#2d4900] dark:text-blue-200">${cleanFormula}</span></div>`
  })

  // Handle inline LaTeX math with $$ ... $$
  processedText = processedText.replace(/\$\$(.*?)\$\$/g, (match, formula) => {
    const cleanFormula = formula
      .replace(/\\times/g, " × ")
      .replace(/\\div/g, " ÷ ")
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1 ÷ $2)")
      .replace(/\\text\{([^}]+)\}/g, "$1")
      .replace(/\{([^}]+)\}/g, "$1")
      .replace(/\\/g, "")
      .trim()
    return `<code class="bg-[#2d4900]/10 dark:bg-blue-900/30 px-2 py-1 rounded text-sm font-mono text-[#2d4900] dark:text-blue-200">${cleanFormula}</code>`
  })

  // Handle LaTeX fractions
  processedText = processedText.replace(
    /\\frac\{([^}]+)\}\{([^}]+)\}/g,
    '<span class="font-mono text-[#2d4900] dark:text-blue-400">($1 ÷ $2)</span>',
  )

  processedText = processedText.replace(
    /```(?:\w+)?\s*\n\s*(__TABLE_PLACEHOLDER_[a-z0-9]+__<div data-table-b64='[^']+'><\/div>__TABLE_PLACEHOLDER_[a-z0-9]+__)\s*\n?```/g,
    "$1",
  )

  // Convert LaTeX symbols to Unicode
  const latexSymbols = {
    "\\\\approx": "≈",
    "\\\\times": "×",
    "\\\\div": "÷",
    "\\\\pm": "±",
    "\\\\mp": "∓",
    "\\\\leq": "≤",
    "\\\\geq": "≥",
    "\\\\neq": "≠",
    "\\\\equiv": "≡",
    "\\\\sum": "Σ",
    "\\\\prod": "Π",
    "\\\\int": "∫",
    "\\\\infty": "∞",
    "\\\\alpha": "α",
    "\\\\beta": "β",
    "\\\\gamma": "γ",
    "\\\\delta": "δ",
    "\\\\pi": "π",
    "\\\\theta": "θ",
    "\\\\lambda": "λ",
    "\\\\mu": "μ",
    "\\\\sigma": "σ",
    "\\\\phi": "φ",
    "\\\\omega": "ω",
  }

  Object.entries(latexSymbols).forEach(([latex, symbol]) => {
    const regex = new RegExp(latex, "g")
    processedText = processedText.replace(regex, symbol)
  })

  // Clean up remaining LaTeX commands
  processedText = processedText.replace(/\\([a-zA-Z]+)\{([^}]*)\}/g, "$2") // Remove \command{content} -> content
  processedText = processedText.replace(/\\([a-zA-Z]+)/g, "$1") // Remove \command -> command
  processedText = processedText.replace(/\\\\/g, "") // Remove double backslashes

  // Handle markdown headers with proper hierarchy and spacing
  processedText = processedText.replace(
    /^#{4}\s+(.*$)/gm,
    '<h4 class="text-sm font-semibold mt-4 mb-2 text-[#2d4900] dark:text-blue-400 border-b border-[#2d4900]/20 dark:border-blue-800 pb-1 leading-relaxed">$1</h4>',
  )
  processedText = processedText.replace(
    /^#{3}\s+(.*$)/gm,
    '<h3 class="text-base font-bold mt-5 mb-3 text-[#2d4900] dark:text-green-400 border-b border-[#2d4900]/20 dark:border-green-800 pb-1 leading-relaxed">$1</h3>',
  )
  processedText = processedText.replace(
    /^#{2}\s+(.*$)/gm,
    '<h2 class="text-lg font-bold mt-6 mb-3 text-[#2d4900] dark:text-purple-400 border-b border-[#2d4900]/20 dark:border-purple-800 pb-1 leading-relaxed">$1</h2>',
  )
  processedText = processedText.replace(
    /^#{1}\s+(.*$)/gm,
    '<h1 class="text-xl font-bold mt-6 mb-4 text-[#2d4900] dark:text-red-400 border-b-2 border-[#2d4900]/20 dark:border-red-800 pb-2 leading-relaxed">$1</h1>',
  )

  // Handle **bold** text
  processedText = processedText.replace(
    /\*\*(.*?)\*\*/g,
    "<strong class='font-bold text-[#2d4900] dark:text-gray-100'>$1</strong>",
  )

  // Handle *italic* text
  processedText = processedText.replace(/\*(.*?)\*/g, "<em class='italic text-[#2d4900] dark:text-gray-200'>$1</em>")

  // Handle numbered lists with enhanced styling and spacing
  processedText = processedText.replace(
    /^(\d+)\.\s+(.*$)/gm,
    '<div class="ml-4 mb-3 flex items-start leading-relaxed"><span class="font-bold text-[#2d4900] dark:text-blue-400 mr-3 min-w-[1.5rem] bg-[#2d4900]/10 dark:bg-blue-900/30 rounded-full w-6 h-6 flex items-center justify-center text-xs">$1</span><span class="text-[#2d4900] dark:text-gray-200 flex-1 text-sm leading-relaxed">$2</span></div>',
  )

  // Handle bullet points with enhanced styling and spacing
  processedText = processedText.replace(
    /^[-•]\s+(.*$)/gm,
    '<div class="ml-4 mb-2 flex items-start leading-relaxed"><span class="text-[#2d4900] dark:text-green-400 mr-3 font-bold text-base leading-none">•</span><span class="text-[#2d4900] dark:text-gray-200 flex-1 text-sm leading-relaxed">$1</span></div>',
  )

  processedText = processedText.replace(/```(\w+)?\s*\n([\s\S]*?)```/g, (match, _lang, body) => {
    // We already stripped table-only blocks above; render remaining code normally.
    return `<div class="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg my-4 border border-gray-200 dark:border-gray-700 overflow-x-auto">
                <pre class="font-mono text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed">${
                  body
                }</pre>
              </div>`
  })

  // Handle inline code
  processedText = processedText.replace(
    /`([^`]+)`/g,
    '<code class="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded text-sm font-mono text-gray-800 dark:text-gray-200 border">$1</code>',
  )

  // Handle tables (basic markdown table support)
  processedText = processedText.replace(/\|(.+)\|/g, (match, content) => {
    const cells = content
      .split("|")
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0)
    const cellsHtml = cells
      .map(
        (cell) =>
          `<td class="border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm leading-relaxed">${cell}</td>`,
      )
      .join("")
    return `<tr>${cellsHtml}</tr>`
  })

  // Wrap table rows in table structure
  if (processedText.includes("<tr>")) {
    processedText = processedText.replace(
      /(<tr>.*<\/tr>)/gs,
      '<table class="w-full border-collapse border border-gray-300 dark:border-gray-600 my-4 rounded-lg overflow-hidden"><tbody>$1</tbody></table>',
    )
  }

  // Handle line breaks properly with better spacing
  processedText = processedText.replace(/\n\n/g, "<br><br>")
  processedText = processedText.replace(/\n/g, " ")

  // Clean up multiple consecutive <br> tags
  processedText = processedText.replace(/(<br>){3,}/g, "<br><br>")

  // IMPORTANT: Handle URLs BEFORE other formatting to prevent interference
  processedText = processedText.replace(
    /(https?:\/\/[^\s<>()]+)/g,
    '<a href="$1" class="text-[#2d4900] dark:text-blue-400 hover:text-[#2d4900]/80 dark:hover:text-blue-300 underline break-all" onclick="handleExternalLink(event, \'$1\')">$1</a>',
  )

  // Handle email addresses
  processedText = processedText.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    '<a href="mailto:$&" class="text-[#2d4900] dark:text-blue-400 hover:text-[#2d4900]/80 dark:hover:text-blue-300 underline">$&</a>',
  )

  // Enhanced financial formatting
  processedText = processedText.replace(
    /₹([\d,]+(?:\.\d+)?)/g,
    '<span class="font-bold text-[#2d4900] dark:text-green-400 bg-[#2d4900]/10 dark:bg-green-900/20 px-2 py-1 rounded">₹$1</span>',
  )

  // Handle percentage formatting
  processedText = processedText.replace(
    /(\d+(?:\.\d+)?)%/g,
    '<span class="font-semibold text-[#2d4900] dark:text-blue-400 bg-[#2d4900]/5 dark:bg-blue-900/20 px-2 py-1 rounded">$1%</span>',
  )

  // Handle years and dates - but avoid years inside HTML tags (like URLs)
  processedText = processedText.replace(
    /(?<!<[^>]*)\b(20\d{2})\b(?![^<]*>)/g,
    '<span class="font-medium text-[#2d4900] dark:text-purple-400">$1</span>',
  )

  // Handle large numbers (lakhs, crores)
  processedText = processedText.replace(
    /\b(\d+(?:\.\d+)?)\s*(lakh|crore|lakhs|crores)\b/gi,
    '<span class="font-semibold text-orange-600 dark:text-orange-400">$1 $2</span>',
  )

  return processedText
}

// Custom component to render parsed content with table support
const ParsedContent = ({ content }: { content: string }) => {
  // Check if content contains table placeholders
  const tableRegex =
    /__TABLE_PLACEHOLDER_[a-z0-9]+__<div data-table-b64='([^']+)'><\/div>__TABLE_PLACEHOLDER_[a-z0-9]+__/g
  const parts = content.split(tableRegex)

  const elements = []
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      // Regular content
      if (parts[i].trim()) {
        elements.push(
          <div
            key={i}
            dangerouslySetInnerHTML={{ __html: parts[i] }}
            className="prose prose-sm max-w-none text-[#2d4900] dark:text-gray-200 leading-relaxed [&_h1]:text-[#2d4900] [&_h1]:dark:text-red-400 [&_h2]:text-[#2d4900] [&_h2]:dark:text-purple-400 [&_h3]:text-[#2d4900] [&_h3]:dark:text-green-400 [&_h4]:text-[#2d4900] [&_h4]:dark:text-blue-400 [&_strong]:text-[#2d4900] [&_strong]:dark:text-gray-100 [&_code]:bg-gray-200 [&_code]:dark:bg-gray-700 [&_pre]:bg-gray-100 [&_pre]:dark:bg-gray-800"
          />,
        )
      }
    } else {
      // Table data (base64 encoded)
      try {
        const tableData = base64DecodeUnicode(parts[i])
        elements.push(<ChatTable key={i} table={tableData} />)
      } catch (e) {
        console.error("Error parsing table data:", e)
      }
    }
  }

  return (
    <div className="prose prose-sm max-w-none text-[#2d4900] dark:text-gray-200 leading-relaxed [&_*]:break-words [&_a]:break-all [&_table]:table-fixed [&_table]:w-full [&_td]:align-top prose-p:my-2 prose-ul:my-2 prose-ol:my-2">
      {elements}
    </div>
  )
}

export function Chatbox({
  messages,
  onSendMessage,
  isLoading,
  placeholder = "Ask MoneyPal anything...",
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
  onClose,
}: ChatboxProps) {
  const [inputValue, setInputValue] = useState("")
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const sendingRef = useRef(false)
  const lastSendTimeRef = useRef(0)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = "auto"

    const lineHeight = 24
    const maxLines = 4
    const minHeight = lineHeight + 16
    const maxHeight = lineHeight * maxLines + 16

    const newHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight)
    textarea.style.height = `${newHeight}px`

    if (textarea.scrollHeight > maxHeight) {
      textarea.style.overflowY = "auto"
    } else {
      textarea.style.overflowY = "hidden"
    }
  }

  useEffect(() => {
    adjustTextareaHeight()
  }, [inputValue])

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (scrollAreaRef.current) {
        const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
        if (scrollElement) {
          scrollElement.scrollTop = scrollElement.scrollHeight
        }
      }
    }, 100)

    return () => clearTimeout(timer)
  }, [])

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (!onLoadMore || !hasMore || isLoadingMore) return

    const scrollElement = event.currentTarget
    const scrollTop = scrollElement.scrollTop

    if (scrollTop <= 100) {
      onLoadMore()
    }
  }

  const handleSend = async () => {
    const now = Date.now()

    if (inputValue.trim() === "" || isLoading || sendingRef.current || now - lastSendTimeRef.current < 1000) {
      return
    }

    sendingRef.current = true
    lastSendTimeRef.current = now
    const messageToSend = inputValue
    setInputValue("")

    try {
      await onSendMessage(messageToSend)
    } finally {
      sendingRef.current = false
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isComposing = (e.nativeEvent as any).isComposing
    if (e.key === "Enter" && !e.shiftKey && !isComposing) {
      e.preventDefault()
      if (!sendingRef.current) handleSend()
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
  }

  return (
    <Card className="flex h-full flex-col cred-card bg-background border shadow-2xl rounded-t-2xl relative">
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-2 right-2 z-10 h-8 w-8 rounded-md hover:bg-muted/70 bg-muted/60 dark:bg-gray-700/80 dark:hover:bg-gray-600/80 backdrop-blur-sm shadow-sm"
        >
          <ChevronDown className="h-5 w-5" />
          <span className="sr-only">Close chat</span>
        </Button>
      )}

      <ScrollArea className="flex-1 p-2" ref={scrollAreaRef} onScrollCapture={handleScroll}>
        <div className="space-y-4">
          {hasMore && (
            <div className="flex justify-center py-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={onLoadMore}
                disabled={isLoadingMore}
                className="text-muted-foreground hover:text-foreground"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Loading more messages...
                  </>
                ) : (
                  "Load more messages"
                )}
              </Button>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className="flex w-full">
              <div
                className={
                  `min-w-0 w-fit max-w-[88%] md:max-w-[70%] rounded-2xl px-4 py-3 shadow-sm text-left break-words [&_*]:break-words [&_a]:break-all [&_table]:table-fixed [&_table]:w-full [&_td]:align-top ` +
                  (msg.sender === "user"
                    ? "ml-auto bg-zinc-800 text-gray-100"
                    : "mr-auto bg-muted/40 text-[#2d4900] dark:text-gray-200")
                }
              >
                {msg.sender === "user" ? (
                  <div className="leading-relaxed text-base whitespace-pre-wrap">{msg.text}</div>
                ) : (
                  <ParsedContent content={parseMarkdown(msg.text)} />
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] mr-auto">
                <div className="rounded-2xl px-4 py-3 bg-muted text-foreground flex items-center">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="leading-relaxed">Thinking...</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="flex items-end gap-2 border-t p-2 bg-muted/20">
        <Textarea
          ref={textareaRef}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isLoading}
          className="flex-1 border-0 bg-background/50 focus-visible:ring-1 focus-visible:ring-green-500 min-h-[32px] max-h-[120px] resize-none"
          style={{
            height: "32px",
            lineHeight: "24px",
            paddingTop: "4px",
            paddingBottom: "4px",
          }}
          rows={1}
        />
        <Button
          onClick={handleSend}
          type="button"
          size="icon"
          disabled={isLoading || !inputValue.trim()}
          className="h-10 w-10 rounded-full bg-black hover:bg-gray-800 text-white dark:bg-white dark:hover:bg-gray-100 dark:text-black border border-gray-200 dark:border-gray-300 shadow-sm flex-shrink-0 transition-all duration-200 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
          )}
          <span className="sr-only">Send message</span>
        </Button>
      </div>
    </Card>
  )
}
