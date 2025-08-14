"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SettleUpConfirmDialog } from "./settle-up-confirm-dialog"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { X, Users } from "lucide-react"

interface BalanceItem {
  userId: string
  name: string
  mobile: string
  amount: number
  isOwed: boolean
}

interface BalanceDialogProps {
  isOpen: boolean
  onClose: () => void
  groupId: string
  groupName: string
  onBalanceUpdate: () => void
}

export function BalanceDialog({ isOpen, onClose, groupId, groupName, onBalanceUpdate }: BalanceDialogProps) {
  const [balances, setBalances] = useState<BalanceItem[]>([])
  const [loading, setLoading] = useState(false)
  const [settleDialogOpen, setSettleDialogOpen] = useState(false)
  const [selectedBalance, setSelectedBalance] = useState<BalanceItem | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && groupId) {
      loadBalances()
    }
  }, [isOpen, groupId])

  const loadBalances = async () => {
    setLoading(true)
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      setCurrentUserId(user.id)

      // Get current group members (excluding current user)
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select(`
          user_id,
          user_profiles!inner(name, mobile_number)
        `)
        .eq("group_id", groupId)
        .neq("user_id", user.id)

      if (membersError) {
        console.error("Error loading members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      // Get all expenses in this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load expenses")
        return
      }

      const expenseIds = expenses.map((e) => e.id)

      if (expenseIds.length === 0) {
        setBalances([])
        setLoading(false)
        return
      }

      // Calculate balances with current members only
      const balancePromises = members.map(async (member) => {
        // Amount current user owes to this member
        const { data: owedToMember } = await supabase
          .from("split_expense_participants")
          .select("amount")
          .in("split_expense_id", expenseIds)
          .eq("user_id", user.id)
          .eq("is_settled", false)

        // Amount this member owes to current user
        const { data: owedByMember } = await supabase
          .from("split_expense_participants")
          .select("amount")
          .in("split_expense_id", expenseIds)
          .eq("user_id", member.user_id)
          .eq("is_settled", false)

        const totalOwedToMember = owedToMember?.reduce((sum, p) => sum + p.amount, 0) || 0
        const totalOwedByMember = owedByMember?.reduce((sum, p) => sum + p.amount, 0) || 0

        const netAmount = totalOwedToMember - totalOwedByMember

        if (Math.abs(netAmount) > 0.01) {
          return {
            userId: member.user_id,
            name: member.user_profiles.name,
            mobile: member.user_profiles.mobile_number || "",
            amount: Math.abs(netAmount),
            isOwed: netAmount < 0, // If negative, current user is owed money
          }
        }
        return null
      })

      const resolvedBalances = await Promise.all(balancePromises)
      const filteredBalances = resolvedBalances.filter((balance): balance is BalanceItem => balance !== null)

      setBalances(filteredBalances)
    } catch (error) {
      console.error("Error loading balances:", error)
      toast.error("Failed to load balances")
    } finally {
      setLoading(false)
    }
  }

  const handleSettleUp = (balance: BalanceItem) => {
    setSelectedBalance(balance)
    setSettleDialogOpen(true)
  }

  const handleSettleConfirm = async () => {
    if (!selectedBalance || !currentUserId) return

    try {
      // Get all expenses in this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) throw expensesError

      const expenseIds = expenses.map((e) => e.id)

      if (expenseIds.length === 0) return

      // Mark all unsettled participants between current user and selected user as settled
      const { error: settleError } = await supabase
        .from("split_expense_participants")
        .update({ is_settled: true })
        .in("split_expense_id", expenseIds)
        .in("user_id", [currentUserId, selectedBalance.userId])
        .eq("is_settled", false)

      if (settleError) throw settleError

      toast.success(`Settled up with ${selectedBalance.name}!`)
      setSettleDialogOpen(false)
      setSelectedBalance(null)
      onBalanceUpdate()
      loadBalances()
    } catch (error) {
      console.error("Error settling up:", error)
      toast.error("Failed to settle up")
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-green-500" />
                Balances in {groupName}
              </DialogTitle>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>

          <div className="py-4">
            {loading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading balances...</p>
              </div>
            ) : balances.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium">All settled up!</p>
                <p className="text-sm text-muted-foreground">No outstanding balances in this group</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <div className="space-y-3">
                  {balances.map((balance) => (
                    <div
                      key={balance.userId}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                    >
                      <div>
                        <p className="font-medium">{balance.name}</p>
                        <p className="text-sm text-muted-foreground">{balance.mobile}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold amount-display ${balance.isOwed ? "text-green-500" : "text-red-500"}`}>
                          {balance.isOwed ? "+" : "-"}₹{balance.amount.toLocaleString("en-IN")}
                        </p>
                        <p className="text-xs text-muted-foreground">{balance.isOwed ? "owes you" : "you owe"}</p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 bg-transparent"
                          onClick={() => handleSettleUp(balance)}
                        >
                          Settle Up
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <SettleUpConfirmDialog
        isOpen={settleDialogOpen}
        onClose={() => {
          setSettleDialogOpen(false)
          setSelectedBalance(null)
        }}
        onConfirm={handleSettleConfirm}
        balance={selectedBalance}
      />
    </>
  )
}
