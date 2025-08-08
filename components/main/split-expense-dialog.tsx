"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Calendar, Users, Plus, Minus, DollarSign } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { Expense } from "@/app/(main)/insights/page"
import { useRouter } from "next/navigation"

interface Group {
  id: string
  name: string
  description: string
  member_count: number
}

interface GroupMember {
  id: string
  user_id: string
  user_name: string
  mobile_number: string
}

interface SplitParticipant {
  user_id: string
  user_name: string
  amount: number
  isSelected: boolean
}

interface SplitExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Expense | null
  selectedGroup: Group | null
}

export function SplitExpenseDialog({ isOpen, onClose, transaction, selectedGroup }: SplitExpenseDialogProps) {
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [expenseDate, setExpenseDate] = useState("")
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([])
  const [participants, setParticipants] = useState<SplitParticipant[]>([])
  const [paidBy, setPaidBy] = useState("")
  const [splitType, setSplitType] = useState<"equal" | "custom">("equal")
  const [loading, setLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    if (isOpen && transaction) {
      setDescription(transaction.category || transaction.spend_category || "")
      setAmount(transaction.amount.toString())
      setExpenseDate(transaction.date.split('T')[0])
    } else if (isOpen && !transaction) {
      // For new splits, set current date
      setExpenseDate(new Date().toISOString().split('T')[0])
    }
  }, [isOpen, transaction])

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name")
          .eq("id", user.id)
          .single()
        
        setCurrentUser({
          id: user.id,
          name: profile?.full_name || "You"
        })
        setPaidBy(user.id)
      }
    }
    getCurrentUser()
  }, [])

  useEffect(() => {
    if (isOpen && selectedGroup) {
      fetchGroupMembers()
    }
  }, [isOpen, selectedGroup])

  const fetchGroupMembers = async () => {
    if (!selectedGroup) return

    try {
      console.log("Fetching members for group:", selectedGroup.id)

      const { data, error } = await supabase
        .from("split_group_members")
        .select("id, user_id, user_name, mobile_number")
        .eq("group_id", selectedGroup.id)

      if (error) {
        console.error("Error fetching group members:", error)
        throw error
      }

      console.log("Group members:", data)

      setGroupMembers(data || [])
      
      // Initialize participants
      const initialParticipants = data?.map(member => ({
        user_id: member.user_id,
        user_name: member.user_name,
        amount: 0,
        isSelected: true
      })) || []

      setParticipants(initialParticipants)
    } catch (error) {
      console.error("Error fetching group members:", error)
      toast.error("Failed to load group members")
    }
  }

  const calculateEqualSplit = () => {
    const totalAmount = parseFloat(amount) || 0
    const selectedParticipants = participants.filter(p => p.isSelected)
    const splitAmount = selectedParticipants.length > 0 ? totalAmount / selectedParticipants.length : 0

    setParticipants(prev => prev.map(p => ({
      ...p,
      amount: p.isSelected ? Math.round(splitAmount * 100) / 100 : 0
    })))
  }

  useEffect(() => {
    if (splitType === "equal") {
      calculateEqualSplit()
    }
  }, [amount, splitType, participants.map(p => p.isSelected).join(',')])

  const handleParticipantToggle = (userId: string) => {
    setParticipants(prev => prev.map(p => 
      p.user_id === userId ? { ...p, isSelected: !p.isSelected } : p
    ))
  }

  const handleCustomAmountChange = (userId: string, newAmount: string) => {
    const numAmount = parseFloat(newAmount) || 0
    setParticipants(prev => prev.map(p => 
      p.user_id === userId ? { ...p, amount: numAmount } : p
    ))
  }

  const getTotalSplitAmount = () => {
    return participants.reduce((sum, p) => sum + (p.isSelected ? p.amount : 0), 0)
  }

  const handleCreateSplit = async () => {
    if (!currentUser || !selectedGroup) return

    const selectedParticipants = participants.filter(p => p.isSelected)
    if (selectedParticipants.length === 0) {
      toast.error("Please select at least one participant")
      return
    }

    if (!description.trim()) {
      toast.error("Please enter a description")
      return
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error("Please enter a valid amount")
      return
    }

    const totalAmount = parseFloat(amount)
    const splitTotal = getTotalSplitAmount()

    if (Math.abs(totalAmount - splitTotal) > 0.01) {
      toast.error("Split amounts don't match the total amount")
      return
    }

    setLoading(true)
    try {
      console.log("Creating split expense...")

      // Get paid by user name
      const paidByMember = groupMembers.find(m => m.user_id === paidBy)
      const paidByName = paidBy === currentUser.id ? currentUser.name : (paidByMember?.user_name || "Unknown")

      // Create the split expense
      const { data: splitExpense, error: splitError } = await supabase
        .from("split_expenses")
        .insert({
          group_id: selectedGroup.id,
          original_expense_id: transaction?.id || null,
          description: description.trim(),
          total_amount: totalAmount,
          paid_by: paidBy,
          paid_by_name: paidByName,
          expense_date: expenseDate,
          created_by: currentUser.id
        })
        .select()
        .single()

      if (splitError) {
        console.error("Split expense creation error:", splitError)
        throw splitError
      }

      console.log("Split expense created:", splitExpense)

      // Create participants
      const participantInserts = selectedParticipants.map(p => ({
        split_expense_id: splitExpense.id,
        user_id: p.user_id,
        user_name: p.user_name,
        amount_owed: p.amount,
        is_settled: false
      }))

      console.log("Creating participants:", participantInserts)

      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .insert(participantInserts)

      if (participantsError) {
        console.error("Participants creation error:", participantsError)
        throw participantsError
      }

      console.log("Participants created successfully")

      toast.success("Expense split successfully!")
      
      // Reset form
      setDescription("")
      setAmount("")
      setExpenseDate("")
      setParticipants([])
      
      onClose()
      
      // Navigate to split tab
      router.push("/split")
    } catch (error) {
      console.error("Error creating split:", error)
      toast.error("Failed to create split")
    } finally {
      setLoading(false)
    }
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg mx-auto bg-background border border-gray-800 max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Split Expense
            {selectedGroup && <Badge variant="outline">{selectedGroup.name}</Badge>}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-4">
          <div className="space-y-6">
            {/* Expense Details */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What was this expense for?"
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount">Amount (₹) *</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="mt-1"
                    step="0.01"
                  />
                </div>
                <div>
                  <Label htmlFor="date">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Paid by *</Label>
                <Select value={paidBy} onValueChange={setPaidBy}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Who paid?" />
                  </SelectTrigger>
                  <SelectContent>
                    {currentUser && (
                      <SelectItem value={currentUser.id}>You</SelectItem>
                    )}
                    {groupMembers.filter(m => m.user_id !== currentUser?.id).map((member) => (
                      <SelectItem key={member.user_id} value={member.user_id}>
                        {member.user_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Split Configuration */}
            <div className="space-y-4">
              <div>
                <Label>Split Type</Label>
                <Select value={splitType} onValueChange={(value: "equal" | "custom") => setSplitType(value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equal">Split Equally</SelectItem>
                    <SelectItem value="custom">Custom Amounts</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Split with</Label>
                <div className="mt-2 space-y-3">
                  {participants.map((participant) => (
                    <div key={participant.user_id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={participant.isSelected}
                          onCheckedChange={() => handleParticipantToggle(participant.user_id)}
                        />
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {getInitials(participant.user_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{participant.user_name}</span>
                      </div>
                      
                      {participant.isSelected && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">₹</span>
                          {splitType === "custom" ? (
                            <Input
                              type="number"
                              value={participant.amount}
                              onChange={(e) => handleCustomAmountChange(participant.user_id, e.target.value)}
                              className="w-20 h-8"
                              step="0.01"
                            />
                          ) : (
                            <span className="font-medium w-20 text-right">
                              {participant.amount.toFixed(2)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Split Summary */}
              <div className="bg-muted/30 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Total Amount:</span>
                  <span className="font-bold">₹{parseFloat(amount || "0").toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <span className="font-medium">Split Total:</span>
                  <span className={`font-bold ${Math.abs(parseFloat(amount || "0") - getTotalSplitAmount()) > 0.01 ? "text-red-500" : "text-green-500"}`}>
                    ₹{getTotalSplitAmount().toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="flex gap-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button 
            onClick={handleCreateSplit} 
            disabled={loading || participants.filter(p => p.isSelected).length === 0 || !description.trim() || !amount}
            className="flex-1 bg-purple-600 hover:bg-purple-700"
          >
            {loading ? "Creating..." : "Create Split"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
