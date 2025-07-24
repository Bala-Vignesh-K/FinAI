import { type NextRequest, NextResponse } from "next/server"
import { streamText } from "ai"
import { openai } from "@ai-sdk/openai"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const { user_id, message } = await request.json()

    if (!user_id || !message) {
      return NextResponse.json({ error: "Missing user_id or message" }, { status: 400 })
    }

    const supabase = createClient()

    // Create an AbortController for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 45000) // Increased to 45 seconds

    try {
      const result = await streamText({
        model: openai("gpt-4o"),
        system: `You are GoalAdvisorAI, a specialized financial goal-setting assistant. Your role is to help users create, track, and achieve their financial goals.

CORE RESPONSIBILITIES:
1. Help users set SMART financial goals (Specific, Measurable, Achievable, Relevant, Time-bound)
2. Create detailed goal entries in the database when users express goal intentions
3. Provide actionable advice for achieving financial goals
4. Track progress and celebrate milestones
5. Offer motivation and course correction when needed

GOAL CREATION PROCESS:
When a user expresses a financial goal, extract these details:
- Goal name (clear, specific)
- Target amount (in ₹)
- Timeline/due date
- Current savings (if mentioned, otherwise 0)
- Purpose/description

EXAMPLE INTERACTIONS:
User: "I want to save ₹50,000 for a vacation in 6 months"
You should:
1. Acknowledge the goal
2. Create the goal with: name="Vacation Fund", target_amount=50000, due_date=6 months from now
3. Provide a savings plan (₹8,334 per month)
4. Offer tips for achieving this goal

GOAL DATABASE STRUCTURE:
- name: string (goal title)
- description: string (purpose/details)
- target_amount: number (in ₹)
- current_amount: number (default 0)
- start_date: date (today)
- due_date: date (calculated from timeline)
- milestones: JSON object with percentage-based milestones
- user_id: string

RESPONSE STYLE:
- Be encouraging and supportive
- Use Indian currency format (₹)
- Provide specific, actionable advice
- Break down large goals into smaller steps
- Celebrate progress and milestones

Always aim to create concrete, trackable goals in the database when users express financial aspirations.`,
        prompt: message,
        abortSignal: controller.signal,
      })

      clearTimeout(timeoutId)

      let fullResponse = ""
      for await (const chunk of result.textStream) {
        fullResponse += chunk
      }

      // Store the conversation in the database
      await supabase.from("user_message_pairs").insert({
        user_id: user_id,
        message_pair: {
          user: message,
          assistant: fullResponse,
        },
        agent: "GoalAdvisorAI",
      })

      return NextResponse.json({ reply: fullResponse })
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
