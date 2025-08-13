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
    const { description, totalAmount, groupId, paidBy, paidByName, expenseDate, participants, originalExpenseId } = body

    // Validate required fields
    if (!description || !totalAmount || !groupId || !paidBy || !participants || participants.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create the split expense
    const { data: splitExpense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        description,
        total_amount: totalAmount,
        group_id: groupId,
        paid_by: paidBy,
        paid_by_name: paidByName,
        expense_date: expenseDate,
        original_expense_id: originalExpenseId,
      })
      .select()
      .single()

    if (expenseError) {
      console.error("Error creating split expense:", expenseError)
      return NextResponse.json({ error: "Failed to create split expense" }, { status: 500 })
    }

    // Create participant records
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: splitExpense.id, // Use the actual split expense ID
      user_id: participant.userId,
      user_name: participant.userName,
      amount_owed: participant.amount,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)
      // Clean up the expense if participants creation fails
      await supabase.from("split_expenses").delete().eq("id", splitExpense.id)
      return NextResponse.json({ error: "Failed to create split participants" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      splitExpense,
    })
  } catch (error) {
    console.error("Error in create-split:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
