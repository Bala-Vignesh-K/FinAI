import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await getCurrentUser()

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
    const timeoutId = setTimeout(() => controller.abort(), 120000)

    try {
      const requestPayload = {
        user_id: authenticatedUserId, // Use authenticated user ID instead of user.id
        message: message,
      }

      const response = await fetch("https://finapp-j49d.onrender.com/finadvisor_chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Backend responded with status: ${response.status}, body: ${errorText}`)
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
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
