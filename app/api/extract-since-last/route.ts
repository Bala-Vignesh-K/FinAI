import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id } = body

    if (!user_id) {
      return NextResponse.json({ error: "Missing user_id" }, { status: 400 })
    }

    const response = await fetch(`https://finapp-j49d.onrender.com/extract_since_last/${user_id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ user_id }),
    })

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      return NextResponse.json(
        { error: `Backend responded ${response.status}`, details: text },
        { status: 502 },
      )
    }

    // Proxy JSON back to client
    const data = await response.json().catch(() => ({}))
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error in extract-since-last API:", error)
    return NextResponse.json({ error: "Failed to process extract since last request" }, { status: 500 })
  }
}


