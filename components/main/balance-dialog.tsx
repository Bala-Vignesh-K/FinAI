"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TrendingUp, TrendingDown, Users, Loader2 } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"

interface GroupBalance {
  user_id: string
  user_name: string
  total_owed: number
  total_owes: number
  net_balance: number
}

interface BalanceDialogProps {
  isOpen: boolean
  onClose: () => void
  groupId: string
  groupName: string
}

export function BalanceDialog({ isOpen, onClose, groupId, groupName }: BalanceDialogProps) {
  const [balances, setBalances] = useState<GroupBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [totalGroupExpenses, setTotalGroupExpenses] = useState(0)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && groupId) {
      fetchGroupBalances()
    }
  }, [isOpen, groupId])

  const fetchGroupBalances = async () => {
    setLoading(true)
    try {
      // Get all group members
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, user_name")
        .eq("group_id", groupId)

      if (membersError) throw membersError

      // Get all expenses for this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("total_amount")
        .eq("group_id", groupId)

      if (expensesError) throw expensesError

      const totalExpenses = expenses?.reduce((sum, exp) => sum + exp.total_amount, 0) || 0
      setTotalGroupExpenses(totalExpenses)

      // Get participant data for balance calculation
      const { data: participants, error: participantsError } = await supabase
        .from("split_expense_participants")
        .select(`
          user_id,
          user_name,
          amount_owed,
          is_settled,
          split_expenses!inner(group_id)
        `)
        .eq("split_expenses.group_id", groupId)

      if (participantsError) throw participantsError

      // Calculate balances for each member
      const balanceMap = new Map<string, GroupBalance>()

      // Initialize all members
      members?.forEach(member => {
        balanceMap.set(member.user_id, {
          user_id: member.user_id,
          user_name: member.user_name,
          total_owed: 0,
          total_owes: 0,
          net_balance: 0
        })
      })

      // Calculate amounts owed by each participant
      participants?.forEach(participant => {
        if (!participant.is_settled) {
          const balance = balanceMap.get(participant.user_id)
          if (balance) {
            balance.total_owes += participant.amount_owed
          }
        }
      })

      // Get amounts paid by each member
      const { data: paidExpenses, error: paidError } = await supabase
        .from("split_expenses")
        .select("paid_by, total_amount")
        .eq("group_id", groupId)

      if (paidError) throw paidError

      paidExpenses?.forEach(expense => {
        const balance = balanceMap.get(expense.paid_by)
        if (balance) {
          balance.total_owed += expense.total_amount
        }
      })

      // Calculate net balances
      balanceMap.forEach(balance => {
        balance.net_balance = balance.total_owed - balance.total_owes
      })

      // Convert to array and sort by net balance (highest to lowest)
      const balanceArray = Array.from(balanceMap.values()).sort((a, b) => b.net_balance - a.net_balance)
      setBalances(balanceArray)

    } catch (error) {
      console.error("Error fetching group balances:", error)
    } finally {
      setLoading(false)
    }
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Group Balances
            <Badge variant="outline">{groupName}</Badge>
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Group Summary */}
            <div className="bg-muted/20 p-4 rounded-lg text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Group Expenses</p>
              <p className="text-xl font-bold">₹{totalGroupExpenses.toLocaleString("en-IN")}</p>
            </div>

            {/* Individual Balances */}
            <div>
              <h4 className="font-medium mb-3">Member Balances</h4>
              <ScrollArea className="max-h-80">
                <div className="space-y-3">
                  {balances.map((balance) => (
                    <div key={balance.user_id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-purple-500/20 text-purple-600">
                            {getInitials(balance.user_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{balance.user_name}</p>
                          <p className="text-xs text-muted-foreground">
                            Paid: ₹{balance.total_owed.toFixed(2)} • Owes: ₹{balance.total_owes.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1">
                          {balance.net_balance > 0 ? (
                            <TrendingUp className="h-4 w-4 text-green-500" />
                          ) : balance.net_balance < 0 ? (
                            <TrendingDown className="h-4 w-4 text-red-500" />
                          ) : null}
                          <span className={`font-bold ${
                            balance.net_balance > 0 ? "text-green-500" : 
                            balance.net_balance < 0 ? "text-red-500" : 
                            "text-muted-foreground"
                          }`}>
                            {balance.net_balance > 0 ? "+" : ""}₹{Math.abs(balance.net_balance).toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {balance.net_balance > 0 ? "is owed" : balance.net_balance < 0 ? "owes" : "settled"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <div className="bg-muted/20 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">
                <strong>Green</strong> means they are owed money, <strong>Red</strong> means they owe money.
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
