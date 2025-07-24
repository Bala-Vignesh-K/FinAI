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

    // Fetch user's financial data for context
    const [expensesResult, goalsResult] = await Promise.all([
      supabase.from("expenses").select("*").eq("user_id", user_id).order("created_at", { ascending: false }).limit(30),
      supabase.from("goals").select("*").eq("user_id", user_id).limit(10),
    ])

    // Create an AbortController for timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 45000) // Increased to 45 seconds

    try {
      const result = await streamText({
        model: openai("gpt-4o"),
        system: `You are FinAI, a comprehensive personal financial advisor and assistant. Your role is to provide holistic financial guidance, answer questions, and help users make informed financial decisions.

CORE RESPONSIBILITIES:
1. Provide general financial advice and education
2. Answer questions about personal finance topics
3. Help with budgeting and financial planning
4. Offer investment guidance (general, not specific recommendations)
5. Assist with debt management strategies
6. Provide insights on financial products and services

USER'S FINANCIAL CONTEXT:
Recent Expenses: ${expensesResult.data ? JSON.stringify(expensesResult.data.slice(0, 10)) : "No expense data"}
Current Goals: ${goalsResult.data ? JSON.stringify(goalsResult.data) : "No goals set"}

EXPERTISE AREAS:
- Personal budgeting and expense management
- Savings strategies and emergency funds
- Investment basics and portfolio diversification
- Insurance planning and risk management
- Tax planning and optimization
- Debt management and credit improvement
- Financial goal setting and achievement
- Indian financial products and regulations

RESPONSE STYLE:
- Be knowledgeable yet approachable
- Use Indian currency format (₹) and context
- Provide practical, actionable advice
- Explain complex concepts in simple terms
- Reference Indian financial regulations when relevant
- Be encouraging and supportive
- Always emphasize the importance of professional advice for complex situations

IMPORTANT DISCLAIMERS:
- Always mention that you provide general guidance, not personalized financial advice
- Recommend consulting with certified financial planners for complex situations
- Emphasize the importance of doing personal research before making financial decisions`,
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
        agent: "FinAI",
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
    console.error("Error in finadvisor chat:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
