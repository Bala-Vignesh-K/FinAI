"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Users, Calendar, Loader2 } from "lucide-react"
import { GroupSelectionDialog } from "./group-selection-dialog"

interface Transaction {
  id: string
  description: string
  amount: number
  date: string
}

interface GroupMember {
  user_id: string
  user_name: string
  mobile_number: string
}

interface Participant {
  userId: string
  userName: string
  amount: number
  isSelected: boolean
}

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by: string
  paid_by_name: string
  expense_date: string
  original_expense_id: string | null
}

interface SplitExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
  transaction: Transaction | null
  selectedGroupId: string | null
  editingExpense?: GroupExpense | null
}

export function SplitExpenseDialog({
  isOpen,
  onClose,
  onCreated,
  transaction,
  selectedGroupId,
  editingExpense = null,
}: SplitExpenseDialogProps) {
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState("")
  const [selectedGroup, setSelectedGroup] = useState<string>("")
  const [paidBy, setPaidBy] = useState<string>("")
  const [splitMethod, setSplitMethod] = useState<"equal" | "amount" | "percent">("amount")
  const [participants, setParticipants] = useState<Participant[]>([])
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([])
  const [loading, setLoading] = useState(false)
  const [showGroupSelection, setShowGroupSelection] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen) {
      loadCurrentUser()
      if (transaction) {
        setDescription(transaction.description)
        setAmount(transaction.amount.toString())
        setDate(transaction.date)
      } else if (editingExpense) {
        // When editing, always use amount method and load actual amounts
        setDescription(editingExpense.description)
        setAmount(editingExpense.total_amount.toString())
        setDate(editingExpense.expense_date)
        setPaidBy(editingExpense.paid_by)
        setSplitMethod("amount") // Always show amounts when editing
        loadEditingExpenseData()
      } else {
        // Reset for new expense
        setDescription("")
        setAmount("")
        setDate(new Date().toISOString().split("T")[0])
        setSplitMethod("amount")
      }

      if (selectedGroupId) {
        setSelectedGroup(selectedGroupId)
        loadGroupMembers(selectedGroupId)
      }
    }
  }, [isOpen, transaction, editingExpense, selectedGroupId])

  const loadCurrentUser = async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      toast.error("Please log in to continue")
      return
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .single()

    if (profileError || !profile) {
      toast.error("Failed to load user profile")
      return
    }

    setCurrentUser({ id: user.id, name: profile.full_name })
    setPaidBy(user.id)
  }

  const loadEditingExpenseData = async () => {
    if (!editingExpense?.original_expense_id) return

    try {
      // Load participants using original_expense_id
      const { data: participantData, error: participantError } = await supabase
        .from("split_expense_participants")
        .select("user_id, user_name, amount_owed")
        .eq("split_expense_id", editingExpense.original_expense_id)

      if (participantError) {
        console.error("Error loading participants:", participantError)
        return
      }

      // Convert to participant format with actual amounts
      const loadedParticipants: Participant[] =
        participantData?.map((p) => ({
          userId: p.user_id,
          userName: p.user_name,
          amount: p.amount_owed, // Use actual amount from database
          isSelected: true,
        })) || []

      setParticipants(loadedParticipants)
    } catch (error) {
      console.error("Error loading editing expense data:", error)
    }
  }

  const loadGroupMembers = async (groupId: string) => {
    try {
      const { data: members, error } = await supabase
        .from("split_group_members")
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)
        .order("user_name")

      if (error) {
        console.error("Error loading group members:", error)
        toast.error("Failed to load group members")
        return
      }

      setGroupMembers(members || [])

      // Initialize participants if not editing
      if (!editingExpense) {
        const initialParticipants: Participant[] = (members || []).map((member) => ({
          userId: member.user_id,
          userName: member.user_name,
          amount: 0,
          isSelected: false,
        }))
        setParticipants(initialParticipants)
      }
    } catch (error) {
      console.error("Error loading group members:", error)
      toast.error("Failed to load group members")
    }
  }

  const handleGroupSelect = (groupId: string) => {
    setSelectedGroup(groupId)
    setShowGroupSelection(false)
    loadGroupMembers(groupId)
  }

  const handleParticipantToggle = (userId: string) => {
    setParticipants((prev) => {
      const updated = prev.map((p) => (p.userId === userId ? { ...p, isSelected: !p.isSelected } : p))

      // Recalculate amounts based on current method
      if (splitMethod === "equal") {
        const selectedCount = updated.filter((p) => p.isSelected).length
        const amountPerPerson = selectedCount > 0 ? Number.parseFloat(amount || "0") / selectedCount : 0

        return updated.map((p) => ({
          ...p,
          amount: p.isSelected ? amountPerPerson : 0,
        }))
      }

      return updated
    })
  }

  const handleAmountChange = (userId: string, newAmount: string) => {
    const numAmount = Number.parseFloat(newAmount) || 0
    setParticipants((prev) =>
      prev.map((p) => (p.userId === userId ? { ...p, amount: numAmount, isSelected: numAmount > 0 } : p)),
    )
  }

  const handlePercentChange = (userId: string, newPercent: string) => {
    const percent = Number.parseFloat(newPercent) || 0
    const totalAmount = Number.parseFloat(amount || "0")
    const calculatedAmount = (percent / 100) * totalAmount

    setParticipants((prev) =>
      prev.map((p) => (p.userId === userId ? { ...p, amount: calculatedAmount, isSelected: calculatedAmount > 0 } : p)),
    )
  }

  const handleSplitMethodChange = (method: "equal" | "amount" | "percent") => {
    setSplitMethod(method)

    if (method === "equal") {
      const selectedParticipants = participants.filter((p) => p.isSelected)
      const amountPerPerson =
        selectedParticipants.length > 0 ? Number.parseFloat(amount || "0") / selectedParticipants.length : 0

      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          amount: p.isSelected ? amountPerPerson : 0,
        })),
      )
    } else if (method === "amount") {
      // Keep current amounts but ensure selection state matches
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          isSelected: p.amount > 0,
        })),
      )
    } else if (method === "percent") {
      // Convert amounts to percentages
      const totalAmount = Number.parseFloat(amount || "0")
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          amount: totalAmount > 0 ? (p.amount / totalAmount) * 100 : 0,
        })),
      )
    }
  }

  const handleSubmit = async () => {
    if (!description.trim() || !amount || !selectedGroup || !paidBy) {
      toast.error("Please fill in all required fields")
      return
    }

    const selectedParticipants = participants.filter((p) => p.isSelected && p.amount > 0)
    if (selectedParticipants.length === 0) {
      toast.error("Please select at least one participant")
      return
    }

    // Convert percentages to amounts if needed
    let finalParticipants = selectedParticipants
    if (splitMethod === "percent") {
      const totalAmount = Number.parseFloat(amount)
      finalParticipants = selectedParticipants.map((p) => ({
        ...p,
        amount: (p.amount / 100) * totalAmount,
      }))
    }

    // Validate total amounts
    const totalParticipantAmount = finalParticipants.reduce((sum, p) => sum + p.amount, 0)
    const expenseAmount = Number.parseFloat(amount)

    if (Math.abs(totalParticipantAmount - expenseAmount) > 0.01) {
      toast.error("Participant amounts must equal the total expense amount")
      return
    }

    setLoading(true)

    try {
      const paidByMember = groupMembers.find((m) => m.user_id === paidBy)

      const requestBody = {
        description: description.trim(),
        totalAmount: expenseAmount,
        groupId: selectedGroup,
        paidBy,
        paidByName: paidByMember?.user_name || currentUser?.name || "",
        expenseDate: date,
        participants: finalParticipants.map((p) => ({
          userId: p.userId,
          userName: p.userName,
          amount: p.amount,
        })),
        originalExpenseId: transaction?.id || null, // Use transaction ID if splitting existing expense
      }

      const endpoint = editingExpense ? "/api/split/update-split" : "/api/split/create-split"
      const method = "POST"

      if (editingExpense) {
        requestBody.expenseId = editingExpense.id
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to save split")
      }

      toast.success(editingExpense ? "Split updated successfully" : "Split created successfully")
      onCreated()
      handleClose()
    } catch (error) {
      console.error("Error saving split:", error)
      toast.error(error instanceof Error ? error.message : "Failed to save split")
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setDescription("")
    setAmount("")
    setDate("")
    setSelectedGroup("")
    setPaidBy("")
    setSplitMethod("amount")
    setParticipants([])
    setGroupMembers([])
    onClose()
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getTotalAmount = () => {
    return participants.filter((p) => p.isSelected).reduce((sum, p) => sum + p.amount, 0)
  }

  const getRemainingAmount = () => {
    const total = Number.parseFloat(amount || "0")
    const allocated = getTotalAmount()
    return total - allocated
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl mx-auto bg-background">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-money-green-500" />
              {editingExpense ? "Edit Split" : "Create Split"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Basic Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter expense description"
                  className="border-money-green-200 focus:border-money-green-500"
                />
              </div>
              <div>
                <Label htmlFor="amount">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="border-money-green-200 focus:border-money-green-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date">Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="pl-10 border-money-green-200 focus:border-money-green-500"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="paidBy">Paid by</Label>
                <Select value={paidBy} onValueChange={setPaidBy}>
                  <SelectTrigger className="border-money-green-200 focus:border-money-green-500">
                    <SelectValue placeholder="Select who paid" />
                  </SelectTrigger>
                  <SelectContent>
                    {groupMembers.map((member) => (
                      <SelectItem key={member.user_id} value={member.user_id}>
                        {member.user_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Group Selection */}
            {!selectedGroupId && (
              <div>
                <Label>Group</Label>
                <Button
                  variant="outline"
                  onClick={() => setShowGroupSelection(true)}
                  className="w-full justify-start border-money-green-200 hover:bg-money-green-50"
                >
                  <Users className="h-4 w-4 mr-2" />
                  {selectedGroup ? "Change Group" : "Select Group"}
                </Button>
              </div>
            )}

            {/* Split Method */}
            <div>
              <Label>Split method</Label>
              <div className="flex gap-2 mt-2">
                <Button
                  variant={splitMethod === "equal" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("equal")}
                  className={
                    splitMethod === "equal"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  Equal
                </Button>
                <Button
                  variant={splitMethod === "amount" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("amount")}
                  className={
                    splitMethod === "amount"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  Amounts
                </Button>
                <Button
                  variant={splitMethod === "percent" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("percent")}
                  className={
                    splitMethod === "percent"
                      ? "bg-money-green-500 hover:bg-money-green-600"
                      : "border-money-green-200 hover:bg-money-green-50"
                  }
                >
                  Percent
                </Button>
              </div>
            </div>

            {/* Participants */}
            {groupMembers.length > 0 && (
              <div>
                <Label>Split with</Label>
                <div className="space-y-3 mt-2 max-h-60 overflow-y-auto">
                  {participants.map((participant) => (
                    <div key={participant.userId} className="flex items-center gap-3 p-3 bg-muted/20 rounded-lg">
                      <Checkbox
                        checked={participant.isSelected}
                        onCheckedChange={() => handleParticipantToggle(participant.userId)}
                        className="border-money-green-500 data-[state=checked]:bg-money-green-500"
                      />
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-money-green-100 text-money-green-600 text-xs">
                          {getInitials(participant.userName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{participant.userName}</p>
                      </div>
                      {participant.isSelected && (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={
                              splitMethod === "percent"
                                ? (participant.amount || 0).toFixed(1)
                                : (participant.amount || 0).toFixed(2)
                            }
                            onChange={(e) => {
                              if (splitMethod === "percent") {
                                handlePercentChange(participant.userId, e.target.value)
                              } else {
                                handleAmountChange(participant.userId, e.target.value)
                              }
                            }}
                            className="w-20 text-right border-money-green-200 focus:border-money-green-500"
                            step={splitMethod === "percent" ? "0.1" : "0.01"}
                            disabled={splitMethod === "equal"}
                          />
                          <span className="text-sm text-muted-foreground">{splitMethod === "percent" ? "%" : "₹"}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Summary */}
                <div className="mt-4 p-3 bg-money-green-50 rounded-lg border border-money-green-200">
                  <div className="flex justify-between text-sm">
                    <span>Total: ₹{Number.parseFloat(amount || "0").toFixed(2)}</span>
                    <span>Allocated: ₹{getTotalAmount().toFixed(2)}</span>
                    <span className={getRemainingAmount() !== 0 ? "text-red-500" : "text-money-green-600"}>
                      Remaining: ₹{getRemainingAmount().toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1 border-money-green-200 hover:bg-money-green-50 bg-transparent"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={loading || !selectedGroup || getRemainingAmount() !== 0}
                className="flex-1 bg-money-green-500 hover:bg-money-green-600"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {editingExpense ? "Updating..." : "Creating..."}
                  </>
                ) : editingExpense ? (
                  "Update Split"
                ) : (
                  "Create Split"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <GroupSelectionDialog
        isOpen={showGroupSelection}
        onClose={() => setShowGroupSelection(false)}
        onSelect={handleGroupSelect}
      />
    </>
  )
}
