"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Filter, X, Plus } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"

interface Expense {
  id: string
  user_id: string
  spend_category: string
  amount: number
  direction: string
  account_last4?: string | null
  card_last4?: string | null
  created_at: string
  date: string
  category: string
  is_manual_entry?: boolean
}

interface BankAccount {
  id: string
  bank_name: string
  account_type: "bank_account" | "debit_card" | "credit_card"
  account_number_last4?: string
  credit_card_last4?: string
  debit_card_last4?: string
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  expenses: Expense[]
  month: string
  userId: string | null
  onAddTransaction: (transaction: Partial<Expense>) => Promise<void>
  onEditTransaction: (
    transaction: Pick<Expense, "id" | "category" | "spend_category" | "account_last4">,
  ) => Promise<void>
  onDeleteTransaction: (id: string) => Promise<void>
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
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [selectedAccount, setSelectedAccount] = useState<string>("all")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedDirection, setSelectedDirection] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null)
  const supabase = createClient()

  // Fetch bank accounts for filter options
  useEffect(() => {
    const fetchBankAccounts = async () => {
      if (!userId) return

      try {
        const { data, error } = await supabase
          .from("bank_accounts")
          .select("id, bank_name, account_type, account_number_last4, credit_card_last4, debit_card_last4")
          .eq("user_id", userId)

        if (error) throw error
        setBankAccounts(data || [])
      } catch (error) {
        console.error("Error fetching bank accounts:", error)
      }
    }

    if (isOpen && userId) {
      fetchBankAccounts()
    }
  }, [isOpen, userId, supabase])

  // Generate account options from bank accounts
  const accountOptions = [
    { label: "All Accounts", value: "all" },
    ...bankAccounts.map((account) => {
      let accountNumber = ""
      let accountTypeLabel = ""

      if (account.account_type === "bank_account") {
        accountNumber = account.account_number_last4 || ""
        accountTypeLabel = "Account"
      } else if (account.account_type === "debit_card") {
        accountNumber = account.debit_card_last4 || ""
        accountTypeLabel = "Debit Card"
      } else if (account.account_type === "credit_card") {
        accountNumber = account.credit_card_last4 || ""
        accountTypeLabel = "Credit Card"
      }

      return {
        label: `${account.bank_name} ${accountTypeLabel} ****${accountNumber}`,
        value: `****${accountNumber}`,
      }
    }),
  ]

  const categoryOptions = ["all", ...Array.from(new Set(expenses.map((t) => t.category))).sort()]

  const filteredExpenses = expenses.filter((expense) => {
    const matchesAccount =
      selectedAccount === "all" ||
      expense.account_last4?.includes(selectedAccount.replace("****", "")) ||
      expense.card_last4?.includes(selectedAccount.replace("****", ""))

    const matchesCategory = selectedCategory === "all" || expense.category === selectedCategory

    const matchesDirection = selectedDirection === "all" || expense.direction.toLowerCase() === selectedDirection

    return matchesAccount && matchesCategory && matchesDirection
  })

  const clearFilters = () => {
    setSelectedAccount("all")
    setSelectedCategory("all")
    setSelectedDirection("all")
  }

  const hasActiveFilters = selectedAccount !== "all" || selectedCategory !== "all" || selectedDirection !== "all"

  const handleEdit = (transaction: Expense) => {
    setEditingTransaction(transaction)
    setIsEditDialogOpen(true)
  }

  const handleDelete = async (transactionId: string) => {
    await onDeleteTransaction(transactionId)
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-4 pb-2 border-b">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-lg font-semibold">All Transactions - {month}</DialogTitle>
              <Button
                size="sm"
                onClick={() => setIsAddDialogOpen(true)}
                className="bg-green-500 hover:bg-green-600 text-white"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </div>
          </DialogHeader>

          {/* Filters */}
          <div className="p-4 space-y-3 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Filters</span>
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                  Clear all
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2">
              <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All Accounts" />
                </SelectTrigger>
                <SelectContent>
                  {accountOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categoryOptions.slice(1).map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedDirection} onValueChange={setSelectedDirection}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="debit">Debit</SelectItem>
                  <SelectItem value="credit">Credit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilters && (
              <div className="flex flex-wrap gap-1">
                {selectedAccount !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    {accountOptions.find((opt) => opt.value === selectedAccount)?.label}
                    <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedAccount("all")} />
                  </Badge>
                )}
                {selectedCategory !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    {selectedCategory}
                    <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedCategory("all")} />
                  </Badge>
                )}
                {selectedDirection !== "all" && (
                  <Badge variant="secondary" className="text-xs">
                    {selectedDirection}
                    <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setSelectedDirection("all")} />
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Transactions List with Swipeable Cards */}
          <div className="flex-1 overflow-y-auto p-4">
            {filteredExpenses.length > 0 ? (
              <div className="space-y-2">
                {filteredExpenses.map((expense) => (
                  <SwipeableTransactionItem
                    key={expense.id}
                    transaction={{
                      id: expense.id,
                      category: expense.category,
                      amount: expense.amount,
                      direction: expense.direction as "debit" | "credit",
                      account_last4: expense.account_last4 || undefined,
                      card_last4: expense.card_last4 || undefined,
                      date: expense.date,
                    }}
                    onEdit={() => handleEdit(expense)}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No transactions found</p>
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="mt-2">
                    Clear filters to see all transactions
                  </Button>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onAddTransaction={onAddTransaction}
      />

      {editingTransaction && (
        <EditTransactionDialog
          isOpen={isEditDialogOpen}
          onClose={() => {
            setIsEditDialogOpen(false)
            setEditingTransaction(null)
          }}
          transaction={editingTransaction}
          onEditTransaction={onEditTransaction}
        />
      )}
    </>
  )
}
