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

    const body = await request.json()
    const { expenseId, description, totalAmount, expenseDate, paidBy, participants } = body

    // Validate required fields
    if (!expenseId || !description || !totalAmount || !expenseDate || !paidBy || !participants?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Get the existing expense to verify permissions
    const { data: existingExpense, error: expenseError } = await supabase
      .from("split_expenses")
      .select("group_id, created_by")
      .eq("id", expenseId)
      .single()

    if (expenseError || !existingExpense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
    }

    // Verify user is a member of the group
    const { data: membership, error: membershipError } = await supabase
      .from("split_group_members")
      .select("id")
      .eq("group_id", existingExpense.group_id)
      .eq("user_id", user.id)
      .single()

    if (membershipError || !membership) {
      return NextResponse.json({ error: "You are not a member of this group" }, { status: 403 })
    }

    // Get payer profile to get the name
    const { data: payerProfile, error: payerError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name")
      .eq("user_id", paidBy)
      .single()

    if (payerError || !payerProfile) {
      return NextResponse.json({ error: "Payer not found" }, { status: 400 })
    }

    // Update the expense record
    const { error: updateExpenseError } = await supabase
      .from("split_expenses")
      .update({
        description,
        total_amount: totalAmount,
        expense_date: expenseDate,
        paid_by: payerProfile.user_id, // Use user_id instead of id
        paid_by_name: payerProfile.full_name,
        original_expense_id: expenseId,
      })
      .eq("id", expenseId)

    if (updateExpenseError) {
      console.error("Error updating expense:", updateExpenseError)
      return NextResponse.json({ error: "Failed to update expense" }, { status: 500 })
    }

    // Delete existing participants
    const { error: deleteParticipantsError } = await supabase
      .from("split_expense_participants")
      .delete()
      .eq("split_expense_id", expenseId)

    if (deleteParticipantsError) {
      console.error("Error deleting participants:", deleteParticipantsError)
      return NextResponse.json({ error: "Failed to update participants" }, { status: 500 })
    }

    // Create new participant records
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: expenseId,
      user_id: participant.userId,
      user_name: participant.userName,
      amount_owed: participant.amount,
      is_settled: false,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)
      return NextResponse.json({ error: "Failed to update split shares" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Error in update-split:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
