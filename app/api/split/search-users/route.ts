import { NextResponse } from "next/server"
import { createClient as serverClient } from "@/lib/supabase/server"
import { createClient } from "@supabase/supabase-js"
import crypto from "crypto"

function signRef(id: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const sig = crypto.createHmac("sha256", key).update(id).digest("hex").slice(0, 16)
  return `${Buffer.from(id).toString("base64url")}.${sig}`
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q = searchParams.get("q")?.trim()
    if (!q) return NextResponse.json({ users: [] })

    // Auth check
    const supaServer = serverClient()
    const {
      data: { user },
    } = await supaServer.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    // Admin search with ILIKE
    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    const { data, error } = await admin
      .from("user_profiles")
      .select("id,full_name,mobile_number")
      .ilike("mobile_number", `%${q}%`)
      .limit(25)
    if (error) throw error

    // Expose only name, mobile, and a signed opaque ref (not raw user_id)
    const users = (data || []).map((u) => ({
      full_name: u.full_name,
      mobile_number: u.mobile_number,
      ref: signRef(u.id),
    }))

    return NextResponse.json({ users })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Search failed" }, { status: 500 })
  }
}
