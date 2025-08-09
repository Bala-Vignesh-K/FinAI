"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, CreditCard, Building2, Tag, TicketPercent, SplitSquareHorizontal } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface ExpenseDetail {
  id: string
  user_id: string
  category: string
  spend_category: string
  amount: number
  direction: string
  account_last4?: string | null
  card_last4?: string | null
  created_at: string
  date: string
  is_manual_entry?: boolean
}

export function TransactionDetailsDialog({
  expenseId,
  open,
  onOpenChange,
}: {
  expenseId: string | null
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [loading, setLoading] = useState(false)
  const [expense, setExpense] = useState<ExpenseDetail | null>(null)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    if (!open || !expenseId) return
    const fetchExpense = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from("expenses")
        .select(
          "id,user_id,category,spend_category,amount,direction,account_last4,card_last4,created_at,date,is_manual_entry",
        )
        .eq("id", expenseId)
        .single()
      if (!error) setExpense(data as ExpenseDetail)
      setLoading(false)
    }
    fetchExpense()
  }, [open, expenseId, supabase])

  const infoRow = (label: string, value: string | number | null, icon?: React.ReactNode) => (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-sm font-medium">{value ?? "—"}</div>
    </div>
  )

  const accountInfo = expense?.is_manual_entry
    ? "Manual Entry"
    : expense?.card_last4
      ? `Card •••• ${expense.card_last4}`
      : expense?.account_last4
        ? `Account •••• ${expense.account_last4}`
        : "—"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="cred-heading">Transaction Details</DialogTitle>
          <DialogDescription>Review the transaction and split it with your group.</DialogDescription>
        </DialogHeader>
        <Card className="cred-card">
          <CardContent className="p-4 space-y-3">
            {loading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-6 bg-muted rounded w-1/2"></div>
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-4 bg-muted rounded"></div>
                <div className="h-4 bg-muted rounded"></div>
              </div>
            ) : expense ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">Amount</div>
                    <div className="text-2xl font-bold amount-display text-red-500">
                      ₹{Number(expense.amount || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <Badge
                    className={`${
                      expense.direction?.toLowerCase() === "debit"
                        ? "bg-red-100 text-red-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {expense.direction?.toUpperCase() ?? "—"}
                  </Badge>
                </div>

                {infoRow("Description", expense.category || "—", <Tag className="h-4 w-4 text-muted-foreground" />)}
                {infoRow(
                  "Category",
                  expense.spend_category || "—",
                  <TicketPercent className="h-4 w-4 text-muted-foreground" />,
                )}
                {infoRow(
                  "Date",
                  new Date(expense.date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }),
                  <Calendar className="h-4 w-4 text-muted-foreground" />,
                )}
                {infoRow(
                  "Source",
                  accountInfo,
                  expense.card_last4 ? (
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                  ),
                )}

                <div className="pt-2">
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      // go to split create flow with expenseId
                      router.push(`/split/create?expenseId=${expense.id}`)
                    }}
                  >
                    <SplitSquareHorizontal className="h-4 w-4 mr-2" />
                    Split Expense
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">Unable to load transaction.</div>
            )}
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  )
}
