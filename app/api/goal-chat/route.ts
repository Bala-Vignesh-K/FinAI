import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    if (!message) {
      return NextResponse.json({ error: "Missing message" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    let authenticatedUserId: string

    if (authError || !user) {
      // Check if this is a test user request
      if (user_id === "2f927718-c143-46d4-8a3b-bae60ff47cd0") {
        authenticatedUserId = user_id
      } else {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    } else {
      authenticatedUserId = user.id
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 120000) // 30 second timeout

    try {
      const response = await fetch("https://finapp-j49d.onrender.com/goal_chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: authenticatedUserId, // Use authenticated user's ID instead of request body user_id
          message,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        console.error(`Backend responded with status: ${response.status}`)
        const errorText = await response.text()
        console.error(`Backend error response: ${errorText}`)
        throw new Error(`Backend responded with status: ${response.status}`)
      }

      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        const responseText = await response.text()
        console.error("Backend returned non-JSON response:", responseText)
        throw new Error("Backend returned invalid response format")
      }

      const data = await response.json()

      return NextResponse.json({ reply: data.reply })
    } catch (error: any) {
      clearTimeout(timeoutId)
      if (error.name === "AbortError") {
        return NextResponse.json({ error: "Request timeout" }, { status: 408 })
      }
      throw error
    }
  } catch (error) {
    console.error("Error in goal chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
