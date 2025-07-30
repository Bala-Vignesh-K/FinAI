import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    console.log("=== GOAL CHAT API START ===")
    console.log("Goal chat request:", { user_id, message })
    console.log("Backend URL:", process.env.BACKEND_URL)

    if (!message) {
      console.log("ERROR: No message provided")
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      console.log("ERROR: User not authenticated")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log("Authenticated user ID:", user.id)

    // Check if BACKEND_URL is configured
    if (!process.env.BACKEND_URL) {
      console.error("ERROR: BACKEND_URL environment variable is not set")
      return NextResponse.json(
        {
          reply:
            "The goal tracking service is not configured. However, I can still help you plan your financial goals! What would you like to save for? Please include the amount and timeline.",
        },
        { status: 200 },
      )
    }

    // Create an AbortController for timeout handling - increased to 30 seconds
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

    try {
      console.log("Making request to backend:", `${process.env.BACKEND_URL}/goal-chat`)

      const response = await fetch(`${process.env.BACKEND_URL}/goal_chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          user_id: user.id,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      console.log("Backend response status:", response.status)
      console.log("Backend response ok:", response.ok)
      console.log("Backend response headers:", Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const errorText = await response.text()
        console.error("Backend API error response:", errorText)
        console.error("Response status:", response.status)
        console.error("Response statusText:", response.statusText)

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

        // Check for specific error codes
        if (response.status === 404) {
          console.error("Backend endpoint not found - check if /goal-chat endpoint exists")
          return NextResponse.json(
            {
              reply:
                "The goal tracking service endpoint is not available. Let me help you with general goal planning instead! What financial target are you working towards?",
            },
            { status: 200 },
          )
        }

        if (response.status === 500) {
          console.error("Backend server error")
          return NextResponse.json(
            {
              reply:
                "The goal tracking service is experiencing issues. However, I can still help you plan your financial goals! What would you like to save for? Please include the amount and timeline.",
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
      console.log("Raw response text length:", responseText.length)
      console.log("Raw response text preview:", responseText.substring(0, 500) + "...")

      // Check if response is actually JSON
      const contentType = response.headers.get("content-type")
      console.log("Response content-type:", contentType)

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
            console.log("Using plain text response:", cleanText)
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
        console.log("Successfully parsed JSON response")
        console.log("Parsed response keys:", Object.keys(data))
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError)
        console.error("Response text that failed to parse:", responseText.substring(0, 1000))

        return NextResponse.json(
          {
            reply:
              "I received a response but couldn't process it properly. Let me help you with general goal planning instead! What financial goal would you like to work on? Please include the amount and your target timeline.",
          },
          { status: 200 },
        )
      }

      console.log("Parsed response data structure:", JSON.stringify(data, null, 2))

      // Handle different response formats
      let reply = ""

      if (data && typeof data === "object") {
        if (data.reply) {
          reply = data.reply
          console.log("Using 'reply' field from response")
        } else if (data.response) {
          reply = data.response
          console.log("Using 'response' field from response")
        } else if (data.message) {
          reply = data.message
          console.log("Using 'message' field from response")
        } else if (data.assistant) {
          reply = data.assistant
          console.log("Using 'assistant' field from response")
        } else if (data.user && data.assistant) {
          reply = data.assistant
          console.log("Using 'assistant' field from user/assistant pair")
        } else if (typeof data === "string") {
          reply = data
          console.log("Using string data as reply")
        } else {
          const possibleTextFields = ["text", "content", "answer", "result", "output"]
          for (const field of possibleTextFields) {
            if (data[field] && typeof data[field] === "string") {
              reply = data[field]
              console.log(`Using '${field}' field from response`)
              break
            }
          }

          if (!reply) {
            console.error("No recognizable reply field found in response:", Object.keys(data))
            console.error("Full response data:", JSON.stringify(data, null, 2))
            reply =
              "I received your message but couldn't extract a proper response. Could you try rephrasing your question about your financial goals?"
          }
        }
      } else if (typeof data === "string") {
        reply = data
        console.log("Using string data directly as reply")
      } else {
        console.error("Invalid response data structure:", data)
        reply = "I received an unexpected response format. Could you tell me more about your financial goal?"
      }

      // Ensure we have a valid reply
      if (!reply || typeof reply !== "string" || reply.trim().length === 0) {
        console.error("Empty or invalid reply generated")
        reply =
          "I received your message but couldn't generate a proper response about your goals. Could you try rephrasing your question?"
      }

      // Clean up the reply
      reply = reply.trim()

      console.log("Final reply being sent:", reply.substring(0, 200) + "...")
      console.log("=== GOAL CHAT API SUCCESS ===")

      return NextResponse.json({ reply })
    } catch (fetchError: any) {
      clearTimeout(timeoutId)

      console.error("=== FETCH ERROR ===")
      console.error("Error name:", fetchError.name)
      console.error("Error message:", fetchError.message)
      console.error("Error code:", fetchError.code)
      console.error("Error stack:", fetchError.stack)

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
        console.error("Connection refused or host not found - backend may be down")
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
    console.error("=== OUTER CATCH ERROR ===")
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
