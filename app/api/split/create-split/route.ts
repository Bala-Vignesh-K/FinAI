import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient } from "@supabase/supabase-js"

type ParticipantsMap = Record<string, number> // mobile_number -> amount_owed

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const groupId: string = body?.groupId
    const description: string = (body?.description || "").trim()
    const total_amount: number = Number(body?.total_amount || 0)
    const expense_date: string = body?.expense_date
    const paid_by_mobile: string = body?.paid_by_mobile
    const participants: ParticipantsMap = body?.participants || {}
    const original_expense_id: string | null = body?.original_expense_id || null

    if (!groupId || !description || total_amount <= 0 || !expense_date || !paid_by_mobile) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const cookieStore = cookies()
    const supa = createServerClient(cookieStore)
    const {
      data: { user },
    } = await supa.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

    // Ensure requester is a member of the group
    const { data: requesterMember, error: rmErr } = await admin
      .from("split_group_members")
      .select("user_id")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .maybeSingle()
    if (rmErr) throw rmErr
    if (!requesterMember) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

    // Resolve mobiles -> users
    const mobiles = Object.keys(participants)
    if (mobiles.length === 0) return NextResponse.json({ error: "No participants" }, { status: 400 })

    const { data: users, error: usersErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .in("mobile_number", [...new Set([paid_by_mobile, ...mobiles])])
    if (usersErr) throw usersErr

    const byMobile = new Map(users.map((u) => [u.mobile_number, u]))
    const paidBy = byMobile.get(paid_by_mobile)
    if (!paidBy) return NextResponse.json({ error: "Payer not found" }, { status: 400 })

    // Insert split_expenses
    const { data: exp, error: expErr } = await admin
      .from("split_expenses")
      .insert({
        group_id: groupId,
        description,
        total_amount,
        expense_date,
        paid_by_user_id: paidBy.id,
        paid_by_name: paidBy.full_name,
        original_expense_id,
      })
      .select("id")
      .single()
    if (expErr) throw expErr

    // Prepare participants: positive amount = owes, 0 for payer (we track owes only)
    const rows = mobiles
      .map((m) => {
        const u = byMobile.get(m)
        return {
          split_expense_id: exp.id,
          user_id: u?.id,
          user_name: u?.full_name,
          amount_owed: Number(participants[m] || 0),
          is_settled: false,
        }
      })
      .filter((r) => !!r.user_id)

    // Ensure we don't include payer here; if included with 0 we keep it harmless
    const { error: partErr } = await admin.from("split_expense_participants").insert(rows)
    if (partErr) throw partErr

    return NextResponse.json({ ok: true, id: exp.id })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create split" }, { status: 500 })
  }
}
