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
      },
      body: JSON.stringify({
        user_id,
        message,
      }),
    })

    console.log("Backend response status:", response.status)

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Backend API error:", errorText)
      throw new Error(`Backend API responded with status: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    console.log("Backend response data:", data)

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in fincoach chat API:", error)

    // Return a more specific error message
    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: "Failed to process fincoach chat request",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({ error: "Failed to process fincoach chat request" }, { status: 500 })
  }
}
