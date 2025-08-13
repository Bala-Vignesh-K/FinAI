import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { group_id, description, amount, paid_by, date, split_method, participants, original_expense_id } = body

    // Validate required fields
    if (!group_id || !description || !amount || !paid_by || !date || !participants?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create the split expense record
    const { data: splitExpense, error: splitError } = await supabase
      .from("split_expenses")
      .insert({
        group_id,
        description,
        total_amount: Number.parseFloat(amount),
        paid_by,
        expense_date: date,
        split_method,
        created_by: user.id,
        original_expense_id,
      })
      .select()
      .single()

    if (splitError) {
      console.error("Error creating split expense:", splitError)
      return NextResponse.json({ error: "Failed to create split expense" }, { status: 500 })
    }

    // Create participant records
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: splitExpense.id,
      user_id: participant.user_id,
      amount_owed: Number.parseFloat(participant.amount),
      percentage: participant.percentage ? Number.parseFloat(participant.percentage) : null,
      shares: participant.shares ? Number.parseInt(participant.shares) : null,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)
      // Clean up the split expense if participants creation fails
      await supabase.from("split_expenses").delete().eq("id", splitExpense.id)
      return NextResponse.json({ error: "Failed to create split participants" }, { status: 500 })
    }

    return NextResponse.json({ success: true, splitExpense })
  } catch (error) {
    console.error("Error in create-split API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
