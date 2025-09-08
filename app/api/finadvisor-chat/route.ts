import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id, message } = body

    console.log("[v0] Finadvisor API - Request body:", { user_id, message })

    if (!message) {
      console.log("[v0] Finadvisor API - Error: Message is required")
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await getCurrentUser()

    console.log("[v0] Finadvisor API - Auth result:", { user: user?.id, authError })

    let authenticatedUserId: string

    if (authError || !user) {
      // Check if this is a test user request
      if (user_id === "ebee87df-5b7a-4077-98a0-c1322609e0a0") {
        console.log("[v0] Finadvisor API - Using test user ID from request body")
        authenticatedUserId = user_id
      } else {
        console.log("[v0] Finadvisor API - Error: Unauthorized")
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
      console.log("[v0] Finadvisor API - Making external API call with payload:", requestPayload)

      const response = await fetch("https://finapp-j49d.onrender.com/finadvisor_chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      console.log("[v0] Finadvisor API - External API response status:", response.status)
      console.log("[v0] Finadvisor API - External API response ok:", response.ok)

      if (!response.ok) {
        const errorText = await response.text()
        console.log("[v0] Finadvisor API - External API error response:", errorText)
        throw new Error(`Backend responded with status: ${response.status}, body: ${errorText}`)
      }

      const data = await response.json()
      console.log("[v0] Finadvisor API - External API success response:", data)

      return NextResponse.json({ reply: data.reply })
    } catch (error: any) {
      clearTimeout(timeoutId)
      console.log("[v0] Finadvisor API - Fetch error:", error.message, error.name)
      if (error.name === "AbortError") {
        console.log("[v0] Finadvisor API - Request timeout")
        return NextResponse.json({ error: "Request timeout" }, { status: 408 })
      }
      throw error
    }
  } catch (error) {
    console.error("[v0] Finadvisor API - General error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
