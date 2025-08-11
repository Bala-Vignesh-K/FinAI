"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ArrowLeft, Users, Plus, Settings, Calculator, UserPlus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { AddMemberDialog } from "@/components/main/add-member-dialog"
import { BalanceDialog } from "@/components/main/balance-dialog"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { SwipeableExpenseCard } from "@/components/main/swipeable-expense-card"

interface GroupDetails {
  id: string
  name: string
  description: string
  created_by: string
  created_at: string
}

interface GroupMember {
  id: string
  user_id: string
  user_name: string
  mobile_number: string
  joined_at: string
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

interface Balance {
  user_id: string
  user_name: string
  balance: number
}

export default function GroupDetailPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string

  const [group, setGroup] = useState<GroupDetails | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [expenses, setExpenses] = useState<GroupExpense[]>([])
  const [balances, setBalances] = useState<Balance[]>([])
  const [loading, setLoading] = useState(true)
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [isBalanceDialogOpen, setIsBalanceDialogOpen] = useState(false)
  const [isSplitDialogOpen, setIsSplitDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<GroupExpense | null>(null)
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null)

  const supabase = createClient()

  useEffect(() => {
    const getCurrentUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from("user_profiles").select("full_name").eq("id", user.id).single()

        setCurrentUser({
          id: user.id,
          name: profile?.full_name || "You",
        })
      }
    }
    getCurrentUser()
  }, [])

  const fetchGroupData = async () => {
    setLoading(true)
    try {
      // Fetch group details
      const { data: groupData, error: groupError } = await supabase
        .from("split_groups")
        .select("*")
        .eq("id", groupId)
        .single()

      if (groupError) throw groupError
      setGroup(groupData)

      // Fetch group members
      const { data: membersData, error: membersError } = await supabase
        .from("split_group_members")
        .select("*")
        .eq("group_id", groupId)
        .order("joined_at")

      if (membersError) throw membersError
      setMembers(membersData || [])

      // Fetch group expenses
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

      const processedExpenses =
        expensesData?.map((expense) => ({
          id: expense.id,
          description: expense.description,
          total_amount: expense.total_amount,
          paid_by: expense.paid_by,
          paid_by_name: expense.paid_by_name,
          expense_date: expense.expense_date,
          participants_count: (expense.split_expense_participants as any)?.length || 0,
          created_at: expense.created_at,
          original_expense_id: expense.original_expense_id,
        })) || []

      setExpenses(processedExpenses)

      // Calculate balances with correct logic
      const { data: participantsData, error: participantsError } = await supabase
        .from("split_expense_participants")
        .select(`
          user_id,
          user_name,
          amount_owed,
          is_settled,
          split_expenses!inner(group_id, paid_by, total_amount)
        `)
        .eq("split_expenses.group_id", groupId)

      if (participantsError) throw participantsError

      // Calculate net balances for each user with correct logic
      const balanceMap = new Map<string, { name: string; balance: number }>()

      participantsData?.forEach((participant) => {
        const key = participant.user_id
        const current = balanceMap.get(key) || { name: participant.user_name, balance: 0 }

        // If this user paid for the expense, they should get money back (positive balance)
        // If this user owes money, they have negative balance
        if (participant.split_expenses.paid_by === participant.user_id) {
          // This user paid, so they get back (total_amount - their_share)
          current.balance +=
            participant.split_expenses.total_amount - (participant.is_settled ? 0 : participant.amount_owed)
        } else {
          // This user owes money (negative balance)
          current.balance -= participant.is_settled ? 0 : participant.amount_owed
        }

        balanceMap.set(key, current)
      })

      const calculatedBalances = Array.from(balanceMap.entries()).map(([user_id, data]) => ({
        user_id,
        user_name: data.name,
        balance: data.balance,
      }))

      setBalances(calculatedBalances)
    } catch (error) {
      console.error("Error fetching group data:", error)
      toast.error("Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (groupId) {
      fetchGroupData()
    }
  }, [groupId])

  const handleEditExpense = (expense: GroupExpense) => {
    setEditingExpense(expense)
    setIsSplitDialogOpen(true)
  }

  const handleDeleteExpense = async (expenseId: string) => {
    try {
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
      fetchGroupData()
    } catch (error) {
      console.error("Error deleting expense:", error)
      toast.error("Failed to delete expense")
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const getTotalGroupExpenses = () => {
    return expenses.reduce((sum, expense) => sum + expense.total_amount, 0)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 flex items-center justify-center h-[calc(100vh-5rem)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="container mx-auto p-4 text-center">
        <p>Group not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="container mx-auto p-2 sm:p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold cred-heading">{group.name}</h1>
            <p className="text-sm text-muted-foreground">
              {members.length} members • ₹{getTotalGroupExpenses().toLocaleString("en-IN")} total
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-4 gap-3">
          <Button
            onClick={() => setIsBalanceDialogOpen(true)}
            variant="outline"
            className="flex flex-col items-center gap-1 h-auto py-3"
          >
            <Calculator className="h-4 w-4" />
            <span className="text-xs">Balances</span>
          </Button>
          <Button
            onClick={() => setIsAddMemberOpen(true)}
            variant="outline"
            className="flex flex-col items-center gap-1 h-auto py-3"
          >
            <UserPlus className="h-4 w-4" />
            <span className="text-xs">Add Member</span>
          </Button>
          <Button
            onClick={() => {
              setEditingExpense(null)
              setIsSplitDialogOpen(true)
            }}
            variant="outline"
            className="flex flex-col items-center gap-1 h-auto py-3"
          >
            <Plus className="h-4 w-4" />
            <span className="text-xs">Add Split</span>
          </Button>
          <Button variant="outline" className="flex flex-col items-center gap-1 h-auto py-3 bg-transparent">
            <Settings className="h-4 w-4" />
            <span className="text-xs">Settings</span>
          </Button>
        </div>

        {/* Members Section */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-500" />
              Members ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {members.map((member) => {
                const balance = balances.find((b) => b.user_id === member.user_id)?.balance || 0
                return (
                  <div key={member.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-purple-500/20 text-purple-600">
                          {getInitials(member.user_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{member.user_name}</p>
                        <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold text-sm ${balance >= 0 ? "text-green-500" : "text-red-500"}`}>
                        {balance >= 0 ? "+" : ""}₹{Math.abs(balance).toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-muted-foreground">{balance >= 0 ? "gets back" : "owes"}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Expenses Section */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle>Group Expenses ({expenses.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {expenses.length > 0 ? (
              <ScrollArea className="max-h-80">
                <div className="space-y-3">
                  {expenses.map((expense) => (
                    <SwipeableExpenseCard
                      key={expense.id}
                      expense={expense}
                      onEdit={handleEditExpense}
                      onDelete={handleDeleteExpense}
                    />
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No expenses yet</p>
                <p className="text-sm">Group expenses will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AddMemberDialog
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        groupId={groupId}
        onMemberAdded={fetchGroupData}
      />

      <BalanceDialog
        isOpen={isBalanceDialogOpen}
        onClose={() => setIsBalanceDialogOpen(false)}
        balances={balances}
        groupName={group.name}
      />

      <SplitExpenseDialog
        isOpen={isSplitDialogOpen}
        onClose={() => {
          setIsSplitDialogOpen(false)
          setEditingExpense(null)
        }}
        onCreated={fetchGroupData}
        transaction={null}
        selectedGroupId={groupId}
        editingExpense={editingExpense}
      />
    </>
  )
}
