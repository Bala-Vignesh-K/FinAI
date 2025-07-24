"use client"

import { useState, useMemo } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { PlusCircle, X } from "lucide-react"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import type { Expense } from "@/app/(main)/insights/page"

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  expenses: Expense[]
  month: string
  userId: string | null
  onAddTransaction: (newTransaction: Partial<Expense>) => Promise<void>
  onEditTransaction: (updatedTransaction: Pick<Expense, "id" | "spend_category">) => Promise<void>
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

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-[90vh] flex flex-col">
          <SheetHeader>
            <SheetTitle>All Transactions for {month}</SheetTitle>
            <SheetDescription>
              A complete list of your activity. Swipe left on an item to edit or delete.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col sm:flex-row gap-2 my-4">
            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger>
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
              <SelectTrigger>
                <SelectValue placeholder="Filter by type..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="debit">Debit</SelectItem>
                <SelectItem value="credit">Credit</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="ghost" onClick={clearFilters} className="flex items-center gap-1">
              <X className="h-4 w-4" /> Clear
            </Button>
          </div>

          <div className="flex-grow relative">
            <ScrollArea className="absolute inset-0 pr-4">
              <div className="space-y-3">
                {filteredExpenses.length > 0 ? (
                  filteredExpenses.map((expense) => (
                    <SwipeableTransactionItem
                      key={expense.id}
                      transaction={expense}
                      onEdit={handleEdit}
                      onDelete={onDeleteTransaction}
                    />
                  ))
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <p>No transactions match your filters.</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="mt-4 border-t pt-4">
            <Button className="w-full" onClick={() => setIsAddDialogOpen(true)}>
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
