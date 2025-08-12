"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Users, Plus, Scale } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { GroupSelectionDialog } from "@/components/main/group-selection-dialog"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"

interface Group {
  id: string
  name: string
  description: string
  member_count: number
  total_expenses: number
}

export default function SplitPage() {
  const router = useRouter()
  const supabase = createClient()

  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [showGroupSelection, setShowGroupSelection] = useState(false)
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [showAddSplit, setShowAddSplit] = useState(false)
  const [overallBalance, setOverallBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)

  const loadGroups = async () => {
    try {
      setLoading(true)

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
        router.push("/login")
        return
      }

      // Get groups where user is a member
      const { data: memberGroups, error: memberError } = await supabase
        .from("split_group_members")
        .select(`
          group_id,
          split_groups!inner(
            id,
            name,
            description
          )
        `)
        .eq("user_id", user.id)

      if (memberError) {
        console.error("Error loading member groups:", memberError)
        toast.error("Failed to load groups")
        return
      }

      // Get group stats (member count and total expenses)
      const groupIds = memberGroups?.map((mg) => mg.group_id) || []

      if (groupIds.length === 0) {
        setGroups([])
        setOverallBalance(0)
        return
      }

      const groupsWithStats = await Promise.all(
        groupIds.map(async (groupId) => {
          const group = memberGroups?.find((mg) => mg.group_id === groupId)?.split_groups
          if (!group) return null

          // Get member count
          const { count: memberCount } = await supabase
            .from("split_group_members")
            .select("*", { count: "exact", head: true })
            .eq("group_id", groupId)

          // Get total expenses
          const { data: expenses } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", groupId)

          const totalExpenses = expenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

          return {
            id: group.id,
            name: group.name,
            description: group.description,
            member_count: memberCount || 0,
            total_expenses: totalExpenses,
          }
        }),
      )

      const validGroups = groupsWithStats.filter((group): group is Group => group !== null)
      setGroups(validGroups)

      // Calculate overall balance across all groups
      await calculateOverallBalance(user.id, groupIds)
    } catch (error) {
      console.error("Error loading groups:", error)
      toast.error("Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  const calculateOverallBalance = async (userId: string, groupIds: string[]) => {
    try {
      setBalanceLoading(true)

      // Get user's profile to find their mobile number and name
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("mobile_number, full_name")
        .eq("id", userId)
        .single()

      if (profileError || !profile) {
        console.error("Error loading user profile:", profileError)
        return
      }

      let totalBalance = 0

      // Calculate balance for each group
      for (const groupId of groupIds) {
        // Calculate what user paid in this group
        const { data: paidExpenses, error: paidError } = await supabase
          .from("split_expenses")
          .select("total_amount")
          .eq("group_id", groupId)
          .eq("paid_by_name", profile.full_name)

        const totalPaid = paidExpenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

        // Calculate what user owes in this group
        const { data: owedExpenses, error: owedError } = await supabase
          .from("split_expense_participants")
          .select(`
            amount_owed,
            split_expenses!inner(group_id)
          `)
          .eq("user_name", profile.full_name)
          .eq("split_expenses.group_id", groupId)

        const totalOwed = owedExpenses?.reduce((sum, participant) => sum + participant.amount_owed, 0) || 0

        // Add this group's balance to total
        totalBalance += totalPaid - totalOwed
      }

      setOverallBalance(totalBalance)
    } catch (error) {
      console.error("Error calculating overall balance:", error)
    } finally {
      setBalanceLoading(false)
    }
  }

  useEffect(() => {
    loadGroups()
  }, [])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Split Expenses</h1>
            <p className="text-muted-foreground">Manage shared expenses with groups</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowCreateGroup(true)} variant="outline" className="bg-background">
              <Users className="h-4 w-4 mr-2" />
              Create Group
            </Button>
            <Button onClick={() => setShowAddSplit(true)} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Split
            </Button>
          </div>
        </div>

        {/* Overall Balance Card */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Scale className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-lg font-semibold">Your Overall Balance</h3>
              </div>
              {balanceLoading ? (
                <div className="h-8 w-24 bg-muted animate-pulse rounded mx-auto" />
              ) : (
                <div className="text-3xl font-bold">
                  <span className={overallBalance >= 0 ? "text-green-600" : "text-red-600"}>
                    {overallBalance >= 0 ? "+" : ""}
                    {formatCurrency(overallBalance)}
                  </span>
                </div>
              )}
              <p className="text-sm text-muted-foreground mt-1">
                {overallBalance > 0
                  ? "You are owed across all groups"
                  : overallBalance < 0
                    ? "You owe across all groups"
                    : "You are settled up across all groups"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Groups List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Your Groups ({groups.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-4 bg-muted/20 rounded-lg animate-pulse">
                    <div className="h-12 w-12 bg-muted rounded-full" />
                    <div className="flex-1">
                      <div className="h-4 w-32 bg-muted rounded mb-2" />
                      <div className="h-3 w-48 bg-muted rounded" />
                    </div>
                    <div className="h-4 w-16 bg-muted rounded" />
                  </div>
                ))}
              </div>
            ) : groups.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">No groups yet</p>
                <p className="text-sm mb-4">Create your first group to start splitting expenses</p>
                <Button onClick={() => setShowCreateGroup(true)} className="bg-purple-600 hover:bg-purple-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Group
                </Button>
              </div>
            ) : (
              groups.map((group) => (
                <div
                  key={group.id}
                  className="flex items-center gap-3 p-4 bg-muted/20 rounded-lg hover:bg-muted/30 cursor-pointer transition-colors"
                  onClick={() => router.push(`/split/group/${group.id}`)}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-purple-500/20 text-purple-600">
                      {getInitials(group.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-medium">{group.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {group.member_count} members • {formatCurrency(group.total_expenses)} total
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(group.total_expenses)}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Group Selection Dialog */}
        <GroupSelectionDialog
          isOpen={showGroupSelection}
          onClose={() => setShowGroupSelection(false)}
          onGroupSelected={(groupId) => {
            setShowGroupSelection(false)
            router.push(`/split/group/${groupId}`)
          }}
        />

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
    </div>
  )
}
