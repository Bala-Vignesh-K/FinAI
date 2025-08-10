import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL as string
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string

const admin = createClient(supabaseUrl, serviceKey)

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get("q") || "").trim()
    if (!q) return NextResponse.json({ users: [] }, { status: 200 })

    // Authenticate requester (must be logged-in)
    const accessToken =
      cookies().get("sb-access-token")?.value ||
      cookies().get("supabase-auth-token")?.value ||
      cookies().get("sb-access-token.0")?.value || // auth-helpers may suffix .0
      ""

    if (!accessToken) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { data: authUser, error: authErr } = await admin.auth.getUser(accessToken)
    if (authErr || !authUser?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Partial search by mobile number, return public info only
    const { data, error } = await admin
      .from("user_profiles")
      .select("full_name,mobile_number")
      .ilike("mobile_number", `%${q}%`)
      .limit(20)

    if (error) throw error

    return NextResponse.json({ users: data || [] }, { status: 200 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
