"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Users, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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
  totalBalance: number
}

export default function SplitPage() {
  const router = useRouter()
  const supabase = createClient()

  const [groups, setGroups] = useState<Group[]>([])
  const [userBalance, setUserBalance] = useState<UserBalance>({ totalBalance: 0 })
  const [loading, setLoading] = useState(true)
  const [showCreateGroupDialog, setShowCreateGroupDialog] = useState(false)
  const [showSplitDialog, setShowSplitDialog] = useState(false)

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

      // Get groups where user is a member
      const { data: groupMemberships, error: groupsError } = await supabase
        .from("split_group_members")
        .select("group_id, split_groups!inner(id, name)")
        .eq("user_id", user.id)

      if (groupsError) {
        console.error("Error loading groups:", groupsError)
        toast.error("Failed to load groups")
        return
      }

      // Get group details with member counts and total amounts
      const groupsData: Group[] = []
      for (const membership of groupMemberships || []) {
        const groupId = membership.split_groups.id
        const groupName = membership.split_groups.name

        // Get member count
        const { count: memberCount, error: memberCountError } = await supabase
          .from("split_group_members")
          .select("*", { count: "exact", head: true })
          .eq("group_id", groupId)

        if (memberCountError) {
          console.error("Error getting member count:", memberCountError)
          continue
        }

        // Get total amount from expenses
        const { data: expenses, error: expensesError } = await supabase
          .from("split_expenses")
          .select("total_amount")
          .eq("group_id", groupId)

        if (expensesError) {
          console.error("Error getting expenses:", expensesError)
          continue
        }

        const totalAmount = expenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

        groupsData.push({
          id: groupId,
          name: groupName,
          member_count: memberCount || 0,
          total_amount: totalAmount,
        })
      }

      setGroups(groupsData)

      // Calculate user's overall balance
      let totalBalance = 0

      for (const group of groupsData) {
        // Get all expenses in this group
        const { data: expenses, error: expensesError } = await supabase
          .from("split_expenses")
          .select("id, total_amount, paid_by")
          .eq("group_id", group.id)

        if (expensesError) continue

        let totalPaid = 0
        let totalOwed = 0

        // Calculate total paid by user
        const paidExpenses = expenses?.filter((e) => e.paid_by === user.id) || []
        totalPaid = paidExpenses.reduce((sum, expense) => sum + expense.total_amount, 0)

        // Calculate total owed by user
        if (expenses && expenses.length > 0) {
          const expenseIds = expenses.map((e) => e.id)
          const { data: participantData, error: participantError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed")
            .eq("user_id", user.id)
            .in("split_expense_id", expenseIds)

          if (!participantError && participantData) {
            totalOwed = participantData.reduce((sum, p) => sum + p.amount_owed, 0)
          }
        }

        // Add to total balance (positive means they get money back, negative means they owe)
        totalBalance += totalPaid - totalOwed
      }

      setUserBalance({ totalBalance })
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
    setShowCreateGroupDialog(false)
    loadData()
  }

  const handleSplitCreated = () => {
    setShowSplitDialog(false)
    loadData()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <div className="h-8 w-48 bg-muted animate-pulse rounded mb-2" />
            <div className="h-4 w-64 bg-muted animate-pulse rounded" />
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
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Split Expenses</h1>
          <p className="text-muted-foreground">Manage shared expenses with groups</p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mb-6">
          <Button onClick={() => setShowCreateGroupDialog(true)} className="bg-purple-600 hover:bg-purple-700">
            <Users className="h-4 w-4 mr-2" />
            Create Group
          </Button>
          <Button onClick={() => setShowSplitDialog(true)} variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Add Split
          </Button>
        </div>

        {/* Overall Balance */}
        <Card className="mb-6">
          <CardContent className="p-6 text-center">
            <h2 className="text-lg font-medium mb-2">Your Overall Balance</h2>
            <div className="text-3xl font-bold">
              <span className={userBalance.totalBalance >= 0 ? "text-green-600" : "text-red-600"}>
                {userBalance.totalBalance >= 0 ? "+" : ""}₹{Math.abs(userBalance.totalBalance).toFixed(2)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {userBalance.totalBalance >= 0 ? "You are owed across all groups" : "You owe across all groups"}
            </p>
          </CardContent>
        </Card>

        {/* Groups */}
        <Card>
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
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => router.push(`/split/group/${group.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                      <Users className="h-6 w-6 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-medium">{group.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {group.member_count} members • ₹{group.total_amount} total
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">View</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Dialogs */}
        <CreateGroupDialog
          isOpen={showCreateGroupDialog}
          onClose={() => setShowCreateGroupDialog(false)}
          onCreated={handleGroupCreated}
        />

        <SplitExpenseDialog
          isOpen={showSplitDialog}
          onClose={() => setShowSplitDialog(false)}
          onCreated={handleSplitCreated}
          transaction={null}
          selectedGroupId={null}
        />
      </div>
    </div>
  )
}
