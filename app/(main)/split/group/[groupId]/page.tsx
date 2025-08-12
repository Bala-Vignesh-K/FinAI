"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Plus, Settings, Scale } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { SwipeableExpenseCard } from "@/components/main/swipeable-expense-card"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"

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
}

interface GroupData {
  id: string
  name: string
  description: string
  member_count: number
  total_expenses: number
}

export default function GroupDetailPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [groupData, setGroupData] = useState<GroupData | null>(null)
  const [expenses, setExpenses] = useState<GroupExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddSplit, setShowAddSplit] = useState(false)
  const [editingExpense, setEditingExpense] = useState<GroupExpense | null>(null)
  const [userBalance, setUserBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)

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

      // Get group basic info and member count
      const { data: group, error: groupError } = await supabase
        .from("split_groups")
        .select(`
          id, 
          name, 
          description,
          split_group_members(count)
        `)
        .eq("id", groupId)
        .single()

      if (groupError || !group) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

      // Get group expenses
      const { data: expensesData, error: expensesError } = await supabase
        .from("split_expenses")
        .select(`
          id,
          description,
          total_amount,
          paid_by,
          paid_by_name,
          expense_date,
          created_at,
          original_expense_id,
          split_expense_participants(count)
        `)
        .eq("group_id", groupId)
        .order("expense_date", { ascending: false })

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load group expenses")
        return
      }

      // Calculate total expenses
      const totalExpenses = expensesData?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

      setGroupData({
        id: group.id,
        name: group.name,
        description: group.description,
        member_count: group.split_group_members?.[0]?.count || 0,
        total_expenses: totalExpenses,
      })

      setExpenses(
        expensesData?.map((expense) => ({
          id: expense.id,
          description: expense.description,
          total_amount: expense.total_amount,
          paid_by: expense.paid_by,
          paid_by_name: expense.paid_by_name,
          expense_date: expense.expense_date,
          participants_count: expense.split_expense_participants?.[0]?.count || 0,
          created_at: expense.created_at,
          original_expense_id: expense.original_expense_id,
        })) || [],
      )

      // Load user's balance for this group
      await loadUserBalance(user.id)
    } catch (error) {
      console.error("Error loading group data:", error)
      toast.error("Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  const loadUserBalance = async (userId: string) => {
    try {
      setBalanceLoading(true)

      // Get user's profile to find their mobile number
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("mobile_number, full_name")
        .eq("id", userId)
        .single()

      if (profileError || !profile) {
        console.error("Error loading user profile:", profileError)
        return
      }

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

      // Balance = what user paid - what user owes
      const balance = totalPaid - totalOwed
      setUserBalance(balance)
    } catch (error) {
      console.error("Error calculating user balance:", error)
    } finally {
      setBalanceLoading(false)
    }
  }

  useEffect(() => {
    if (groupId) {
      loadGroupData()
    }
  }, [groupId])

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

      // Delete expense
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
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
                {groupData.member_count} members • {formatCurrency(groupData.total_expenses)} total
              </p>
            </div>
          </div>
        </div>

        {/* Balance Card */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Scale className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-lg font-semibold">Your Balance in {groupData.name}</h3>
              </div>
              {balanceLoading ? (
                <div className="h-8 w-24 bg-muted animate-pulse rounded mx-auto" />
              ) : (
                <div className="text-3xl font-bold">
                  <span className={userBalance >= 0 ? "text-green-600" : "text-red-600"}>
                    {userBalance >= 0 ? "+" : ""}
                    {formatCurrency(userBalance)}
                  </span>
                </div>
              )}
              <p className="text-sm text-muted-foreground mt-1">
                {userBalance > 0
                  ? "You are owed in this group"
                  : userBalance < 0
                    ? "You owe in this group"
                    : "You are settled up in this group"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-transparent"
            onClick={() => {
              /* TODO: Implement balances view */
            }}
          >
            <Scale className="h-5 w-5" />
            <span className="text-sm">Balances</span>
          </Button>
          <Button
            className="flex flex-col items-center gap-2 h-20 bg-purple-600 hover:bg-purple-700"
            onClick={() => setShowAddSplit(true)}
          >
            <Plus className="h-5 w-5" />
            <span className="text-sm">Add Split</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-transparent"
            onClick={() => router.push(`/split/group/${groupId}/settings`)}
          >
            <Settings className="h-5 w-5" />
            <span className="text-sm">Settings</span>
          </Button>
        </div>

        {/* Expenses List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span>Group Expenses ({expenses.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {expenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No expenses yet</p>
                <p className="text-sm">Add your first split to get started</p>
              </div>
            ) : (
              expenses.map((expense) => (
                <SwipeableExpenseCard
                  key={expense.id}
                  expense={{
                    id: expense.id,
                    description: expense.description,
                    amount: expense.total_amount,
                    paidBy: expense.paid_by_name,
                    date: expense.expense_date,
                    participantsCount: expense.participants_count,
                  }}
                  onEdit={() => setEditingExpense(expense)}
                  onDelete={() => handleDeleteExpense(expense.id)}
                />
              ))
            )}
          </CardContent>
        </Card>

        {/* Add Split Dialog */}
        <SplitExpenseDialog
          isOpen={showAddSplit}
          onClose={() => setShowAddSplit(false)}
          onCreated={loadGroupData}
          transaction={null}
          selectedGroupId={groupId}
        />

        {/* Edit Split Dialog */}
        <SplitExpenseDialog
          isOpen={!!editingExpense}
          onClose={() => setEditingExpense(null)}
          onCreated={loadGroupData}
          transaction={null}
          selectedGroupId={groupId}
          editingExpense={editingExpense}
        />
      </div>
    </div>
  )
}
