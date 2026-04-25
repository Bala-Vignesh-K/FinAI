"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"
import { ArrowLeft, Users, Settings, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { SwipeableExpenseCard } from "@/components/main/swipeable-expense-card"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { BalanceDialog } from "@/components/main/balance-dialog"
import { ExpenseDetailDialog } from "@/components/main/expense-detail-dialog"
import { SelectExpenseDialog, type SelectedTransaction } from "@/components/main/select-expense-dialog"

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
  const [showExpenseSelector, setShowExpenseSelector] = useState(false)
  const [expenseForSplit, setExpenseForSplit] = useState<SelectedTransaction | null>(null)
  const [showBalanceDialog, setShowBalanceDialog] = useState(false)
  const [editingExpense, setEditingExpense] = useState<GroupExpense | null>(null)
  const [showExpenseDetail, setShowExpenseDetail] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<GroupExpense | null>(null)

  const loadGroupData = async () => {
    try {
      setLoading(true)

      const {
        data: { user },
        error: userError,
      } = await getCurrentUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
        router.push("/login")
        return
      }

      const { data: currentUserProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single()

      if (profileError || !currentUserProfile) {
        toast.error("Failed to load user profile")
        return
      }

      const [groupResult, membersResult, expensesResult] = await Promise.all([
        supabase.from("split_groups").select("id, name, created_by, created_at").eq("id", groupId).single(),
        supabase
          .from("split_group_members")
          .select("user_id, user_name, mobile_number")
          .eq("group_id", groupId)
          .order("user_name"),
        supabase
          .from("split_expenses")
          .select("id, description, total_amount, paid_by, paid_by_name, expense_date, created_at, original_expense_id")
          .eq("group_id", groupId)
          .order("created_at", { ascending: false }),
      ])

      const { data: group, error: groupError } = groupResult
      const { data: members, error: membersError } = membersResult
      const { data: expenses, error: expensesError } = expensesResult

      if (groupError || !group) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

      if (membersError) {
        console.error("Error loading members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load group expenses")
        return
      }

      const expenseIds = expenses?.map((e) => e.id) || []

      // Chunk expenseIds into batches of 100 to avoid Supabase URL length limits
      const chunkArray = <T,>(arr: T[], size: number): T[][] =>
        arr.length ? [arr.slice(0, size), ...chunkArray(arr.slice(size), size)] : []
      const expenseIdChunks = chunkArray(expenseIds, 100)

      const [participantsChunks, settledChunks] = await Promise.all([
        expenseIds.length > 0
          ? Promise.all(
              expenseIdChunks.map((chunk) =>
                supabase
                  .from("split_expense_participants")
                  .select("split_expense_id, user_id, user_name")
                  .in("split_expense_id", chunk),
              ),
            )
          : Promise.resolve([]),
        expenseIds.length > 0
          ? Promise.all(
              expenseIdChunks.map((chunk) =>
                supabase
                  .from("split_expense_participants")
                  .select("split_expense_id, user_name")
                  .in("split_expense_id", chunk)
                  .eq("is_settled", true),
              ),
            )
          : Promise.resolve([]),
      ])

      const allParticipants = participantsChunks.flatMap((r) => r.data || [])
      const allSettled = settledChunks.flatMap((r) => r.data || [])

      const participantCounts: Record<string, number> = allParticipants.reduce(
        (acc, p) => {
          const key = String(p.split_expense_id)
          acc[key] = (acc[key] || 0) + 1
          return acc
        },
        {} as Record<string, number>,
      )

      let settledByExpense: Record<string, string[]> = {}
      allSettled.forEach((p) => {
        const key = String(p.split_expense_id)
        if (!settledByExpense[key]) settledByExpense[key] = []
        settledByExpense[key].push(p.user_name)
      })

      const expensesWithCounts = (expenses || []).map((expense) => ({
        ...expense,
        participants_count: participantCounts[String(expense.id)] || 0,
        settled_participants: settledByExpense[String(expense.id)] || [],
      }))

      let userBalance = 0
      const currentMemberNames = members.map((member) => member.user_name)

      if (expenseIds.length > 0) {
        const userPaidExpenses = expenses
          .filter((e) => e.paid_by_name === currentUserProfile.full_name && currentMemberNames.includes(e.paid_by_name))
          .map((e) => e.id)

        const userDidNotPayExpenses = expenses
          .filter((e) => e.paid_by_name !== currentUserProfile.full_name && currentMemberNames.includes(e.paid_by_name))
          .map((e) => e.id)

        const [owedResult, owesResult, settlementsResult] = await Promise.all([
          userPaidExpenses.length > 0
            ? supabase
                .from("split_expense_participants")
                .select("amount_owed")
                .neq("user_name", currentUserProfile.full_name)
                .eq("is_settled", false)
                .in("split_expense_id", userPaidExpenses)
                .in("user_name", currentMemberNames)
            : Promise.resolve({ data: null, error: null }),
          userDidNotPayExpenses.length > 0
            ? supabase
                .from("split_expense_participants")
                .select("amount_owed")
                .eq("user_name", currentUserProfile.full_name)
                .eq("is_settled", false)
                .in("split_expense_id", userDidNotPayExpenses)
            : Promise.resolve({ data: null, error: null }),
          // Fetch all settlements for this group to adjust for settle-up payments
          supabase
            .from("split_settlements")
            .select("from_user_id, to_user_id, amount")
            .eq("group_id", groupId),
        ])

        const currentUserOwed = owedResult.data?.reduce((sum, p) => sum + Number(p.amount_owed), 0) || 0
        const currentUserOwes = owesResult.data?.reduce((sum, p) => sum + Number(p.amount_owed), 0) || 0

        // Settlements reduce the raw balance: when someone paid me, it reduces what they owe me.
        // When I paid someone, it reduces what I owe them.
        const settlementsData = settlementsResult.data || []
        const settlementsReceived = settlementsData
          .filter((s) => s.to_user_id === user.id)
          .reduce((sum, s) => sum + Number(s.amount), 0)
        const settlementsPaid = settlementsData
          .filter((s) => s.from_user_id === user.id)
          .reduce((sum, s) => sum + Number(s.amount), 0)

        userBalance = currentUserOwed - currentUserOwes - settlementsReceived + settlementsPaid
      }

      const balances: GroupBalance[] = []
      const totalAmount = expenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

      if (expenseIds.length > 0 && members && members.length > 0) {
        const allBalanceChunks = await Promise.all(
          expenseIdChunks.map((chunk) =>
            supabase
              .from("split_expense_participants")
              .select("user_id, amount_owed, is_settled")
              .in("split_expense_id", chunk)
              .eq("is_settled", false),
          ),
        )
        const allParticipantData = allBalanceChunks.flatMap((r) => r.data || [])

        const participantsByUser: Record<string, number> = {}
        allParticipantData.forEach((p) => {
          participantsByUser[p.user_id] = (participantsByUser[p.user_id] || 0) + Number(p.amount_owed)
        })

        for (const member of members) {
          const paidExpenses = expenses?.filter((e) => e.paid_by === member.user_id) || []
          const totalPaid = paidExpenses.reduce((sum, expense) => sum + expense.total_amount, 0)
          const totalOwed = participantsByUser[member.user_id] || 0
          const balance = totalPaid - totalOwed

          balances.push({
            user_id: member.user_id,
            user_name: member.user_name,
            mobile_number: member.mobile_number,
            balance,
          })
        }
      } else {
        for (const member of members || []) {
          balances.push({
            user_id: member.user_id,
            user_name: member.user_name,
            mobile_number: member.mobile_number,
            balance: 0,
          })
        }
      }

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
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .eq("split_expense_id", expenseId)

      if (participantsError) {
        console.error("Error deleting participants:", participantsError)
        toast.error("Failed to delete expense participants")
        return
      }

      const { error: expenseError } = await supabase.from("split_expenses").delete().eq("id", expenseId)

      if (expenseError) {
        console.error("Error deleting expense:", expenseError)
        toast.error("Failed to delete expense")
        return
      }

      toast.success("Expense deleted successfully")
      loadGroupData()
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
    loadGroupData()
  }

  const handleExpenseClick = (expense: GroupExpense) => {
    setSelectedExpense(expense)
    setShowExpenseDetail(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="h-6 w-32 bg-muted animate-pulse rounded" />
          </div>
          <div className="space-y-3">
            <div className="h-24 bg-muted animate-pulse rounded-lg" />
            <div className="h-48 bg-muted animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (!groupData) {
    return (
      <div className="min-h-screen bg-background p-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-lg font-bold">Group not found</h1>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-3">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-lg font-bold">{groupData.name}</h1>
              <p className="text-xs text-muted-foreground">
                {groupData.members.length} members • ₹
                {groupData.totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })} total
              </p>
            </div>
          </div>
        </div>

        <Card className="mb-4 cred-card">
          <CardContent className="p-4">
            <div className="text-center">
              <h2 className="text-sm font-medium text-muted-foreground mb-1">Your Balance in {groupData.name}</h2>
              <p
                className={`text-2xl font-bold ${groupData.userBalance >= 0 ? "text-money-green-500" : "text-red-500"}`}
              >
                {groupData.userBalance >= 0 ? "+" : ""}₹
                {Math.abs(groupData.userBalance).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {groupData.userBalance >= 0 ? "You are owed in this group" : "You owe in this group"}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-1 h-14 bg-transparent border-money-green-500 text-money-green-700 hover:bg-money-green-50 dark:hover:bg-money-green-950 hover:text-money-green-800 dark:hover:text-money-green-300 cred-button"
            onClick={() => setShowBalanceDialog(true)}
          >
            <Users className="h-4 w-4" />
            <span className="text-xs">Balances</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-1 h-14 bg-money-green-500 hover:bg-money-green-600 text-white cred-button"
            onClick={() => setShowExpenseSelector(true)}
          >
            <Plus className="h-4 w-4" />
            <span className="text-xs">Add Split</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-1 h-14 bg-transparent border-money-green-500 text-money-green-700 hover:bg-money-green-50 dark:hover:bg-money-green-950 hover:text-money-green-800 dark:hover:text-money-green-300 cred-button"
            onClick={() => router.push(`/split/group/${groupId}/settings`)}
          >
            <Settings className="h-4 w-4" />
            <span className="text-xs">Settings</span>
          </Button>
        </div>

        <Card className="cred-card mb-24">
          <CardHeader className="pb-2 px-2">
            <CardTitle className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-money-green-500" />
                <span className="text-sm">Group Expenses ({groupData.expenses.length})</span>
              </div>
              <p className="text-xs text-muted-foreground font-normal swipe-text-sweep">Swipe left to edit</p>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-1">
            {groupData.expenses.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No expenses yet</p>
                <p className="text-xs">Add your first split to get started</p>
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

        <SelectExpenseDialog
          isOpen={showExpenseSelector}
          onClose={() => setShowExpenseSelector(false)}
          onSelected={(tx) => {
            setShowExpenseSelector(false)
            setExpenseForSplit(tx)
            setShowSplitDialog(true)
          }}
        />

        <SplitExpenseDialog
          isOpen={showSplitDialog}
          onClose={() => {
            handleCloseSplitDialog()
            setExpenseForSplit(null)
          }}
          onCreated={handleSplitCreated}
          transaction={
            expenseForSplit
              ? {
                  id: expenseForSplit.id,
                  description: expenseForSplit.description,
                  amount: expenseForSplit.amount,
                  date: expenseForSplit.date,
                }
              : null
          }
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
          onEdit={(expense) => {
            setShowExpenseDetail(false)
            setEditingExpense(expense)
            setShowSplitDialog(true)
          }}
          onDelete={(expenseId) => {
            setShowExpenseDetail(false)
            handleDeleteExpense(expenseId)
          }}
        />
      </div>
    </div>
  )
}
