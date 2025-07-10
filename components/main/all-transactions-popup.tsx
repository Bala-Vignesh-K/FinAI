"use client"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ArrowUpCircle, ArrowDownCircle } from "lucide-react"

interface Expense {
  id: string
  category: string // Changed from spend_category
  amount: number
  direction: string // Changed to string to handle both cases
  account_last4?: string
  card_last4?: string
  created_at: string
}

interface AllTransactionsPopupProps {
  isOpen: boolean
  onClose: () => void
  expenses: Expense[]
  month: string
}

// Helper function to check if direction is credit (case-insensitive)
const isCreditTransaction = (direction: string): boolean => {
  return direction?.toLowerCase() === "credit"
}

const formatTimeAgo = (dateString: string) => {
  const now = new Date()
  const expenseDate = new Date(dateString)
  const diffInMinutes = Math.floor((now.getTime() - expenseDate.getTime()) / (1000 * 60))

  if (diffInMinutes < 60) {
    return diffInMinutes <= 1 ? "just now" : `${diffInMinutes}m ago`
  } else if (diffInMinutes < 1440) {
    const hours = Math.floor(diffInMinutes / 60)
    return `${hours}h ago`
  } else {
    const days = Math.floor(diffInMinutes / 1440)
    return `${days}d ago`
  }
}

const getAccountInfo = (expense: Expense) => {
  if (expense.account_last4) {
    return `Account •••• ${expense.account_last4}`
  } else if (expense.card_last4) {
    return `Card •••• ${expense.card_last4}`
  }
  return "General"
}

export function AllTransactionsPopup({ isOpen, onClose, expenses, month }: AllTransactionsPopupProps) {
  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[80vh] flex flex-col">
        <SheetHeader>
          <SheetTitle>All Transactions for {month}</SheetTitle>
          <SheetDescription>Here's a complete list of your activity for the selected month.</SheetDescription>
        </SheetHeader>
        <ScrollArea className="flex-grow mt-4">
          <div className="space-y-3 pr-4">
            {expenses.length > 0 ? (
              expenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-background rounded-lg shadow-sm">
                      {isCreditTransaction(expense.direction) ? (
                        <ArrowUpCircle className="h-4 w-4 text-green-400" />
                      ) : (
                        <ArrowDownCircle className="h-4 w-4 text-red-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{expense.category}</p>
                      <p className="text-xs text-muted-foreground">{getAccountInfo(expense)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold amount-display ${
                        isCreditTransaction(expense.direction) ? "text-green-500" : "text-red-500"
                      }`}
                    >
                      ₹{expense.amount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatTimeAgo(expense.created_at)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No transactions found for this month.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
