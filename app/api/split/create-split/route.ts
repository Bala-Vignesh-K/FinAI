import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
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
    console.log("Received request body:", body)

    const { group_id, description, amount, paid_by, date, split_method, participants, original_expense_id } = body

    // Validate required fields
    if (!group_id || !description || !amount || !paid_by || !date || !participants || participants.length === 0) {
      console.log("Missing required fields:", {
        group_id: !!group_id,
        description: !!description,
        amount: !!amount,
        paid_by: !!paid_by,
        date: !!date,
        participants: participants?.length || 0,
      })
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Validate that the user is a member of the group
    const { data: membership, error: membershipError } = await supabase
      .from("split_group_members")
      .select("id")
      .eq("group_id", group_id)
      .eq("user_id", user.id)
      .single()

    if (membershipError || !membership) {
      return NextResponse.json({ error: "You are not a member of this group" }, { status: 403 })
    }

    // Get the paid_by user's name
    const { data: paidByProfile, error: paidByError } = await supabase
      .from("user_profiles")
      .select("full_name")
      .eq("user_id", paid_by)
      .single()

    if (paidByError || !paidByProfile) {
      return NextResponse.json({ error: "Invalid paid_by user" }, { status: 400 })
    }

    // Create the split expense
    const { data: splitExpense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        group_id,
        description,
        total_amount: amount,
        paid_by,
        paid_by_name: paidByProfile.full_name,
        expense_date: date,
        created_by: user.id,
        original_expense_id,
      })
      .select()
      .single()

    if (expenseError) {
      console.error("Error creating split expense:", expenseError)
      return NextResponse.json({ error: "Failed to create split expense" }, { status: 500 })
    }

    // Create participant records
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: splitExpense.id,
      user_id: participant.user_id,
      user_name: participant.user_name || "Unknown User",
      amount_owed: participant.amount,
      percentage: participant.percentage,
      shares: participant.shares,
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)

      // Clean up the expense if participant creation fails
      await supabase.from("split_expenses").delete().eq("id", splitExpense.id)

      return NextResponse.json({ error: "Failed to create split participants" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      expense: splitExpense,
      message: "Split created successfully",
    })
  } catch (error) {
    console.error("Error in create-split API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
