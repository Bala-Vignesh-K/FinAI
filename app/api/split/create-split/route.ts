import { NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"

// POST /api/split/create-split
// Body: {
//   group_id: string,
//   original_expense_id?: string | null,
//   description: string,
//   total_amount: number,
//   expense_date: string, // ISO date
//   paid_by_mobile: string,
//   participants: Array<{ mobile_number: string; amount_owed: number }>
// }
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      group_id?: string
      original_expense_id?: string | null
      description?: string
      total_amount?: number
      expense_date?: string
      paid_by_mobile?: string
      participants?: { mobile_number: string; amount_owed: number }[]
    }

    const groupId = body.group_id?.trim()
    const description = (body.description || "").trim()
    const totalAmount = Number(body.total_amount || 0)
    const expenseDate = body.expense_date || new Date().toISOString().slice(0, 10)
    const paidByMobile = (body.paid_by_mobile || "").trim()
    const parts = body.participants || []

    if (!groupId || !description || !totalAmount || !paidByMobile || parts.length === 0) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 })
    }

    const supa = createServerSupabase()
    const {
      data: { user },
      error: authErr,
    } = await supa.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createAdminClient(process.env.SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string)

    // Ensure requester is a member of the group
    const { data: requesterIsMember, error: requesterErr } = await admin
      .from("split_group_members")
      .select("id")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .maybeSingle()
    if (requesterErr) throw requesterErr
    if (!requesterIsMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    // Resolve paid_by
    const { data: paidByProfile, error: paidByErr } = await admin
      .from("user_profiles")
      .select("id,full_name")
      .eq("mobile_number", paidByMobile)
      .single()
    if (paidByErr) return NextResponse.json({ error: "Payer not found" }, { status: 400 })

    // Insert split_expenses
    const { data: splitExpense, error: splitErr } = await admin
      .from("split_expenses")
      .insert({
        group_id: groupId,
        original_expense_id: body.original_expense_id || null,
        description,
        total_amount: totalAmount,
        paid_by: paidByProfile.id,
        paid_by_name: paidByProfile.full_name,
        expense_date: expenseDate,
        created_by: user.id,
      })
      .select("id")
      .single()
    if (splitErr) throw splitErr

    const splitExpenseId = splitExpense.id as string

    // Resolve participant profiles by mobile
    const mobileList = parts.map((p) => p.mobile_number)
    const { data: participantProfiles, error: partProfilesErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .in("mobile_number", mobileList)
    if (partProfilesErr) throw partProfilesErr

    // Map mobile -> profile
    const map = new Map(participantProfiles.map((p) => [p.mobile_number, p]))

    // Build participant rows
    const participantRows = parts
      .map((p) => {
        const prof = map.get(p.mobile_number)
        if (!prof) return null
        return {
          split_expense_id: splitExpenseId,
          user_id: prof.id,
          user_name: prof.full_name,
          amount_owed: Number(p.amount_owed || 0),
          is_settled: false,
        }
      })
      .filter(Boolean) as any[]

    if (participantRows.length === 0) {
      return NextResponse.json({ error: "No valid participants" }, { status: 400 })
    }

    const { error: insertPartsErr } = await admin.from("split_expense_participants").insert(participantRows)
    if (insertPartsErr) throw insertPartsErr

    return NextResponse.json({ ok: true, split_expense_id: splitExpenseId }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create split" }, { status: 500 })
  }
}
