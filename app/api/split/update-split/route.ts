import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function PUT(request: NextRequest) {
  try {
    const supabase = createClient()

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { expenseId, groupId, description, total_amount, expense_date, paid_by_mobile, participants } = body

    // Validate required fields
    if (!expenseId || !groupId || !description || !total_amount || !expense_date || !paid_by_mobile || !participants) {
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

    // Verify the expense exists and belongs to the group
    const { data: existingExpense, error: expenseCheckError } = await supabase
      .from("split_expenses")
      .select("id")
      .eq("id", expenseId)
      .eq("group_id", groupId)
      .single()

    if (expenseCheckError || !existingExpense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
    }

    // Get the payer's user_id and name from mobile number - use user_id not id
    const { data: payerProfile, error: payerError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name")
      .eq("mobile_number", paid_by_mobile)
      .single()

    if (payerError || !payerProfile) {
      return NextResponse.json({ error: "Payer not found" }, { status: 400 })
    }

    // Update the expense - use user_id for paid_by field
    const { error: updateExpenseError } = await supabase
      .from("split_expenses")
      .update({
        description,
        total_amount,
        expense_date,
        paid_by: payerProfile.user_id, // Use user_id instead of id
        paid_by_name: payerProfile.full_name,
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
      console.error("Error deleting existing participants:", deleteParticipantsError)
      return NextResponse.json({ error: "Failed to update participants" }, { status: 500 })
    }

    // Create new participants
    const participantRecords = []
    for (const [mobile_number, amount_owed] of Object.entries(participants)) {
      // Get user details for this mobile number - use user_id not id
      const { data: userProfile, error: userError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name")
        .eq("mobile_number", mobile_number)
        .single()

      if (userError || !userProfile) {
        console.error(`User not found for mobile: ${mobile_number}`)
        continue
      }

      participantRecords.push({
        split_expense_id: expenseId,
        user_id: userProfile.user_id, // Use user_id instead of id
        user_name: userProfile.full_name,
        amount_owed: Number(amount_owed),
        is_settled: false,
      })
    }

    if (participantRecords.length === 0) {
      return NextResponse.json({ error: "No valid participants found" }, { status: 400 })
    }

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating new participants:", participantsError)
      return NextResponse.json({ error: "Failed to update participants" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating split:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
