import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient as createServerClient } from "@/lib/supabase/server"
import { createClient } from "@supabase/supabase-js"

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q = searchParams.get("q")?.trim()
    if (!q) return NextResponse.json({ users: [] })

    // Verify requester is authenticated
    const cookieStore = cookies()
    const supa = createServerClient(cookieStore)
    const {
      data: { user },
    } = await supa.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Admin client for directory-like search (returns only public fields)
    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    const { data, error } = await admin
      .from("user_profiles")
      .select("full_name,mobile_number")
      .ilike("mobile_number", `%${q}%`)
      .limit(10)
    if (error) throw error

    // Optional: exclude self from list by comparing mobile
    let users = data || []
    if (users.length > 0) {
      const { data: me } = await admin.from("user_profiles").select("mobile_number").eq("id", user.id).single()
      if (me?.mobile_number) {
        users = users.filter((u) => u.mobile_number !== me.mobile_number)
      }
    }

    return NextResponse.json({ users })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
