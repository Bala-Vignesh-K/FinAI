"use client"

import { useState, useMemo, useEffect } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import {
  PlusCircle,
  X,
  Utensils,
  ShoppingCart,
  ShoppingBag,
  Car,
  Gamepad2,
  Zap,
  Heart,
  GraduationCap,
  Baby,
  Repeat,
  Receipt,
  TrendingUp,
  Gift,
  Banknote,
  ArrowRightLeft,
  PawPrint,
  Package,
  CreditCard,
  Wallet,
  MoreHorizontal,
} from "lucide-react"
import { SwipeableTransactionItem } from "./swipeable-transaction-item"
import { AddTransactionDialog } from "./add-transaction-dialog"
import { EditTransactionDialog } from "./edit-transaction-dialog"
import type { Expense } from "@/app/(main)/expenses/page"

const VALID_CATEGORIES = [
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
  "Transfer",
  "Pets",
  "Supplies",
  "Credit Repayment",
  "Cash Withdrawal",
  "Others",
] as const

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
  initialCategory?: string
  categoryTotal?: number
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
  initialCategory,
  categoryTotal,
}: AllTransactionsPopupProps) {
  const [accountFilter, setAccountFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory || "all")
  const [hasUserResetFilters, setHasUserResetFilters] = useState(false)
  
  useEffect(() => {
    // Only set category filter from initialCategory if user hasn't manually reset filters
    if (!hasUserResetFilters) {
      setCategoryFilter(initialCategory || "all")
    }
  }, [initialCategory, hasUserResetFilters])

  // Reset the user reset flag when popup opens with a new initial category
  useEffect(() => {
    if (isOpen && initialCategory) {
      setHasUserResetFilters(false)
    }
  }, [isOpen, initialCategory])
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
      .filter((exp) => {
        if (categoryFilter === "all") return true
        return exp.spend_category === categoryFilter
      })
  }, [expenses, accountFilter, typeFilter, categoryFilter])

  // Calculate dynamic total based on filtered expenses
  const dynamicTotal = useMemo(() => {
    return filteredExpenses.reduce((sum, exp) => {
      // Apply net calculation: debits as positive, credits as negative
      const amount = exp.direction.toLowerCase() === "debit" ? (exp.amount || 0) : -(exp.amount || 0)
      return sum + amount
    }, 0)
  }, [filteredExpenses])

  // Determine what total to display based on filter state
  const displayTotal = useMemo(() => {
    const hasActiveFilters = accountFilter !== "all" || typeFilter !== "all" || categoryFilter !== "all"
    
    if (hasActiveFilters) {
      // Show filtered total when any filters are applied
      return dynamicTotal
    } else if (initialCategory && categoryTotal) {
      // Show original category total when no filters and category was initially selected
      return categoryTotal
    } else {
      // Show filtered total (which is all expenses when no filters)
      return dynamicTotal
    }
  }, [dynamicTotal, accountFilter, typeFilter, categoryFilter, initialCategory, categoryTotal])

  const clearFilters = () => {
    setAccountFilter("all")
    setTypeFilter("all")
    setCategoryFilter("all")
    setHasUserResetFilters(true) // Mark that user has manually reset filters
  }

  const handleEdit = (transaction: Expense) => {
    setEditingTransaction(transaction)
  }

  const CATEGORY_ICONS: Record<string, any> = {
    "Food & Dining": Utensils,
    Groceries: ShoppingCart,
    Shopping: ShoppingBag,
    Transport: Car,
    Entertainment: Gamepad2,
    Utilities: Zap,
    "Health & Medical": Heart,
    Education: GraduationCap,
    "Kids & Baby": Baby,
    Subscriptions: Repeat,
    "Bills & Dues": Receipt,
    Investments: TrendingUp,
    "Gifts & Donations": Gift,
    Income: Banknote,
    Transfer: ArrowRightLeft,
    Pets: PawPrint,
    Supplies: Package,
    "Credit Repayment": CreditCard,
    "Cash Withdrawal": Wallet,
    Others: MoreHorizontal,
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-3 sm:p-6">
          <SheetHeader className="pb-2">
            <SheetTitle className="text-lg">All Transactions for {month}</SheetTitle>
            <SheetDescription className="text-sm swipe-text-sweep">
              Swipe left on an item to edit or delete.
            </SheetDescription>
            <div className="mt-1 text-sm font-medium">
              {(() => {
                const hasActiveFilters = accountFilter !== "all" || typeFilter !== "all" || categoryFilter !== "all"
                
                if (hasActiveFilters) {
                  // Show filtered total when any filters are applied
                  const filterLabels = []
                  if (accountFilter !== "all") filterLabels.push("Account")
                  if (typeFilter !== "all") filterLabels.push(typeFilter)
                  if (categoryFilter !== "all") filterLabels.push(categoryFilter)
                  
                  return `Filtered Total (${filterLabels.join(", ")}): ₹${displayTotal.toLocaleString("en-IN")}`
                } else if (initialCategory && categoryTotal) {
                  // Show original category total when no filters and category was initially selected
                  return `Total for ${initialCategory}: ₹${displayTotal.toLocaleString("en-IN")}`
                } else {
                  // Show overall total when no filters and no initial category
                  return `Total Spending: ₹${displayTotal.toLocaleString("en-IN")}`
                }
              })()}
            </div>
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
            <div className="flex justify-center">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 transition-colors">
                  <SelectValue placeholder="Filter by category..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {VALID_CATEGORIES.map((category) => {
                    const IconComponent = CATEGORY_ICONS[category] || MoreHorizontal
                    return (
                      <SelectItem key={category} value={category}>
                        <div className="flex items-center gap-2">
                          <IconComponent className="h-4 w-4" />
                          {category}
                        </div>
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="flex items-center justify-center gap-1 bg-gray-800/30 hover:bg-gray-800/50 border border-gray-700/50 transition-colors w-full py-2"
            >
              <X className="h-4 w-4" /> View All (Reset Filters)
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
