"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Users, Plus, Loader2, ArrowRight } from "lucide-react"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"
import { SelectExpenseDialog, type SelectedTransaction } from "@/components/main/select-expense-dialog"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { MobileNumberPopup } from "@/components/main/mobile-number-popup"
import { useRouter } from "next/navigation"
import { getCurrentUser } from "@/lib/supabase/auth-wrapper"

interface Group {
  id: string
  name: string
  description: string
  member_count: number
  total_expenses: number
  user_balance: number
}

export default function SplitPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [showAddSplit, setShowAddSplit] = useState(false)
  const [overallBalance, setOverallBalance] = useState<number>(0)
  const [balanceLoading, setBalanceLoading] = useState(true)
  const [showExpenseSelector, setShowExpenseSelector] = useState(false)
  const [expenseForSplit, setExpenseForSplit] = useState<SelectedTransaction | null>(null)
  const [showMobileNumberPopup, setShowMobileNumberPopup] = useState(false)
  const [pendingAction, setPendingAction] = useState<"create-group" | "add-split" | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  const supabase = createClient()
  const router = useRouter()

  const checkMobileNumber = async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("mobile_number")
        .eq("user_id", userId)
        .single()

      if (error) {
        console.error("Error checking mobile number:", error)
        return false
      }

      return !!(data?.mobile_number && data.mobile_number.trim())
    } catch (error) {
      console.error("Error checking mobile number:", error)
      return false
    }
  }

  const handleCreateGroupClick = async () => {
    if (!currentUserId) return

    const hasMobileNumber = await checkMobileNumber(currentUserId)
    if (!hasMobileNumber) {
      setPendingAction("create-group")
      setShowMobileNumberPopup(true)
      return
    }

    setShowCreateGroup(true)
  }

  const handleAddSplitClick = async () => {
    if (!currentUserId) return

    const hasMobileNumber = await checkMobileNumber(currentUserId)
    if (!hasMobileNumber) {
      setPendingAction("add-split")
      setShowMobileNumberPopup(true)
      return
    }

    setShowExpenseSelector(true)
  }

  const handleMobileNumberSaved = () => {
    if (pendingAction === "create-group") {
      setShowCreateGroup(true)
    } else if (pendingAction === "add-split") {
      setShowExpenseSelector(true)
    }
    setPendingAction(null)
  }

  const loadGroups = async () => {
    try {
      setLoading(true)

      const {
        data: { user },
        error: userError,
      } = await getCurrentUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      setCurrentUserId(user.id)

      const { data: currentUserProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single()

      if (profileError || !currentUserProfile) {
        console.error("Error loading current user profile:", profileError)
        toast.error("Failed to load user profile")
        return
      }

      const { data: membershipData, error: membershipError } = await supabase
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

      if (membershipError) {
        console.error("Error loading groups:", membershipError)
        toast.error("Failed to load groups")
        return
      }

      const groupsData: Group[] = []
      let totalUserBalance = 0

      for (const membership of membershipData || []) {
        const group = membership.split_groups

        const { count: memberCount } = await supabase
          .from("split_group_members")
          .select("*", { count: "exact", head: true })
          .eq("group_id", group.id)

        const { data: expenses, error: expensesError } = await supabase
          .from("split_expenses")
          .select("total_amount")
          .eq("group_id", group.id)

        const totalExpenses = expenses?.reduce((sum, expense) => sum + expense.total_amount, 0) || 0

        const userBalance = await calculateUserBalanceForGroup(user.id, group.id, currentUserProfile.full_name)
        totalUserBalance += userBalance

        groupsData.push({
          id: group.id,
          name: group.name,
          description: group.description,
          member_count: memberCount || 0,
          total_expenses: totalExpenses,
          user_balance: userBalance,
        })
      }

      setGroups(groupsData)
      setOverallBalance(totalUserBalance)
    } catch (error) {
      console.error("Error loading groups:", error)
      toast.error("Failed to load groups")
    } finally {
      setLoading(false)
      setBalanceLoading(false)
    }
  }

  const calculateUserBalanceForGroup = async (
    userId: string,
    groupId: string,
    currentUserName: string,
  ): Promise<number> => {
    try {
      const { data: currentMembers, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id")
        .eq("group_id", groupId)

      if (membersError) {
        console.error("Error loading current members:", membersError)
        return 0
      }

      const currentMemberIds = currentMembers?.map((member) => member.user_id) || []

      const { data: memberProfiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name")
        .in("user_id", currentMemberIds)

      if (profilesError) {
        console.error("Error loading member profiles:", profilesError)
        return 0
      }

      const currentMemberNames = memberProfiles?.map((profile) => profile.full_name) || []

      const { data: allExpenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, paid_by_name")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        return 0
      }

      const currentUserPaidExpenseIds =
        allExpenses?.filter((expense) => expense.paid_by_name === currentUserName).map((expense) => expense.id) || []

      const { data: currentUserOwedData, error: owedError } = await supabase
        .from("split_expense_participants")
        .select("amount_owed, user_name")
        .in("split_expense_id", currentUserPaidExpenseIds)
        .neq("user_name", currentUserName)
        .eq("is_settled", false)

      const filteredOwedData =
        currentUserOwedData?.filter((participant) => currentMemberNames.includes(participant.user_name)) || []

      const currentUserOwed = filteredOwedData.reduce((sum, participant) => sum + participant.amount_owed, 0)

      const othersPaidExpenseIds =
        allExpenses
          ?.filter(
            (expense) => expense.paid_by_name !== currentUserName && currentMemberNames.includes(expense.paid_by_name),
          )
          .map((expense) => expense.id) || []

      const { data: currentUserOwesData, error: owesError } = await supabase
        .from("split_expense_participants")
        .select("amount_owed")
        .in("split_expense_id", othersPaidExpenseIds)
        .eq("user_name", currentUserName)
        .eq("is_settled", false)

      const currentUserOwes = currentUserOwesData?.reduce((sum, participant) => sum + participant.amount_owed, 0) || 0

      return currentUserOwed - currentUserOwes
    } catch (error) {
      console.error("Error calculating user balance:", error)
      return 0
    }
  }

  useEffect(() => {
    loadGroups()
  }, [])

  useEffect(() => {
    const trackVisit = async () => {
      const {
        data: { user },
        error: userError,
      } = await getCurrentUser()
      if (userError || !user) return

      fetch("/api/log-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id, page_visited: "split" }),
      }).catch((err) => console.error("Failed to log visit:", err))
    }
    trackVisit()
  }, [])
  // </CHANGE>

  const handleGroupCreated = () => {
    setShowCreateGroup(false)
    loadGroups()
  }

  const handleSplitCreated = () => {
    setShowAddSplit(false)
    loadGroups()
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-money-green-500" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-3">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold">Split Expenses</h1>
            <p className="text-xs text-muted-foreground">Manage your group expenses and splits</p>
          </div>
        </div>

        {/* Overall Balance */}
        <Card className="mb-4 cred-card">
          <CardContent className="p-4">
            <div className="text-center">
              <h2 className="text-sm font-medium text-muted-foreground mb-1">Your Overall Balance</h2>
              {balanceLoading ? (
                <div className="h-6 w-20 bg-muted animate-pulse rounded mx-auto" />
              ) : (
                <div className="text-2xl font-bold">
                  <span className={overallBalance >= 0 ? "text-money-green-500" : "text-red-500"}>
                    {overallBalance >= 0 ? "+" : ""}
                    {formatCurrency(overallBalance)}
                  </span>
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {overallBalance > 0
                  ? "You are owed overall"
                  : overallBalance < 0
                    ? "You owe overall"
                    : "You are settled up overall"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Button
            className="flex flex-col items-center gap-1 h-16 bg-money-green-500 hover:bg-money-green-600 text-white cred-button"
            onClick={handleCreateGroupClick}
          >
            <Users className="h-4 w-4" />
            <span className="text-xs">Create Group</span>
          </Button>
          <Button
            variant="outline"
            className="flex flex-col items-center gap-1 h-16 bg-transparent border-money-green-500 text-money-green-500 hover:bg-money-green-100 dark:hover:bg-money-green-950 hover:text-money-green-700 dark:hover:text-money-green-300 cred-button"
            onClick={handleAddSplitClick}
          >
            <Plus className="h-4 w-4" />
            <span className="text-xs">Add Split</span>
          </Button>
        </div>

        {/* Groups List */}
        <Card className="cred-card mb-24">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-money-green-500" />
              Your Groups ({groups.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 p-2">
            {groups.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No groups yet</p>
                <p className="text-xs">Create your first group to start splitting expenses</p>
              </div>
            ) : (
              groups.map((group) => (
                <div
                  key={group.id}
                  className="flex items-center justify-between p-3 rounded-xl cred-card hover:bg-money-green-100 dark:hover:bg-money-green-950 transition-colors cursor-pointer"
                  onClick={() => router.push(`/split/group/${group.id}`)}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-money-green-100 dark:bg-money-green-900 rounded-lg">
                        <Users className="h-3 w-3 text-money-green-600 dark:text-money-green-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">{group.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {group.member_count} members • {formatCurrency(group.total_expenses)} total
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <div>
                      <p
                        className={`font-bold text-sm ${group.user_balance >= 0 ? "text-money-green-500" : "text-red-500"}`}
                      >
                        {group.user_balance >= 0 ? "+" : ""}
                        {formatCurrency(group.user_balance)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {group.user_balance >= 0 ? "you are owed" : "you owe"}
                      </p>
                    </div>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  </div>
                </div>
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

        <SelectExpenseDialog
          isOpen={showExpenseSelector}
          onClose={() => setShowExpenseSelector(false)}
          onSelected={(tx) => {
            setShowExpenseSelector(false)
            setExpenseForSplit(tx)
            setShowAddSplit(true)
          }}
        />

        <SplitExpenseDialog
          isOpen={showAddSplit}
          onClose={() => {
            setShowAddSplit(false)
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
          selectedGroupId={null}
        />

        {currentUserId && (
          <MobileNumberPopup
            isOpen={showMobileNumberPopup}
            onClose={() => {
              setShowMobileNumberPopup(false)
              setPendingAction(null)
            }}
            onSaved={handleMobileNumberSaved}
            userId={currentUserId}
          />
        )}
      </div>
    </div>
  )
}
