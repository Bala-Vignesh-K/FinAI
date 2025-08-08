"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from 'lucide-react'
import { format } from "date-fns"
import { cn } from "@/lib/utils"

const VALID_CATEGORIES = [
  "Food & Dining", "Groceries", "Shopping", "Transport", "Entertainment", "Utilities",
  "Health & Medical", "Education", "Kids & Baby", "Subscriptions", "Bills & Dues",
  "Investments", "Gifts & Donations", "Income", "Transfer", "Pets", "Supplies", "Others"
]

interface AddTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  onSave: (transaction: any) => Promise<void>
  userId: string | null
}

export function AddTransactionDialog({ isOpen, onClose, onSave, userId }: AddTransactionDialogProps) {
  const [category, setCategory] = useState("")
  const [spendCategory, setSpendCategory] = useState("")
  const [amount, setAmount] = useState("")
  const [direction, setDirection] = useState<"debit" | "credit">("debit")
  const [date, setDate] = useState<Date>(new Date())
  const [accountLast4, setAccountLast4] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSave = async () => {
    if (!category || !spendCategory || !amount || !userId) return

    setIsLoading(true)
    try {
      await onSave({
        category,
        spend_category: spendCategory,
        amount: parseFloat(amount),
        direction,
        date: date.toISOString().split('T')[0],
        account_last4: accountLast4 || null,
        card_last4: null,
        is_manual_entry: true,
        user_id: userId
      })
      
      // Reset form
      setCategory("")
      setSpendCategory("")
      setAmount("")
      setDirection("debit")
      setDate(new Date())
      setAccountLast4("")
      onClose()
    } catch (error) {
      console.error("Error adding transaction:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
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
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="spend-category">Category</Label>
            <Select value={spendCategory} onValueChange={setSpendCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {VALID_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              step="0.01"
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
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(date) => date && setDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="account">Account Last 4 Digits (Optional)</Label>
            <Input
              id="account"
              value={accountLast4}
              onChange={(e) => setAccountLast4(e.target.value)}
              placeholder="1234"
              maxLength={4}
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
