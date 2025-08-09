import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const mobile = req.nextUrl.searchParams.get("mobile")
    if (!mobile) return NextResponse.json({ error: "mobile required" }, { status: 400 })

    const { data, error } = await supabase
      .from("user_profiles")
      .select("user_id, full_name, email, mobile_number")
      .eq("mobile_number", mobile)
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 404 })

    return NextResponse.json({ user: data })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
