import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    console.log("Fincoach chat request:", { user_id, message })

    if (!user_id || !message) {
      console.error("Missing required fields:", { user_id: !!user_id, message: !!message })
      return NextResponse.json({ error: "Missing user_id or message" }, { status: 400 })
    }

    console.log("Making request to backend API...")

    const response = await fetch("https://finapp-j49d.onrender.com/fincoach_chat", {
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
      console.error("Backend API error:", errorText)

      // Return a user-friendly error message instead of throwing
      return NextResponse.json(
        {
          reply:
            "I'm currently experiencing some technical difficulties. Please try again in a moment, or contact support if the issue persists.",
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
            "I received your message but couldn't generate a proper response. Please try rephrasing your question.",
        },
        { status: 200 },
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in fincoach chat API:", error)

    // Return a user-friendly error message instead of a 500 error
    return NextResponse.json(
      {
        reply: "I'm having trouble processing your request right now. Please try again later.",
      },
      { status: 200 },
    )
  }
}
