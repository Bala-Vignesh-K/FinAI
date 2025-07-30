"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Paperclip, Send, Loader2 } from "lucide-react"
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

  let processedText = text

  // Handle JSON table format BEFORE HTML escaping
  // Look for JSON objects that contain a "table" property
  const jsonTableRegex = /\{\s*"table"\s*:\s*\{[^}]*"title"[^}]*"headers"[^}]*"rows"[^}]*\}[^}]*\}/g

  processedText = processedText.replace(jsonTableRegex, (match) => {
    try {
      // Try to parse the JSON directly
      const jsonData = JSON.parse(match)

      if (jsonData.table && jsonData.table.headers && jsonData.table.rows) {
        const { title, headers, rows, summary } = jsonData.table

        let tableHtml =
          '<div class="my-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">'

        // Add title if present
        if (title) {
          tableHtml += `<div class="px-4 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600"><h3 class="text-sm font-semibold text-gray-800 dark:text-gray-200">${title}</h3></div>`
        }

        // Add scrollable table container
        tableHtml += '<div class="overflow-x-auto">'
        tableHtml += '<table class="w-full min-w-full">'

        // Add headers
        tableHtml += '<thead class="bg-gray-100 dark:bg-gray-700">'
        tableHtml += "<tr>"
        headers.forEach((header) => {
          tableHtml += `<th class="px-3 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider whitespace-nowrap">${header}</th>`
        })
        tableHtml += "</tr>"
        tableHtml += "</thead>"

        // Add rows
        tableHtml += '<tbody class="divide-y divide-gray-200 dark:divide-gray-600">'
        rows.forEach((row, index) => {
          const bgClass = index % 2 === 0 ? "bg-white dark:bg-gray-800" : "bg-gray-50 dark:bg-gray-750"
          tableHtml += `<tr class="${bgClass}">`
          row.forEach((cell) => {
            tableHtml += `<td class="px-3 py-2 text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap">${cell}</td>`
          })
          tableHtml += "</tr>"
        })
        tableHtml += "</tbody>"
        tableHtml += "</table>"
        tableHtml += "</div>" // Close scrollable container

        // Add summary if present
        if (summary) {
          tableHtml += `<div class="px-4 py-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600"><p class="text-xs text-gray-600 dark:text-gray-400 font-medium">${summary}</p></div>`
        }

        tableHtml += "</div>"
        return tableHtml
      }
    } catch (e) {
      console.error("JSON parsing error:", e)
      // If JSON parsing fails, try a more flexible approach
      try {
        // Look for the table structure manually
        const titleMatch = match.match(/"title":\s*"([^"]*)"/)
        const headersMatch = match.match(/"headers":\s*\[([^\]]*)\]/)
        const rowsMatch = match.match(/"rows":\s*\[([^\]]*(?:\][^\]]*)*)\]/)
        const summaryMatch = match.match(/"summary":\s*"([^"]*)"/)

        if (headersMatch && rowsMatch) {
          const title = titleMatch ? titleMatch[1] : ""
          const summary = summaryMatch ? summaryMatch[1] : ""

          // Parse headers
          const headers = headersMatch[1].split(",").map((h) => h.trim().replace(/"/g, ""))

          // Parse rows (this is more complex due to nested arrays)
          const rowsStr = rowsMatch[1]
          const rows = []
          let currentRow = []
          let inQuotes = false
          let currentCell = ""
          let bracketCount = 0

          for (let i = 0; i < rowsStr.length; i++) {
            const char = rowsStr[i]

            if (char === '"' && rowsStr[i - 1] !== "\\") {
              inQuotes = !inQuotes
            } else if (char === "[" && !inQuotes) {
              bracketCount++
              if (bracketCount === 1) continue
            } else if (char === "]" && !inQuotes) {
              bracketCount--
              if (bracketCount === 0) {
                if (currentCell.trim()) {
                  currentRow.push(currentCell.trim().replace(/"/g, ""))
                }
                if (currentRow.length > 0) {
                  rows.push(currentRow)
                }
                currentRow = []
                currentCell = ""
                continue
              }
            } else if (char === "," && !inQuotes && bracketCount === 1) {
              currentRow.push(currentCell.trim().replace(/"/g, ""))
              currentCell = ""
              continue
            }

            if (bracketCount > 0) {
              currentCell += char
            }
          }

          // Generate table HTML
          let tableHtml =
            '<div class="my-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">'

          if (title) {
            tableHtml += `<div class="px-4 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600"><h3 class="text-sm font-semibold text-gray-800 dark:text-gray-200">${title}</h3></div>`
          }

          tableHtml += '<div class="overflow-x-auto">'
          tableHtml += '<table class="w-full min-w-full">'
          tableHtml += '<thead class="bg-gray-100 dark:bg-gray-700"><tr>'

          headers.forEach((header) => {
            tableHtml += `<th class="px-3 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider whitespace-nowrap">${header}</th>`
          })

          tableHtml += "</tr></thead>"
          tableHtml += '<tbody class="divide-y divide-gray-200 dark:divide-gray-600">'

          rows.forEach((row, index) => {
            const bgClass = index % 2 === 0 ? "bg-white dark:bg-gray-800" : "bg-gray-50 dark:bg-gray-750"
            tableHtml += `<tr class="${bgClass}">`
            row.forEach((cell) => {
              tableHtml += `<td class="px-3 py-2 text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap">${cell}</td>`
            })
            tableHtml += "</tr>"
          })

          tableHtml += "</tbody></table></div>"

          if (summary) {
            tableHtml += `<div class="px-4 py-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600"><p class="text-xs text-gray-600 dark:text-gray-400 font-medium">${summary}</p></div>`
          }

          tableHtml += "</div>"
          return tableHtml
        }
      } catch (fallbackError) {
        console.error("Fallback parsing error:", fallbackError)
      }
    }
    return match
  })

  // Now escape HTML to prevent XSS
  processedText = processedText.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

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
    return `<div class="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg my-3 font-mono text-sm border-l-4 border-blue-500 leading-relaxed"><strong class="text-blue-700 dark:text-blue-300">Formula:</strong> <span class="text-blue-800 dark:text-blue-200">${cleanFormula}</span></div>`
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

  // Handle markdown headers with proper hierarchy and spacing
  processedText = processedText.replace(
    /^#{4}\s+(.*$)/gm,
    '<h4 class="text-sm font-semibold mt-4 mb-2 text-blue-600 dark:text-blue-400 border-b border-blue-200 dark:border-blue-800 pb-1 leading-relaxed">$1</h4>',
  )
  processedText = processedText.replace(
    /^#{3}\s+(.*$)/gm,
    '<h3 class="text-base font-bold mt-5 mb-3 text-green-600 dark:text-green-400 border-b border-green-200 dark:border-green-800 pb-1 leading-relaxed">$1</h3>',
  )
  processedText = processedText.replace(
    /^#{2}\s+(.*$)/gm,
    '<h2 class="text-lg font-bold mt-6 mb-3 text-purple-600 dark:text-purple-400 border-b border-purple-200 dark:border-purple-800 pb-1 leading-relaxed">$1</h2>',
  )
  processedText = processedText.replace(
    /^#{1}\s+(.*$)/gm,
    '<h1 class="text-xl font-bold mt-6 mb-4 text-red-600 dark:text-red-400 border-b-2 border-red-200 dark:border-red-800 pb-2 leading-relaxed">$1</h1>',
  )

  // Handle **bold** text
  processedText = processedText.replace(
    /\*\*(.*?)\*\*/g,
    "<strong class='font-bold text-gray-900 dark:text-gray-100'>$1</strong>",
  )

  // Handle *italic* text
  processedText = processedText.replace(/\*(.*?)\*/g, "<em class='italic text-gray-800 dark:text-gray-200'>$1</em>")

  // Handle numbered lists with enhanced styling and spacing
  processedText = processedText.replace(
    /^(\d+)\.\s+(.*$)/gm,
    '<div class="ml-4 mb-3 flex items-start leading-relaxed"><span class="font-bold text-blue-600 dark:text-blue-400 mr-3 min-w-[1.5rem] bg-blue-100 dark:bg-blue-900/30 rounded-full w-6 h-6 flex items-center justify-center text-xs">$1</span><span class="text-gray-800 dark:text-gray-200 flex-1 text-sm leading-relaxed">$2</span></div>',
  )

  // Handle bullet points with enhanced styling and spacing
  processedText = processedText.replace(
    /^[-•]\s+(.*$)/gm,
    '<div class="ml-4 mb-2 flex items-start leading-relaxed"><span class="text-green-600 dark:text-green-400 mr-3 font-bold text-base leading-none">•</span><span class="text-gray-800 dark:text-gray-200 flex-1 text-sm leading-relaxed">$1</span></div>',
  )

  // Handle code blocks with syntax highlighting and better spacing
  processedText = processedText.replace(
    /```([\s\S]*?)```/g,
    '<div class="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg my-4 border border-gray-200 dark:border-gray-700 overflow-x-auto"><pre class="font-mono text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed">$1</pre></div>',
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
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline break-all">$1</a>',
  )

  // Handle email addresses
  processedText = processedText.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    '<a href="mailto:$&" class="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline">$&</a>',
  )

  // Enhanced financial formatting
  processedText = processedText.replace(
    /₹([\d,]+(?:\.\d+)?)/g,
    '<span class="font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded">₹$1</span>',
  )

  // Handle percentage formatting
  processedText = processedText.replace(
    /(\d+(?:\.\d+)?)%/g,
    '<span class="font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">$1%</span>',
  )

  // Handle years and dates - but avoid years inside HTML tags (like URLs)
  processedText = processedText.replace(
    /(?<!<[^>]*)\b(20\d{2})\b(?![^<]*>)/g,
    '<span class="font-medium text-purple-600 dark:text-purple-400">$1</span>',
  )

  // Handle large numbers (lakhs, crores)
  processedText = processedText.replace(
    /\b(\d+(?:\.\d+)?)\s*(lakh|crore|lakhs|crores)\b/gi,
    '<span class="font-semibold text-orange-600 dark:text-orange-400">$1 $2</span>',
  )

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
    <Card className="flex h-full flex-col cred-card bg-transparent border-0 shadow-none">
      <ScrollArea className="flex-1 p-2 lg:pb-32" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] sm:max-w-[80%] ${msg.sender === "user" ? "ml-auto" : "mr-auto"}`}>
                <div
                  className={`rounded-2xl px-4 py-3 ${
                    msg.sender === "user" ? "bg-zinc-800 text-gray-200" : "bg-transparent text-foreground"
                  }`}
                >
                  {msg.sender === "ai" ? (
                    <div
                      dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.text) }}
                      className="prose prose-sm max-w-none text-gray-800 dark:text-gray-200 leading-relaxed [&_h1]:text-red-600 [&_h1]:dark:text-red-400 [&_h2]:text-purple-600 [&_h2]:dark:text-purple-400 [&_h3]:text-green-600 [&_h3]:dark:text-green-400 [&_h4]:text-blue-600 [&_h4]:dark:text-blue-400 [&_strong]:text-gray-900 [&_strong]:dark:text-gray-100 [&_code]:bg-gray-200 [&_code]:dark:bg-gray-700 [&_pre]:bg-gray-100 [&_pre]:dark:bg-gray-800"
                    />
                  ) : (
                    <div className="leading-relaxed text-base">{msg.text}</div>
                  )}
                </div>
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

      <div className="flex items-center gap-2 border-t p-2 bg-muted/20 lg:fixed lg:bottom-0 lg:left-0 lg:right-0 lg:z-10 lg:bg-background/95 lg:backdrop-blur-sm lg:border-t lg:p-8 lg:mb-8">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:bg-muted/50 h-8 w-8 lg:h-12 lg:w-12">
          <Paperclip className="h-4 w-4 lg:h-5 lg:w-5" />
          <span className="sr-only">Attach file</span>
        </Button>
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSend()}
          placeholder={placeholder}
          disabled={isLoading}
          className="flex-1 border-0 bg-background/50 focus-visible:ring-1 focus-visible:ring-green-500 h-8 lg:h-12 lg:bg-background lg:border lg:border-input"
        />
        <Button
          onClick={handleSend}
          size="icon"
          disabled={isLoading || !inputValue.trim()}
          className="cred-button bg-green-500 hover:bg-green-600 text-white h-8 w-8 lg:h-12 lg:w-12"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin lg:h-5 lg:w-5" />
          ) : (
            <Send className="h-4 w-4 lg:h-5 lg:w-5" />
          )}
          <span className="sr-only">Send message</span>
        </Button>
      </div>
    </Card>
  )
}
