"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { SettleUpConfirmDialog } from "./settle-up-confirm-dialog"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { X, Users } from "lucide-react"

interface Balance {
  userId: string
  name: string
  amount: number
  mobileNumber: string
}

interface BalanceDialogProps {
  isOpen: boolean
  onClose: () => void
  groupId: string
  groupName: string
  onBalanceUpdate: () => void
}

export function BalanceDialog({ isOpen, onClose, groupId, groupName, onBalanceUpdate }: BalanceDialogProps) {
  const [balances, setBalances] = useState<Balance[]>([])
  const [loading, setLoading] = useState(false)
  const [settleDialogOpen, setSettleDialogOpen] = useState(false)
  const [selectedBalance, setSelectedBalance] = useState<Balance | null>(null)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen) {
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

      // Calculate balances with each member
      const balancePromises = members.map(async (member) => {
        // Get all expenses in this group
        const { data: expenses, error: expensesError } = await supabase
          .from("split_expenses")
          .select("id, total_amount, paid_by")
          .eq("group_id", groupId)

        if (expensesError) {
          console.error("Error loading expenses:", expensesError)
          return null
        }

        let balance = 0

        for (const expense of expenses) {
          // Get participants for this expense
          const { data: participants, error: participantsError } = await supabase
            .from("split_expense_participants")
            .select("user_id, amount")
            .eq("split_expense_id", expense.id)
            .eq("is_settled", false)
            .in("user_id", [user.id, member.user_id])

          if (participantsError) {
            console.error("Error loading participants:", participantsError)
            continue
          }

          const currentUserParticipant = participants.find((p) => p.user_id === user.id)
          const memberParticipant = participants.find((p) => p.user_id === member.user_id)

          if (expense.paid_by === user.id && memberParticipant) {
            // Current user paid, member owes
            balance += memberParticipant.amount
          } else if (expense.paid_by === member.user_id && currentUserParticipant) {
            // Member paid, current user owes
            balance -= currentUserParticipant.amount
          }
        }

        return {
          userId: member.user_id,
          name: member.user_profiles.name,
          amount: balance,
          mobileNumber: "",
        }
      })

      const balanceResults = await Promise.all(balancePromises)
      const validBalances = balanceResults.filter((b) => b !== null && b.amount !== 0) as Balance[]

      setBalances(validBalances)
    } catch (error) {
      console.error("Error loading balances:", error)
      toast.error("Failed to load balances")
    } finally {
      setLoading(false)
    }
  }

  const handleSettleUp = (balance: Balance) => {
    setSelectedBalance(balance)
    setSettleDialogOpen(true)
  }

  const handleSettleComplete = () => {
    setSettleDialogOpen(false)
    setSelectedBalance(null)
    loadBalances()
    onBalanceUpdate()
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-green-600" />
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
                <p className="text-lg font-semibold mb-2">All settled up!</p>
                <p className="text-muted-foreground">No outstanding balances in this group</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <div className="space-y-3">
                  {balances.map((balance) => (
                    <div key={balance.userId} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-green-100 text-green-700">
                            {balance.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{balance.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {balance.amount > 0
                              ? `owes you ₹${balance.amount.toFixed(2)}`
                              : `you owe ₹${Math.abs(balance.amount).toFixed(2)}`}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSettleUp(balance)}
                        className="text-green-600 border-green-600 hover:bg-green-50"
                      >
                        Settle Up
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {selectedBalance && (
        <SettleUpConfirmDialog
          isOpen={settleDialogOpen}
          onClose={() => {
            setSettleDialogOpen(false)
            setSelectedBalance(null)
          }}
          onConfirm={handleSettleComplete}
          balance={selectedBalance}
          groupId={groupId}
        />
      )}
    </>
  )
}
