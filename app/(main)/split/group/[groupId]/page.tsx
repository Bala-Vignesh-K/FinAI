"use client"

import { useEffect, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Plus, Settings, BarChart3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { SwipeableExpenseCard } from "@/components/main/swipeable-expense-card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface GroupMember {
  user_id: string
  full_name: string
  mobile_number: string
  balance: number
}

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by_name: string | null
  expense_date: string
  participant_count: number
  paid_by: string
  participants: Array<{
    user_id: string
    user_name: string
    amount_owed: number
  }>
}

interface Group {
  id: string
  name: string
  description: string | null
  member_count: number
  total_amount: number
}

export default function GroupDetailPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [expenses, setExpenses] = useState<GroupExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddSplit, setShowAddSplit] = useState(false)
  const [editingExpense, setEditingExpense] = useState<GroupExpense | null>(null)
  const [deleteExpenseId, setDeleteExpenseId] = useState<string | null>(null)

  const loadGroupData = useCallback(async () => {
    try {
      setLoading(true)
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to view group details")
        return
      }

      // Load group info
      const { data: groupData, error: groupError } = await supabase
        .from("split_groups")
        .select("id, name, description")
        .eq("id", groupId)
        .single()

      if (groupError || !groupData) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

      // Load members with balances
      const { data: memberData, error: memberError } = await supabase
        .from("split_group_members")
        .select(`
          user_id,
          user_profiles!inner(
            user_id,
            full_name,
            mobile_number
          )
        `)
        .eq("group_id", groupId)

      if (memberError) throw memberError

      // Calculate balances for each member
      const membersWithBalances = await Promise.all(
        (memberData || []).map(async (member: any) => {
          const userId = member.user_id
          const profile = member.user_profiles

          // Get total amount paid by this user in this group
          const { data: paidExpenses, error: paidError } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", groupId)
            .eq("paid_by", userId)

          if (paidError) throw paidError

          const totalPaid = (paidExpenses || []).reduce((sum: number, expense: any) => sum + expense.total_amount, 0)

          // Get total amount owed by this user in this group
          const { data: owedExpenses, error: owedError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, split_expenses!inner(group_id)")
            .eq("user_id", userId)
            .eq("split_expenses.group_id", groupId)

          if (owedError) throw owedError

          const totalOwed = (owedExpenses || []).reduce((sum: number, expense: any) => sum + expense.amount_owed, 0)

          // Net balance = totalPaid - totalOwed
          const balance = totalPaid - totalOwed

          return {
            user_id: userId,
            full_name: profile.full_name,
            mobile_number: profile.mobile_number,
            balance: Math.round(balance * 100) / 100, // Round to 2 decimal places
          }
        }),
      )

      // Load expenses
      const { data: expenseData, error: expenseError } = await supabase
        .from("split_expenses")
        .select(`
          id,
          description,
          total_amount,
          paid_by_name,
          expense_date,
          paid_by,
          split_expense_participants(
            user_id,
            user_name,
            amount_owed
          )
        `)
        .eq("group_id", groupId)
        .order("expense_date", { ascending: false })

      if (expenseError) throw expenseError

      const processedExpenses = (expenseData || []).map((expense: any) => ({
        id: expense.id,
        description: expense.description,
        total_amount: expense.total_amount,
        paid_by_name: expense.paid_by_name,
        expense_date: expense.expense_date,
        participant_count: expense.split_expense_participants?.length || 0,
        paid_by: expense.paid_by,
        participants: expense.split_expense_participants || [],
      }))

      // Calculate totals
      const totalAmount = processedExpenses.reduce((sum, expense) => sum + expense.total_amount, 0)
      const memberCount = membersWithBalances.length

      setGroup({
        id: groupData.id,
        name: groupData.name,
        description: groupData.description,
        member_count: memberCount,
        total_amount: totalAmount,
      })
      setMembers(membersWithBalances)
      setExpenses(processedExpenses)
    } catch (error: any) {
      console.error("Error loading group data:", error)
      toast.error(error.message || "Failed to load group data")
    } finally {
      setLoading(false)
    }
  }, [groupId, supabase, router])

  useEffect(() => {
    loadGroupData()
  }, [loadGroupData])

  const handleEditExpense = (expense: GroupExpense) => {
    setEditingExpense(expense)
  }

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to delete expenses")
        return
      }

      // Delete participants first
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .eq("split_expense_id", expenseId)

      if (participantsError) throw participantsError

      // Delete the expense
      const { error: expenseError } = await supabase.from("split_expenses").delete().eq("id", expenseId)

      if (expenseError) throw expenseError

      toast.success("Expense deleted successfully")
      loadGroupData()
    } catch (error: any) {
      console.error("Error deleting expense:", error)
      toast.error(error.message || "Failed to delete expense")
    }
    setDeleteExpenseId(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading group details...</p>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Group not found</p>
          <Button onClick={() => router.push("/split")} className="mt-4">
            Back to Split
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-gray-800 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => router.push("/split")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-foreground">{group.name}</h1>
              <p className="text-sm text-muted-foreground">
                {group.member_count} members • ₹{group.total_amount} total
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Action buttons */}
        <div className="grid grid-cols-3 gap-3">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-16 bg-transparent border-gray-800"
            onClick={() => router.push(`/split/group/${groupId}/balances`)}
          >
            <BarChart3 className="h-5 w-5" />
            <span className="text-xs">Balances</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-16 bg-transparent border-gray-800"
            onClick={() => setShowAddSplit(true)}
          >
            <Plus className="h-5 w-5" />
            <span className="text-xs">Add Split</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-16 bg-transparent border-gray-800"
            onClick={() => router.push(`/split/group/${groupId}/settings`)}
          >
            <Settings className="h-5 w-5" />
            <span className="text-xs">Settings</span>
          </Button>
        </div>

        {/* Group Expenses */}
        <Card className="bg-background border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span>Group Expenses ({expenses.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {expenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Plus className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No expenses yet</p>
                <p className="text-sm">Add your first expense to get started</p>
              </div>
            ) : (
              expenses.map((expense) => (
                <SwipeableExpenseCard
                  key={expense.id}
                  expense={expense}
                  onEdit={handleEditExpense}
                  onDelete={(id) => setDeleteExpenseId(id)}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Split Dialog */}
      <SplitExpenseDialog
        isOpen={showAddSplit}
        onClose={() => setShowAddSplit(false)}
        onCreated={loadGroupData}
        transaction={null}
        selectedGroupId={groupId}
      />

      {/* Edit Split Dialog */}
      {editingExpense && (
        <SplitExpenseDialog
          isOpen={true}
          onClose={() => setEditingExpense(null)}
          onCreated={loadGroupData}
          transaction={null}
          selectedGroupId={groupId}
          editingExpense={editingExpense}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteExpenseId} onOpenChange={() => setDeleteExpenseId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this expense? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteExpenseId && handleDeleteExpense(deleteExpenseId)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
