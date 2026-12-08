"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { DateField } from "@/components/date-field"
import { CURRENCY_OPTIONS, getCurrencyFractionDigits, getCurrencySymbol } from "@/lib/currency-options"
import { toast } from "sonner"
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

interface AddTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSave: (transaction: any) => Promise<void>
  onSaveDefaultCurrency: (currency: string) => Promise<void>
  defaultCurrency: string
  userId: string | null
}

export function AddTransactionDialog({
  isOpen,
  onClose,
  onSave,
  onSaveDefaultCurrency,
  defaultCurrency,
  userId,
}: AddTransactionDialogProps) {
  const [category, setCategory] = useState("")
  const [spendCategory, setSpendCategory] = useState("")
  const [amount, setAmount] = useState("")
  const [currency, setCurrency] = useState(defaultCurrency)
  const [saveCurrencyAsDefault, setSaveCurrencyAsDefault] = useState(false)
  const [direction, setDirection] = useState<"debit" | "credit">("debit")
  const [date, setDate] = useState<Date>(new Date())
  const [accountLast4, setAccountLast4] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isTouch, setIsTouch] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsTouch(window.matchMedia("(pointer: coarse)").matches)
    }
  }, [])

  const handleSave = async () => {
    if (!category || !spendCategory || !amount || !userId) return

    setIsLoading(true)
    try {
      if (saveCurrencyAsDefault) {
        await onSaveDefaultCurrency(currency)
      }

      await onSave({
        category,
        spend_category: spendCategory,
        amount: Number.parseFloat(amount),
        currency,
        direction,
        date: date.toISOString().split("T")[0],
        account_last4: accountLast4 || null,
        card_last4: null,
        is_manual_entry: true,
        user_id: userId,
      })

      // Reset form
      setCategory("")
      setSpendCategory("")
      setAmount("")
      setCurrency(defaultCurrency)
      setSaveCurrencyAsDefault(false)
      setDirection("debit")
      setDate(new Date())
      setAccountLast4("")
      onClose()
    } catch (error) {
      console.error("Error adding transaction:", error)
      toast.error("Could not save your currency preference. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] overflow-visible">
        <DialogHeader>
          <DialogTitle>Add Transaction</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="category">Transaction Description</Label>
            <Input
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g., Grocery shopping at Walmart"
              className="border-[#bbbda0]"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="spend-category">Category</Label>
            <Select value={spendCategory} onValueChange={setSpendCategory}>
              <SelectTrigger className="border-[#bbbda0]">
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
            <Label htmlFor="currency">Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="currency" className="border-[#bbbda0]">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {CURRENCY_OPTIONS.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      {option.code} ({option.symbol}) — {option.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Checkbox
                id="save-currency-default"
                checked={saveCurrencyAsDefault}
                onCheckedChange={(checked) => setSaveCurrencyAsDefault(checked === true)}
              />
              <Label htmlFor="save-currency-default" className="cursor-pointer text-sm font-normal">
                Use as my default for future transactions
              </Label>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="amount">Amount ({getCurrencySymbol(currency)})</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              step={
                getCurrencyFractionDigits(currency) === 0
                  ? "1"
                  : `0.${"0".repeat(getCurrencyFractionDigits(currency) - 1)}1`
              }
              className="border-[#bbbda0]"
            />
          </div>

          <div className="grid gap-2">
            <Label>Transaction Type</Label>
            <RadioGroup value={direction} onValueChange={(value: "debit" | "credit") => setDirection(value)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="debit" id="debit" />
                <Label htmlFor="debit">Debit (Money Out)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="credit" id="credit" />
                <Label htmlFor="credit">Credit (Money In)</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="grid gap-2">
            <Label>Date</Label>
            <DateField value={date} onChange={setDate} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="account">Account Last 4 Digits (Optional)</Label>
            <Input
              id="account"
              value={accountLast4}
              onChange={(e) => setAccountLast4(e.target.value)}
              placeholder="1234"
              maxLength={4}
              className="border-[#bbbda0]"
            />
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !category || !spendCategory || !amount}>
            {isLoading ? "Adding..." : "Add Transaction"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
