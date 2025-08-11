import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { description, amount, paidBy, participants, groupId, expenseDate } = await request.json()

    if (!description || !amount || !paidBy || !participants || !groupId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Get payer profile using user_id instead of id
    const { data: payerProfile, error: payerError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name")
      .eq("user_id", paidBy)
      .single()

    if (payerError || !payerProfile) {
      return NextResponse.json({ error: "Payer not found" }, { status: 400 })
    }

    // Create the expense
    const { data: expense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        group_id: groupId,
        description,
        total_amount: Number.parseFloat(amount),
        paid_by: payerProfile.user_id, // Use user_id instead of id
        paid_by_name: payerProfile.full_name,
        expense_date: expenseDate || new Date().toISOString().split("T")[0],
      })
      .select()
      .single()

    if (expenseError) {
      console.error("Error creating expense:", expenseError)
      return NextResponse.json({ error: "Failed to create expense" }, { status: 500 })
    }

    // Update the expense with original_expense_id
    const { error: updateError } = await supabase
      .from("split_expenses")
      .update({ original_expense_id: expense.id })
      .eq("id", expense.id)

    if (updateError) {
      console.error("Error updating original_expense_id:", updateError)
    }

    // Create participants
    const participantData = participants.map((participant: any) => ({
      split_expense_id: expense.id,
      user_id: participant.user_id,
      user_name: participant.user_name,
      amount_owed: Number.parseFloat(participant.amount_owed),
      is_settled: false,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantData)

    if (participantsError) {
      console.error("Participants creation error:", participantsError)
      // Clean up the expense if participants creation fails
      await supabase.from("split_expenses").delete().eq("id", expense.id)
      return NextResponse.json({ error: "Failed to create split shares" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      expense: {
        id: expense.id,
        description: expense.description,
        total_amount: expense.total_amount,
      },
    })
  } catch (error) {
    console.error("Create split error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
