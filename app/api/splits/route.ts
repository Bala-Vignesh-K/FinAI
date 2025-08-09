import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { group_id, expense_id, description, amount, date, paid_by, shares } = body as {
      group_id: string
      expense_id?: string | null
      description: string
      amount: number
      date: string
      paid_by: string
      shares: { user_id: string; share_type: string; share_value: number; amount: number }[]
    }

    if (!group_id || !description || !amount || !date || !paid_by || !Array.isArray(shares) || shares.length === 0) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Create split
    const { data: split, error } = await supabase
      .from("splits")
      .insert({ group_id, created_by: user.id, expense_id, description, amount, date, paid_by })
      .select()
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    // Insert shares
    const payload = shares.map((s) => ({
      split_id: split.id,
      user_id: s.user_id,
      share_type: s.share_type,
      share_value: s.share_value,
      amount: s.amount,
    }))
    const { error: shErr } = await supabase.from("split_shares").insert(payload)
    if (shErr) return NextResponse.json({ error: shErr.message }, { status: 400 })

    return NextResponse.json({ split_id: split.id })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
