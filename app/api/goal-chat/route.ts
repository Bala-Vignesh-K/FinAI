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
      },
      body: JSON.stringify({
        user_id,
        message,
      }),
    })

    console.log("Backend response status:", response.status)
    console.log("Backend response headers:", Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Backend API error response:", errorText)
      console.error("Response status:", response.status)
      console.error("Response statusText:", response.statusText)

      // Return a user-friendly error message instead of throwing
      return NextResponse.json(
        {
          reply:
            "I'm currently experiencing some technical difficulties with goal tracking. Please try again in a moment, or contact support if the issue persists.",
        },
        { status: 200 },
      )
    }

    // Check if the response is JSON
    const contentType = response.headers.get("content-type")
    if (!contentType || !contentType.includes("application/json")) {
      const textResponse = await response.text()
      console.error("Backend returned non-JSON response:", textResponse)

      return NextResponse.json(
        {
          reply:
            "I received your message but got an unexpected response format. Please try rephrasing your question about your financial goals.",
        },
        { status: 200 },
      )
    }

    const data = await response.json()
    console.log("Backend response data:", data)

    // Ensure the response has the expected format
    if (!data.reply) {
      console.error("Backend response missing 'reply' field:", data)
      return NextResponse.json(
        {
          reply:
            "I received your message but couldn't generate a proper response about your goals. Please try rephrasing your question.",
        },
        { status: 200 },
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in goal chat API:", error)
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : "No stack trace",
    })

    // Return a user-friendly error message instead of a 500 error
    return NextResponse.json(
      {
        reply: "I'm having trouble processing your goal-related request right now. Please try again later.",
      },
      { status: 200 },
    )
  }
}
