"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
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
]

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
  "Credit Repayment": "#6b21a8",
  "Cash Withdrawal": "#92400e",
  Others: "#78716c",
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

interface EditTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: any
  onSave: (updatedTransaction: any) => Promise<void>
}

export function EditTransactionDialog({ isOpen, onClose, transaction, onSave }: EditTransactionDialogProps) {
  const [category, setCategory] = useState("")
  const [spendCategory, setSpendCategory] = useState("")
  const [accountLast4, setAccountLast4] = useState("")
  const [cardLast4, setCardLast4] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (transaction) {
      setCategory(transaction.category || "")
      setSpendCategory(transaction.spend_category || "")
      setAccountLast4(transaction.account_last4 || "")
      setCardLast4(transaction.card_last4 || "")
    }
  }, [transaction])

  const handleSave = async () => {
    if (!transaction || !category || !spendCategory) return

    setIsLoading(true)
    try {
      await onSave({
        id: transaction.id,
        category,
        spend_category: spendCategory,
        account_last4: accountLast4 || null,
        card_last4: cardLast4 || null,
      })
      onClose()
    } catch (error) {
      console.error("Error updating transaction:", error)
    } finally {
      setIsLoading(false)
    }
  }

  if (!transaction) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Transaction</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="edit-category">Transaction Description</Label>
            <Input
              id="edit-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Grocery shopping at Walmart"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-spend-category">Category</Label>
            <Select value={spendCategory} onValueChange={setSpendCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {VALID_CATEGORIES.map((cat) => {
                  const IconComponent = CATEGORY_ICONS[cat] || MoreHorizontal
                  const color = CATEGORY_COLORS[cat] || CATEGORY_COLORS["Others"]
                  return (
                    <SelectItem key={cat} value={cat}>
                      <div className="flex items-center gap-2">
                        <IconComponent className="h-4 w-4" style={{ color }} />
                        <span>{cat}</span>
                      </div>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-account">Account Last 4 Digits</Label>
            <Input
              id="edit-account"
              value={accountLast4}
              onChange={(e) => setAccountLast4(e.target.value)}
              placeholder="1234"
              maxLength={4}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-card">Card Last 4 Digits</Label>
            <Input
              id="edit-card"
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              placeholder="5678"
              maxLength={4}
            />
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !category || !spendCategory}>
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
