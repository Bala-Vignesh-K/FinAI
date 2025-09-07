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

  const supabase = createClient()

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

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

      // If simplify enabled, compute simplified debts relative to current user
      if (simplifyFlag) {
        // Aggregate net balances relative to current user only
        const owesYou: Record<string, number> = {}
        const youOwe: Record<string, number> = {}
        for (const m of members || []) {
          const rel = memberBalances.find((b) => b.user_id === m.user_id)
          if (!rel) continue
          if (rel.relationship === "owes_you") owesYou[m.user_id] = rel.amount
          else if (rel.relationship === "you_owe") youOwe[m.user_id] = rel.amount
        }

        // Greedy netting: match biggest creditor/debtor against each other
        const entries = Object.entries(owesYou).map(([userId, amt]) => ({ userId, amt, type: "credit" as const }))
        const entries2 = Object.entries(youOwe).map(([userId, amt]) => ({ userId, amt, type: "debt" as const }))

        // Build arrays with member meta for label lookup
        const idToMember = new Map((members || []).map((m) => [m.user_id, m]))

        const creditors = [...entries].sort((a, b) => b.amt - a.amt)
        const debtors = [...entries2].sort((a, b) => b.amt - a.amt)

        const simplified: MemberBalance[] = []
        let i = 0
        let j = 0
        while (i < creditors.length && j < debtors.length) {
          const c = creditors[i]
          const d = debtors[j]
          const pay = Math.min(c.amt, d.amt)
          if (pay > 0.01) {
            // If debtor owes you, keep as owes_you; if you owe, keep as you_owe
            // For current user perspective, if someone "owes_you" after simplification, keep that
            // Greedy reduces both sides
            c.amt -= pay
            d.amt -= pay
            // Record one side depending on which remains; from current user pov:
            // If the debtor was someone you owed earlier (you_owe), after netting, it may reduce/vanish.
          }
          if (c.amt <= 0.01) i++
          if (d.amt <= 0.01) j++
        }

        // After netting, remaining creditors still owe you; remaining debtors you still owe
        const finalBalances: MemberBalance[] = []
        for (let k = i; k < creditors.length; k++) {
          const c = creditors[k]
          if (c.amt > 0.01) {
            const m = idToMember.get(c.userId)
            if (m)
              finalBalances.push({
                user_id: m.user_id,
                user_name: m.user_name,
                mobile_number: m.mobile_number,
                amount: c.amt,
                relationship: "owes_you",
              })
          }
        }
        for (let k = j; k < debtors.length; k++) {
          const d = debtors[k]
          if (d.amt > 0.01) {
            const m = idToMember.get(d.userId)
            if (m)
              finalBalances.push({
                user_id: m.user_id,
                user_name: m.user_name,
                mobile_number: m.mobile_number,
                amount: d.amt,
                relationship: "you_owe",
              })
          }
        }

        setBalances(finalBalances)
      } else {
        setBalances(memberBalances)
      }
    } catch (error) {
      console.error("Error loading balances:", error)
      toast.error("Failed to load balances")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBalances()
  }, [isOpen, groupId])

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
              {showInfo && <span>Greedily nets what others owe you vs what you owe.</span>}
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
