"use client"

import { useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRight } from "lucide-react"

type User = { user_id: string; full_name: string | null }
type Split = {
  id: string
  amount: number
  paid_by: string
  shares: { user_id: string; amount: number }[]
}

function settleDebts(balances: Record<string, number>) {
  // positive means should receive, negative means owes
  const debtors = Object.entries(balances)
    .filter(([, b]) => b < -0.01)
    .map(([u, b]) => ({ user: u, amount: -b }))
  const creditors = Object.entries(balances)
    .filter(([, b]) => b > 0.01)
    .map(([u, b]) => ({ user: u, amount: b }))

  const transfers: { from: string; to: string; amount: number }[] = []

  let i = 0,
    j = 0
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount)
    transfers.push({ from: debtors[i].user, to: creditors[j].user, amount: Math.round(pay * 100) / 100 })
    debtors[i].amount -= pay
    creditors[j].amount -= pay
    if (debtors[i].amount < 0.01) i++
    if (creditors[j].amount < 0.01) j++
  }
  return transfers
}

export function SettleSummaryDialog({
  open,
  onOpenChange,
  users,
  splits,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  users: User[]
  splits: Split[]
}) {
  const name = (id: string) => users.find((u) => u.user_id === id)?.full_name || "User"

  const balances = useMemo(() => {
    const b: Record<string, number> = {}
    users.forEach((u) => (b[u.user_id] = 0))
    splits.forEach((s) => {
      // Add payment credit to payer
      b[s.paid_by] = (b[s.paid_by] || 0) + s.amount
      // Subtract share from each user
      s.shares.forEach((sh) => {
        b[sh.user_id] = (b[sh.user_id] || 0) - sh.amount
      })
    })
    return b
  }, [users, splits])

  const transfers = useMemo(() => settleDebts(balances), [balances])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="cred-heading">Who owes whom?</DialogTitle>
          <DialogDescription>Computed from all splits in this group.</DialogDescription>
        </DialogHeader>

        <Card className="cred-card">
          <CardContent className="p-4 space-y-3">
            {transfers.length === 0 ? (
              <div className="text-sm text-muted-foreground">All settled up. No one owes anything.</div>
            ) : (
              transfers.map((t, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{name(t.from)}</Badge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    <Badge className="bg-green-600 text-white hover:bg-green-700">{name(t.to)}</Badge>
                  </div>
                  <div className="font-semibold text-red-500 amount-display">₹{t.amount.toLocaleString("en-IN")}</div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  )
}
