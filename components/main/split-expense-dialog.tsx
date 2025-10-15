"use client"

import { useState, useEffect, useRef } from "react"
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
  percentage: number
  shares: number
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

interface Group {
  id: string
  name: string
  member_count: number
}

function InlineGroupSelection({ onSelect }: { onSelect: (groupId: string) => void }) {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadGroups()
  }, [])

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

      // Find groups where the current user is a member
      const { data: membershipData, error: membershipError } = await supabase
        .from("split_group_members")
        .select(`
          group_id,
          split_groups!inner(
            id,
            name
          )
        `)
        .eq("user_id", user.id)

      if (membershipError) {
        console.error("Error loading groups:", membershipError)
        toast.error("Failed to load groups")
        return
      }

      const formatted: Group[] = []
      for (const membership of membershipData || []) {
        const group = membership.split_groups
        if (!group) continue
        const { count: memberCount } = await supabase
          .from("split_group_members")
          .select("*", { count: "exact", head: true })
          .eq("group_id", group.id)

        formatted.push({ id: group.id, name: group.name, member_count: memberCount || 0 })
      }

      setGroups(formatted)
    } catch (error) {
      console.error("Error loading groups:", error)
      toast.error("Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <Loader2 className="h-5 w-5 animate-spin text-money-green-500" />
      </div>
    )
  }

  if (groups.length === 0) {
    return (
      <div className="text-center p-6 text-muted-foreground">
        <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground/50" />
        <p className="text-sm">No groups found. Create a group first to split expenses.</p>
      </div>
    )
  }

  return (
    <div className="max-h-60 overflow-y-auto space-y-2">
      {groups.map((group) => (
        <Button
          key={group.id}
          variant="outline"
          className="w-full justify-start p-3 h-auto border-money-green-200 hover:bg-money-green-50 bg-transparent"
          onClick={() => onSelect(group.id)}
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-money-green-100 rounded-full">
              <Users className="h-3 w-3 text-money-green-600" />
            </div>
            <div className="text-left">
              <div className="font-medium text-sm">{group.name}</div>
              <div className="text-xs text-muted-foreground">
                {group.member_count} member{group.member_count !== 1 ? "s" : ""}
              </div>
            </div>
          </div>
        </Button>
      ))}
    </div>
  )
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
  const [splitMethod, setSplitMethod] = useState<"equal" | "amount" | "percent" | "shares">("equal")
  const [participants, setParticipants] = useState<Participant[]>([])
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([])
  const [loading, setLoading] = useState(false)
  const [stage, setStage] = useState<"pick-group" | "form">(selectedGroupId ? "form" : "pick-group")
  const transactionDataRef = useRef<{
    description: string
    amount: string
    date: string
  } | null>(null)
  const initializedRef = useRef(false)

  const supabase = createClient()

  useEffect(() => {
    if (!isOpen) {
      initializedRef.current = false
      return
    }
    if (initializedRef.current) return

    loadCurrentUser()

    if (editingExpense) {
      setDescription(editingExpense.description || "")
      setAmount(editingExpense.total_amount.toString() || "")
      setDate(editingExpense.expense_date || "")
      setPaidBy(editingExpense.paid_by || "")
      setSplitMethod("amount")
      loadEditingExpenseData()
    } else if (transaction) {
      const formattedDate = new Date(transaction.date).toISOString().split("T")[0]
      transactionDataRef.current = {
        description: transaction.description || "",
        amount: (transaction.amount ?? 0).toString(),
        date: formattedDate,
      }
      setDescription(transactionDataRef.current.description)
      setAmount(transactionDataRef.current.amount)
      setDate(transactionDataRef.current.date)
      setSplitMethod("equal")
    } else {
      transactionDataRef.current = null
      setDescription("")
      setAmount("")
      setDate(new Date().toISOString().split("T")[0])
      setSplitMethod("equal")
    }

    if (selectedGroupId) setSelectedGroup(selectedGroupId)

    initializedRef.current = true
  }, [isOpen, transaction, editingExpense])

  useEffect(() => {
    if ((selectedGroupId || selectedGroup) && stage === "pick-group") {
      setStage("form")
    }
  }, [selectedGroupId, selectedGroup, stage])

  useEffect(() => {
    if (!isOpen) return
    const gid = selectedGroup || selectedGroupId || ""
    if (!gid) return
    loadGroupMembers(gid)
  }, [isOpen, selectedGroup, selectedGroupId])

  useEffect(() => {
    // Only recalculate if we have participants and an amount
    if (participants.length === 0 || !amount) return

    const totalAmount = Number.parseFloat(amount) || 0

    if (splitMethod === "equal") {
      // Recalculate equal split
      const selectedParticipants = participants.filter((p) => p.isSelected)
      const amountPerPerson = selectedParticipants.length > 0 ? totalAmount / selectedParticipants.length : 0

      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          amount: p.isSelected ? amountPerPerson : 0,
        })),
      )
    } else if (splitMethod === "percent") {
      // Recalculate amounts based on existing percentages
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          amount: p.isSelected ? (totalAmount * p.percentage) / 100 : 0,
        })),
      )
    } else if (splitMethod === "shares") {
      // Recalculate amounts based on existing shares
      const selectedParticipants = participants.filter((p) => p.isSelected)
      const totalShares = selectedParticipants.reduce((sum, p) => sum + p.shares, 0)

      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          amount: p.isSelected && totalShares > 0 ? (totalAmount * p.shares) / totalShares : 0,
        })),
      )
    }
    // Note: For "amount" split method, we don't auto-recalculate as users manually enter amounts
  }, [amount, splitMethod])

  const loadCurrentUser = async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      toast.error("Please log in to continue")
      return
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .single()

    if (profileError || !profile) {
      toast.error("Failed to load user profile")
      return
    }

    setPaidBy(user.id)
  }

  const loadEditingExpenseData = async () => {
    if (!editingExpense?.id) return

    try {
      const { data: participantData, error: participantError } = await supabase
        .from("split_expense_participants")
        .select("user_id, user_name, amount_owed")
        .eq("split_expense_id", editingExpense.id)

      if (participantError) {
        console.error("Error loading participants:", participantError)
        return
      }

      const loadedParticipants: Participant[] =
        participantData?.map((p) => ({
          userId: p.user_id,
          userName: p.user_name,
          amount: p.amount_owed,
          percentage: 0,
          shares: 1,
          isSelected: true,
        })) || []

      setParticipants(loadedParticipants)
    } catch (error) {
      console.error("Error loading editing expense data:", error)
    }
  }

  const loadGroupMembers = async (groupId: string) => {
    try {
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, mobile_number")
        .eq("group_id", groupId)

      if (membersError) {
        console.error("Error loading group members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      if (!members || members.length === 0) {
        setGroupMembers([])
        setParticipants([])
        return
      }

      const userIds = members.map((m) => m.user_id)
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name")
        .in("user_id", userIds)

      if (profilesError) {
        console.error("Error loading user profiles:", profilesError)
        toast.error("Failed to load user profiles")
        return
      }

      const combinedMembers: GroupMember[] = members
        .map((member) => {
          const profile = profiles?.find((p) => p.user_id === member.user_id)
          return {
            user_id: member.user_id,
            user_name: profile?.full_name || "Unknown User",
            mobile_number: member.mobile_number || "",
          }
        })
        .sort((a, b) => a.user_name.localeCompare(b.user_name))

      setGroupMembers(combinedMembers)

      if (transactionDataRef.current && !editingExpense) {
        setDescription(transactionDataRef.current.description)
        setAmount(transactionDataRef.current.amount)
        setDate(transactionDataRef.current.date)
      }

      if (!editingExpense) {
        // Pre-select everyone and, if equal split with amount present, distribute equally now
        const preSelected = combinedMembers.map((member) => ({
          userId: member.user_id,
          userName: member.user_name,
          amount: 0,
          percentage: 0,
          shares: 1,
          isSelected: true,
        }))
        const total = Number.parseFloat((transactionDataRef.current?.amount || amount || "0").toString()) || 0
        const per = preSelected.length > 0 ? total / preSelected.length : 0
        setParticipants(preSelected.map((p) => ({ ...p, amount: splitMethod === "equal" ? per : 0 })))
      }
    } catch (error) {
      console.error("Error loading group members:", error)
      toast.error("Failed to load group members")
    }
  }

  const handleGroupSelect = (groupId: string) => {
    setSelectedGroup(groupId)
    loadGroupMembers(groupId)
    setStage("form")
  }

  const handleParticipantToggle = (userId: string) => {
    setParticipants((prev) => {
      const updated = prev.map((p) => (p.userId === userId ? { ...p, isSelected: !p.isSelected } : p))

      if (splitMethod === "equal") {
        const selectedCount = updated.filter((p) => p.isSelected).length
        const amountPerPerson = selectedCount > 0 ? Number.parseFloat(amount || "0") / selectedCount : 0

        return updated.map((p) => ({
          ...p,
          amount: p.isSelected ? amountPerPerson : 0,
        }))
      } else if (splitMethod === "percent") {
        const selectedCount = updated.filter((p) => p.isSelected).length
        const percentPerPerson = selectedCount > 0 ? 100 / selectedCount : 0

        return updated.map((p) => ({
          ...p,
          percentage: p.isSelected ? percentPerPerson : 0,
          amount: p.isSelected ? (Number.parseFloat(amount || "0") * percentPerPerson) / 100 : 0,
        }))
      } else if (splitMethod === "shares") {
        const selectedParticipants = updated.filter((p) => p.isSelected)
        const totalShares = selectedParticipants.reduce((sum, p) => sum + p.shares, 0)
        const totalAmount = Number.parseFloat(amount || "0")

        return updated.map((p) => ({
          ...p,
          amount: p.isSelected && totalShares > 0 ? (totalAmount * p.shares) / totalShares : 0,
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
      prev.map((p) =>
        p.userId === userId ? { ...p, percentage: percent, amount: calculatedAmount, isSelected: percent > 0 } : p,
      ),
    )
  }

  const handleSharesChange = (userId: string, newShares: string) => {
    const shares = newShares === "" ? 1 : Number.parseInt(newShares) || 0
    const shouldBeSelected = shares > 0

    setParticipants((prev) => {
      const updated = prev.map((p) =>
        p.userId === userId ? { ...p, shares: shares, isSelected: shouldBeSelected } : p,
      )

      const selectedParticipants = updated.filter((p) => p.isSelected)
      const totalShares = selectedParticipants.reduce((sum, p) => sum + p.shares, 0)
      const totalAmount = Number.parseFloat(amount || "0")

      return updated.map((p) => ({
        ...p,
        amount: p.isSelected && totalShares > 0 ? (totalAmount * p.shares) / totalShares : 0,
      }))
    })
  }

  const handleSplitMethodChange = (method: "equal" | "amount" | "percent" | "shares") => {
    setSplitMethod(method)

    if (method === "equal") {
      // Distribute equally among all currently selected participants
      setParticipants((prev) => {
        const selected = prev.filter((p) => p.isSelected)
        const per = selected.length > 0 ? Number.parseFloat(amount || "0") / selected.length : 0
        return prev.map((p) => ({ ...p, amount: p.isSelected ? per : 0 }))
      })
    } else if (method === "amount") {
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          isSelected: p.amount > 0,
        })),
      )
    } else if (method === "percent") {
      const selectedParticipants = participants.filter((p) => p.isSelected)
      const percentPerPerson = selectedParticipants.length > 0 ? 100 / selectedParticipants.length : 0
      const totalAmount = Number.parseFloat(amount || "0")

      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          percentage: p.isSelected ? percentPerPerson : 0,
          amount: p.isSelected ? (totalAmount * percentPerPerson) / 100 : 0,
        })),
      )
    } else if (method === "shares") {
      const selectedParticipants = participants.filter((p) => p.isSelected)

      setParticipants((prev) => {
        const updated = prev.map((p) => ({
          ...p,
          shares: p.isSelected ? (p.shares > 0 ? p.shares : 1) : p.shares,
        }))

        const selectedUpdated = updated.filter((p) => p.isSelected)
        const totalShares = selectedUpdated.reduce((sum, p) => sum + p.shares, 0)
        const totalAmount = Number.parseFloat(amount || "0")

        return updated.map((p) => ({
          ...p,
          amount: p.isSelected && totalShares > 0 ? (totalAmount * p.shares) / totalShares : 0,
        }))
      })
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

    if (splitMethod === "percent") {
      const totalPercentage = selectedParticipants.reduce((sum, p) => sum + p.percentage, 0)
      if (Math.abs(totalPercentage - 100) > 0.01) {
        toast.error("Total percentage must equal 100%")
        return
      }
    } else if (splitMethod === "shares") {
      const totalShares = selectedParticipants.reduce((sum, p) => sum + p.shares, 0)
      if (totalShares === 0) {
        toast.error("Total shares must be greater than 0")
        return
      }
    } else {
      const totalParticipantAmount = selectedParticipants.reduce((sum, p) => sum + p.amount, 0)
      const expenseAmount = Number.parseFloat(amount)

      if (Math.abs(totalParticipantAmount - expenseAmount) > 0.01) {
        toast.error("Participant amounts must equal the total expense amount")
        return
      }
    }

    setLoading(true)

    try {
      const paidByMember = groupMembers.find((m) => m.user_id === paidBy)

      let endpoint = "/api/split/create-split"
      let body: any

      if (editingExpense) {
        endpoint = "/api/split/update-split"
        body = {
          expenseId: editingExpense.id,
          description: description.trim(),
          totalAmount: Number.parseFloat(amount),
          paidBy: paidBy,
          paidByName: paidByMember?.user_name || editingExpense.paid_by_name,
          expenseDate: date,
          participants: selectedParticipants.map((p) => ({ user_id: p.userId, amount: p.amount })),
        }
      } else {
        body = {
          group_id: selectedGroup,
          description: description.trim(),
          amount: Number.parseFloat(amount),
          paid_by: paidBy,
          date: date,
          participants: selectedParticipants.map((p) => ({ user_id: p.userId, amount: p.amount })),
          original_expense_id: transaction?.id || null,
        }
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Failed to save split")
      }

      toast.success(editingExpense ? "Split updated successfully" : "Split created successfully")

      if (typeof onCreated === "function") {
        onCreated()
      }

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
    transactionDataRef.current = null
    initializedRef.current = false
    setStage(selectedGroupId ? "form" : "pick-group")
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

  const getTotalPercentage = () => {
    return participants.filter((p) => p.isSelected).reduce((sum, p) => sum + p.percentage, 0)
  }

  const getTotalShares = () => {
    return participants.filter((p) => p.isSelected).reduce((sum, p) => sum + p.shares, 0)
  }

  const getValidationMessage = () => {
    if (splitMethod === "percent") {
      const totalPercentage = getTotalPercentage()
      const remaining = 100 - totalPercentage
      return {
        isValid: Math.abs(remaining) < 0.01,
        message: `${totalPercentage.toFixed(1)}% allocated | ${remaining.toFixed(1)}% remaining`,
      }
    } else if (splitMethod === "shares") {
      const totalShares = getTotalShares()
      return {
        isValid: totalShares > 0,
        message: `${totalShares} total shares`,
      }
    } else {
      const remaining = getRemainingAmount()
      return {
        isValid: Math.abs(remaining) < 0.01,
        message: `₹${getTotalAmount().toFixed(0)} allocated | ₹${remaining.toFixed(0)} remaining`,
      }
    }
  }

  const validation = getValidationMessage()

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose()
      }}
    >
      <DialogContent className="max-w-md mx-auto bg-background max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-money-green-500" />
            {editingExpense ? "Edit Split" : "Create Split"}
          </DialogTitle>
        </DialogHeader>

        {stage === "pick-group" ? (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Please select a group to split the expense with.</div>
            <InlineGroupSelection onSelect={handleGroupSelect} />
          </div>
        ) : (
          <div className="space-y-3">
            {!selectedGroup && (
              <div>
                <Label className="text-xs">Group</Label>
                <Button
                  variant="outline"
                  onClick={() => setStage("pick-group")}
                  className="w-full justify-start border-money-green-200 hover:bg-money-green-50 h-10 text-base"
                >
                  <Users className="h-3 w-3 mr-2" />
                  Select Group
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="description" className="text-xs">
                  Description
                </Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter expense description"
                  className="border-money-green-200 focus:border-money-green-500 h-10 text-base"
                />
              </div>
              <div>
                <Label htmlFor="amount" className="text-xs">
                  Amount (₹)
                </Label>
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="border-money-green-200 focus:border-money-green-500 h-10 text-base [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  style={{ MozAppearance: "textfield" }}
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="min-w-0">
                <Label htmlFor="date" className="text-xs">
                  Date
                </Label>
                <div className="relative min-w-0">
                  <Calendar className="absolute left-2 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-8 border-money-green-200 focus:border-money-green-500 h-10 text-base appearance-none"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <Label htmlFor="paidBy" className="text-xs">
                  Paid by
                </Label>
                <Select value={paidBy} onValueChange={setPaidBy}>
                  <SelectTrigger className="w-full min-w-0 border-money-green-200 focus:border-money-green-500 h-10 text-base">
                    <SelectValue placeholder="Select who paid" />
                  </SelectTrigger>
                  <SelectContent>
                    {groupMembers.map((member) => (
                      <SelectItem key={member.user_id} value={member.user_id} className="text-xs">
                        {member.user_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Split method</Label>
              <div className="flex gap-1 mt-1">
                {["equal", "amount", "percent", "shares"].map((method) => (
                  <Button
                    key={method}
                    variant={splitMethod === method ? "default" : "outline"}
                    onClick={() => handleSplitMethodChange(method as any)}
                    className={`flex-1 h-8 text-xs ${
                      splitMethod === method
                        ? "bg-money-green-500 hover:bg-money-green-600"
                        : "border-money-green-200 hover:bg-money-green-50"
                    }`}
                  >
                    {method.charAt(0).toUpperCase() + method.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {groupMembers.length > 0 && (
              <div>
                <Label className="text-xs">Split with</Label>
                <div className="space-y-1 mt-1 max-h-48 overflow-y-auto">
                  {participants.map((participant) => (
                    <div key={participant.userId} className="flex items-center gap-2 p-2 bg-muted/20 rounded-lg">
                      <Checkbox
                        checked={participant.isSelected}
                        onCheckedChange={() => handleParticipantToggle(participant.userId)}
                        className="border-money-green-500 data-[state=checked]:bg-money-green-500 h-3 w-3"
                      />
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="bg-money-green-100 text-money-green-600 text-xs">
                          {getInitials(participant.userName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium text-xs">{participant.userName}</p>
                      </div>
                      {participant.isSelected && (
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            value={
                              splitMethod === "percent"
                                ? participant.percentage || 0
                                : splitMethod === "shares"
                                  ? participant.shares || 1
                                  : Math.round(participant.amount || 0)
                            }
                            onChange={(e) => {
                              if (splitMethod === "percent") {
                                handlePercentChange(participant.userId, e.target.value)
                              } else if (splitMethod === "shares") {
                                handleSharesChange(participant.userId, e.target.value)
                              } else {
                                handleAmountChange(participant.userId, e.target.value)
                              }
                            }}
                            onFocus={(e) => {
                              e.target.select()
                            }}
                            className="w-20 text-right border-money-green-200 focus:border-money-green-500 h-8 text-base [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            style={{ MozAppearance: "textfield" }}
                            step="1"
                            disabled={splitMethod === "equal"}
                            min="0"
                          />
                          <span className="text-xs text-muted-foreground">
                            {splitMethod === "percent" ? "%" : splitMethod === "shares" ? "sh" : "₹"}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div
                  className={`mt-1 p-2 rounded-lg border ${validation.isValid ? "bg-money-green-50 border-money-green-200" : "bg-red-50 border-red-200"}`}
                >
                  <div className="flex justify-center text-xs">
                    <span className={validation.isValid ? "text-money-green-600" : "text-red-600"}>
                      {validation.message}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1 border-money-green-200 hover:bg-money-green-50 bg-transparent h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={loading || !selectedGroup || !validation.isValid}
                className="flex-1 bg-money-green-500 hover:bg-money-green-600 h-8 text-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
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
        )}
      </DialogContent>
    </Dialog>
  )
}
