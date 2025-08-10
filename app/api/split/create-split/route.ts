import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL as string
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string
const admin = createClient(supabaseUrl, serviceKey)

type ParticipantInput = { mobile_number: string; amount_owed: number }

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const group_id: string = body?.group_id
    const description: string = (body?.description || "").trim()
    const total_amount: number = Number(body?.total_amount || 0)
    const expense_date: string = body?.expense_date
    const paid_by_mobile: string = body?.paid_by_mobile
    const original_expense_id: string | null = body?.original_expense_id ?? null
    const participants: ParticipantInput[] = Array.isArray(body?.participants) ? body.participants : []

    if (!group_id || !description || !total_amount || !expense_date || !paid_by_mobile || participants.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Auth
    const accessToken =
      cookies().get("sb-access-token")?.value ||
      cookies().get("supabase-auth-token")?.value ||
      cookies().get("sb-access-token.0")?.value ||
      ""
    if (!accessToken) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { data: auth, error: authErr } = await admin.auth.getUser(accessToken)
    if (authErr || !auth?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const currentUserId = auth.user.id

    // Resolve paid_by
    const { data: payer } = await admin
      .from("user_profiles")
      .select("id,full_name")
      .eq("mobile_number", paid_by_mobile)
      .single()
    if (!payer) return NextResponse.json({ error: "Payer not found" }, { status: 404 })

    // Insert split_expenses
    const { data: split, error: sErr } = await admin
      .from("split_expenses")
      .insert({
        group_id,
        original_expense_id: original_expense_id || null,
        description,
        total_amount,
        paid_by: payer.id,
        paid_by_name: payer.full_name,
        expense_date,
        created_by: currentUserId,
      })
      .select("id")
      .single()
    if (sErr) throw sErr

    // Resolve participants by mobile and insert rows
    const mobiles = participants.map((p) => p.mobile_number)
    const { data: users, error: uErr } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .in("mobile_number", mobiles)
    if (uErr) throw uErr

    const lookup = new Map(users?.map((u) => [u.mobile_number, u]) || [])
    const rows = participants
      .map((p) => {
        const u = lookup.get(p.mobile_number)
        if (!u) return null
        return {
          split_expense_id: split.id,
          user_id: u.id,
          user_name: u.full_name,
          amount_owed: Number(p.amount_owed || 0),
          is_settled: false,
        }
      })
      .filter(Boolean)

    if ((rows as any[]).length === 0) {
      return NextResponse.json({ error: "No valid participants" }, { status: 400 })
    }

    const { error: prErr } = await admin.from("split_expense_participants").insert(rows as any[])
    if (prErr) throw prErr

    return NextResponse.json({ ok: true, split_expense_id: split.id }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to create split" }, { status: 500 })
  }
}
