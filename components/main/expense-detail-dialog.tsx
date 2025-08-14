"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { Calendar, User, Users, DollarSign, X } from "lucide-react"
import { toast } from "sonner"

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
  settled_participants?: string[]
}

interface ExpenseParticipant {
  user_id: string
  user_name: string
  amount_owed: number
  is_settled: boolean
}

interface ExpenseDetailDialogProps {
  isOpen: boolean
  onClose: () => void
  expense: GroupExpense | null
  groupId: string
}

export function ExpenseDetailDialog({ isOpen, onClose, expense, groupId }: ExpenseDetailDialogProps) {
  const [participants, setParticipants] = useState<ExpenseParticipant[]>([])
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const loadExpenseDetails = async () => {
    if (!expense) return

    try {
      setLoading(true)

      // Get expense participants
      const { data: participantData, error: participantError } = await supabase
        .from("split_expense_participants")
        .select("user_id, user_name, amount_owed, is_settled")
        .eq("split_expense_id", expense.id)
        .order("user_name")

      if (participantError) {
        console.error("Error loading participants:", participantError)
        toast.error("Failed to load expense details")
        return
      }

      setParticipants(participantData || [])
    } catch (error) {
      console.error("Error loading expense details:", error)
      toast.error("Failed to load expense details")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen && expense) {
      loadExpenseDetails()
    }
  }, [isOpen, expense])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN")}`
  }

  if (!expense) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Expense Details</span>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Expense Info */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-money-green-500" />
                <span className="font-medium">{expense.description}</span>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{formatDate(expense.expense_date)}</span>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                <span>Paid by {expense.paid_by_name}</span>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4" />
                <span>{expense.participants_count} participants</span>
              </div>

              <Separator />

              <div className="flex justify-between items-center">
                <span className="font-medium">Total Amount:</span>
                <span className="text-lg font-bold text-money-green-500">{formatCurrency(expense.total_amount)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Participants */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-medium mb-3 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Share Breakdown
              </h3>

              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {participants.map((participant) => (
                    <div
                      key={participant.user_id}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium text-purple-500">
                            {participant.user_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm font-medium">{participant.user_name}</span>
                        {participant.is_settled && (
                          <Badge variant="secondary" className="text-xs">
                            Settled
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm font-medium">{formatCurrency(participant.amount_owed)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  )
}
