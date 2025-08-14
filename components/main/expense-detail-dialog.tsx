"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Calendar, User, Users, IndianRupee, Receipt } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface ExpenseDetailDialogProps {
  isOpen: boolean
  onClose: () => void
  expense: {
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
  } | null
  groupId: string
}

interface ExpenseParticipant {
  user_id: string
  user_name: string
  amount_owed: number
  is_settled: boolean
}

export function ExpenseDetailDialog({ isOpen, onClose, expense, groupId }: ExpenseDetailDialogProps) {
  const [participants, setParticipants] = useState<ExpenseParticipant[]>([])
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    if (isOpen && expense) {
      loadExpenseDetails()
    }
  }, [isOpen, expense])

  const loadExpenseDetails = async () => {
    if (!expense) return

    try {
      setLoading(true)

      // Get expense participants with their shares
      const { data: participantsData, error } = await supabase
        .from("split_expense_participants")
        .select("user_id, user_name, amount_owed, is_settled")
        .eq("split_expense_id", expense.id)
        .order("user_name")

      if (error) {
        console.error("Error loading expense participants:", error)
        return
      }

      setParticipants(participantsData || [])
    } catch (error) {
      console.error("Error loading expense details:", error)
    } finally {
      setLoading(false)
    }
  }

  if (!expense) return null

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <Receipt className="h-5 w-5 text-purple-500" />
            Expense Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Description */}
          <div className="text-center py-2">
            <h3 className="text-xl font-bold text-foreground mb-2">{expense.description}</h3>
            <p className="text-3xl font-bold text-purple-500">₹{expense.total_amount.toLocaleString("en-IN")}</p>
          </div>

          <Separator />

          {/* Basic Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Date</p>
                <p className="font-medium">{formatDate(expense.expense_date)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Paid by</p>
                <p className="font-medium">{expense.paid_by_name}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Split between</p>
                <p className="font-medium">{expense.participants_count} people</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Participants and their shares */}
          <div>
            <h4 className="font-medium mb-3 flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
              Share breakdown
            </h4>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-muted animate-pulse rounded-full" />
                    <div className="flex-1">
                      <div className="h-4 bg-muted animate-pulse rounded mb-1" />
                      <div className="h-3 bg-muted animate-pulse rounded w-20" />
                    </div>
                    <div className="h-4 bg-muted animate-pulse rounded w-16" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {participants.map((participant) => (
                  <div key={participant.user_id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs bg-purple-100 text-purple-700">
                          {getInitials(participant.user_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{participant.user_name}</p>
                        {participant.is_settled && (
                          <Badge variant="secondary" className="text-xs">
                            Settled
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-medium ${participant.is_settled ? "text-green-500" : "text-foreground"}`}>
                        ₹{participant.amount_owed.toLocaleString("en-IN")}
                      </p>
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
