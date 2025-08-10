"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Users, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"
import { Suspense } from "react"
import { CreateGroupClient } from "./split-client"

interface Group {
  id: string
  name: string
  description: string | null
  member_count: number
  total_expenses: number
}

interface RecentSplit {
  id: string
  description: string
  total_amount: number
  paid_by_name: string
  expense_date: string
  group_name: string
}

export const dynamic = "force-dynamic"

async function getGroups() {
  const supa = createClient()
  const {
    data: { user },
  } = await supa.auth.getUser()
  if (!user) return []
  const { data, error } = await supa
    .from("split_group_members")
    .select("group_id, split_groups!inner(id,name,description)")
    .eq("user_id", user.id)
  if (error) {
    console.error(error)
    return []
  }
  const uniq: Record<string, { id: string; name: string; description: string | null }> = {}
  ;(data || []).forEach((row: any) => {
    if (row.split_groups) {
      uniq[row.split_groups.id] = {
        id: row.split_groups.id,
        name: row.split_groups.name,
        description: row.split_groups.description ?? null,
      }
    }
  })
  return Object.values(uniq)
}

export default async function SplitPage() {
  const groups = await getGroups()
  const [recentSplits, setRecentSplits] = useState<RecentSplit[]>([])
  const [loading, setLoading] = useState(true)
  const [totalBalance, setTotalBalance] = useState(0)
  const [isCreateSplitOpen, setIsCreateSplitOpen] = useState(false)
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false)

  const supabase = createClient()
  const router = useRouter()

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      // Recent splits from these groups
      const { data: splits, error: splitsErr } = await supabase
        .from("split_expenses")
        .select("id,description,total_amount,paid_by_name,expense_date,group_id")
        .in(
          "group_id",
          groups.map((g) => g.id),
        )
        .order("created_at", { ascending: false })
        .limit(10)
      if (splitsErr) throw splitsErr

      // Map group id to name
      const groupNameMap = new Map<string, string>()
      groups.forEach((g) => groupNameMap.set(g.id, g.name))
      setRecentSplits(
        (splits || []).map((s: any) => ({
          id: s.id,
          description: s.description,
          total_amount: s.total_amount,
          paid_by_name: s.paid_by_name,
          expense_date: s.expense_date,
          group_name: groupNameMap.get(s.group_id) || "Group",
        })),
      )

      // user balance (sum of unsettled participant amounts)
      const { data: parts, error: partsErr } = await supabase
        .from("split_expense_participants")
        .select("amount_owed,is_settled,user_id")
        .eq("user_id", user.id)
      if (partsErr) throw partsErr
      const balance = (parts || []).reduce((acc: number, p: any) => {
        return acc + (p.is_settled ? 0 : Number(p.amount_owed || 0))
      }, 0)
      setTotalBalance(balance)
    } catch (err: any) {
      toast.error(err?.message || "Failed to load split data")
    } finally {
      setLoading(false)
    }
  }, [supabase, groups])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleGroupClick = (groupId: string) => {
    router.push(`/split/group/${groupId}`)
  }

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 flex items-center justify-center h-[calc(100vh-5rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    )
  }

  return (
    <>
      <main className="p-4 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5" />
            Split
          </h1>
          {/* Client button opens CreateGroupDialog */}
          <Suspense>
            <CreateGroupClient />
          </Suspense>
        </div>

        <div className="space-y-3">
          {groups.length === 0 ? (
            <Card className="bg-muted/20">
              <CardHeader>
                <CardTitle>No groups yet</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Create a group to start splitting expenses.</p>
              </CardContent>
            </Card>
          ) : (
            groups.map((g) => (
              <Card key={g.id} className="bg-card">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{g.name}</span>
                    <Button asChild variant="outline">
                      <a href={`/split/group/${g.id}`}>Open</a>
                    </Button>
                  </CardTitle>
                </CardHeader>
                {g.description ? (
                  <CardContent className="text-sm text-muted-foreground">{g.description}</CardContent>
                ) : null}
              </Card>
            ))
          )}
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Your Overall Balance</p>
              <p className={`text-2xl font-bold ${totalBalance >= 0 ? "text-green-500" : "text-red-500"}`}>
                {totalBalance >= 0 ? "+" : "-"}₹{Math.abs(totalBalance).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {totalBalance >= 0 ? "You are owed" : "You owe"} across all groups
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentSplits.length > 0 ? (
              <ScrollArea className="max-h-80">
                <div className="space-y-3">
                  {recentSplits.map((split) => (
                    <div key={split.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-lg">
                          <Users className="h-4 w-4 text-purple-500" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{split.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {split.group_name} • Paid by {split.paid_by_name}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">₹{split.total_amount.toLocaleString("en-IN")}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(split.expense_date)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No recent activity</p>
                <p className="text-sm">Your split expenses will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <SplitExpenseDialog
        isOpen={isCreateSplitOpen}
        onClose={() => setIsCreateSplitOpen(false)}
        onCreated={fetchData}
        transaction={null}
        selectedGroupId={null}
      />

      <CreateGroupDialog
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onGroupCreated={fetchData}
      />
    </>
  )
}
