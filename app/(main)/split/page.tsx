"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"

interface Group {
  id: string
  name: string
  member_count: number
  total_amount: number
}

interface UserBalance {
  total_balance: number
}

export default function SplitPage() {
  const router = useRouter()
  const supabase = createClient()

  const [groups, setGroups] = useState<Group[]>([])
  const [userBalance, setUserBalance] = useState<UserBalance>({ total_balance: 0 })
  const [loading, setLoading] = useState(true)
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [showAddSplit, setShowAddSplit] = useState(false)

  const loadData = async () => {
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

      // Get user's groups
      const { data: userGroups, error: groupsError } = await supabase
        .from("split_group_members")
        .select("group_id, split_groups!inner(id, name)")
        .eq("user_id", user.id)

      if (groupsError) {
        console.error("Error loading groups:", groupsError)
        toast.error("Failed to load groups")
        return
      }

      // Process groups and calculate totals
      const groupsData: Group[] = []
      let totalUserBalance = 0

      for (const userGroup of userGroups || []) {
        const group = userGroup.split_groups
        if (!group) continue

        // Get member count
        const { count: memberCount } = await supabase
          .from("split_group_members")
          .select("*", { count: "exact", head: true })
          .eq("group_id", group.id)

        // Get total expenses for this group
        const { data: expenses, error: expensesError } = await supabase
          .from("split_expenses")
          .select("id, total_amount, paid_by")
          .eq("group_id", group.id)

        if (expensesError) {
          console.error("Error loading expenses:", expensesError)
          continue
        }

        const totalAmount = expenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

        // Calculate user's balance for this group
        let userPaid = 0
        let userOwed = 0

        // Calculate what user paid
        const userPaidExpenses = expenses?.filter((e) => e.paid_by === user.id) || []
        userPaid = userPaidExpenses.reduce((sum, expense) => sum + expense.total_amount, 0)

        // Calculate what user owes
        const expenseIds = expenses?.map((e) => e.id) || []
        if (expenseIds.length > 0) {
          const { data: participantData, error: participantError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed")
            .eq("user_id", user.id)
            .in("split_expense_id", expenseIds)

          if (!participantError && participantData) {
            userOwed = participantData.reduce((sum, p) => sum + p.amount_owed, 0)
          }
        }

        const groupBalance = userPaid - userOwed
        totalUserBalance += groupBalance

        groupsData.push({
          id: group.id,
          name: group.name,
          member_count: memberCount || 0,
          total_amount: totalAmount,
        })
      }

      setGroups(groupsData)
      setUserBalance({ total_balance: totalUserBalance })
    } catch (error) {
      console.error("Error loading data:", error)
      toast.error("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleGroupCreated = () => {
    setShowCreateGroup(false)
    loadData()
  }

  const handleSplitCreated = () => {
    setShowAddSplit(false)
    loadData()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
            <div className="flex gap-2">
              <div className="h-10 w-32 bg-muted animate-pulse rounded" />
              <div className="h-10 w-24 bg-muted animate-pulse rounded" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-32 bg-muted animate-pulse rounded-lg" />
            <div className="h-64 bg-muted animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    )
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
            <Button onClick={() => setShowCreateGroup(true)} variant="outline">
              <Users className="h-4 w-4 mr-2" />
              Create Group
            </Button>
            <Button onClick={() => setShowAddSplit(true)} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Split
            </Button>
          </div>
        </div>

        {/* Overall Balance */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="text-center">
              <h2 className="text-lg font-medium text-muted-foreground mb-2">Your Overall Balance</h2>
              <p className={`text-3xl font-bold ${userBalance.total_balance >= 0 ? "text-green-500" : "text-red-500"}`}>
                {userBalance.total_balance >= 0 ? "+" : ""}₹
                {Math.abs(userBalance.total_balance).toLocaleString("en-IN")}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {userBalance.total_balance >= 0 ? "You are owed across all groups" : "You owe across all groups"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Your Groups */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Your Groups ({groups.length})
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
                <Card
                  key={group.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => router.push(`/split/group/${group.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-lg">
                          <Users className="h-5 w-5 text-purple-500" />
                        </div>
                        <div>
                          <h3 className="font-medium">{group.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {group.member_count} members • ₹{group.total_amount.toLocaleString("en-IN")} total
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>

        {/* Dialogs */}
        <CreateGroupDialog
          isOpen={showCreateGroup}
          onClose={() => setShowCreateGroup(false)}
          onGroupCreated={handleGroupCreated}
        />

        <SplitExpenseDialog
          isOpen={showAddSplit}
          onClose={() => setShowAddSplit(false)}
          onCreated={handleSplitCreated}
          transaction={null}
          selectedGroupId={null}
        />
      </div>
    </div>
  )
}
