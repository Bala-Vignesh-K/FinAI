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
      // Load members
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)

      if (membersError || !members) {
        console.error("Error loading members for simplification:", membersError)
        return []
      }

      // Handy lookups
      const memberById = new Map(members.map((m) => [m.user_id, m]))

      // Load expenses (id + payer)
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, paid_by, paid_by_name")
        .eq("group_id", groupId)

      if (expensesError || !expenses || expenses.length === 0) return []

      const expenseMap = new Map(expenses.map((e) => [e.id, e]))
      const expenseIds = expenses.map((e) => e.id)

      if (expenseIds.length === 0) return []

      // Chunk into batches of 100 to avoid Supabase URL length limits
      const chunkArray = <T,>(arr: T[], size: number): T[][] =>
        arr.length ? [arr.slice(0, size), ...chunkArray(arr.slice(size), size)] : []
      const chunks = chunkArray(expenseIds, 100)

      // Load all UNSETTLED participant rows for these expenses (chunked queries)
      const partsResults = await Promise.all(
        chunks.map((chunk) =>
          supabase
            .from("split_expense_participants")
            .select("split_expense_id, user_id, amount_owed, is_settled")
            .eq("is_settled", false)
            .in("split_expense_id", chunk),
        ),
      )

      const parts = partsResults.flatMap((r) => r.data || [])
      const hasError = partsResults.some((r) => r.error)

      if (hasError || parts.length === 0) {
        console.error("Error loading participants for simplification")
        return []
      }

      // Compute net balances from unsettled flows only
      const net: Record<string, number> = {}
      for (const m of members) net[m.user_id] = 0

      for (const p of parts) {
        const exp = expenseMap.get(p.split_expense_id)
        if (!exp) continue
        const payerId = exp.paid_by
        const participantId = p.user_id
        const amt = Number(p.amount_owed) || 0

        // Ignore self share: no transfer is needed payer->payer
        if (participantId === payerId) continue

        net[participantId] = (net[participantId] ?? 0) - amt
        net[payerId] = (net[payerId] ?? 0) + amt
      }

      // Build creditors / debtors and run greedy matcher
      const EPS = 0.01

      const creditors = Object.entries(net)
        .filter(([, v]) => v > EPS)
        .map(([id, v]) => ({
          user_id: id,
          user_name: memberById.get(id)?.user_name ?? "",
          mobile_number: memberById.get(id)?.mobile_number ?? "",
          amount: v,
        }))
        .sort((a, b) => b.amount - a.amount)

      const debtors = Object.entries(net)
        .filter(([, v]) => v < -EPS)
        .map(([id, v]) => ({
          user_id: id,
          user_name: memberById.get(id)?.user_name ?? "",
          mobile_number: memberById.get(id)?.mobile_number ?? "",
          amount: Math.abs(v),
        }))
        .sort((a, b) => b.amount - a.amount)

      const settlements: SettlementTransfer[] = []
      let i = 0,
        j = 0

      while (i < creditors.length && j < debtors.length) {
        const c = creditors[i]
        const d = debtors[j]
        const pay = Math.min(c.amount, d.amount)

        if (pay > EPS) {
          settlements.push({
            from_user_id: d.user_id,
            from_user_name: d.user_name,
            to_user_id: c.user_id,
            to_user_name: c.user_name,
            amount: Math.round(pay), // or keep decimals if you prefer
          })
          c.amount -= pay
          d.amount -= pay
        }
        if (c.amount <= EPS) i++
        if (d.amount <= EPS) j++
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

        // Convert settlements to current-user-facing balances (aggregate per member)
        const currentUserBalancesMap = new Map<string, MemberBalance>()

        for (const s of settlements) {
          if (s.from_user_id === user.id) {
            const key = s.to_user_id
            const prev = currentUserBalancesMap.get(key)
            const nextAmt = (prev?.amount ?? 0) + s.amount
            currentUserBalancesMap.set(key, {
              user_id: s.to_user_id,
              user_name: s.to_user_name,
              mobile_number: "", // fill below
              amount: nextAmt,
              relationship: "you_owe",
            })
          } else if (s.to_user_id === user.id) {
            const key = s.from_user_id
            const prev = currentUserBalancesMap.get(key)
            const nextAmt = (prev?.amount ?? 0) + s.amount
            currentUserBalancesMap.set(key, {
              user_id: s.from_user_id,
              user_name: s.from_user_name,
              mobile_number: "", // fill below
              amount: nextAmt,
              relationship: "owes_you",
            })
          }
        }

        // Fill mobiles once
        const { data: membersForMob } = await supabase
          .from("split_group_members")
          .select("user_id, mobile_number")
          .eq("group_id", groupId)

        const mobMap = new Map(membersForMob?.map((m) => [m.user_id, m.mobile_number]) || [])
        for (const v of currentUserBalancesMap.values()) {
          v.mobile_number = mobMap.get(v.user_id) || ""
        }

        setBalances(Array.from(currentUserBalancesMap.values()))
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
