"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { Calendar, Users, DollarSign } from "lucide-react"

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by: string
  paid_by_name: string
  expense_date: string
  original_expense_id: string | null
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
}

export function ExpenseDetailDialog({ isOpen, onClose, expense }: ExpenseDetailDialogProps) {
  const [participants, setParticipants] = useState<ExpenseParticipant[]>([])
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && expense?.original_expense_id) {
      loadParticipants()
    }
  }, [isOpen, expense])

  const loadParticipants = async () => {
    if (!expense?.original_expense_id) return

    setLoading(true)
    try {
      const { data: participantData, error } = await supabase
        .from("split_expense_participants")
        .select("user_id, user_name, amount_owed, is_settled")
        .eq("split_expense_id", expense.original_expense_id)
        .order("user_name")

      if (error) {
        console.error("Error loading participants:", error)
        return
      }

      setParticipants(participantData || [])
    } catch (error) {
      console.error("Error loading participants:", error)
    } finally {
      setLoading(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  if (!expense) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-background">
        <DialogHeader>
          <DialogTitle>Expense Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Expense Info */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-money-green-600">{expense.description}</h3>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(expense.expense_date)}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>Paid by {expense.paid_by_name}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{participants.length} participants</span>
            </div>

            <div className="text-right">
              <span className="text-sm text-muted-foreground">Total Amount:</span>
              <div className="text-2xl font-bold text-money-green-600">₹{expense.total_amount.toFixed(2)}</div>
            </div>
          </div>

          {/* Share Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-money-green-600" />
              <h4 className="font-medium">Share Breakdown</h4>
            </div>

            {loading ? (
              <div className="text-center py-4 text-muted-foreground">Loading participants...</div>
            ) : (
              <div className="space-y-2">
                {participants.map((participant) => (
                  <div
                    key={participant.user_id}
                    className="flex items-center justify-between p-3 bg-muted/20 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-money-green-100 text-money-green-600 text-xs">
                          {getInitials(participant.user_name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium text-sm">{participant.user_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">₹{participant.amount_owed.toFixed(2)}</span>
                      <Badge variant={participant.is_settled ? "default" : "secondary"} className="text-xs">
                        {participant.is_settled ? "Settled" : "Unsettled"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
