"use client"

import type React from "react"

import { useEffect, useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { ArrowDownCircle, PlusCircle, Loader2, CreditCard, Building2 } from "lucide-react"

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
  onSelected: (tx: SelectedTransaction | null) => void
}

export function SelectExpenseDialog({ isOpen, onClose, onSelected }: SelectExpenseDialogProps) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [expenses, setExpenses] = useState<ExpenseRow[]>([])
  const [hasMore, setHasMore] = useState(true)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) {
      setExpenses([])
      setHasMore(true)
      return
    }
    loadInitialExpenses()
  }, [isOpen])

  const loadInitialExpenses = async () => {
    try {
      setLoading(true)
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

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
      setHasMore((data || []).length === 50)
    } catch (e) {
      console.error(e)
      toast.error("Failed to load expenses")
    } finally {
      setLoading(false)
    }
  }

  const loadMoreExpenses = async () => {
    if (loadingMore || !hasMore || expenses.length >= 300) return

    try {
      setLoadingMore(true)
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("expenses")
        .select("id, category, spend_category, amount, direction, account_last4, card_last4, date, is_manual_entry")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .range(expenses.length, expenses.length + 49)

      if (error) {
        console.error(error)
        return
      }

      const newExpenses = data || []
      setExpenses((prev) => [...prev, ...newExpenses])
      setHasMore(newExpenses.length === 50 && expenses.length + newExpenses.length < 300)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingMore(false)
    }
  }

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget
    const scrollPosition = target.scrollTop + target.clientHeight
    const scrollHeight = target.scrollHeight

    // Load more when within 100px of bottom
    if (scrollHeight - scrollPosition < 100 && hasMore && !loadingMore && expenses.length < 300) {
      loadMoreExpenses()
    }
  }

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

  const handleAddNewExpense = () => {
    onSelected(null)
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent className="max-w-md mx-auto bg-background max-h-[90vh] overflow-hidden p-0 flex flex-col">
        <DialogHeader className="px-4 pt-4 pb-2 flex-shrink-0">
          <DialogTitle className="text-base">Choose an Expense to Split</DialogTitle>
        </DialogHeader>

        <div className="px-4 pb-3 flex-shrink-0">
          <Button className="w-full bg-money-green-500 hover:bg-money-green-600" onClick={handleAddNewExpense}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add new expense
          </Button>
        </div>

        <div ref={scrollContainerRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-2 pb-4">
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
                          {e.card_last4 ? <CreditCard className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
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
              {loadingMore && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-money-green-500" />
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
