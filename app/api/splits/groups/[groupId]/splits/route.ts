import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(_: Request, { params }: { params: { groupId: string } }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: splits, error } = await supabase
      .from("splits")
      .select("id, description, amount, date, paid_by, created_at")
      .eq("group_id", params.groupId)
      .order("created_at", { ascending: false })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    // Load shares per split
    const ids = (splits || []).map((s) => s.id)
    const { data: shares } = await supabase.from("split_shares").select("split_id, user_id, amount").in("split_id", ids)
    const shareMap = new Map<string, { user_id: string; amount: number }[]>()
    ;(shares || []).forEach((sh) => {
      const arr = shareMap.get(sh.split_id) || []
      arr.push({ user_id: sh.user_id, amount: Number(sh.amount || 0) })
      shareMap.set(sh.split_id, arr)
    })

    const shaped = (splits || []).map((s) => ({
      ...s,
      shares: shareMap.get(s.id) || [],
    }))

    return NextResponse.json({ splits: shaped })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
