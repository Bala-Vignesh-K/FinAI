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
    const { groupId, description, total_amount, expense_date, paid_by_mobile, participants, original_expense_id } = body

    // Validate required fields
    if (!groupId || !description || !total_amount || !expense_date || !paid_by_mobile || !participants) {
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

    // Get the payer's user_id and name from mobile number - use user_id not id
    const { data: payerProfile, error: payerError } = await supabase
      .from("user_profiles")
      .select("user_id, full_name")
      .eq("mobile_number", paid_by_mobile)
      .single()

    if (payerError || !payerProfile) {
      return NextResponse.json({ error: "Payer not found" }, { status: 400 })
    }

    // Create the expense - use user_id for paid_by field
    const { data: expense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        group_id: groupId,
        description,
        total_amount,
        expense_date,
        paid_by: payerProfile.user_id, // Use user_id instead of id
        paid_by_name: payerProfile.full_name,
        original_expense_id: original_expense_id,
      })
      .select("id")
      .single()

    if (expenseError || !expense) {
      console.error("Error creating expense:", expenseError)
      return NextResponse.json({ error: "Failed to create expense" }, { status: 500 })
    }

    // Create participants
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
        split_expense_id: expense.id,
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
      console.error("Error creating participants:", participantsError)
      return NextResponse.json({ error: "Failed to create participants" }, { status: 500 })
    }

    return NextResponse.json({ success: true, expenseId: expense.id })
  } catch (error) {
    console.error("Error creating split:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
