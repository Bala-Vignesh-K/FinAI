import { type NextRequest, NextResponse } from "next/server"
import { AbortController } from "node-fetch"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    if (!user_id || !message) {
      return NextResponse.json({ error: "Missing user_id or message" }, { status: 400 })
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60000) // 60 second timeout

    const response = await fetch("https://finapp-j49d.onrender.com/finadvisor_chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ user_id, message }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Backend API error (finadvisor_chat):", errorText)
      return NextResponse.json(
        {
          reply: "I'm currently experiencing some technical difficulties. Please try again.",
        },
        { status: 200 },
      )
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in finadvisor-chat API:", error)
    return NextResponse.json(
      {
        reply: "I'm having trouble processing your request right now.",
      },
      { status: 200 },
    )
  }
}
