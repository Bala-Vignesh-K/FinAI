import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const { user_id, message } = await request.json()

    if (!user_id || !message) {
      return NextResponse.json({ error: "Missing user_id or message" }, { status: 400 })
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
          user_id,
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

      // Store the message pair in the database
      const supabase = createClient()
      const messagePair = {
        user: message,
        assistant: data.reply,
      }

      const { error: insertError } = await supabase.from("user_message_pairs").insert({
        user_id: user_id,
        message_pair: messagePair,
        agent: "GoalAdvisorAI",
      })

      if (insertError) {
        console.error("Error storing message pair:", insertError)
      }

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
