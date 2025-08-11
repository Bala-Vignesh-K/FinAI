"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, Loader2, Plus, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { useRouter } from "next/navigation"

type Group = {
  id: string
  name: string
  description: string | null
  member_count: number
  total_expenses: number
}

type RecentSplit = {
  id: string
  description: string
  total_amount: number
  paid_by_name: string | null
  expense_date: string
  group_name: string
}

export default function SplitPage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [groups, setGroups] = useState<Group[]>([])
  const [recentSplits, setRecentSplits] = useState<RecentSplit[]>([])
  const [totalBalance, setTotalBalance] = useState(0)

  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false)
  const [isCreateSplitOpen, setIsCreateSplitOpen] = useState(false)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser()
      if (userErr) throw userErr
      if (!user) {
        setGroups([])
        setRecentSplits([])
        setTotalBalance(0)
        setLoading(false)
        return
      }

      // 1) Find groups where current user is a member
      const { data: membershipRows, error: mErr } = await supabase
        .from("split_group_members")
        .select("group_id")
        .eq("user_id", user.id)
      if (mErr) throw mErr

      const groupIds = (membershipRows || []).map((r: any) => r.group_id)
      if (groupIds.length === 0) {
        setGroups([])
        setRecentSplits([])
        setTotalBalance(0)
        setLoading(false)
        return
      }

      // 2) Load group info
      const { data: groupRows, error: gErr } = await supabase
        .from("split_groups")
        .select("id,name,description")
        .in("id", groupIds)
        .order("name", { ascending: true })
      if (gErr) throw gErr

      // 3) Count members per group
      const { data: allMembers, error: cErr } = await supabase
        .from("split_group_members")
        .select("group_id")
        .in("group_id", groupIds)
      if (cErr) throw cErr
      const memberCount = new Map<string, number>()
      ;(allMembers || []).forEach((r: any) => {
        memberCount.set(r.group_id, (memberCount.get(r.group_id) || 0) + 1)
      })

      // 4) Totals per group
      const { data: groupTotals, error: tErr } = await supabase
        .from("split_expenses")
        .select("group_id,total_amount")
        .in("group_id", groupIds)
      if (tErr) throw tErr
      const totals = new Map<string, number>()
      ;(groupTotals || []).forEach((r: any) => {
        totals.set(r.group_id, (totals.get(r.group_id) || 0) + Number(r.total_amount || 0))
      })

      const processedGroups: Group[] = (groupRows || []).map((g: any) => ({
        id: g.id,
        name: g.name,
        description: g.description ?? null,
        member_count: memberCount.get(g.id) || 0,
        total_expenses: totals.get(g.id) || 0,
      }))
      setGroups(processedGroups)

      // 5) Calculate overall balance with correct logic - net amounts (what they paid - what they owe)
      const { data: participantsData, error: participantsError } = await supabase
        .from("split_expense_participants")
        .select(`
          user_id,
          amount_owed,
          is_settled,
          split_expenses!inner(paid_by, total_amount)
        `)
        .eq("user_id", user.id)
        .in("split_expenses.group_id", groupIds)

      if (participantsError) throw participantsError

      let totalPaid = 0
      let totalOwed = 0
      ;(participantsData || []).forEach((participant: any) => {
        // Add what they owe for this expense
        totalOwed += participant.is_settled ? 0 : participant.amount_owed

        // Add what they paid if they were the payer
        if (participant.split_expenses.paid_by === participant.user_id) {
          totalPaid += participant.split_expenses.total_amount
        }
      })

      const netBalance = totalPaid - totalOwed
      setTotalBalance(netBalance)

      // 6) Recent splits across user's groups
      const { data: splits, error: sErr } = await supabase
        .from("split_expenses")
        .select("id,description,total_amount,paid_by_name,expense_date,group_id,split_groups(name)")
        .in("group_id", groupIds)
        .order("created_at", { ascending: false })
        .limit(10)
      if (sErr) throw sErr

      setRecentSplits(
        (splits || []).map((s: any) => ({
          id: s.id,
          description: s.description,
          total_amount: Number(s.total_amount || 0),
          paid_by_name: s.paid_by_name,
          expense_date: s.expense_date,
          group_name: s.split_groups?.name || "Group",
        })),
      )
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to load Split data")
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const formatDate = (dateString: string) => {
    const d = new Date(dateString)
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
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
      <main className="p-4 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Split Expenses</h1>
            <p className="text-sm text-muted-foreground">Manage shared expenses with groups</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setIsCreateGroupOpen(true)} className="flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Create Group
            </Button>
            <Button onClick={() => setIsCreateSplitOpen(true)} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-1" />
              Add Split
            </Button>
          </div>
        </div>

        {/* Overall Balance */}
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Your Overall Balance</p>
              <p className={`text-2xl font-bold ${totalBalance >= 0 ? "text-green-500" : "text-red-500"}`}>
                {totalBalance >= 0 ? "+" : ""}₹{Math.abs(totalBalance).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {totalBalance >= 0 ? "You are owed" : "You owe"} across all groups
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Groups list */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-500" />
              Your Groups
            </CardTitle>
          </CardHeader>
          <CardContent>
            {groups.length === 0 ? (
              <div className="text-sm text-muted-foreground">No groups yet — create one to get started.</div>
            ) : (
              <div className="space-y-3">
                {groups.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => router.push(`/split/group/${g.id}`)}
                    className="w-full text-left p-4 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="font-medium">{g.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {g.member_count} members • ₹{g.total_expenses.toLocaleString("en-IN")} total
                    </div>
                    {g.description ? (
                      <div className="text-xs text-muted-foreground mt-1 line-clamp-1">{g.description}</div>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentSplits.length === 0 ? (
              <div className="text-sm text-muted-foreground">No recent splits</div>
            ) : (
              <div className="space-y-3">
                {recentSplits.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
                    <div>
                      <div className="font-medium text-sm">{s.description}</div>
                      <div className="text-xs text-muted-foreground">
                        {s.group_name} • Paid by {s.paid_by_name || "—"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-sm">₹{s.total_amount.toLocaleString("en-IN")}</div>
                      <div className="text-xs text-muted-foreground">{formatDate(s.expense_date)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Modals */}
      <CreateGroupDialog
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onGroupCreated={fetchAll}
      />
      <SplitExpenseDialog
        isOpen={isCreateSplitOpen}
        onClose={() => setIsCreateSplitOpen(false)}
        onCreated={fetchAll}
        transaction={null}
        selectedGroupId={null}
      />
    </>
  )
}
