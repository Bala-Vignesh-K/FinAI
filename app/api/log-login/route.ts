import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const { user_id, page_visited } = await request.json()

    if (!user_id || !page_visited) {
      return NextResponse.json({ error: "Missing required fields: user_id and page_visited" }, { status: 400 })
    }

    const supabase = await createClient()

    // Insert login record
    const { error } = await supabase.from("login_history").insert({
      user_id,
      page_visited,
      login_timestamp: new Date().toISOString(),
    })

    if (error) {
      console.error("Error logging login:", error)
      return NextResponse.json({ error: "Failed to log login" }, { status: 500 })
    }

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error("Error in log-login API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
