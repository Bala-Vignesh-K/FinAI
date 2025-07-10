import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    console.log("Goal chat request:", { user_id, message })

    if (!user_id || !message) {
      console.error("Missing required fields:", { user_id: !!user_id, message: !!message })
      return NextResponse.json({ error: "Missing user_id or message" }, { status: 400 })
    }

    console.log("Making request to backend API...")

    const response = await fetch("https://finapp-j49d.onrender.com/goal_chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "FinAI-NextJS-App/1.0",
      },
      body: JSON.stringify({
        user_id,
        message,
      }),
      cache: "no-store",
    })

    console.log("Backend response status:", response.status)
    console.log("Backend response ok:", response.ok)
    console.log("Backend response headers:", Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Backend API error response:", errorText)
      console.error("Response status:", response.status)
      console.error("Response statusText:", response.statusText)

      return NextResponse.json(
        {
          reply: `I'm having trouble connecting to the goal tracking service right now. However, I can still help you plan your financial goals! What would you like to save for? Please include the amount and timeline, and I'll provide general guidance.`,
        },
        { status: 200 },
      )
    }

    // Get response text first to check content type
    const responseText = await response.text()
    console.log("Raw response text:", responseText.substring(0, 200) + "...")
    console.log("Response content-type:", response.headers.get("content-type"))

    // Check if response is actually JSON
    const contentType = response.headers.get("content-type")
    if (!contentType || !contentType.includes("application/json")) {
      console.error("Backend returned non-JSON response:", {
        contentType,
        responsePreview: responseText.substring(0, 500),
      })

      // Check if it's an HTML error page
      if (responseText.includes("<html") || responseText.includes("<!DOCTYPE")) {
        return NextResponse.json(
          {
            reply:
              "The goal tracking service is currently experiencing technical difficulties. I can still help you with general goal planning! What financial goal would you like to work on?",
          },
          { status: 200 },
        )
      }

      // If it's plain text that might be useful
      if (responseText.length > 10 && responseText.length < 1000) {
        const cleanText = responseText.trim()
        if (cleanText && !cleanText.includes("error") && !cleanText.includes("Error")) {
          return NextResponse.json(
            {
              reply: cleanText,
            },
            { status: 200 },
          )
        }
      }

      return NextResponse.json(
        {
          reply:
            "I received a response from the goal service, but couldn't understand the format. Let me help you with your financial goals anyway! What are you trying to save for?",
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
      console.error("Response text was:", responseText.substring(0, 500))

      // If JSON parsing fails, but we have text content, try to extract useful information
      if (responseText && responseText.length > 0) {
        // Remove any leading/trailing whitespace and special characters
        const cleanText = responseText
          .replace(/^[^a-zA-Z]*/, "") // Remove leading non-alphabetic characters
          .replace(/[^a-zA-Z]*$/, "") // Remove trailing non-alphabetic characters
          .trim()

        if (cleanText.length > 10 && cleanText.length < 2000) {
          return NextResponse.json(
            {
              reply: cleanText,
            },
            { status: 200 },
          )
        }
      }

      return NextResponse.json(
        {
          reply:
            "I received a response from the goal service, but couldn't parse it properly. Let me help you with general goal planning instead! What financial goal would you like to work on?",
        },
        { status: 200 },
      )
    }

    console.log("Parsed response data:", data)

    // Handle different response formats
    let reply = ""

    if (data && typeof data === "object") {
      // Check for different possible response structures
      if (data.reply) {
        reply = data.reply
      } else if (data.response) {
        reply = data.response
      } else if (data.message) {
        reply = data.message
      } else if (data.assistant) {
        // Handle the case where backend returns {user: "...", assistant: "..."}
        reply = data.assistant
      } else if (data.user && data.assistant) {
        // Handle the full conversation format
        reply = data.assistant
      } else if (typeof data === "string") {
        reply = data
      } else {
        // Try to extract any text content from the object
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
  } catch (error: any) {
    console.error("Error in goal chat API:", error)
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
      name: error instanceof Error ? error.name : "Unknown error type",
    })

    // Check if it's a network error
    if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
      return NextResponse.json(
        {
          reply:
            "I'm having trouble connecting to the goal tracking service. Let me help you with general goal planning instead! What financial target are you working towards?",
        },
        { status: 200 },
      )
    }

    // Check if it's a timeout error
    if (error.name === "AbortError" || error.code === "ETIMEDOUT") {
      return NextResponse.json(
        {
          reply:
            "The goal service is taking too long to respond. Let me help you directly! What's your savings goal and timeline?",
        },
        { status: 200 },
      )
    }

    // Check if it's a JSON parsing error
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
          "I'm experiencing technical difficulties with the goal tracking service. However, I can still provide general goal advice! What would you like to save for?",
      },
      { status: 200 },
    )
  }
}
