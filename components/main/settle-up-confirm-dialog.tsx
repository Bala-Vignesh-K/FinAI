"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { HandCoins, AlertTriangle } from "lucide-react"

interface MemberBalance {
  user_id: string
  user_name: string
  mobile_number: string
  relationship: "owes_you" | "you_owe" | "settled"
  amount: number
}

interface SettleUpConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  member: MemberBalance | null
}

export function SettleUpConfirmDialog({ isOpen, onClose, onConfirm, member }: SettleUpConfirmDialogProps) {
  if (!member) return null

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getSettlementText = () => {
    if (member.relationship === "owes_you") {
      return `${member.user_name} owes you ₹${member.amount.toFixed(2)}. After settling up, this balance will be cleared.`
    } else if (member.relationship === "you_owe") {
      return `You owe ${member.user_name} ₹${member.amount.toFixed(2)}. After settling up, this balance will be cleared.`
    }
    return ""
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HandCoins className="h-5 w-5 text-money-green-500" />
            Settle Up Confirmation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Member Info */}
          <div className="flex items-center gap-3 p-4 bg-muted/20 rounded-lg">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-money-green-100 text-money-green-600">
                {getInitials(member.user_name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{member.user_name}</p>
              <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
            </div>
          </div>

          {/* Settlement Details */}
          <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-orange-800 mb-1">Settlement Confirmation</p>
                <p className="text-sm text-orange-700">{getSettlementText()}</p>
              </div>
            </div>
          </div>

          {/* Amount Display */}
          <div className="text-center p-4 bg-money-green-50 border border-money-green-200 rounded-lg">
            <p className="text-sm text-money-green-700 mb-1">Amount to be settled</p>
            <p className="text-2xl font-bold text-money-green-600">₹{member.amount.toFixed(2)}</p>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="flex-1 bg-money-green-500 hover:bg-money-green-600 text-white">
            <HandCoins className="h-4 w-4 mr-2" />
            Confirm Settle Up
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
