"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, Users, ChevronRight, Loader2, UserPlus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"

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

export default function SplitPage() {
  const [groups, setGroups] = useState<Group[]>([])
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

      // All groups where current user is a member
      const { data: groupMembers, error: gmErr } = await supabase
        .from("split_group_members")
        .select("group_id")
        .eq("user_id", user.id)
      if (gmErr) throw gmErr
      const groupIds = (groupMembers || []).map((m: any) => m.group_id)
      if (groupIds.length === 0) {
        setGroups([])
        setRecentSplits([])
        setTotalBalance(0)
        return
      }

      const { data: groupsData, error: groupsError } = await supabase
        .from("split_groups")
        .select("id,name,description")
        .in("id", groupIds)
        .order("name")
      if (groupsError) throw groupsError

      // member counts
      const { data: allMembers, error: countErr } = await supabase
        .from("split_group_members")
        .select("group_id")
        .in("group_id", groupIds)
      if (countErr) throw countErr
      const memberCountMap = new Map<string, number>()
      ;(allMembers || []).forEach((m: any) => {
        memberCountMap.set(m.group_id, (memberCountMap.get(m.group_id) || 0) + 1)
      })

      // totals per group
      const { data: groupTotals, error: totalsErr } = await supabase
        .from("split_expenses")
        .select("group_id,total_amount")
        .in("group_id", groupIds)
      if (totalsErr) throw totalsErr
      const totalMap = new Map<string, number>()
      ;(groupTotals || []).forEach((r: any) => {
        totalMap.set(r.group_id, (totalMap.get(r.group_id) || 0) + (r.total_amount || 0))
      })

      setGroups(
        (groupsData || []).map((g: any) => ({
          id: g.id,
          name: g.name,
          description: g.description,
          member_count: memberCountMap.get(g.id) || 0,
          total_expenses: totalMap.get(g.id) || 0,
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

      // Recent splits from these groups
      const { data: splits, error: splitsErr } = await supabase
        .from("split_expenses")
        .select("id,description,total_amount,paid_by_name,expense_date,group_id")
        .in("group_id", groupIds)
        .order("created_at", { ascending: false })
        .limit(10)
      if (splitsErr) throw splitsErr

      // Map group id to name
      const groupNameMap = new Map<string, string>()
      ;(groupsData || []).forEach((g: any) => groupNameMap.set(g.id, g.name))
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
    } catch (err: any) {
      toast.error(err?.message || "Failed to load split data")
    } finally {
      setLoading(false)
    }
  }, [supabase])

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
      <div className="container mx-auto p-2 sm:p-4 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Split Expenses</h1>
            <p className="text-sm text-muted-foreground">Manage shared expenses with friends and family</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setIsCreateGroupOpen(true)} variant="outline" className="flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Create Group
            </Button>
            <Button onClick={() => setIsCreateSplitOpen(true)} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="mr-2 h-4 w-4" />
              Add Split
            </Button>
          </div>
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
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-500" />
              Your Groups
            </CardTitle>
          </CardHeader>
          <CardContent>
            {groups.length > 0 ? (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div
                    key={group.id}
                    onClick={() => handleGroupClick(group.id)}
                    className="flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-purple-500/20 text-purple-600">
                          {getInitials(group.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{group.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {group.member_count} members • ₹{group.total_expenses.toLocaleString("en-IN")} total
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No groups yet</p>
                <p className="text-sm">Create your first group to get started</p>
              </div>
            )}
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
      </div>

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
