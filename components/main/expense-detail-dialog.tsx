"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { Calendar, User, Users, DollarSign } from "lucide-react"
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
  onEdit?: (expense: GroupExpense) => void
  onDelete?: (expenseId: string) => void
}

export function ExpenseDetailDialog({ isOpen, onClose, expense, groupId, onEdit, onDelete }: ExpenseDetailDialogProps) {
  const [participants, setParticipants] = useState<ExpenseParticipant[]>([])
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const loadExpenseDetails = async () => {
    if (!expense) return

    try {
      setLoading(true)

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
      <DialogContent className="max-w-sm mx-auto max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-base">Expense Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Expense Info */}
          <Card className="rounded-xl">
            <CardContent className="p-3 space-y-2">
              <div className="flex items-center gap-2">
                <DollarSign className="h-3 w-3 text-money-green-500" />
                <span className="font-medium text-sm">{expense.description}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>{formatDate(expense.expense_date)}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <User className="h-3 w-3" />
                <span>Paid by {expense.paid_by_name}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="h-3 w-3" />
                <span>{expense.participants_count} participants</span>
              </div>

              <Separator />

              <div className="flex justify-between items-center">
                <span className="font-medium text-sm">Total Amount:</span>
                <span className="text-base font-bold text-money-green-500">{formatCurrency(expense.total_amount)}</span>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  className="flex-1 h-8 rounded-md bg-money-green-500 hover:bg-money-green-600 text-white text-xs"
                  onClick={() => {
                    onClose()
                    onEdit && onEdit(expense)
                  }}
                >
                  Edit
                </button>
                <button
                  className="flex-1 h-8 rounded-md border border-red-500 text-red-600 hover:bg-red-50 text-xs"
                  onClick={() => onDelete && onDelete(expense.id)}
                >
                  Delete
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Participants */}
          <Card className="rounded-xl">
            <CardContent className="p-3">
              <h3 className="font-medium mb-2 flex items-center gap-2 text-sm">
                <Users className="h-3 w-3" />
                Share Breakdown
              </h3>

              {loading ? (
                <div className="space-y-1">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : (
                <div className="space-y-1">
                  {participants.map((participant) => (
                    <div
                      key={participant.user_id}
                      className="flex items-center justify-between p-2 rounded-xl bg-muted/50"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium text-purple-500">
                            {participant.user_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-xs font-medium">{participant.user_name}</span>
                        {participant.is_settled && (
                          <Badge variant="secondary" className="text-xs h-4 rounded-lg">
                            Settled
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs font-medium">{formatCurrency(participant.amount_owed)}</span>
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
