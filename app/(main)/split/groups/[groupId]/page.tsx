"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { GroupMembersDialog } from "@/components/main/group-members-dialog"
import { SettleSummaryDialog } from "@/components/main/settle-summary-dialog"
import Link from "next/link"
import { Users2, Plus } from "lucide-react"

type Member = { user_id: string; full_name: string | null }
type SplitItem = {
  id: string
  description: string
  amount: number
  date: string
  paid_by: string
  shares: { user_id: string; amount: number }[]
}

export default function GroupDetailPage() {
  const params = useParams<{ groupId: string }>()
  const groupId = params.groupId

  const [group, setGroup] = useState<{ id: string; name: string } | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [splits, setSplits] = useState<SplitItem[]>([])
  const [loading, setLoading] = useState(true)
  const [membersOpen, setMembersOpen] = useState(false)
  const [settleOpen, setSettleOpen] = useState(false)

  const name = (id: string) => members.find((m) => m.user_id === id)?.full_name || "User"

  const fetchAll = async () => {
    setLoading(true)
    const [gRes, mRes, sRes] = await Promise.all([
      fetch(`/api/splits/groups?id=${groupId}`),
      fetch(`/api/splits/groups/${groupId}/members`),
      fetch(`/api/splits/groups/${groupId}/splits`),
    ])
    if (gRes.ok) {
      const g = await gRes.json()
      setGroup(g.group || null)
    }
    if (mRes.ok) {
      const m = await mRes.json()
      setMembers(m.members || [])
    }
    if (sRes.ok) {
      const s = await sRes.json()
      setSplits(s.splits || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId])

  return (
    <div className="container mx-auto p-2 sm:p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold cred-heading">{group?.name || "Group"}</h1>
          <p className="text-sm text-muted-foreground">Past splits and balances</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setMembersOpen(true)}>
            <Users2 className="h-4 w-4 mr-2" />
            Members
          </Button>
          <Button className="bg-green-600 hover:bg-green-700" onClick={() => setSettleOpen(true)}>
            Who owes whom?
          </Button>
        </div>
      </div>

      <Card className="cred-card">
        <CardHeader className="pb-2">
          <CardTitle>Splits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-10 bg-muted rounded"></div>
              <div className="h-10 bg-muted rounded"></div>
            </div>
          ) : splits.length ? (
            <div className="space-y-2">
              {splits.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-lg bg-muted/20 hover:bg-muted/40 transition flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold">{s.description}</div>
                    <div className="text-xs text-muted-foreground">
                      Paid by {name(s.paid_by)} • {new Date(s.date).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                  <div className="font-bold amount-display text-red-500">₹{s.amount.toLocaleString("en-IN")}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">No splits yet.</div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button asChild className="bg-green-600 hover:bg-green-700">
          <Link href={`/split/create?groupId=${groupId}`}>
            <Plus className="h-4 w-4 mr-2" />
            Add Split
          </Link>
        </Button>
      </div>

      <GroupMembersDialog groupId={groupId} open={membersOpen} onOpenChange={setMembersOpen} />
      <SettleSummaryDialog open={settleOpen} onOpenChange={setSettleOpen} users={members} splits={splits} />
    </div>
  )
}
