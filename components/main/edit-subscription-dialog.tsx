"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Subscription {
  id: string
  merchant: string
  amount: number
  next_date: string
  last_use_date: string
  bank_name: string
  account_last4: string
  cadence: string
  currency: string
}

interface EditSubscriptionDialogProps {
  isOpen: boolean
  onClose: () => void
  subscription: Subscription | null
  onSave: (updatedSubscription: Subscription) => Promise<void>
}

export function EditSubscriptionDialog({ isOpen, onClose, subscription, onSave }: EditSubscriptionDialogProps) {
  const [formData, setFormData] = useState<Subscription | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (subscription) {
      setFormData(subscription)
    }
  }, [subscription])

  const handleSave = async () => {
    if (!formData) return

    setIsSaving(true)
    try {
      await onSave(formData)
      onClose()
    } catch (error) {
      console.error("Error saving subscription:", error)
    } finally {
      setIsSaving(false)
    }
  }

  if (!formData) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Subscription</DialogTitle>
          <DialogDescription>Update your subscription details</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="merchant">Merchant</Label>
            <Input
              id="merchant"
              value={formData.merchant}
              onChange={(e) => setFormData({ ...formData, merchant: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: Number.parseFloat(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cadence">Frequency</Label>
            <Select value={formData.cadence} onValueChange={(value) => setFormData({ ...formData, cadence: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="last_use_date">Last Used Date</Label>
            <Input
              id="last_use_date"
              type="date"
              value={formData.last_use_date?.split("T")[0] || ""}
              onChange={(e) => setFormData({ ...formData, last_use_date: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="next_date">Next Payment Date</Label>
            <Input
              id="next_date"
              type="date"
              value={formData.next_date?.split("T")[0] || ""}
              onChange={(e) => setFormData({ ...formData, next_date: e.target.value })}
            />
          </div>
        </div>
        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving} className="bg-green-600 hover:bg-green-700">
            {isSaving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
