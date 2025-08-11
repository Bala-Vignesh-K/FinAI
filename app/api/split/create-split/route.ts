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
    const { groupId, description, totalAmount, expenseDate, paidBy, participants } = body

    // Validate required fields
    if (!groupId || !description || !totalAmount || !expenseDate || !paidBy || !participants?.length) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify user is a member of the group
    const { data: membership, error: membershipError } = await supabase
      .from("split_group_members")
      .select("id")
      .eq("group_id", groupId)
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

    // Create the expense record
    const { data: expense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        group_id: groupId,
        description,
        total_amount: totalAmount,
        expense_date: expenseDate,
        paid_by: payerProfile.user_id, // Use user_id instead of id
        paid_by_name: payerProfile.full_name,
        created_by: user.id,
        original_expense_id: null, // Will be updated after participants are created
      })
      .select("id")
      .single()

    if (expenseError || !expense) {
      console.error("Error creating expense:", expenseError)
      return NextResponse.json({ error: "Failed to create expense" }, { status: 500 })
    }

    // Create participant records
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: expense.id,
      user_id: participant.userId,
      user_name: participant.userName,
      amount_owed: participant.amount,
      is_settled: false,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)
      // Clean up the expense record if participants failed
      await supabase.from("split_expenses").delete().eq("id", expense.id)
      return NextResponse.json({ error: "Failed to create split shares" }, { status: 500 })
    }

    // Update the original_expense_id to match the expense id
    const { error: updateError } = await supabase
      .from("split_expenses")
      .update({ original_expense_id: expense.id })
      .eq("id", expense.id)

    if (updateError) {
      console.error("Error updating original_expense_id:", updateError)
    }

    return NextResponse.json({ success: true, expenseId: expense.id })
  } catch (error: any) {
    console.error("Error in create-split:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}
