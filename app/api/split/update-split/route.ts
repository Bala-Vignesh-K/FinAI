import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function PUT(request: NextRequest) {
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

    const { expenseId, groupId, description, total_amount, expense_date, paid_by_mobile, participants } =
      await request.json()

    // Validate required fields
    if (
      !expenseId ||
      !groupId ||
      !description?.trim() ||
      !total_amount ||
      !expense_date ||
      !paid_by_mobile ||
      !participants
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (total_amount <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 })
    }

    if (Object.keys(participants).length === 0) {
      return NextResponse.json({ error: "At least one participant is required" }, { status: 400 })
    }

    // Verify expense exists and get original_expense_id
    const { data: existingExpense, error: expenseCheckError } = await supabase
      .from("split_expenses")
      .select("id, group_id, original_expense_id")
      .eq("id", expenseId)
      .eq("group_id", groupId)
      .single()

    if (expenseCheckError || !existingExpense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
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

    // Update the split expense
    const { error: expenseError } = await supabase
      .from("split_expenses")
      .update({
        description: description.trim(),
        total_amount,
        expense_date,
        paid_by: paidByUser.user_id,
        paid_by_name: paidByUser.full_name,
      })
      .eq("id", expenseId)

    if (expenseError) {
      console.error("Expense update error:", expenseError)
      return NextResponse.json({ error: "Failed to update expense" }, { status: 500 })
    }

    // Delete existing participants
    const { error: deleteError } = await supabase
      .from("split_expense_participants")
      .delete()
      .eq("split_expense_id", existingExpense.original_expense_id)

    if (deleteError) {
      console.error("Delete participants error:", deleteError)
      return NextResponse.json({ error: "Failed to update participants" }, { status: 500 })
    }

    // Create new participants with calculated amounts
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
        split_expense_id: existingExpense.original_expense_id,
        user_id: participant.user_id,
        user_name: participant.full_name,
        amount_owed: amount,
        is_settled: false,
      })
    }

    if (participants_data.length === 0) {
      return NextResponse.json({ error: "No valid participants found" }, { status: 400 })
    }

    // Insert new participants
    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participants_data)

    if (participantsError) {
      console.error("Participants creation error:", participantsError)
      return NextResponse.json({ error: "Failed to update split participants" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      expense: {
        id: expenseId,
        description: description.trim(),
        total_amount,
        participants: participants_data.length,
      },
    })
  } catch (error) {
    console.error("Update split error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
