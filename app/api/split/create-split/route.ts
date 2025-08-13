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
    const {
      description,
      totalAmount,
      groupId,
      paidBy,
      paidByName,
      expenseDate,
      participants,
      originalExpenseId, // This will be provided if splitting an existing expense
    } = body

    // Validate required fields
    if (
      !description ||
      !totalAmount ||
      !groupId ||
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

    // Generate a unique ID for this split expense
    const splitExpenseId = crypto.randomUUID()

    // Use provided originalExpenseId or create new one using splitExpenseId
    const finalOriginalExpenseId = originalExpenseId || splitExpenseId

    // Create the split expense record
    const { data: splitExpense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        id: splitExpenseId,
        group_id: groupId,
        description,
        total_amount: totalAmount,
        paid_by: paidBy,
        paid_by_name: paidByName,
        expense_date: expenseDate || new Date().toISOString().split("T")[0],
        original_expense_id: finalOriginalExpenseId,
      })
      .select()
      .single()

    if (expenseError) {
      console.error("Error creating split expense:", expenseError)
      return NextResponse.json({ error: "Failed to create split expense" }, { status: 500 })
    }

    // Create participant records - use splitExpenseId for the foreign key
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: splitExpenseId, // Use the actual split expense ID for foreign key
      user_id: participant.userId,
      user_name: participant.userName,
      amount_owed: participant.amount, // Store the calculated amount, not percentage
      is_settled: false,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)
      // Clean up the expense record if participants creation failed
      await supabase.from("split_expenses").delete().eq("id", splitExpenseId)
      return NextResponse.json({ error: "Failed to create split participants" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      splitExpense,
      message: "Split created successfully",
    })
  } catch (error) {
    console.error("Error in create-split API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
