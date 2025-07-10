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

// Comprehensive markdown and LaTeX parser for AI responses
const parseMarkdown = (text: string) => {
  if (!text || typeof text !== "string") {
    return "No content available"
  }

  // First, escape any HTML to prevent XSS
  let processedText = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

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
    return `<div class="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg my-3 font-mono text-sm border-l-4 border-blue-500"><strong class="text-blue-700 dark:text-blue-300">Formula:</strong> <span class="text-blue-800 dark:text-blue-200">${cleanFormula}</span></div>`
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
    return `<code class="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded text-sm font-mono text-blue-800 dark:text-blue-200">${cleanFormula}</code>`
  })

  // Handle LaTeX fractions
  processedText = processedText.replace(
    /\\frac\{([^}]+)\}\{([^}]+)\}/g,
    '<span class="font-mono text-blue-600 dark:text-blue-400">($1 ÷ $2)</span>',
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

  // Handle markdown headers with proper hierarchy
  processedText = processedText.replace(
    /^#{4}\s+(.*$)/gm,
    '<h4 class="text-base font-semibold mt-4 mb-2 text-blue-600 dark:text-blue-400 border-b border-blue-200 dark:border-blue-800 pb-1">$1</h4>',
  )
  processedText = processedText.replace(
    /^#{3}\s+(.*$)/gm,
    '<h3 class="text-lg font-bold mt-5 mb-3 text-green-600 dark:text-green-400 border-b border-green-200 dark:border-green-800 pb-1">$1</h3>',
  )
  processedText = processedText.replace(
    /^#{2}\s+(.*$)/gm,
    '<h2 class="text-xl font-bold mt-6 mb-3 text-purple-600 dark:text-purple-400 border-b border-purple-200 dark:border-purple-800 pb-2">$1</h2>',
  )
  processedText = processedText.replace(
    /^#{1}\s+(.*$)/gm,
    '<h1 class="text-2xl font-bold mt-6 mb-4 text-red-600 dark:text-red-400 border-b-2 border-red-200 dark:border-red-800 pb-2">$1</h1>',
  )

  // Handle **bold** text
  processedText = processedText.replace(
    /\*\*(.*?)\*\*/g,
    "<strong class='font-bold text-gray-900 dark:text-gray-100'>$1</strong>",
  )

  // Handle *italic* text
  processedText = processedText.replace(/\*(.*?)\*/g, "<em class='italic text-gray-800 dark:text-gray-200'>$1</em>")

  // Handle numbered lists with enhanced styling
  processedText = processedText.replace(
    /^(\d+)\.\s+(.*$)/gm,
    '<div class="ml-6 mb-3 flex items-start"><span class="font-bold text-blue-600 dark:text-blue-400 mr-3 min-w-[2rem] bg-blue-100 dark:bg-blue-900/30 rounded-full w-6 h-6 flex items-center justify-center text-sm">$1</span><span class="text-gray-800 dark:text-gray-200 flex-1">$2</span></div>',
  )

  // Handle bullet points with enhanced styling
  processedText = processedText.replace(
    /^[-•]\s+(.*$)/gm,
    '<div class="ml-6 mb-2 flex items-start"><span class="text-green-600 dark:text-green-400 mr-3 font-bold text-lg leading-none">•</span><span class="text-gray-800 dark:text-gray-200 flex-1">$1</span></div>',
  )

  // Handle code blocks with syntax highlighting
  processedText = processedText.replace(
    /```([\s\S]*?)```/g,
    '<div class="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg my-3 border border-gray-200 dark:border-gray-700 overflow-x-auto"><pre class="font-mono text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">$1</pre></div>',
  )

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
      .map((cell) => `<td class="border border-gray-300 dark:border-gray-600 px-3 py-2 text-sm">${cell}</td>`)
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

  // Handle line breaks properly
  processedText = processedText.replace(/\n\n/g, "<br><br>")
  processedText = processedText.replace(/\n/g, "<br>")

  // Clean up multiple consecutive <br> tags
  processedText = processedText.replace(/(<br>){3,}/g, "<br><br>")

  // Enhanced financial formatting
  processedText = processedText.replace(
    /₹([\d,]+(?:\.\d{2})?)/g,
    '<span class="font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-1 rounded">₹$1</span>',
  )

  // Handle percentage formatting
  processedText = processedText.replace(
    /(\d+(?:\.\d+)?)%/g,
    '<span class="font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-1 rounded">$1%</span>',
  )

  // Handle years and dates
  processedText = processedText.replace(
    /\b(20\d{2})\b/g,
    '<span class="font-medium text-purple-600 dark:text-purple-400">$1</span>',
  )

  // Handle large numbers (lakhs, crores)
  processedText = processedText.replace(
    /\b(\d+(?:\.\d+)?)\s*(lakh|crore|lakhs|crores)\b/gi,
    '<span class="font-semibold text-orange-600 dark:text-orange-400">$1 $2</span>',
  )

  // Add spacing around block elements
  processedText = processedText.replace(/(<\/h[1-6]>)/g, '$1<div class="mb-2"></div>')
  processedText = processedText.replace(/(<\/div>)(<h[1-6])/g, '$1<div class="mt-4"></div>$2')

  return processedText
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
      const scrollElement = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  useEffect(() => {
    // Scroll to bottom on initial load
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
                className={`flex items-start space-x-2 max-w-[85%] ${msg.sender === "user" ? "flex-row-reverse space-x-reverse" : ""}`}
              >
                <div
                  className={`p-2 rounded-full flex-shrink-0 ${msg.sender === "user" ? "bg-green-500" : "bg-muted"}`}
                >
                  {msg.sender === "user" ? (
                    <User className="h-4 w-4 text-white" />
                  ) : (
                    <Bot className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div
                  className={`rounded-2xl px-4 py-3 text-sm ${
                    msg.sender === "user"
                      ? "bg-green-500 text-white"
                      : "bg-white dark:bg-gray-800 text-foreground border border-gray-200 dark:border-gray-700 shadow-sm"
                  }`}
                >
                  {msg.sender === "ai" ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.text) }}
                      className="prose prose-sm max-w-none text-gray-800 dark:text-gray-200 [&_h1]:text-red-600 [&_h1]:dark:text-red-400 [&_h2]:text-purple-600 [&_h2]:dark:text-purple-400 [&_h3]:text-green-600 [&_h3]:dark:text-green-400 [&_h4]:text-blue-600 [&_h4]:dark:text-blue-400 [&_strong]:text-gray-900 [&_strong]:dark:text-gray-100 [&_code]:bg-gray-200 [&_code]:dark:bg-gray-700 [&_pre]:bg-gray-100 [&_pre]:dark:bg-gray-800 leading-relaxed"
                    />
                  ) : (
                    msg.text
                  )}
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
