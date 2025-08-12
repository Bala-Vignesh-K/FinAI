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

    const { groupId, description, total_amount, expense_date, paid_by_mobile, participants, original_expense_id } =
      await request.json()

    // Validate required fields
    if (!groupId || !description?.trim() || !total_amount || !expense_date || !paid_by_mobile || !participants) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (total_amount <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 })
    }

    if (Object.keys(participants).length === 0) {
      return NextResponse.json({ error: "At least one participant is required" }, { status: 400 })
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

    // Get user_id for the person who paid
    const { data: paidByUser, error: paidByError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name")
      .eq("mobile_number", paid_by_mobile)
      .single()

    if (paidByError || !paidByUser) {
      return NextResponse.json({ error: "Paid by user not found" }, { status: 400 })
    }

    // Create the split expense
    const { data: expense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        group_id: groupId,
        description: description.trim(),
        total_amount,
        expense_date,
        paid_by: paidByUser.user_id,
        paid_by_name: paidByUser.full_name,
        original_expense_id: original_expense_id || null,
      })
      .select("id")
      .single()

    if (expenseError || !expense) {
      console.error("Expense creation error:", expenseError)
      return NextResponse.json({ error: "Failed to create expense" }, { status: 500 })
    }

    // If no original_expense_id was provided, use the created expense id
    const finalOriginalExpenseId = original_expense_id || expense.id

    // Update the split expense with the final original_expense_id
    const { error: updateError } = await supabase
      .from("split_expenses")
      .update({ original_expense_id: finalOriginalExpenseId })
      .eq("id", expense.id)

    if (updateError) {
      console.error("Expense update error:", updateError)
      return NextResponse.json({ error: "Failed to update expense" }, { status: 500 })
    }

    // Create participants with calculated amounts
    const participants_data = []
    for (const [mobile_number, amount] of Object.entries(participants)) {
      if (typeof amount !== "number" || amount <= 0) continue

      // Get user_id for this participant
      const { data: participant, error: participantError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name")
        .eq("mobile_number", mobile_number)
        .single()

      if (participantError || !participant) {
        console.error(`Participant not found: ${mobile_number}`)
        continue
      }

      participants_data.push({
        split_expense_id: finalOriginalExpenseId,
        user_id: participant.user_id,
        user_name: participant.full_name,
        amount_owed: amount,
        is_settled: false,
      })
    }

    if (participants_data.length === 0) {
      return NextResponse.json({ error: "No valid participants found" }, { status: 400 })
    }

    // Insert participants
    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participants_data)

    if (participantsError) {
      console.error("Participants creation error:", participantsError)
      return NextResponse.json({ error: "Failed to create split participants" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      expense: {
        id: expense.id,
        description: description.trim(),
        total_amount,
        participants: participants_data.length,
      },
    })
  } catch (error) {
    console.error("Create split error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
