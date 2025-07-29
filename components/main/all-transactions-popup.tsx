"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import { createClient } from "@/lib/supabase/client"
import { Search, Plus, Filter, X } from "lucide-react"
import { toast } from "sonner"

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
  account_type: "bank_account" | "credit_card" | "debit_card"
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
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedAccount, setSelectedAccount] = useState("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null)
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && userId) {
      fetchBankAccounts()
    }
  }, [isOpen, userId])

  const fetchBankAccounts = async () => {
    if (!userId) return

    const { data, error } = await supabase
      .from("bank_accounts")
      .select("id, bank_name, account_type, account_number_last4, credit_card_last4, debit_card_last4")
      .eq("user_id", userId)

    if (error) {
      console.error("Error fetching bank accounts:", error)
      return
    }

    setBankAccounts(data || [])
  }

  const categories = [
    "Food & Dining",
    "Groceries",
    "Shopping",
    "Transport",
    "Entertainment",
    "Utilities",
    "Health & Medical",
    "Education",
    "Kids & Baby",
    "Subscriptions",
    "Bills & Dues",
    "Investments",
    "Gifts & Donations",
    "Income",
    "Others",
  ]

  const accountOptions = [
    { value: "all", label: "All Accounts" },
    { value: "manual", label: "Manual Entry" },
    ...bankAccounts.map((account) => {
      let last4 = ""
      if (account.account_type === "bank_account") {
        last4 = account.account_number_last4 || ""
      } else if (account.account_type === "debit_card") {
        last4 = account.debit_card_last4 || ""
      } else if (account.account_type === "credit_card") {
        last4 = account.credit_card_last4 || ""
      }

      return {
        value: account.id,
        label: `${account.bank_name} ${account.account_type.replace("_", " ")} ****${last4}`,
      }
    }),
  ]

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch = expense.category.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || expense.spend_category === selectedCategory

    let matchesAccount = true
    if (selectedAccount !== "all") {
      if (selectedAccount === "manual") {
        matchesAccount = expense.is_manual_entry === true
      } else {
        // Match by bank account ID - we need to find the account that matches the last4 digits
        const selectedBankAccount = bankAccounts.find((acc) => acc.id === selectedAccount)
        if (selectedBankAccount) {
          let accountLast4 = ""
          if (selectedBankAccount.account_type === "bank_account") {
            accountLast4 = selectedBankAccount.account_number_last4 || ""
          } else if (selectedBankAccount.account_type === "debit_card") {
            accountLast4 = selectedBankAccount.debit_card_last4 || ""
          } else if (selectedBankAccount.account_type === "credit_card") {
            accountLast4 = selectedBankAccount.credit_card_last4 || ""
          }
          matchesAccount = expense.account_last4 === accountLast4 || expense.card_last4 === accountLast4
        }
      }
    }

    return matchesSearch && matchesCategory && matchesAccount
  })

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedCategory("all")
    setSelectedAccount("all")
  }

  const hasActiveFilters = searchTerm !== "" || selectedCategory !== "all" || selectedAccount !== "all"

  const handleEditTransaction = (transaction: Expense) => {
    setEditingTransaction(transaction)
  }

  const handleDeleteTransaction = async (transactionId: string) => {
    try {
      await onDeleteTransaction(transactionId)
    } catch (error) {
      console.error("Error deleting transaction:", error)
      toast.error("Failed to delete transaction")
    }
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

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-4 pb-2 border-b">
            <DialogTitle className="text-lg font-semibold">All Transactions - {month}</DialogTitle>
          </DialogHeader>

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Search and Filters */}
            <div className="p-4 space-y-3 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accountOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {hasActiveFilters && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {filteredExpenses.length} of {expenses.length} transactions
                  </span>
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                    <X className="h-3 w-3 mr-1" />
                    Clear filters
                  </Button>
                </div>
              )}
            </div>

            {/* Transaction List */}
            <div className="flex-1 overflow-y-auto">
              {filteredExpenses.length > 0 ? (
                <div className="divide-y">
                  {filteredExpenses.map((expense) => (
                    <SwipeableTransactionItem
                      key={expense.id}
                      expense={expense}
                      onEdit={() => handleEditTransaction(expense)}
                      onDelete={() => handleDeleteTransaction(expense.id)}
                      getAccountInfo={getAccountInfo}
                      formatTransactionDate={formatTransactionDate}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8">
                  <div className="text-center text-muted-foreground">
                    <Filter className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">No transactions found</p>
                    <p className="text-sm">Try adjusting your search or filters</p>
                  </div>
                </div>
              )}
            </div>

            {/* Add Transaction Button */}
            <div className="p-4 border-t">
              <Button
                onClick={() => setIsAddDialogOpen(true)}
                className="w-full bg-green-500 hover:bg-green-600 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Transaction
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onAddTransaction={onAddTransaction}
        userId={userId}
      />

      {editingTransaction && (
        <EditTransactionDialog
          isOpen={!!editingTransaction}
          onClose={() => setEditingTransaction(null)}
          transaction={editingTransaction}
          onEditTransaction={onEditTransaction}
        />
      )}
    </>
  )
}
