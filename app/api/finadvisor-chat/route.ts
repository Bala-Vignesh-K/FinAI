import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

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
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 120000)

    try {
      const response = await fetch("https://finapp-j49d.onrender.com/fincoach_chat", {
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

      if (!response.ok) {
        throw new Error(`Backend responded with status: ${response.status}`)
      }

      const data = await response.json()

      // Store the message pair in the database
      await supabase.from("user_message_pairs").insert({
        user_id: user.id,
        agent: "FinAdvisorAgent",
        message_pair: {
          user: message,
          assistant: data.reply || "No response received",
        },
      })

      return NextResponse.json({ reply: data.reply })
    } catch (error: any) {
      clearTimeout(timeoutId)
      if (error.name === "AbortError") {
        return NextResponse.json({ error: "Request timeout" }, { status: 408 })
      }
      throw error
    }
  } catch (error) {
    console.error("Error in finadvisor chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
