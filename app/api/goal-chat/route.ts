import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    console.log("Goal chat request:", { user_id, message })

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Create an AbortController for timeout handling - increased to 30 seconds
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

    try {
      const response = await fetch("https://finapp-j49d.onrender.com/goal_chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: user.id,
          message: message,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      console.log("Backend response status:", response.status)
      console.log("Backend response ok:", response.ok)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("Backend API error response:", errorText)

        // Check if it's a timeout error from the backend
        if (errorText.includes("FUNCTION_INVOCATION_TIMEOUT") || errorText.includes("timeout")) {
          return NextResponse.json(
            {
              reply:
                "I'm taking a bit longer to process your goal right now. Let me help you directly! What financial goal would you like to work on? Please tell me the amount you want to save and your timeline.",
            },
            { status: 200 },
          )
        }

        return NextResponse.json(
          {
            reply:
              "I'm having trouble connecting to the goal tracking service right now. However, I can still help you plan your financial goals! What would you like to save for? Please include the amount and timeline.",
          },
          { status: 200 },
        )
      }

      const responseText = await response.text()
      console.log("Raw response text:", responseText.substring(0, 200) + "...")

      // Check if response is actually JSON
      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        console.error("Backend returned non-JSON response:", {
          contentType,
          responsePreview: responseText.substring(0, 500),
        })

        // Check if it's an HTML error page or timeout message
        if (
          responseText.includes("<html") ||
          responseText.includes("<!DOCTYPE") ||
          responseText.includes("FUNCTION_INVOCATION_TIMEOUT") ||
          responseText.includes("An error occurred with your deployment")
        ) {
          return NextResponse.json(
            {
              reply:
                "The goal tracking service is currently experiencing high load. Let me help you with goal planning directly! What's your savings target and timeline? For example: 'I want to save ₹50,000 for a vacation in 6 months'",
            },
            { status: 200 },
          )
        }

        // If it's plain text that might be useful
        if (responseText.length > 10 && responseText.length < 1000) {
          const cleanText = responseText.trim()
          if (cleanText && !cleanText.toLowerCase().includes("error") && !cleanText.toLowerCase().includes("timeout")) {
            return NextResponse.json({ reply: cleanText }, { status: 200 })
          }
        }

        return NextResponse.json(
          {
            reply:
              "I'm experiencing some technical difficulties with the goal service. However, I can still provide goal planning advice! What financial goal would you like to work towards?",
          },
          { status: 200 },
        )
      }

      // Try to parse as JSON
      let data
      try {
        data = JSON.parse(responseText)
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError)

        return NextResponse.json(
          {
            reply:
              "I received a response but couldn't process it properly. Let me help you with general goal planning instead! What financial goal would you like to work on? Please include the amount and your target timeline.",
          },
          { status: 200 },
        )
      }

      console.log("Parsed response data:", data)

      // Handle different response formats
      let reply = ""

      if (data && typeof data === "object") {
        if (data.reply) {
          reply = data.reply
        } else if (data.response) {
          reply = data.response
        } else if (data.message) {
          reply = data.message
        } else if (data.assistant) {
          reply = data.assistant
        } else if (data.user && data.assistant) {
          reply = data.assistant
        } else if (typeof data === "string") {
          reply = data
        } else {
          const possibleTextFields = ["text", "content", "answer", "result", "output"]
          for (const field of possibleTextFields) {
            if (data[field] && typeof data[field] === "string") {
              reply = data[field]
              break
            }
          }

          if (!reply) {
            console.error("No recognizable reply field found in response:", Object.keys(data))
            reply =
              "I received your message but couldn't extract a proper response. Could you try rephrasing your question about your financial goals?"
          }
        }
      } else if (typeof data === "string") {
        reply = data
      } else {
        console.error("Invalid response data structure:", data)
        reply = "I received an unexpected response format. Could you tell me more about your financial goal?"
      }

      // Ensure we have a valid reply
      if (!reply || typeof reply !== "string" || reply.trim().length === 0) {
        reply =
          "I received your message but couldn't generate a proper response about your goals. Could you try rephrasing your question?"
      }

      // Clean up the reply
      reply = reply.trim()

      console.log("Final reply being sent:", reply.substring(0, 200) + "...")

      return NextResponse.json({ reply })
    } catch (fetchError: any) {
      clearTimeout(timeoutId)

      // Handle specific fetch errors
      if (fetchError.name === "AbortError") {
        console.error("Request timed out after 30 seconds")
        return NextResponse.json(
          {
            reply:
              "The goal service is taking longer than usual to respond. Let me help you directly! What financial goal are you working towards? Please tell me the amount and your timeline (e.g., 'Save ₹1,00,000 for emergency fund in 12 months').",
          },
          { status: 200 },
        )
      }

      if (fetchError.code === "ECONNREFUSED" || fetchError.code === "ENOTFOUND") {
        return NextResponse.json(
          {
            reply:
              "I'm having trouble connecting to the goal tracking service. Let me help you with general goal planning instead! What financial target are you working towards?",
          },
          { status: 200 },
        )
      }

      throw fetchError // Re-throw to be caught by outer catch
    }
  } catch (error: any) {
    console.error("Error in goal chat API:", error)
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
      name: error instanceof Error ? error.name : "Unknown error type",
    })

    // Handle different types of errors with appropriate responses
    if (error.name === "AbortError" || error.code === "ETIMEDOUT") {
      return NextResponse.json(
        {
          reply:
            "The goal service is experiencing high load right now. Let me help you directly! What's your savings goal and timeline? For example: 'I want to save ₹75,000 for a new laptop in 8 months'",
        },
        { status: 200 },
      )
    }

    if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
      return NextResponse.json(
        {
          reply:
            "I'm having trouble connecting to the goal tracking service. Let me help you with general goal planning instead! What financial target are you working towards?",
        },
        { status: 200 },
      )
    }

    if (error.message && error.message.includes("JSON")) {
      return NextResponse.json(
        {
          reply:
            "I'm experiencing some technical difficulties with the goal tracking service. However, I can still provide general goal advice! What would you like to save for?",
        },
        { status: 200 },
      )
    }

    // Generic fallback
    return NextResponse.json(
      {
        reply:
          "I'm experiencing technical difficulties with the goal tracking service right now. However, I can still help you plan your financial goals! What would you like to save for? Please include the amount and your target timeline.",
      },
      { status: 500 },
    )
  }
}
