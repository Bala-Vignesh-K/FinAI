"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SwipeableTransactionItem } from "@/components/main/swipeable-transaction-item"
import { AddTransactionDialog } from "@/components/main/add-transaction-dialog"
import { EditTransactionDialog } from "@/components/main/edit-transaction-dialog"
import { createClient } from "@/lib/supabase/client"
import { Search, Filter, Plus, ArrowUpCircle, ArrowDownCircle, Calendar, CreditCard, X } from "lucide-react"
import type { Expense } from "@/app/(main)/insights/page"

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

const CATEGORIES = [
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
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedAccount, setSelectedAccount] = useState<string>("all")
  const [selectedDirection, setSelectedDirection] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null)
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const supabase = createClient()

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

  useEffect(() => {
    if (isOpen && userId) {
      fetchBankAccounts()
    }
  }, [isOpen, userId])

  const isDebitTransaction = (direction: string): boolean => direction?.toLowerCase() === "debit"
  const isCreditTransaction = (direction: string): boolean => direction?.toLowerCase() === "credit"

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

  // Generate account options from bank accounts
  const accountOptions = bankAccounts.map((account) => {
    let last4 = ""
    if (account.account_type === "bank_account" && account.account_number_last4) {
      last4 = account.account_number_last4
    } else if (account.account_type === "debit_card" && account.debit_card_last4) {
      last4 = account.debit_card_last4
    } else if (account.account_type === "credit_card" && account.credit_card_last4) {
      last4 = account.credit_card_last4
    }

    return {
      value: last4,
      label: `${account.bank_name} ${account.account_type.replace("_", " ")} ****${last4}`,
    }
  })

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.spend_category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getAccountInfo(expense).toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === "all" || expense.spend_category === selectedCategory

    const matchesAccount =
      selectedAccount === "all" || expense.account_last4 === selectedAccount || expense.card_last4 === selectedAccount

    const matchesDirection = selectedDirection === "all" || expense.direction.toLowerCase() === selectedDirection

    return matchesSearch && matchesCategory && matchesAccount && matchesDirection
  })

  const totalDebit = filteredExpenses
    .filter((e) => isDebitTransaction(e.direction))
    .reduce((sum, e) => sum + e.amount, 0)

  const totalCredit = filteredExpenses
    .filter((e) => isCreditTransaction(e.direction))
    .reduce((sum, e) => sum + e.amount, 0)

  const clearFilters = () => {
    setSearchTerm("")
    setSelectedCategory("all")
    setSelectedAccount("all")
    setSelectedDirection("all")
  }

  const hasActiveFilters =
    searchTerm || selectedCategory !== "all" || selectedAccount !== "all" || selectedDirection !== "all"

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-6 pb-4 border-b">
            <DialogTitle className="text-xl font-bold cred-heading">All Transactions - {month}</DialogTitle>
          </DialogHeader>

          {/* Filters and Search */}
          <div className="p-6 pb-4 space-y-4 border-b bg-muted/20">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button
                onClick={() => setIsAddDialogOpen(true)}
                className="cred-button bg-green-500 hover:bg-green-600 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Transaction
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                <SelectTrigger>
                  <SelectValue placeholder="All Accounts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  {accountOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedDirection} onValueChange={setSelectedDirection}>
                <SelectTrigger>
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="debit">Expenses</SelectItem>
                  <SelectItem value="credit">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilters && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Filters applied</span>
                </div>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="h-4 w-4 mr-1" />
                  Clear all
                </Button>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="p-6 py-4 border-b bg-muted/10">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Total Transactions</p>
                <p className="text-lg font-bold">{filteredExpenses.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Spent</p>
                <p className="text-lg font-bold text-red-500 amount-display">₹{totalDebit.toLocaleString("en-IN")}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Income</p>
                <p className="text-lg font-bold text-green-500 amount-display">
                  ₹{totalCredit.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>

          {/* Transactions List */}
          <ScrollArea className="flex-1 p-6">
            <div className="space-y-3">
              {filteredExpenses.length > 0 ? (
                filteredExpenses.map((expense) => (
                  <SwipeableTransactionItem
                    key={expense.id}
                    onEdit={() => setEditingTransaction(expense)}
                    onDelete={() => onDeleteTransaction(expense.id)}
                  >
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className="p-2 bg-background rounded-lg shadow-sm">
                          {isCreditTransaction(expense.direction) ? (
                            <ArrowUpCircle className="h-5 w-5 text-green-400" />
                          ) : (
                            <ArrowDownCircle className="h-5 w-5 text-red-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{expense.category}</p>
                          <p className="text-sm text-muted-foreground">{expense.spend_category}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <CreditCard className="h-3 w-3 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                            {expense.is_manual_entry && (
                              <Badge variant="outline" className="text-xs">
                                Manual
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-lg font-bold amount-display ${
                            isCreditTransaction(expense.direction) ? "text-green-500" : "text-red-500"
                          }`}
                        >
                          {isCreditTransaction(expense.direction) ? "+" : "-"}₹{expense.amount.toLocaleString("en-IN")}
                        </p>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <Calendar className="h-3 w-3" />
                          <span>{formatTransactionDate(expense.date)}</span>
                        </div>
                      </div>
                    </div>
                  </SwipeableTransactionItem>
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <p className="text-lg font-medium">No transactions found</p>
                  <p className="text-sm">Try adjusting your filters or search terms</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <AddTransactionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onAdd={onAddTransaction}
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
