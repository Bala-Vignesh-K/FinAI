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

    // Fetch user's expense data for context
    const { data: expenses } = await supabase
      .from("expenses")
      .select("*")
      .eq("user_id", user_id)
      .order("created_at", { ascending: false })
      .limit(50)

    // Create an AbortController for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 45000) // Increased to 45 seconds

    try {
      const result = await streamText({
        model: openai("gpt-4o"),
        system: `You are InsightsAI, a specialized financial insights and analytics assistant. Your role is to help users understand their spending patterns, identify trends, and make informed financial decisions.

CORE RESPONSIBILITIES:
1. Analyze spending patterns and trends
2. Provide personalized financial insights
3. Identify areas for potential savings
4. Offer budgeting recommendations
5. Help users understand their financial behavior

USER'S RECENT EXPENSES DATA:
${expenses ? JSON.stringify(expenses.slice(0, 20)) : "No expense data available"}

ANALYSIS CAPABILITIES:
- Spending by category breakdown
- Monthly/weekly spending trends
- Unusual spending patterns
- Budget vs actual analysis
- Savings opportunities identification
- Financial health assessment

RESPONSE STYLE:
- Be analytical yet easy to understand
- Use Indian currency format (₹)
- Provide specific, data-driven insights
- Offer actionable recommendations
- Use charts/graphs descriptions when helpful
- Be encouraging about financial progress

When users ask about their spending, provide detailed analysis based on their actual transaction data. If no data is available, guide them on how to connect their accounts or manually track expenses.`,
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
        agent: "InsightsAI",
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
    console.error("Error in insights chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
