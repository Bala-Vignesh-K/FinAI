"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { ArrowDownCircle, PlusCircle, Loader2, CreditCard, Building2 } from "lucide-react"
import { AddTransactionDialog } from "@/components/main/add-transaction-dialog"

interface ExpenseRow {
  id: string
  category: string
  spend_category: string
  amount: number
  direction: string
  account_last4?: string | null
  card_last4?: string | null
  date: string
  is_manual_entry?: boolean
}

export interface SelectedTransaction {
  id: string
  description: string
  amount: number
  date: string
}

interface SelectExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  onSelected: (tx: SelectedTransaction) => void
}

export function SelectExpenseDialog({ isOpen, onClose, onSelected }: SelectExpenseDialogProps) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [expenses, setExpenses] = useState<ExpenseRow[]>([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const load = async () => {
      try {
        setLoading(true)
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return
        setUserId(user.id)
        const { data, error } = await supabase
          .from("expenses")
          .select("id, category, spend_category, amount, direction, account_last4, card_last4, date, is_manual_entry")
          .eq("user_id", user.id)
          .order("date", { ascending: false })
          .limit(50)

        if (error) {
          console.error(error)
          toast.error("Failed to load expenses")
          return
        }
        setExpenses(data || [])
      } catch (e) {
        console.error(e)
        toast.error("Failed to load expenses")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isOpen, supabase])

  const filtered = expenses.filter((e) => (e.direction || "").toLowerCase() === "debit")

  const getAccountInfo = (e: ExpenseRow) => {
    if (e.is_manual_entry) return "Manual Entry"
    if (e.account_last4) return `Account •••• ${e.account_last4}`
    if (e.card_last4) return `Card •••• ${e.card_last4}`
    return "Account Unknown"
  }

  const selectExpense = (e: ExpenseRow) => {
    onSelected({
      id: e.id,
      description: e.category,
      amount: Math.abs(e.amount),
      date: e.date,
    })
  }

  const handleAddTransaction = async (newTx: any) => {
    try {
      const { data, error } = await supabase.from("expenses").insert([newTx]).select().single()
      if (error) throw error
      const inserted = data as ExpenseRow
      setExpenses((prev) => [inserted, ...prev])
      toast.success("Transaction added")
      // Immediately proceed to split with this new expense
      onSelected({
        id: inserted.id,
        description: inserted.category,
        amount: Math.abs(inserted.amount),
        date: inserted.date,
      })
    } catch (err: any) {
      console.error(err)
      toast.error("Failed to add transaction", { description: err?.message })
    }
  }

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
      >
        <DialogContent className="max-w-md mx-auto bg-background max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-base">Choose an Expense to Split</DialogTitle>
          </DialogHeader>

          {/* MVP: show latest 50 expenses; search removed for now */}

          <div className="px-4 pb-3">
            <Button className="w-full bg-money-green-500 hover:bg-money-green-600" onClick={() => setIsAddDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add new expense
            </Button>
          </div>

          <ScrollArea className="px-2 pb-4">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-money-green-500" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center text-muted-foreground py-10">No expenses found.</div>
            ) : (
              <div className="space-y-2">
                {filtered.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => selectExpense(e)}
                    className="w-full text-left rounded-lg border border-transparent hover:border-money-green-300 dark:hover:border-money-green-700 bg-muted/30 hover:bg-money-green-100 dark:hover:bg-money-green-950 transition-colors p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-background rounded-lg shadow-sm">
                          <ArrowDownCircle className="h-4 w-4 text-red-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{e.category}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            {e.card_last4 ? (
                              <CreditCard className="h-3 w-3" />
                            ) : (
                              <Building2 className="h-3 w-3" />
                            )}
                            {getAccountInfo(e)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm text-red-500">₹{Math.abs(e.amount).toLocaleString("en-IN")}</p>
                        <p className="text-xs text-muted-foreground">{new Date(e.date).toLocaleDateString("en-GB")}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSave={handleAddTransaction}
        userId={userId}
      />
    </>
  )
}


