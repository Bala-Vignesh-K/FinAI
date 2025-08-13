"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, X } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { GroupSelectionDialog } from "./group-selection-dialog"

interface Group {
  id: string
  name: string
  description: string | null
  created_by: string
  created_at: string
}

interface GroupMember {
  id: string
  group_id: string
  user_id: string
  is_admin: boolean
  joined_at: string
  user_profiles: {
    full_name: string
    email: string
  }
}

interface Participant {
  id: string
  name: string
  email: string
  selected: boolean
  amount: number
  percentage: number
  shares: number
}

interface SplitExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
  transaction?: {
    id: string
    description: string
    amount: number
    date: string
  } | null
  selectedGroupId?: string | null
}

export function SplitExpenseDialog({
  isOpen,
  onClose,
  onCreated,
  transaction,
  selectedGroupId,
}: SplitExpenseDialogProps) {
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState<Date>(new Date())
  const [paidBy, setPaidBy] = useState("")
  const [splitMethod, setSplitMethod] = useState<"equal" | "amounts" | "percent" | "shares">("equal")
  const [participants, setParticipants] = useState<Participant[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [currentGroupId, setCurrentGroupId] = useState<string | null>(selectedGroupId || null)
  const [showGroupSelection, setShowGroupSelection] = useState(false)
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  // Initialize form with transaction data if provided
  useEffect(() => {
    if (transaction) {
      setDescription(transaction.description || "")
      setAmount(transaction.amount?.toString() || "")

      // Format date properly
      if (transaction.date) {
        const transactionDate = new Date(transaction.date)
        if (!isNaN(transactionDate.getTime())) {
          setDate(transactionDate)
        }
      }
    } else {
      setDescription("")
      setAmount("")
      setDate(new Date())
    }
  }, [transaction])

  // Load user's groups
  useEffect(() => {
    if (isOpen) {
      loadGroups()
    }
  }, [isOpen])

  // Load group members when group is selected
  useEffect(() => {
    if (currentGroupId) {
      loadGroupMembers()
    }
  }, [currentGroupId])

  const loadGroups = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      const { data: groupsData, error } = await supabase
        .from("split_group_members")
        .select(`
          split_groups (
            id,
            name,
            description,
            created_by,
            created_at
          )
        `)
        .eq("user_id", user.id)

      if (error) {
        console.error("Error loading groups:", error)
        toast.error("Failed to load groups")
        return
      }

      const userGroups = groupsData?.map((item: any) => item.split_groups).filter(Boolean) || []
      setGroups(userGroups)

      // If no group is selected and user has groups, show group selection
      if (!currentGroupId && userGroups.length > 0) {
        setShowGroupSelection(true)
      }
    } catch (error) {
      console.error("Error loading groups:", error)
      toast.error("Failed to load groups")
    }
  }

  const loadGroupMembers = async () => {
    if (!currentGroupId) return

    try {
      // First get the group members with their user IDs
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, mobile_number")
        .eq("group_id", currentGroupId)

      if (membersError) {
        console.error("Error loading group members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      if (!members || members.length === 0) {
        setParticipants([])
        return
      }

      // Then get the user profiles for these members
      const userIds = members.map((m) => m.user_id)
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name, email")
        .in("user_id", userIds)

      if (profilesError) {
        console.error("Error loading user profiles:", profilesError)
        toast.error("Failed to load user profiles")
        return
      }

      // Combine the data
      const memberParticipants: Participant[] = members
        .map((member: any) => {
          const profile = profiles?.find((p) => p.user_id === member.user_id)
          return {
            id: member.user_id,
            name: profile?.full_name || "Unknown User",
            email: profile?.email || "",
            selected: true,
            amount: 0,
            percentage: 0,
            shares: 1,
          }
        })
        .sort((a, b) => a.name.localeCompare(b.name))

      setParticipants(memberParticipants)

      // Set the first member as paid by default
      if (memberParticipants.length > 0) {
        setPaidBy(memberParticipants[0].id)
      }

      // Calculate initial split
      calculateEqualSplit(memberParticipants)
    } catch (error) {
      console.error("Error loading group members:", error)
      toast.error("Failed to load group members")
    }
  }

  const calculateEqualSplit = (participantsList: Participant[] = participants) => {
    const totalAmount = Number.parseFloat(amount) || 0
    const selectedParticipants = participantsList.filter((p) => p.selected)
    const splitAmount = selectedParticipants.length > 0 ? totalAmount / selectedParticipants.length : 0

    const updatedParticipants = participantsList.map((participant) => ({
      ...participant,
      amount: participant.selected ? splitAmount : 0,
      percentage: participant.selected ? 100 / selectedParticipants.length : 0,
      shares: participant.selected ? 1 : 0,
    }))

    setParticipants(updatedParticipants)
  }

  const handleParticipantToggle = (participantId: string, checked: boolean) => {
    const updatedParticipants = participants.map((p) => (p.id === participantId ? { ...p, selected: checked } : p))
    setParticipants(updatedParticipants)

    // Recalculate split based on current method
    if (splitMethod === "equal") {
      calculateEqualSplit(updatedParticipants)
    } else if (splitMethod === "percent") {
      calculatePercentSplit(updatedParticipants)
    } else if (splitMethod === "shares") {
      calculateSharesSplit(updatedParticipants)
    }
  }

  const handleAmountChange = (participantId: string, newAmount: string) => {
    const updatedParticipants = participants.map((p) =>
      p.id === participantId ? { ...p, amount: Number.parseFloat(newAmount) || 0 } : p,
    )
    setParticipants(updatedParticipants)
  }

  const handlePercentChange = (participantId: string, newPercent: string) => {
    const percentage = Number.parseFloat(newPercent) || 0
    const totalAmount = Number.parseFloat(amount) || 0
    const calculatedAmount = (totalAmount * percentage) / 100

    const updatedParticipants = participants.map((p) =>
      p.id === participantId ? { ...p, percentage, amount: calculatedAmount } : p,
    )
    setParticipants(updatedParticipants)
  }

  const handleSharesChange = (participantId: string, newShares: string) => {
    const shares = newShares === "" ? 1 : Number.parseInt(newShares) || 0

    // Only unselect if shares is explicitly 0
    const shouldBeSelected = shares > 0

    const updatedParticipants = participants.map((p) =>
      p.id === participantId ? { ...p, shares, selected: shouldBeSelected } : p,
    )

    setParticipants(updatedParticipants)
    calculateSharesSplit(updatedParticipants)
  }

  const calculatePercentSplit = (participantsList: Participant[] = participants) => {
    const totalAmount = Number.parseFloat(amount) || 0
    const selectedParticipants = participantsList.filter((p) => p.selected)
    const equalPercent = selectedParticipants.length > 0 ? 100 / selectedParticipants.length : 0

    const updatedParticipants = participantsList.map((participant) => ({
      ...participant,
      percentage: participant.selected ? equalPercent : 0,
      amount: participant.selected ? (totalAmount * equalPercent) / 100 : 0,
    }))

    setParticipants(updatedParticipants)
  }

  const calculateSharesSplit = (participantsList: Participant[] = participants) => {
    const totalAmount = Number.parseFloat(amount) || 0
    const selectedParticipants = participantsList.filter((p) => p.selected)
    const totalShares = selectedParticipants.reduce((sum, p) => sum + p.shares, 0)

    const updatedParticipants = participantsList.map((participant) => ({
      ...participant,
      amount: participant.selected && totalShares > 0 ? (totalAmount * participant.shares) / totalShares : 0,
    }))

    setParticipants(updatedParticipants)
  }

  const handleSplitMethodChange = (method: "equal" | "amounts" | "percent" | "shares") => {
    setSplitMethod(method)

    if (method === "equal") {
      calculateEqualSplit()
    } else if (method === "percent") {
      calculatePercentSplit()
    } else if (method === "shares") {
      calculateSharesSplit()
    }
  }

  const getTotalAmount = () => {
    return participants.filter((p) => p.selected).reduce((sum, p) => sum + p.amount, 0)
  }

  const getTotalPercentage = () => {
    return participants.filter((p) => p.selected).reduce((sum, p) => sum + p.percentage, 0)
  }

  const getTotalShares = () => {
    return participants.filter((p) => p.selected).reduce((sum, p) => sum + p.shares, 0)
  }

  const getValidationMessage = () => {
    const expenseAmount = Number.parseFloat(amount) || 0
    const selectedParticipants = participants.filter((p) => p.selected)

    if (selectedParticipants.length === 0) {
      return "Please select at least one participant"
    }

    if (splitMethod === "percent") {
      const totalPercent = getTotalPercentage()
      if (Math.abs(totalPercent - 100) > 0.01) {
        return `Total percentage must equal 100% (currently ${totalPercent.toFixed(1)}%)`
      }
    } else if (splitMethod === "shares") {
      const totalShares = getTotalShares()
      if (totalShares === 0) {
        return "Total shares must be greater than 0"
      }
    } else if (splitMethod === "amounts") {
      const totalAmount = getTotalAmount()
      if (Math.abs(totalAmount - expenseAmount) > 0.01) {
        return `Total amounts must equal expense amount (₹${totalAmount.toFixed(2)} vs ₹${expenseAmount.toFixed(2)})`
      }
    }

    return null
  }

  const isValid = () => {
    // Check all required fields
    if (!description.trim()) {
      console.log("Description is missing")
      return false
    }

    if (!amount || Number.parseFloat(amount) <= 0) {
      console.log("Amount is missing or invalid")
      return false
    }

    if (!paidBy) {
      console.log("Paid by is missing")
      return false
    }

    if (!currentGroupId) {
      console.log("Group is not selected")
      return false
    }

    const selectedParticipants = participants.filter((p) => p.selected)
    if (selectedParticipants.length === 0) {
      console.log("No participants selected")
      return false
    }

    const validationMessage = getValidationMessage()
    if (validationMessage) {
      console.log("Validation failed:", validationMessage)
      return false
    }

    return true
  }

  const handleSubmit = async () => {
    console.log("Submit clicked - validating fields...")
    console.log("Description:", description)
    console.log("Amount:", amount)
    console.log("Paid by:", paidBy)
    console.log("Current group ID:", currentGroupId)
    console.log(
      "Selected participants:",
      participants.filter((p) => p.selected),
    )

    if (!isValid()) {
      toast.error("Please fill in all required fields and ensure split is valid")
      return
    }

    setLoading(true)
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      const selectedParticipants = participants.filter((p) => p.selected)

      const splitData = {
        group_id: currentGroupId,
        description: description.trim(),
        amount: Number.parseFloat(amount),
        paid_by: paidBy,
        date: format(date, "yyyy-MM-dd"),
        split_method: splitMethod,
        participants: selectedParticipants.map((p) => ({
          user_id: p.id,
          amount: p.amount,
          percentage: splitMethod === "percent" ? p.percentage : null,
          shares: splitMethod === "shares" ? p.shares : null,
        })),
        original_expense_id: transaction?.id || null,
      }

      console.log("Sending split data:", splitData)

      const response = await fetch("/api/split/create-split", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(splitData),
      })

      const responseData = await response.json()
      console.log("API response:", responseData)

      if (!response.ok) {
        throw new Error(responseData.error || "Failed to create split")
      }

      toast.success("Split created successfully!")
      onCreated()
      onClose()
    } catch (error) {
      console.error("Error saving split:", error)
      toast.error(`Error saving split: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setLoading(false)
    }
  }

  const handleGroupSelected = (groupId: string) => {
    setCurrentGroupId(groupId)
    setShowGroupSelection(false)
  }

  const selectedGroup = groups.find((g) => g.id === currentGroupId)

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Create Split</span>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Group Selection */}
            {selectedGroup && (
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{selectedGroup.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedGroup.description}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setShowGroupSelection(true)}>
                  Change Group
                </Button>
              </div>
            )}

            {!selectedGroup && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">Please select a group to continue</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 bg-transparent"
                  onClick={() => setShowGroupSelection(true)}
                >
                  Select Group
                </Button>
              </div>
            )}

            {/* Basic Details */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter expense description"
                  className="[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  style={{ MozAppearance: "textfield" }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₹) *</Label>
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  style={{ MozAppearance: "textfield" }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, "PPP") : <span>Pick a date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar mode="single" selected={date} onSelect={(date) => date && setDate(date)} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label htmlFor="paidBy">Paid by *</Label>
                <Select value={paidBy} onValueChange={setPaidBy}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select who paid" />
                  </SelectTrigger>
                  <SelectContent>
                    {participants.map((participant) => (
                      <SelectItem key={participant.id} value={participant.id}>
                        {participant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Split Method */}
            <div className="space-y-3">
              <Label>Split method</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={splitMethod === "equal" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("equal")}
                  className="flex-1"
                >
                  Equal
                </Button>
                <Button
                  type="button"
                  variant={splitMethod === "amounts" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("amounts")}
                  className="flex-1"
                >
                  Amounts
                </Button>
                <Button
                  type="button"
                  variant={splitMethod === "percent" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("percent")}
                  className="flex-1"
                >
                  Percent
                </Button>
                <Button
                  type="button"
                  variant={splitMethod === "shares" ? "default" : "outline"}
                  onClick={() => handleSplitMethodChange("shares")}
                  className="flex-1"
                >
                  Shares
                </Button>
              </div>
            </div>

            {/* Participants */}
            <div className="space-y-3">
              <Label>Split with</Label>
              <div className="space-y-3">
                {participants.map((participant) => (
                  <div key={participant.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        checked={participant.selected}
                        onCheckedChange={(checked) => handleParticipantToggle(participant.id, !!checked)}
                      />
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {participant.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{participant.name}</p>
                        <p className="text-xs text-muted-foreground">{participant.email}</p>
                      </div>
                    </div>
                    {participant.selected && (
                      <div className="flex items-center space-x-2">
                        {splitMethod === "amounts" && (
                          <>
                            <Input
                              type="number"
                              value={participant.amount.toFixed(2)}
                              onChange={(e) => handleAmountChange(participant.id, e.target.value)}
                              className="w-20 text-right [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              style={{ MozAppearance: "textfield" }}
                              onFocus={(e) => e.target.select()}
                            />
                            <span className="text-sm">₹</span>
                          </>
                        )}
                        {splitMethod === "percent" && (
                          <>
                            <Input
                              type="number"
                              value={participant.percentage.toFixed(1)}
                              onChange={(e) => handlePercentChange(participant.id, e.target.value)}
                              className="w-20 text-right [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              style={{ MozAppearance: "textfield" }}
                              onFocus={(e) => e.target.select()}
                            />
                            <span className="text-sm">%</span>
                          </>
                        )}
                        {splitMethod === "shares" && (
                          <>
                            <Input
                              type="number"
                              min="0"
                              step="1"
                              value={participant.shares}
                              onChange={(e) => handleSharesChange(participant.id, e.target.value)}
                              className="w-20 text-right [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              style={{ MozAppearance: "textfield" }}
                              onFocus={(e) => e.target.select()}
                            />
                            <span className="text-sm">shares</span>
                          </>
                        )}
                        {splitMethod === "equal" && (
                          <span className="text-sm font-medium">₹{participant.amount.toFixed(2)}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="p-3 bg-muted rounded-lg">
              {splitMethod === "amounts" && (
                <p className="text-sm">
                  Total: ₹{Number.parseFloat(amount || "0").toFixed(2)} | Allocated: ₹{getTotalAmount().toFixed(2)} |
                  Remaining: ₹{(Number.parseFloat(amount || "0") - getTotalAmount()).toFixed(2)}
                </p>
              )}
              {splitMethod === "percent" && (
                <p className="text-sm">
                  Total: 100% | Allocated: {getTotalPercentage().toFixed(1)}% | Remaining:{" "}
                  {(100 - getTotalPercentage()).toFixed(1)}%
                </p>
              )}
              {splitMethod === "shares" && <p className="text-sm">Total shares: {getTotalShares()}</p>}
              {splitMethod === "equal" && (
                <p className="text-sm">Split equally among {participants.filter((p) => p.selected).length} people</p>
              )}
            </div>

            {/* Validation Message */}
            {getValidationMessage() && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{getValidationMessage()}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={!isValid() || loading} className="flex-1">
                {loading ? "Creating..." : "Create Split"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <GroupSelectionDialog
        isOpen={showGroupSelection}
        onClose={() => setShowGroupSelection(false)}
        onGroupSelected={handleGroupSelected}
        groups={groups}
      />
    </>
  )
}
