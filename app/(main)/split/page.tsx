"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Users, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"

interface Group {
  id: string
  name: string
  created_by: string
  created_at: string
  member_count: number
  total_amount: number
  user_balance: number
}

export default function SplitPage() {
  const router = useRouter()
  const supabase = createClient()

  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [showAddSplit, setShowAddSplit] = useState(false)
  const [overallBalance, setOverallBalance] = useState(0)

  useEffect(() => {
    loadGroups()
  }, [])

  const loadGroups = async () => {
    try {
      setLoading(true)
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to view your groups")
        return
      }

      // Get groups where user is a member
      const { data: membershipData, error: membershipError } = await supabase
        .from("split_group_members")
        .select(`
          group_id,
          split_groups!inner(
            id,
            name,
            created_by,
            created_at
          )
        `)
        .eq("user_id", user.id)

      if (membershipError) throw membershipError

      // Calculate stats for each group and overall balance
      let totalOverallBalance = 0
      const groupsWithStats = await Promise.all(
        (membershipData || []).map(async (membership: any) => {
          const group = membership.split_groups

          // Get member count
          const { count: memberCount } = await supabase
            .from("split_group_members")
            .select("*", { count: "exact", head: true })
            .eq("group_id", group.id)

          // Get total expenses amount
          const { data: expenses, error: expensesError } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", group.id)

          if (expensesError) throw expensesError

          const totalAmount = (expenses || []).reduce((sum: number, expense: any) => sum + expense.total_amount, 0)

          // Calculate user's balance in this group
          // Get total amount paid by user
          const { data: paidExpenses, error: paidError } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", group.id)
            .eq("paid_by", user.id)

          if (paidError) throw paidError

          const totalPaid = (paidExpenses || []).reduce((sum: number, expense: any) => sum + expense.total_amount, 0)

          // Get total amount owed by user
          const { data: owedExpenses, error: owedError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, split_expenses!inner(group_id)")
            .eq("user_id", user.id)
            .eq("split_expenses.group_id", group.id)

          if (owedError) throw owedError

          const totalOwed = (owedExpenses || []).reduce((sum: number, expense: any) => sum + expense.amount_owed, 0)

          // Net balance = totalPaid - totalOwed
          const userBalance = totalPaid - totalOwed
          totalOverallBalance += userBalance

          return {
            id: group.id,
            name: group.name,
            created_by: group.created_by,
            created_at: group.created_at,
            member_count: memberCount || 0,
            total_amount: totalAmount,
            user_balance: Math.round(userBalance * 100) / 100, // Round to 2 decimal places
          }
        }),
      )

      setGroups(groupsWithStats)
      setOverallBalance(Math.round(totalOverallBalance * 100) / 100)
    } catch (error: any) {
      console.error("Error loading groups:", error)
      toast.error(error.message || "Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  const handleGroupClick = (groupId: string) => {
    router.push(`/split/group/${groupId}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your groups...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-gray-800 px-4 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Split Expenses</h1>
            <p className="text-muted-foreground">Manage shared expenses with groups</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowCreateGroup(true)}
              className="bg-transparent border-gray-800"
            >
              <Users className="h-4 w-4 mr-2" />
              Create Group
            </Button>
            <Button onClick={() => setShowAddSplit(true)} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Split
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Overall Balance */}
        <Card className="bg-background border-gray-800">
          <CardContent className="p-6 text-center">
            <h2 className="text-lg font-medium text-muted-foreground mb-2">Your Overall Balance</h2>
            <p className={`text-3xl font-bold ${overallBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
              {overallBalance >= 0 ? "+" : ""}₹{overallBalance}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {overallBalance >= 0 ? "You are owed across all groups" : "You owe across all groups"}
            </p>
          </CardContent>
        </Card>

        {/* Groups */}
        <Card className="bg-background border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Your Groups
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {groups.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No groups yet</p>
                <p className="text-sm">Create your first group to start splitting expenses</p>
              </div>
            ) : (
              groups.map((group) => (
                <div
                  key={group.id}
                  onClick={() => handleGroupClick(group.id)}
                  className="p-4 rounded-md bg-muted/20 hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-foreground">{group.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {group.member_count} members • ₹{group.total_amount} total
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${group.user_balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {group.user_balance >= 0 ? "+" : ""}₹{group.user_balance}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {group.user_balance >= 0 ? "you get back" : "you owe"}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Group Dialog */}
      <CreateGroupDialog
        isOpen={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        onGroupCreated={loadGroups}
      />

      {/* Add Split Dialog */}
      <SplitExpenseDialog
        isOpen={showAddSplit}
        onClose={() => setShowAddSplit(false)}
        onCreated={loadGroups}
        transaction={null}
        selectedGroupId={null}
      />
    </div>
  )
}
