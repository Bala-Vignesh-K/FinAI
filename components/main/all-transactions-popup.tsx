"use client"

import { useState, useMemo } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { PlusCircle, X } from "lucide-react"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import type { Expense } from "@/app/(main)/insights/page"

// Category colors from insights page
const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#f97316",
  Groceries: "#fb923c",
  Shopping: "#3b82f6",
  Transport: "#22c55e",
  Entertainment: "#a855f7",
  Utilities: "#6366f1",
  "Health & Medical": "#ec4899",
  Education: "#10b981",
  "Kids & Baby": "#f472b6",
  Subscriptions: "#8b5cf6",
  "Bills & Dues": "#ef4444",
  Investments: "#0ea5e9",
  "Gifts & Donations": "#d946ef",
  Income: "#14b8a6",
  Transfer: "#f59e0b",
  Pets: "#84cc16",
  Supplies: "#06b6d4",
  Others: "#78716c",
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  expenses: Expense[]
  month: string
  userId: string | null
  onAddTransaction: (newTransaction: Partial<Expense>) => Promise<void>
  onEditTransaction: (
    updatedTransaction: Pick<Expense, "id" | "spend_category" | "category" | "account_last4" | "card_last4">,
  ) => Promise<void>
  onDeleteTransaction: (transactionId: string) => Promise<void>
}

export function AllTransactionsPopup({
  isOpen,
  onClose,
  expenses,
  month,
  userId,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: AllTransactionsPopupProps) {
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null)

  const accountOptions = useMemo(() => {
    const accounts = new Set<string>()
    expenses.forEach((exp) => {
      if (exp.account_last4) accounts.add(`Account •••• ${exp.account_last4}`)
      if (exp.card_last4) accounts.add(`Card •••• ${exp.card_last4}`)
    })
    return Array.from(accounts)
  }, [expenses])

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((exp) => {
        if (typeFilter === "all") return true
        return exp.direction.toLowerCase() === typeFilter
      })
      .filter((exp) => {
        if (accountFilter === "all") return true
        const accountId = accountFilter.split("•••• ")[1]
        return exp.account_last4 === accountId || exp.card_last4 === accountId
      })
  }, [expenses, accountFilter, typeFilter])

  const clearFilters = () => {
    setAccountFilter("all")
    setTypeFilter("all")
  }

  const handleEdit = (transaction: Expense) => {
    setEditingTransaction(transaction)
  }

  const getAccountInfo = (expense: Expense) => {
    if (expense.is_manual_entry) {
      return "Manual Entry"
    }
    if (expense.account_last4) {
      return `Account •••• ${expense.account_last4}`
    }
    if (expense.card_last4) {
      return `Card •••• ${expense.card_last4}`
    }
    return "Account Unknown"
  }

  const formatTransactionDate = (dateString: string) => {
    const transactionDate = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) {
      return "Today"
    } else if (diffInDays === 1) {
      return "Yesterday"
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`
    } else {
      return transactionDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: transactionDate.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
      })
    }
  }

  const isCreditTransaction = (direction: string): boolean => direction?.toLowerCase() === "credit"

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-3 sm:p-6">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-lg">All Transactions for {month}</SheetTitle>
            <SheetDescription className="text-sm">
              A complete list of your activity. Swipe left on an item to edit or delete.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-2 mb-3">
            <div className="flex gap-2">
              <Select value={accountFilter} onValueChange={setAccountFilter}>
                <SelectTrigger className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 transition-colors">
                  <SelectValue placeholder="Filter by account..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  {accountOptions.map((acc) => (
                    <SelectItem key={acc} value={acc}>
                      {acc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 transition-colors">
                  <SelectValue placeholder="Filter by type..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="debit">Debit</SelectItem>
                  <SelectItem value="credit">Credit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="flex items-center justify-center gap-1 bg-gray-800/30 hover:bg-gray-800/50 border border-gray-700/50 transition-colors w-full py-2"
            >
              <X className="h-4 w-4" /> Clear Filters
            </Button>
          </div>

          <ScrollArea className="flex-1 -mx-1">
            <div className="space-y-2 px-1">
              {filteredExpenses.length > 0 ? (
                filteredExpenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-background rounded-lg shadow-sm">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{
                            backgroundColor: CATEGORY_COLORS[expense.spend_category] || CATEGORY_COLORS["Others"],
                          }}
                        />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{expense.category}</p>
                        <p
                          className="text-xs font-medium"
                          style={{ color: CATEGORY_COLORS[expense.spend_category] || CATEGORY_COLORS["Others"] }}
                        >
                          {expense.spend_category}
                        </p>
                        <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-bold amount-display ${isCreditTransaction(expense.direction) ? "text-green-500" : "text-red-500"}`}
                      >
                        ₹{expense.amount.toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatTransactionDate(expense.date)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No transactions match your filters.</p>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="pt-3 border-t border-gray-800">
            <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => setIsAddDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add Transaction
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onSave={onAddTransaction}
        userId={userId}
      />

      <EditTransactionDialog
        isOpen={!!editingTransaction}
        onClose={() => setEditingTransaction(null)}
        transaction={editingTransaction}
        onSave={onEditTransaction}
      />
    </>
  )
}
