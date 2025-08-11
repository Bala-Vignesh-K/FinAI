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

    const { expenseId, description, amount, paidBy, participants, expenseDate } = await request.json()

    if (!expenseId || !description || !amount || !paidBy || !participants) {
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

    // Update the expense
    const { error: expenseError } = await supabase
      .from("split_expenses")
      .update({
        description,
        total_amount: Number.parseFloat(amount),
        paid_by: payerProfile.user_id, // Use user_id instead of id
        paid_by_name: payerProfile.full_name,
        expense_date: expenseDate || new Date().toISOString().split("T")[0],
      })
      .eq("id", expenseId)

    if (expenseError) {
      console.error("Error updating expense:", expenseError)
      return NextResponse.json({ error: "Failed to update expense" }, { status: 500 })
    }

    // Delete existing participants
    const { error: deleteError } = await supabase
      .from("split_expense_participants")
      .delete()
      .eq("split_expense_id", expenseId)

    if (deleteError) {
      console.error("Error deleting participants:", deleteError)
      return NextResponse.json({ error: "Failed to update participants" }, { status: 500 })
    }

    // Create new participants
    const participantData = participants.map((participant: any) => ({
      split_expense_id: expenseId,
      user_id: participant.user_id,
      user_name: participant.user_name,
      amount_owed: Number.parseFloat(participant.amount_owed),
      is_settled: false,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantData)

    if (participantsError) {
      console.error("Participants creation error:", participantsError)
      return NextResponse.json({ error: "Failed to update split shares" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Expense updated successfully",
    })
  } catch (error) {
    console.error("Update split error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
