"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { HandCoins, AlertTriangle } from "lucide-react"

interface MemberBalance {
  user_id: string
  user_name: string
  mobile_number: string
  amount: number
  relationship: "owes_you" | "you_owe" | "settled"
}

interface Props {
  isOpen: boolean
  onClose: () => void
  member: MemberBalance | null
  onConfirm: () => void
}

export function SettleUpConfirmDialog({ isOpen, onClose, member, onConfirm }: Props) {
  if (!member) return null

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HandCoins className="h-5 w-5 text-orange-500" />
            Settle Up Confirmation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Member Info */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/20">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-money-green-100 text-money-green-600">
                {initials(member.user_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-semibold">{member.user_name}</div>
              <div className="text-sm text-muted-foreground">{member.mobile_number}</div>
            </div>
          </div>

          {/* Settlement Details */}
          <div className="text-center p-4 rounded-lg bg-muted/10">
            <div className="text-lg font-medium mb-2">Settlement Amount</div>
            <div className="text-2xl font-bold text-money-green-500">{formatCurrency(member.amount)}</div>
            <div className="text-sm text-muted-foreground mt-1">
              {member.relationship === "owes_you"
                ? `${member.user_name} owes you this amount`
                : `You owe ${member.user_name} this amount`}
            </div>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 p-3 rounded-lg bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800">
            <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <div className="font-medium text-orange-700 dark:text-orange-300 mb-1">What happens next:</div>
              <div className="text-orange-600 dark:text-orange-400">
                This records that the outstanding amount between you and {member.user_name} has been paid.
                Your balance with each other will be updated to ₹0.00.
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white">
            <HandCoins className="h-4 w-4 mr-2" />
            Confirm Settle Up
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
