"use client"

import { useState, useMemo, useEffect } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { PlusCircle, X } from "lucide-react"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import { createClient } from "@/lib/supabase/client"
import type { Expense } from "@/app/(main)/insights/page"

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

interface BankAccount {
  id: string
  user_id: string
  bank_name: string
  account_type: "bank_account" | "credit_card" | "debit_card"
  account_number_last4?: string | null
  credit_card_last4?: string | null
  debit_card_last4?: string | null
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
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])

  const supabase = createClient()

  // Fetch bank accounts from Supabase
  useEffect(() => {
    const fetchBankAccounts = async () => {
      if (!userId) return

      const { data, error } = await supabase
        .from("bank_accounts")
        .select("id, user_id, bank_name, account_type, account_number_last4, credit_card_last4, debit_card_last4")
        .eq("user_id", userId)

      if (error) {
        console.error("Error fetching bank accounts:", error)
        return
      }

      setBankAccounts(data || [])
    }

    if (isOpen && userId) {
      fetchBankAccounts()
    }
  }, [isOpen, userId, supabase])

  const accountOptions = useMemo(() => {
    const accounts: { label: string; value: string }[] = []

    bankAccounts.forEach((account) => {
      let accountNumber = ""
      let accountTypeLabel = ""

      if (account.account_type === "bank_account" && account.account_number_last4) {
        accountNumber = account.account_number_last4
        accountTypeLabel = "Account"
      } else if (account.account_type === "debit_card" && account.debit_card_last4) {
        accountNumber = account.debit_card_last4
        accountTypeLabel = "Debit Card"
      } else if (account.account_type === "credit_card" && account.credit_card_last4) {
        accountNumber = account.credit_card_last4
        accountTypeLabel = "Credit Card"
      }

      if (accountNumber) {
        accounts.push({
          label: `${account.bank_name} ${accountTypeLabel} ****${accountNumber}`,
          value: `****${accountNumber}`,
        })
      }
    })

    return accounts
  }, [bankAccounts])

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((exp) => {
        if (typeFilter === "all") return true
        return exp.direction.toLowerCase() === typeFilter
      })
      .filter((exp) => {
        if (accountFilter === "all") return true
        const accountId = accountFilter.split("****")[1]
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
                    <SelectItem key={acc.value} value={acc.value}>
                      {acc.label}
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
                  <SwipeableTransactionItem
                    key={expense.id}
                    transaction={expense}
                    onEdit={handleEdit}
                    onDelete={onDeleteTransaction}
                  />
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
