import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { expenseId, description, totalAmount, paidBy, paidByName, expenseDate, participants } = body

    // Validate required fields
    if (
      !expenseId ||
      !description ||
      !totalAmount ||
      !paidBy ||
      !paidByName ||
      !participants ||
      participants.length === 0
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate that all participants have amounts (not percentages)
    const totalParticipantAmount = participants.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
    if (Math.abs(totalParticipantAmount - totalAmount) > 0.01) {
      return NextResponse.json({ error: "Participant amounts don't match total amount" }, { status: 400 })
    }

    // Get the existing expense to find original_expense_id and group_id
    const { data: existingExpense, error: fetchError } = await supabase
      .from("split_expenses")
      .select("original_expense_id, group_id")
      .eq("id", expenseId)
      .single()

    if (fetchError || !existingExpense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
    }

    // Update the split expense record
    const { error: expenseError } = await supabase
      .from("split_expenses")
      .update({
        description,
        total_amount: totalAmount,
        paid_by: paidBy,
        paid_by_name: paidByName,
        expense_date: expenseDate,
      })
      .eq("id", expenseId)

    if (expenseError) {
      if (expenseError.code === "23505" && expenseError.message?.includes("expenses_unique")) {
        return NextResponse.json(
          {
            error:
              "A transaction with the same description already exists for this date. Please change the description to continue.",
          },
          { status: 400 },
        )
      }
      console.error("Error updating split expense:", expenseError)
      return NextResponse.json({ error: "Failed to update split expense" }, { status: 500 })
    }

    // Delete existing participants
    const { error: deleteError } = await supabase
      .from("split_expense_participants")
      .delete()
      .eq("split_expense_id", existingExpense.original_expense_id)

    if (deleteError) {
      console.error("Error deleting existing participants:", deleteError)
      return NextResponse.json({ error: "Failed to update participants" }, { status: 500 })
    }

    const participantUserIds = participants.map((p: any) => p.userId)
    const { data: groupMembers, error: groupMembersError } = await supabase
      .from("split_group_members")
      .select("user_id, user_name")
      .eq("group_id", existingExpense.group_id)
      .in("user_id", participantUserIds)

    if (groupMembersError) {
      console.error("Error getting group members:", groupMembersError)
      return NextResponse.json({ error: "Failed to get participant names" }, { status: 500 })
    }

    // Create a map of user_id to user_name for quick lookup
    const userIdToNameMap =
      groupMembers?.reduce((acc: any, member: any) => {
        acc[member.user_id] = member.user_name
        return acc
      }, {}) || {}

    // Create new participant records with names from group members
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: existingExpense.original_expense_id,
      user_id: participant.userId,
      user_name: userIdToNameMap[participant.userId] || "Unknown User", // Get user_name from split_group_members
      amount_owed: participant.amount,
      is_settled: false,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating new participants:", participantsError)
      return NextResponse.json({ error: "Failed to update split participants" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Split updated successfully",
    })
  } catch (error) {
    console.error("Error in update-split API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
