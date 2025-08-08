"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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

  const positiveBalances = balances.filter(b => b.balance > 0).sort((a, b) => b.balance - a.balance)
  const negativeBalances = balances.filter(b => b.balance < 0).sort((a, b) => a.balance - b.balance)
  const zeroBalances = balances.filter(b => b.balance === 0)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Group Balances - {groupName}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-96">
          <div className="space-y-4">
            {/* People who are owed money */}
            {positiveBalances.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <h3 className="font-medium text-green-500">Gets Back</h3>
                </div>
                <div className="space-y-2">
                  {positiveBalances.map((balance) => (
                    <div key={balance.user_id} className="flex items-center justify-between p-3 bg-green-500/10 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-green-500/20 text-green-600 text-xs">
                            {getInitials(balance.user_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{balance.user_name}</span>
                      </div>
                      <span className="font-bold text-green-500">
                        +₹{balance.balance.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* People who owe money */}
            {negativeBalances.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <TrendingDown className="h-4 w-4 text-red-500" />
                  <h3 className="font-medium text-red-500">Owes</h3>
                </div>
                <div className="space-y-2">
                  {negativeBalances.map((balance) => (
                    <div key={balance.user_id} className="flex items-center justify-between p-3 bg-red-500/10 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-red-500/20 text-red-600 text-xs">
                            {getInitials(balance.user_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{balance.user_name}</span>
                      </div>
                      <span className="font-bold text-red-500">
                        -₹{Math.abs(balance.balance).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* People with zero balance */}
            {zeroBalances.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Calculator className="h-4 w-4 text-muted-foreground" />
                  <h3 className="font-medium text-muted-foreground">Settled Up</h3>
                </div>
                <div className="space-y-2">
                  {zeroBalances.map((balance) => (
                    <div key={balance.user_id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                            {getInitials(balance.user_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{balance.user_name}</span>
                      </div>
                      <span className="font-medium text-muted-foreground">₹0</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {balances.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Calculator className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No balances to show</p>
                <p className="text-sm">Add some expenses to see balances</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
