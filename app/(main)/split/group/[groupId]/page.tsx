"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, Settings, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { SwipeableExpenseCard } from "@/components/main/swipeable-expense-card"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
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
  user_name: string
  mobile_number: string
  balance: number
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
}

interface GroupDetails {
  id: string
  name: string
  created_by: string
  created_at: string
}

export default function GroupDetailPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [group, setGroup] = useState<GroupDetails | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [expenses, setExpenses] = useState<GroupExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [totalAmount, setTotalAmount] = useState(0)

  // Dialog states
  const [showSplitDialog, setShowSplitDialog] = useState(false)
  const [editingExpense, setEditingExpense] = useState<GroupExpense | null>(null)
  const [deletingExpense, setDeletingExpense] = useState<GroupExpense | null>(null)

  useEffect(() => {
    loadGroupData()
  }, [groupId])

  const loadGroupData = async () => {
    try {
      setLoading(true)

      // Load group details
      const { data: groupData, error: groupError } = await supabase
        .from("split_groups")
        .select("*")
        .eq("id", groupId)
        .single()

      if (groupError) throw groupError
      setGroup(groupData)

      // Load expenses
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
        .order("created_at", { ascending: false })

      if (expensesError) throw expensesError

      const formattedExpenses = (expensesData || []).map((expense: any) => ({
        ...expense,
        participants_count: expense.split_expense_participants?.[0]?.count || 0,
      }))

      setExpenses(formattedExpenses)

      // Calculate total amount
      const total = formattedExpenses.reduce((sum: number, expense: any) => sum + expense.total_amount, 0)
      setTotalAmount(total)

      // Load member balances
      await loadMemberBalances()
    } catch (error: any) {
      console.error("Error loading group data:", error)
      toast.error(error.message || "Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  const loadMemberBalances = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      // Get all group members
      const { data: membersData, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_name, mobile_number, user_id")
        .eq("group_id", groupId)

      if (membersError) throw membersError

      // Calculate balances for each member
      const memberBalances = await Promise.all(
        (membersData || []).map(async (member: any) => {
          // Get total amount paid by this member
          const { data: paidExpenses, error: paidError } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", groupId)
            .eq("paid_by", member.user_id)

          if (paidError) throw paidError

          const totalPaid = (paidExpenses || []).reduce((sum: number, expense: any) => sum + expense.total_amount, 0)

          // Get total amount owed by this member
          const { data: owedExpenses, error: owedError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, split_expenses!inner(group_id)")
            .eq("user_id", member.user_id)
            .eq("split_expenses.group_id", groupId)

          if (owedError) throw owedError

          const totalOwed = (owedExpenses || []).reduce((sum: number, expense: any) => sum + expense.amount_owed, 0)

          // Net balance = totalPaid - totalOwed
          const balance = totalPaid - totalOwed

          return {
            user_name: member.user_name,
            mobile_number: member.mobile_number,
            balance: Math.round(balance * 100) / 100, // Round to 2 decimal places
          }
        }),
      )

      setMembers(memberBalances)
    } catch (error: any) {
      console.error("Error loading member balances:", error)
    }
  }

  const handleEditExpense = (expense: GroupExpense) => {
    setEditingExpense(expense)
    setShowSplitDialog(true)
  }

  const handleDeleteExpense = (expense: GroupExpense) => {
    setDeletingExpense(expense)
  }

  const confirmDeleteExpense = async () => {
    if (!deletingExpense) return

    try {
      // Delete participants first
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .eq("split_expense_id", deletingExpense.id)

      if (participantsError) throw participantsError

      // Delete expense
      const { error: expenseError } = await supabase.from("split_expenses").delete().eq("id", deletingExpense.id)

      if (expenseError) throw expenseError

      toast.success("Expense deleted successfully")
      setDeletingExpense(null)
      loadGroupData()
    } catch (error: any) {
      console.error("Error deleting expense:", error)
      toast.error(error.message || "Failed to delete expense")
    }
  }

  const handleSplitDialogClose = () => {
    setShowSplitDialog(false)
    setEditingExpense(null)
  }

  const handleSplitCreated = () => {
    loadGroupData()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading group...</p>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Group not found</p>
          <Button onClick={() => router.back()} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-gray-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="font-semibold text-foreground">{group.name}</h1>
              <p className="text-sm text-muted-foreground">
                {members.length} members • ₹{totalAmount} total
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-4">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-transparent border-gray-800"
            onClick={() => {
              /* Balance functionality can be added later */
            }}
          >
            <Users className="h-5 w-5" />
            <span className="text-xs">Balances</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-transparent border-gray-800"
            onClick={() => router.push(`/split/group/${groupId}/settings`)}
          >
            <Settings className="h-5 w-5" />
            <span className="text-xs">Settings</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-20 bg-purple-600 hover:bg-purple-700 text-white border-purple-600"
            onClick={() => setShowSplitDialog(true)}
          >
            <Plus className="h-5 w-5" />
            <span className="text-xs">Add Split</span>
          </Button>
        </div>

        {/* Group Expenses */}
        <Card className="bg-background border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Group Expenses ({expenses.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {expenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No expenses yet</p>
                <p className="text-sm">Add your first split to get started</p>
              </div>
            ) : (
              expenses.map((expense) => (
                <SwipeableExpenseCard
                  key={expense.id}
                  expense={expense}
                  onEdit={handleEditExpense}
                  onDelete={handleDeleteExpense}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Split Expense Dialog */}
      <SplitExpenseDialog
        isOpen={showSplitDialog}
        onClose={handleSplitDialogClose}
        onCreated={handleSplitCreated}
        transaction={null}
        selectedGroupId={groupId}
        editingExpense={editingExpense}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingExpense} onOpenChange={() => setDeletingExpense(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingExpense?.description}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteExpense} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
