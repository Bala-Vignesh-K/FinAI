import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { group_id, description, amount, paid_by, date, participants, original_expense_id } = body

    // Validate required fields
    if (!group_id || !description || !amount || !paid_by || !date || !participants || participants.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const supabase = await createClient()

    // Validate user exists by checking if paid_by is a member of the group
    const { data: memberCheck, error: memberCheckError } = await supabase
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", group_id)
      .eq("user_id", paid_by)
      .single()

    if (memberCheckError || !memberCheck) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const currentUserId = paid_by

    // Get user profile for paid_by_name
    const { data: paidByProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("full_name")
      .eq("user_id", paid_by)
      .single()

    if (profileError) {
      return NextResponse.json({ error: "Failed to get user profile" }, { status: 400 })
    }

    // Create split expense
    const { data: splitExpense, error: expenseError } = await supabase
      .from("split_expenses")
      .insert({
        group_id,
        description,
        total_amount: Number.parseFloat(amount),
        paid_by,
        paid_by_name: paidByProfile.full_name,
        expense_date: date,
        original_expense_id,
        created_by: currentUserId,
      })
      .select()
      .single()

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
      console.error("Error creating split expense:", expenseError)
      return NextResponse.json({ error: "Failed to create split expense" }, { status: 500 })
    }

    // Update the original_expense_id only if it wasn't provided (i.e., not from an expense)
    // If original_expense_id was provided, it means user selected an existing expense from insights page
    // If not provided, set it to the split expense's own ID
    if (!original_expense_id) {
      const { error: updateError } = await supabase
        .from("split_expenses")
        .update({ original_expense_id: splitExpense.id })
        .eq("id", splitExpense.id)

      if (updateError) {
        console.error("Error updating original_expense_id:", updateError)
        // Don't fail the entire operation for this
      }
    }

    // since group members have their names stored when they join the group
    const participantUserIds = participants.map((p: any) => p.user_id)
    const { data: groupMembers, error: groupMembersError } = await supabase
      .from("split_group_members")
      .select("user_id, user_name")
      .eq("group_id", group_id)
      .in("user_id", participantUserIds)

    if (groupMembersError) {
      console.error("Error getting group members:", groupMembersError)
      // Clean up the expense if group members fetch fails
      await supabase.from("split_expenses").delete().eq("id", splitExpense.id)
      return NextResponse.json({ error: "Failed to get participant names" }, { status: 500 })
    }

    // Create a map of user_id to user_name for quick lookup
    const userIdToNameMap =
      groupMembers?.reduce((acc: any, member: any) => {
        acc[member.user_id] = member.user_name
        return acc
      }, {}) || {}

    // Create participant records with user_name populated from group members
    const participantRecords = participants.map((participant: any) => ({
      split_expense_id: splitExpense.id,
      user_id: participant.user_id,
      user_name: userIdToNameMap[participant.user_id] || "Unknown User", // Get user_name from split_group_members
      amount_owed: Number.parseFloat(participant.amount),
    }))

    const { error: participantsError } = await supabase.from("split_expense_participants").insert(participantRecords)

    if (participantsError) {
      console.error("Error creating participants:", participantsError)
      // Clean up the expense if participant creation fails
      await supabase.from("split_expenses").delete().eq("id", splitExpense.id)
      return NextResponse.json({ error: "Failed to create participants" }, { status: 500 })
    }

    return NextResponse.json({ success: true, splitExpense })
  } catch (error) {
    console.error("Error in create-split API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
