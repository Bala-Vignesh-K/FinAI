"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, HandCoins } from "lucide-react"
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

  const supabase = createClient()

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const loadBalances = async () => {
    if (!isOpen) return

    try {
      setLoading(true)

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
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

      // Get current group members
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

      // Get current member names
      const currentMemberNames = members.map((member) => member.user_name)

      // Get all expenses in this group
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

      // Calculate balance with each member
      const memberBalances: MemberBalance[] = []

      for (const member of members || []) {
        let currentUserOwedByMember = 0 // What member owes to current user
        let currentUserOwesMember = 0 // What current user owes to member

        if (expenseIds.length > 0) {
          // Case 1: Current user paid, member participated (member owes current user)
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

          // Case 2: Member paid, current user participated (current user owes member)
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

        // Net balance: positive means member owes current user, negative means current user owes member
        const netBalance = currentUserOwedByMember - currentUserOwesMember

        if (Math.abs(netBalance) > 0.01) {
          // Only show if there's a meaningful balance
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
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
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

      // Get all expenses in this group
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

      // Case 1: Current user paid, selected member participated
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

      // Case 2: Selected member paid, current user participated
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
      loadBalances() // Refresh balances
      onBalanceSettled?.() // Notify parent component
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
        <DialogContent className="max-w-lg mx-auto bg-background border border-gray-800 max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-money-green-500" />
              Balances in {groupName}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh] pr-1">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-3">
                    <div className="h-10 w-10 bg-muted animate-pulse rounded-full" />
                    <div className="flex-1">
                      <div className="h-4 w-24 bg-muted animate-pulse rounded mb-1" />
                      <div className="h-3 w-16 bg-muted animate-pulse rounded" />
                    </div>
                    <div className="h-8 w-20 bg-muted animate-pulse rounded" />
                  </div>
                ))}
              </div>
            ) : balances.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>All settled up!</p>
                <p className="text-sm">No outstanding balances in this group</p>
              </div>
            ) : (
              <div className="space-y-3">
                {balances.map((member) => (
                  <div
                    key={member.user_id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/20 border"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-money-green-100 text-money-green-600">
                          {initials(member.user_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium flex items-center gap-2">{member.user_name}</div>
                        {member.mobile_number && (
                          <div className="text-sm text-muted-foreground">{member.mobile_number}</div>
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
                      className="bg-orange-500 hover:bg-orange-600 text-white"
                      onClick={() => handleSettleUp(member)}
                    >
                      <HandCoins className="h-4 w-4 mr-1" />
                      Settle Up!
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end pt-3 border-t">
            <Button variant="outline" onClick={onClose} className="bg-transparent">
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
