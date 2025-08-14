"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, Settings, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { SwipeableExpenseCard } from "@/components/main/swipeable-expense-card"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { BalanceDialog } from "@/components/main/balance-dialog"
import { ExpenseDetailDialog } from "@/components/main/expense-detail-dialog"

interface GroupMember {
  user_id: string
  user_name: string
  mobile_number: string
}

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by: string
  paid_by_name: string
  expense_date: string
  participants_count: number
  created_at: string
  original_expense_id: string | null
  settled_participants?: string[]
}

interface GroupBalance {
  user_id: string
  user_name: string
  mobile_number: string
  balance: number
}

interface GroupData {
  id: string
  name: string
  created_by: string
  created_at: string
  members: GroupMember[]
  expenses: GroupExpense[]
  balances: GroupBalance[]
  totalAmount: number
  userBalance: number
}

export default function GroupDetailPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [groupData, setGroupData] = useState<GroupData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSplitDialog, setShowSplitDialog] = useState(false)
  const [showBalanceDialog, setShowBalanceDialog] = useState(false)
  const [editingExpense, setEditingExpense] = useState<GroupExpense | null>(null)
  const [showExpenseDetail, setShowExpenseDetail] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<GroupExpense | null>(null)

  const loadGroupData = async () => {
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

      // Get current user's profile
      const { data: currentUserProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single()

      if (profileError || !currentUserProfile) {
        toast.error("Failed to load user profile")
        return
      }

      // Get group basic info
      const { data: group, error: groupError } = await supabase
        .from("split_groups")
        .select("id, name, created_by, created_at")
        .eq("id", groupId)
        .single()

      if (groupError || !group) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

      // Get group members
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)
        .order("user_name")

      if (membersError) {
        console.error("Error loading members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      // Get group expenses
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, description, total_amount, paid_by, paid_by_name, expense_date, created_at, original_expense_id")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false })

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load group expenses")
        return
      }

      // Get all expenses in this group
      const expenseIds = expenses?.map((e) => e.id) || []

      // Get participant counts for each expense
      let participantCounts: Record<string, number> = {}

      if (expenseIds.length > 0) {
        const { data: participants, error: participantsError } = await supabase
          .from("split_expense_participants")
          .select("split_expense_id")
          .in("split_expense_id", expenseIds)

        if (!participantsError && participants) {
          participantCounts = participants.reduce(
            (acc, p) => {
              acc[p.split_expense_id] = (acc[p.split_expense_id] || 0) + 1
              return acc
            },
            {} as Record<string, number>,
          )
        }
      }

      // Get settlement information for each expense
      const expensesWithSettlement = []
      for (const expense of expenses || []) {
        // Get settled participants for this expense
        const { data: settledParticipants, error: settledError } = await supabase
          .from("split_expense_participants")
          .select("user_name")
          .eq("split_expense_id", expense.id)
          .eq("is_settled", true)

        const settledNames = settledError ? [] : settledParticipants?.map((p) => p.user_name) || []

        expensesWithSettlement.push({
          ...expense,
          participants_count: participantCounts[expense.id] || 0,
          settled_participants: settledNames,
        })
      }

      const expensesWithCounts = expensesWithSettlement

      // Calculate user's balance using the same logic as balance dialog
      let userBalance = 0

      // Get current member names
      const currentMemberNames = members.map((member) => member.user_name)

      if (expenseIds.length > 0) {
        // Calculate what current user is owed (others owe current user)
        const { data: currentUserOwedData, error: currentUserOwedError } = await supabase
          .from("split_expense_participants")
          .select("amount_owed")
          .neq("user_name", currentUserProfile.full_name)
          .eq("is_settled", false)
          .in(
            "split_expense_id",
            expenses
              .filter(
                (e) => e.paid_by_name === currentUserProfile.full_name && currentMemberNames.includes(e.paid_by_name),
              )
              .map((e) => e.id),
          )
          .in("user_name", currentMemberNames) // Only include participants who are still in the group

        const currentUserOwed = currentUserOwedData?.reduce((sum, p) => sum + p.amount_owed, 0) || 0

        // Calculate what current user owes (current user owes others)
        const { data: currentUserOwesData, error: currentUserOwesError } = await supabase
          .from("split_expense_participants")
          .select("amount_owed")
          .eq("user_name", currentUserProfile.full_name)
          .eq("is_settled", false)
          .in(
            "split_expense_id",
            expenses
              .filter(
                (e) => e.paid_by_name !== currentUserProfile.full_name && currentMemberNames.includes(e.paid_by_name),
              )
              .map((e) => e.id),
          )

        const currentUserOwes = currentUserOwesData?.reduce((sum, p) => sum + p.amount_owed, 0) || 0

        // Net balance: positive means user is owed, negative means user owes
        userBalance = currentUserOwed - currentUserOwes
      }

      // Calculate balances for each member (keeping existing logic for member balances)
      const balances: GroupBalance[] = []
      const totalAmount = expenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

      for (const member of members || []) {
        let totalPaid = 0
        let totalOwed = 0

        // Calculate total paid by this member
        const paidExpenses = expenses?.filter((e) => e.paid_by === member.user_id) || []
        totalPaid = paidExpenses.reduce((sum, expense) => sum + expense.total_amount, 0)

        // Calculate total owed by this member (only unsettled)
        if (expenseIds.length > 0) {
          const { data: participantData, error: participantError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed")
            .eq("user_id", member.user_id)
            .eq("is_settled", false)
            .in("split_expense_id", expenseIds)

          if (!participantError && participantData) {
            totalOwed = participantData.reduce((sum, p) => sum + p.amount_owed, 0)
          }
        }

        // Net balance: positive means they should get money back, negative means they owe money
        const balance = totalPaid - totalOwed

        balances.push({
          user_id: member.user_id,
          user_name: member.user_name,
          mobile_number: member.mobile_number,
          balance,
        })
      }

      // Add participant counts to expenses

      setGroupData({
        id: group.id,
        name: group.name,
        created_by: group.created_by,
        created_at: group.created_at,
        members: members || [],
        expenses: expensesWithCounts,
        balances,
        totalAmount,
        userBalance,
      })
    } catch (error) {
      console.error("Error loading group data:", error)
      toast.error("Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (groupId) {
      loadGroupData()
    }
  }, [groupId])

  const handleEditExpense = (expense: GroupExpense) => {
    setEditingExpense(expense)
    setShowSplitDialog(true)
  }

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      // Delete participants first
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .eq("split_expense_id", expenseId)

      if (participantsError) {
        console.error("Error deleting participants:", participantsError)
        toast.error("Failed to delete expense participants")
        return
      }

      // Delete the expense
      const { error: expenseError } = await supabase.from("split_expenses").delete().eq("id", expenseId)

      if (expenseError) {
        console.error("Error deleting expense:", expenseError)
        toast.error("Failed to delete expense")
        return
      }

      toast.success("Expense deleted successfully")
      loadGroupData() // Reload data
    } catch (error) {
      console.error("Error deleting expense:", error)
      toast.error("Failed to delete expense")
    }
  }

  const handleSplitCreated = () => {
    setShowSplitDialog(false)
    setEditingExpense(null)
    loadGroupData()
  }

  const handleCloseSplitDialog = () => {
    setShowSplitDialog(false)
    setEditingExpense(null)
  }

  const handleBalanceSettled = () => {
    loadGroupData() // Reload data after settlement
  }

  const handleExpenseClick = (expense: GroupExpense) => {
    setSelectedExpense(expense)
    setShowExpenseDetail(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          </div>
          <div className="space-y-4">
            <div className="h-32 bg-muted animate-pulse rounded-lg" />
            <div className="h-64 bg-muted animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (!groupData) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">Group not found</h1>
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
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{groupData.name}</h1>
              <p className="text-sm text-muted-foreground">
                {groupData.members.length} members • ₹{groupData.totalAmount} total
              </p>
            </div>
          </div>
        </div>

        {/* Group Balance */}
        <Card className="mb-6 cred-card">
          <CardContent className="p-6">
            <div className="text-center">
              <h2 className="text-lg font-medium text-muted-foreground mb-2">Your Balance in {groupData.name}</h2>
              <p
                className={`text-3xl font-bold ${groupData.userBalance >= 0 ? "text-money-green-500" : "text-red-500"}`}
              >
                {groupData.userBalance >= 0 ? "+" : ""}₹{Math.abs(groupData.userBalance).toLocaleString("en-IN")}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {groupData.userBalance >= 0 ? "You are owed in this group" : "You owe in this group"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-transparent border-money-green-500 text-money-green-500 hover:bg-money-green-100 dark:hover:bg-money-green-950 hover:text-money-green-700 dark:hover:text-money-green-300 cred-button"
            onClick={() => setShowBalanceDialog(true)}
          >
            <Users className="h-5 w-5" />
            <span className="text-sm">Balances</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-2 h-20 bg-money-green-500 hover:bg-money-green-600 text-white cred-button"
            onClick={() => setShowSplitDialog(true)}
          >
            <Plus className="h-5 w-5" />
            <span className="text-sm">Add Split</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-transparent border-money-green-500 text-money-green-500 hover:bg-money-green-100 dark:hover:bg-money-green-950 hover:text-money-green-700 dark:hover:text-money-green-300 cred-button"
            onClick={() => router.push(`/split/group/${groupId}/settings`)}
          >
            <Settings className="h-5 w-5" />
            <span className="text-sm">Settings</span>
          </Button>
        </div>

        {/* Group Expenses */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-money-green-500" />
                Group Expenses ({groupData.expenses.length})
              </div>
              <p className="text-xs text-muted-foreground font-normal">Swipe left to edit expenses</p>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {groupData.expenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No expenses yet</p>
                <p className="text-sm">Add your first split to get started</p>
              </div>
            ) : (
              groupData.expenses.map((expense) => (
                <SwipeableExpenseCard
                  key={expense.id}
                  expense={expense}
                  onEdit={() => handleEditExpense(expense)}
                  onDelete={() => handleDeleteExpense(expense.id)}
                  onClick={() => handleExpenseClick(expense)}
                />
              ))
            )}
          </CardContent>
        </Card>

        {/* Dialogs */}
        <SplitExpenseDialog
          isOpen={showSplitDialog}
          onClose={handleCloseSplitDialog}
          onCreated={handleSplitCreated}
          transaction={null}
          selectedGroupId={groupId}
          editingExpense={editingExpense}
        />

        <BalanceDialog
          isOpen={showBalanceDialog}
          onClose={() => setShowBalanceDialog(false)}
          groupId={groupId}
          groupName={groupData.name}
          onBalanceSettled={handleBalanceSettled}
        />

        <ExpenseDetailDialog
          isOpen={showExpenseDetail}
          onClose={() => setShowExpenseDetail(false)}
          expense={selectedExpense}
          groupId={groupId}
        />
      </div>
    </div>
  )
}
