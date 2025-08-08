"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Calculator, TrendingUp, TrendingDown } from 'lucide-react'

interface Balance {
  user_id: string
  user_name: string
  balance: number
}

interface BalanceDialogProps {
  isOpen: boolean
  onClose: () => void
  balances: Balance[]
  groupName: string
}

export function BalanceDialog({ isOpen, onClose, balances, groupName }: BalanceDialogProps) {
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const sortedBalances = [...balances].sort((a, b) => b.balance - a.balance)
  const totalOwed = balances.filter(b => b.balance > 0).reduce((sum, b) => sum + b.balance, 0)
  const totalOwes = Math.abs(balances.filter(b => b.balance < 0).reduce((sum, b) => sum + b.balance, 0))

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Group Balances
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{groupName}</p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-500/10 border border-green-500/20 p-3 rounded-lg text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span className="text-xs text-green-600 font-medium">Total Owed</span>
              </div>
              <p className="text-lg font-bold text-green-500">₹{totalOwed.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span className="text-xs text-red-600 font-medium">Total Owes</span>
              </div>
              <p className="text-lg font-bold text-red-500">₹{totalOwes.toLocaleString("en-IN")}</p>
            </div>
          </div>

          {/* Individual Balances */}
          <div>
            <h4 className="font-medium mb-3">Individual Balances</h4>
            <ScrollArea className="max-h-60">
              <div className="space-y-2">
                {sortedBalances.map((balance) => (
                  <div key={balance.user_id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-purple-500/20 text-purple-600">
                          {getInitials(balance.user_name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium text-sm">{balance.user_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold text-sm ${balance.balance >= 0 ? "text-green-500" : "text-red-500"}`}>
                        {balance.balance >= 0 ? "+" : ""}₹{Math.abs(balance.balance).toLocaleString("en-IN")}
                      </span>
                      <Badge variant={balance.balance >= 0 ? "default" : "destructive"} className="text-xs">
                        {balance.balance >= 0 ? "gets back" : "owes"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {balances.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Calculator className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No balances to show</p>
              <p className="text-sm">Add some expenses to see balances</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
