"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, HandCoins, Info } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { SettleUpConfirmDialog } from "./settle-up-confirm-dialog"

interface MemberBalance {
  user_id: string
  user_name: string
  mobile_number: string
  amount: number
  relationship: "owes_you" | "you_owe" | "settled"
}

interface SettlementTransfer {
  from_user_id: string
  from_user_name: string
  to_user_id: string
  to_user_name: string
  amount: number
}

interface Props {
  isOpen: boolean
  onClose: () => void
  groupId: string
  groupName: string
  onBalanceSettled?: () => void
}

export function BalanceDialog({ isOpen, onClose, groupId, groupName, onBalanceSettled }: Props) {
  const [balances, setBalances] = useState<MemberBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [showSettleDialog, setShowSettleDialog] = useState(false)
  const [selectedMember, setSelectedMember] = useState<MemberBalance | null>(null)
  const [simplify, setSimplify] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [simplifiedSettlements, setSimplifiedSettlements] = useState<SettlementTransfer[]>([])

  const supabase = createClient()

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const calculateSimplifiedSettlements = async (currentUserId: string) => {
    try {
      // Get all group members
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)

      if (membersError || !members) {
        console.error("Error loading members for simplification:", membersError)
        return []
      }

      // Get all group expenses
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, paid_by, paid_by_name, total_amount")
        .eq("group_id", groupId)

      if (expensesError || !expenses) {
        console.error("Error loading expenses for simplification:", expensesError)
        return []
      }

      const expenseIds = expenses.map((e) => e.id)

      // Calculate net balance for each member in the group
      const memberNetBalances: Record<
        string,
        { user_id: string; user_name: string; mobile_number: string; net_balance: number }
      > = {}

      for (const member of members) {
        // Calculate what this member paid
        const memberPaidExpenses = expenses.filter((e) => e.paid_by === member.user_id)
        const totalPaid = memberPaidExpenses.reduce((sum, e) => sum + e.total_amount, 0)

        // Calculate what this member owes
        let totalOwed = 0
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

        const netBalance = totalPaid - totalOwed
        memberNetBalances[member.user_id] = {
          user_id: member.user_id,
          user_name: member.user_name,
          mobile_number: member.mobile_number,
          net_balance: netBalance,
        }
      }

      // Apply debt simplification algorithm from the text file
      // Step 1: Build creditors (positive balance) and debtors (negative balance) lists
      const creditors = Object.values(memberNetBalances)
        .filter((m) => m.net_balance > 0.01)
        .map((m) => ({ ...m, amount: m.net_balance }))
        .sort((a, b) => b.amount - a.amount) // Sort by amount descending

      const debtors = Object.values(memberNetBalances)
        .filter((m) => m.net_balance < -0.01)
        .map((m) => ({ ...m, amount: Math.abs(m.net_balance) }))
        .sort((a, b) => b.amount - a.amount) // Sort by amount descending

      // Step 2: Greedy matching - match largest debtor with largest creditor
      const settlements: SettlementTransfer[] = []
      let i = 0,
        j = 0

      while (i < creditors.length && j < debtors.length) {
        const creditor = creditors[i]
        const debtor = debtors[j]

        // Transfer amount is minimum of what creditor is owed and what debtor owes
        const transferAmount = Math.min(creditor.amount, debtor.amount)

        if (transferAmount > 0.01) {
          // Record the settlement: debtor pays creditor
          settlements.push({
            from_user_id: debtor.user_id,
            from_user_name: debtor.user_name,
            to_user_id: creditor.user_id,
            to_user_name: creditor.user_name,
            amount: transferAmount,
          })

          // Reduce both amounts
          creditor.amount -= transferAmount
          debtor.amount -= transferAmount
        }

        // Move to next creditor/debtor if current one is settled
        if (creditor.amount <= 0.01) i++
        if (debtor.amount <= 0.01) j++
      }

      return settlements
    } catch (error) {
      console.error("Error calculating simplified settlements:", error)
      return []
    }
  }

  const loadBalances = async (forcedSimplify?: boolean) => {
    if (!isOpen) return

    try {
      setLoading(true)

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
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

      // Load group setting first
      const { data: groupRow } = await supabase
        .from("split_groups")
        .select("simplify_balances")
        .eq("id", groupId)
        .single()
      const simplifyFlag = forcedSimplify ?? !!groupRow?.simplify_balances
      setSimplify(simplifyFlag)

      if (simplifyFlag) {
        const settlements = await calculateSimplifiedSettlements(user.id)
        setSimplifiedSettlements(settlements)

        // Convert settlements to balance format for current user perspective
        const currentUserBalances: MemberBalance[] = []

        for (const settlement of settlements) {
          if (settlement.from_user_id === user.id) {
            // Current user owes someone
            currentUserBalances.push({
              user_id: settlement.to_user_id,
              user_name: settlement.to_user_name,
              mobile_number: "", // Will be filled from member data
              amount: settlement.amount,
              relationship: "you_owe",
            })
          } else if (settlement.to_user_id === user.id) {
            // Someone owes current user
            currentUserBalances.push({
              user_id: settlement.from_user_id,
              user_name: settlement.from_user_name,
              mobile_number: "", // Will be filled from member data
              amount: settlement.amount,
              relationship: "owes_you",
            })
          }
        }

        // Fill in mobile numbers
        const { data: members } = await supabase
          .from("split_group_members")
          .select("user_id, mobile_number")
          .eq("group_id", groupId)

        const memberMobileMap = new Map(members?.map((m) => [m.user_id, m.mobile_number]) || [])

        currentUserBalances.forEach((balance) => {
          balance.mobile_number = memberMobileMap.get(balance.user_id) || ""
        })

        setBalances(currentUserBalances)
        return
      }

      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)
        .neq("user_id", user.id)

      if (membersError) {
        console.error("Error loading members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      const currentMemberNames = members.map((member) => member.user_name)

      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, paid_by, paid_by_name")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load expenses")
        return
      }

      const expenseIds = expenses?.map((e) => e.id) || []

      const memberBalances: MemberBalance[] = []

      for (const member of members || []) {
        let currentUserOwedByMember = 0
        let currentUserOwesMember = 0

        if (expenseIds.length > 0) {
          const { data: memberOwesData, error: memberOwesError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed")
            .eq("user_name", member.user_name)
            .eq("is_settled", false)
            .in(
              "split_expense_id",
              expenses.filter((e) => e.paid_by_name === currentUserProfile.full_name).map((e) => e.id),
            )

          if (!memberOwesError && memberOwesData) {
            currentUserOwedByMember = memberOwesData.reduce((sum, p) => sum + p.amount_owed, 0)
          }

          const { data: currentUserOwesData, error: currentUserOwesError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed")
            .eq("user_name", currentUserProfile.full_name)
            .eq("is_settled", false)
            .in(
              "split_expense_id",
              expenses.filter((e) => e.paid_by_name === member.user_name).map((e) => e.id),
            )

          if (!currentUserOwesError && currentUserOwesData) {
            currentUserOwesMember = currentUserOwesData.reduce((sum, p) => sum + p.amount_owed, 0)
          }
        }

        const netBalance = currentUserOwedByMember - currentUserOwesMember

        if (Math.abs(netBalance) > 0.01) {
          memberBalances.push({
            user_id: member.user_id,
            user_name: member.user_name,
            mobile_number: member.mobile_number,
            amount: Math.abs(netBalance),
            relationship: netBalance > 0 ? "owes_you" : "you_owe",
          })
        }
      }

      setBalances(memberBalances)
      setSimplifiedSettlements([]) // Clear settlements when not simplifying
    } catch (error) {
      console.error("Error loading balances:", error)
      toast.error("Failed to load balances")
    } finally {
      setLoading(false)
    }
  }

  const handleSettleUp = (member: MemberBalance) => {
    setSelectedMember(member)
    setShowSettleDialog(true)
  }

  const handleConfirmSettle = async () => {
    if (!selectedMember) return

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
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

      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, paid_by_name")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load expenses")
        return
      }

      const currentTime = new Date().toISOString()

      const currentUserPaidExpenseIds = expenses
        .filter((e) => e.paid_by_name === currentUserProfile.full_name)
        .map((e) => e.id)

      if (currentUserPaidExpenseIds.length > 0) {
        const { error: error1 } = await supabase
          .from("split_expense_participants")
          .update({
            is_settled: true,
            settled_at: currentTime,
          })
          .eq("user_name", selectedMember.user_name)
          .eq("is_settled", false)
          .in("split_expense_id", currentUserPaidExpenseIds)

        if (error1) {
          console.error("Error settling case 1:", error1)
          toast.error("Failed to settle balance")
          return
        }
      }

      const memberPaidExpenseIds = expenses.filter((e) => e.paid_by_name === selectedMember.user_name).map((e) => e.id)

      if (memberPaidExpenseIds.length > 0) {
        const { error: error2 } = await supabase
          .from("split_expense_participants")
          .update({
            is_settled: true,
            settled_at: currentTime,
          })
          .eq("user_name", currentUserProfile.full_name)
          .eq("is_settled", false)
          .in("split_expense_id", memberPaidExpenseIds)

        if (error2) {
          console.error("Error settling case 2:", error2)
          toast.error("Failed to settle balance")
          return
        }
      }

      toast.success(`Settled up with ${selectedMember.user_name}`)
      setShowSettleDialog(false)
      setSelectedMember(null)
      loadBalances()
      onBalanceSettled?.()
    } catch (error) {
      console.error("Error settling balance:", error)
      toast.error("Failed to settle balance")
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

  useEffect(() => {
    loadBalances()
  }, [isOpen, groupId])

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-background border border-gray-800 max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader className="pb-2">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-money-green-500" />
              Balances in {groupName}
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center justify-between px-1 pb-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <button className="h-5 w-5 p-0 hover:opacity-80" onClick={() => setShowInfo((v) => !v)}>
                <Info className="h-3 w-3" />
              </button>
              {showInfo && (
                <span>
                  {simplify
                    ? "Shows optimal settlement transfers to clear all group debts with minimum transactions."
                    : "Shows individual balances between you and each member."}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs">Simplify</span>
              <input
                type="checkbox"
                checked={simplify}
                onChange={async (e) => {
                  const checked = e.target.checked
                  setSimplify(checked)
                  const { error } = await supabase
                    .from("split_groups")
                    .update({ simplify_balances: checked })
                    .eq("id", groupId)
                  if (error) {
                    toast.error("Failed to update setting")
                    setSimplify(!checked)
                  } else {
                    loadBalances(checked)
                  }
                }}
                className="h-4 w-7 accent-money-green-500"
              />
            </div>
          </div>

          <ScrollArea className="max-h-[65vh] pr-1">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2 p-2">
                    <div className="h-8 w-8 bg-muted animate-pulse rounded-full" />
                    <div className="flex-1">
                      <div className="h-3 w-20 bg-muted animate-pulse rounded mb-1" />
                      <div className="h-2 w-12 bg-muted animate-pulse rounded" />
                    </div>
                    <div className="h-6 w-16 bg-muted animate-pulse rounded" />
                  </div>
                ))}
              </div>
            ) : balances.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">All settled up!</p>
                <p className="text-xs">No outstanding balances in this group</p>
              </div>
            ) : (
              <div className="space-y-2">
                {simplify && simplifiedSettlements.length > 0 && (
                  <div className="mb-3 p-2 bg-money-green-50 dark:bg-money-green-950 rounded-lg border border-money-green-200 dark:border-money-green-800">
                    <p className="text-xs text-money-green-700 dark:text-money-green-300 font-medium mb-1">
                      Simplified Settlements ({simplifiedSettlements.length} transfers)
                    </p>
                    <p className="text-xs text-money-green-600 dark:text-money-green-400">
                      Optimal solution: Only {simplifiedSettlements.length} payment
                      {simplifiedSettlements.length !== 1 ? "s" : ""} needed to settle all group debts.
                    </p>
                  </div>
                )}

                {balances.map((member) => (
                  <div
                    key={member.user_id}
                    className="flex items-center justify-between p-2 rounded-xl bg-muted/20 border"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-money-green-100 text-money-green-600 text-xs">
                          {initials(member.user_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium flex items-center gap-2 text-sm">{member.user_name}</div>
                        {member.mobile_number && (
                          <div className="text-xs text-muted-foreground">{member.mobile_number}</div>
                        )}
                        <div className="text-xs">
                          {member.relationship === "owes_you" ? (
                            <span className="text-money-green-600">owes you {formatCurrency(member.amount)}</span>
                          ) : (
                            <span className="text-red-600">you owe {formatCurrency(member.amount)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="bg-orange-500 hover:bg-orange-600 text-white h-6 text-xs rounded-xl"
                      onClick={() => handleSettleUp(member)}
                    >
                      <HandCoins className="h-3 w-3 mr-1" />
                      Settle Up!
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end pt-2 border-t">
            <Button variant="outline" onClick={onClose} className="bg-transparent h-8 text-xs rounded-xl">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <SettleUpConfirmDialog
        isOpen={showSettleDialog}
        onClose={() => {
          setShowSettleDialog(false)
          setSelectedMember(null)
        }}
        member={selectedMember}
        onConfirm={handleConfirmSettle}
      />
    </>
  )
}
