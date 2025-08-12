"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Loader2, Users } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"

type SplitMethod = "equal" | "amount" | "percent"

type Member = {
  user_name: string
  mobile_number: string
}

type TransactionLite = {
  id: string
  description?: string | null
  amount: number
  date: string
} | null

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by: string
  paid_by_name: string
  expense_date: string
  participants_count: number
  created_at: string
  original_expense_id: string | null
}

interface SplitExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
  // If you come from a transaction, we prefill fields and keep original_expense_id
  transaction: TransactionLite
  // Optional preselected group id; if null we auto-pick first group the user is in
  selectedGroupId: string | null
  // For editing existing expenses
  editingExpense?: GroupExpense | null
}

export function SplitExpenseDialog({
  isOpen,
  onClose,
  onCreated,
  transaction,
  selectedGroupId,
  editingExpense,
}: SplitExpenseDialogProps) {
  const supabase = createClient()

  // Groups user is a member of
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([])
  const [groupsLoading, setGroupsLoading] = useState(false)

  // Current selection (we keep only groupId to avoid reading group.id when undefined)
  const [groupId, setGroupId] = useState<string | null>(null)

  // Members of the selected group (do not expose user_id on client)
  const [members, setMembers] = useState<Member[]>([])
  const [membersLoading, setMembersLoading] = useState(false)

  // Who paid and who participates (by mobile number)
  const [paidByMobile, setPaidByMobile] = useState<string>("")
  const [selectedMobiles, setSelectedMobiles] = useState<string[]>([])

  // Split config
  const [method, setMethod] = useState<SplitMethod>("equal")
  const [amountMap, setAmountMap] = useState<Record<string, number>>({})

  // Expense fields
  const [description, setDescription] = useState<string>("")
  const [amount, setAmount] = useState<string>("")
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10))

  // Loading state
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Check if we're inside a group (group is pre-selected and should not be editable)
  const isInsideGroup = !!selectedGroupId

  // Prefill from transaction or editing expense
  useEffect(() => {
    if (!isOpen) return

    if (editingExpense) {
      // Editing mode - prefill with expense data
      setDescription(editingExpense.description)
      setAmount(editingExpense.total_amount.toString())
      setDate(editingExpense.expense_date)
      setGroupId(selectedGroupId)

      // Load existing participants for editing
      loadExistingParticipants(editingExpense.original_expense_id || editingExpense.id)
    } else if (transaction) {
      // From transaction
      setDescription(transaction.description || "")
      setAmount(transaction.amount ? transaction.amount.toString() : "")
      const d = (() => {
        try {
          return new Date(transaction.date)
        } catch {
          return new Date()
        }
      })()
      setDate(d.toISOString().slice(0, 10))
    } else {
      // New expense
      setDescription("")
      setAmount("")
      setDate(new Date().toISOString().slice(0, 10))
    }
  }, [isOpen, transaction, editingExpense, selectedGroupId])

  const loadExistingParticipants = async (expenseId: string) => {
    try {
      const { data: participants, error } = await supabase
        .from("split_expense_participants")
        .select("user_name, amount_owed")
        .eq("split_expense_id", expenseId)

      if (error) throw error

      // Find the mobile numbers for these participants
      const userNames = participants?.map((p) => p.user_name) || []
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("full_name, mobile_number")
        .in("full_name", userNames)

      if (profilesError) throw profilesError

      // Set up the amounts map and selected mobiles - use "amount" method for editing
      const amounts: Record<string, number> = {}
      const mobiles: string[] = []

      profiles?.forEach((profile) => {
        const participant = participants?.find((p) => p.user_name === profile.full_name)
        if (participant) {
          amounts[profile.mobile_number] = participant.amount_owed
          mobiles.push(profile.mobile_number)
        }
      })

      setAmountMap(amounts)
      setSelectedMobiles(mobiles)
      setMethod("amount") // Always set to amount method when editing

      // Find who paid by matching paid_by_name with mobile
      const payer = profiles?.find((p) => p.full_name === editingExpense?.paid_by_name)
      if (payer) {
        setPaidByMobile(payer.mobile_number)
      }
    } catch (error) {
      console.error("Error loading existing participants:", error)
    }
  }

  // Load groups when opened
  useEffect(() => {
    const loadGroups = async () => {
      if (!isOpen) return
      setGroupsLoading(true)
      try {
        const {
          data: { user },
          error: userErr,
        } = await supabase.auth.getUser()
        if (userErr) throw userErr
        if (!user) {
          setGroups([])
          setGroupId(null)
          return
        }

        // If we're inside a group, just set that group and skip loading others
        if (isInsideGroup) {
          const { data: group, error: groupError } = await supabase
            .from("split_groups")
            .select("id, name")
            .eq("id", selectedGroupId)
            .single()

          if (groupError || !group) {
            toast.error("Group not found")
            onClose()
            return
          }

          setGroups([group])
          setGroupId(selectedGroupId)
          return
        }

        // Find groups where the user is a member
        const { data, error } = await supabase
          .from("split_group_members")
          .select("group_id, split_groups!inner(id,name)")
          .eq("user_id", user.id)

        if (error) throw error

        const map = new Map<string, { id: string; name: string }>()
        ;(data || []).forEach((row: any) => {
          if (row.split_groups) {
            map.set(row.split_groups.id, { id: row.split_groups.id, name: row.split_groups.name })
          }
        })
        const gs = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
        setGroups(gs)

        // Decide which group to use
        if (gs.length === 0) {
          setGroupId(null)
        } else if (selectedGroupId && gs.find((g) => g.id === selectedGroupId)) {
          setGroupId(selectedGroupId)
        } else {
          setGroupId(gs[0].id)
        }
      } catch (e: any) {
        console.error(e)
        toast.error(e?.message || "Failed to load groups")
      } finally {
        setGroupsLoading(false)
      }
    }

    loadGroups()
  }, [isOpen, selectedGroupId, isInsideGroup])

  // Load members whenever groupId changes
  useEffect(() => {
    const loadMembers = async () => {
      if (!isOpen || !groupId) {
        setMembers([])
        if (!editingExpense) {
          setPaidByMobile("")
          setSelectedMobiles([])
          setAmountMap({})
        }
        return
      }
      setMembersLoading(true)
      try {
        const { data, error } = await supabase
          .from("split_group_members")
          .select("user_name,mobile_number")
          .eq("group_id", groupId)
          .order("user_name", { ascending: true })

        if (error) throw error

        const list: Member[] = (data || []) as any
        setMembers(list)

        if (!editingExpense) {
          // Default: everyone selected (only for new expenses)
          const mobiles = list.map((m) => m.mobile_number)
          setSelectedMobiles(mobiles)

          // Default paidBy = current user (by matching their mobile), else first member
          const {
            data: { user },
          } = await supabase.auth.getUser()
          let myMobile = ""
          if (user) {
            const { data: me, error: meErr } = await supabase
              .from("user_profiles")
              .select("mobile_number")
              .eq("user_id", user.id)
              .maybeSingle()
            if (!meErr && me?.mobile_number) myMobile = me.mobile_number as string
          }
          setPaidByMobile(myMobile || mobiles[0] || "")

          // Reset individual amounts - for percentage, set equal percentages
          if (method === "percent") {
            const equalPercent = Math.round((100 / mobiles.length) * 100) / 100
            const percentMap: Record<string, number> = {}
            mobiles.forEach((m) => (percentMap[m] = equalPercent))
            setAmountMap(percentMap)
          } else {
            setAmountMap({})
          }
        }
      } catch (e: any) {
        console.error(e)
        toast.error(e?.message || "Failed to load group members")
      } finally {
        setMembersLoading(false)
      }
    }

    loadMembers()
  }, [isOpen, groupId, editingExpense, method])

  // Equal split recompute
  useEffect(() => {
    if (!isOpen) return
    if (method !== "equal") return
    const amountNum = Number.parseInt(amount) || 0
    if (amountNum <= 0) return
    if (selectedMobiles.length === 0) return

    const each = Math.round(amountNum / selectedMobiles.length)
    const next: Record<string, number> = {}
    selectedMobiles.forEach((m) => (next[m] = each))
    setAmountMap(next)
  }, [isOpen, method, amount, selectedMobiles])

  // Percentage split initialization
  useEffect(() => {
    if (!isOpen) return
    if (method !== "percent") return
    if (selectedMobiles.length === 0) return

    const equalPercent = Math.round((100 / selectedMobiles.length) * 100) / 100
    const next: Record<string, number> = {}
    selectedMobiles.forEach((m) => (next[m] = equalPercent))
    setAmountMap(next)
  }, [isOpen, method, selectedMobiles])

  const canSubmit = useMemo(() => {
    if (!groupId) return false
    if (!description.trim()) return false
    const amountNum = Number.parseInt(amount) || 0
    if (!amountNum || amountNum <= 0) return false
    if (!date) return false
    if (!paidByMobile) return false
    if (selectedMobiles.length === 0) return false

    if (method === "amount") {
      const sum = selectedMobiles.reduce((acc, m) => acc + (amountMap[m] || 0), 0)
      return Math.abs(sum - amountNum) < 1
    }
    if (method === "percent") {
      const sum = selectedMobiles.reduce((acc, m) => acc + (amountMap[m] || 0), 0)
      return Math.abs(sum - 100) < 0.01
    }
    // equal
    return true
  }, [groupId, description, amount, date, paidByMobile, selectedMobiles, method, amountMap])

  const computeAmounts = () => {
    const amountNum = Number.parseInt(amount) || 0
    if (method === "equal") return amountMap
    if (method === "amount") return amountMap
    // percent - convert percentages to actual amounts
    const map: Record<string, number> = {}
    selectedMobiles.forEach((m) => {
      const pct = amountMap[m] || 0
      map[m] = Math.round((amountNum * pct) / 100)
    })
    return map
  }

  const handleToggleMobile = (mobile: string, checked: boolean) => {
    setSelectedMobiles((prev) => {
      const newSelected = checked
        ? prev.includes(mobile)
          ? prev
          : [...prev, mobile]
        : prev.filter((m) => m !== mobile)

      // Recalculate percentages if in percent mode
      if (method === "percent" && newSelected.length > 0) {
        const equalPercent = Math.round((100 / newSelected.length) * 100) / 100
        const percentMap: Record<string, number> = {}
        newSelected.forEach((m) => (percentMap[m] = equalPercent))
        setAmountMap(percentMap)
      }

      return newSelected
    })
  }

  const handleSubmit = async () => {
    if (!canSubmit || !groupId || isSubmitting) return

    setIsSubmitting(true)
    try {
      const participants = computeAmounts()

      // Validate participants have amounts > 0
      const validParticipants: Record<string, number> = {}
      for (const [mobile, amt] of Object.entries(participants)) {
        if (amt > 0) {
          validParticipants[mobile] = amt
        }
      }

      if (Object.keys(validParticipants).length === 0) {
        throw new Error("At least one participant must have an amount greater than 0")
      }

      const amountNum = Number.parseInt(amount) || 0

      if (editingExpense) {
        // Update existing expense
        const res = await fetch(`/api/split/update-split`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expenseId: editingExpense.id,
            groupId,
            description: description.trim(),
            total_amount: amountNum,
            expense_date: date,
            paid_by_mobile: paidByMobile,
            participants: validParticipants,
          }),
        })

        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json?.error || "Failed to update split")

        toast.success("Split updated successfully")
      } else {
        // Create new expense
        const res = await fetch("/api/split/create-split", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            groupId,
            description: description.trim(),
            total_amount: amountNum,
            expense_date: date,
            paid_by_mobile: paidByMobile,
            participants: validParticipants,
            original_expense_id: transaction?.id ?? null,
          }),
        })

        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json?.error || "Failed to create split")

        toast.success("Split created successfully")
      }

      onClose()
      onCreated?.()
    } catch (e: any) {
      console.error(e)
      toast.error(e?.message || "Failed to save split")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg mx-auto bg-background border border-gray-800 max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {editingExpense ? "Edit Split" : transaction ? "Split This Expense" : "Create a Split"}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-2 space-y-4">
          {/* Group selector */}
          <div className="space-y-1">
            <Label>Group</Label>
            {groupsLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading groups...
              </div>
            ) : groups.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                You are not a member of any group yet. Create a group first to split expenses.
              </div>
            ) : isInsideGroup ? (
              <div className="p-3 bg-muted/20 rounded-md text-sm">{groups[0]?.name || "Selected Group"}</div>
            ) : (
              <Select value={groupId ?? undefined} onValueChange={(v) => setGroupId(v)} disabled={!!editingExpense}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a group" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Expense fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Dinner at Bistro"
              />
            </div>
            <div className="space-y-1">
              <Label>Amount (₹)</Label>
              <Input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => {
                  const value = e.target.value
                  // Only allow digits
                  if (value === "" || /^\d+$/.test(value)) {
                    setAmount(value)
                  }
                }}
                placeholder="Enter amount"
                disabled={!!transaction}
                style={{
                  MozAppearance: "textfield",
                }}
                className="[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Paid by</Label>
              <Select
                value={paidByMobile || undefined}
                onValueChange={setPaidByMobile}
                disabled={!groupId || membersLoading || members.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={groupId ? "Select payer" : "Select a group first"} />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.mobile_number} value={m.mobile_number}>
                      {m.user_name} ({m.mobile_number})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Split method */}
          <div className="space-y-2">
            <Label>Split method</Label>
            <div className="grid grid-cols-3 gap-2">
              {(["equal", "amount", "percent"] as SplitMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`px-3 py-2 rounded-md text-sm border ${
                    method === m ? "bg-purple-600 text-white border-transparent" : "bg-muted/20"
                  }`}
                >
                  {m === "equal" ? "Equal" : m === "amount" ? "Amounts" : "Percent"}
                </button>
              ))}
            </div>
          </div>

          {/* Members selection */}
          <div className="space-y-2">
            <Label>Split with</Label>
            {membersLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading members...
              </div>
            ) : !groupId ? (
              <div className="text-sm text-muted-foreground">Select a group first</div>
            ) : members.length === 0 ? (
              <div className="text-sm text-muted-foreground">No members in this group</div>
            ) : (
              <div className="space-y-2">
                {members.map((m) => {
                  const checked = selectedMobiles.includes(m.mobile_number)
                  return (
                    <div key={m.mobile_number} className="flex items-center justify-between p-3 rounded-md bg-muted/20">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`sel-${m.mobile_number}`}
                          checked={checked}
                          onCheckedChange={(v) => handleToggleMobile(m.mobile_number, !!v)}
                        />
                        <label htmlFor={`sel-${m.mobile_number}`} className="text-sm">
                          {m.user_name} <span className="text-xs text-muted-foreground">({m.mobile_number})</span>
                        </label>
                      </div>

                      <div className="w-32">
                        {method === "percent" ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              step={0.01}
                              value={amountMap[m.mobile_number] ?? 0}
                              onChange={(e) =>
                                setAmountMap((prev) => ({
                                  ...prev,
                                  [m.mobile_number]: Number.parseFloat(e.target.value) || 0,
                                }))
                              }
                              disabled={!checked}
                            />
                            <span className="text-xs text-muted-foreground">%</span>
                          </div>
                        ) : (
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={amountMap[m.mobile_number] ?? 0}
                            onChange={(e) => {
                              const value = e.target.value
                              if (value === "" || /^\d+$/.test(value)) {
                                setAmountMap((prev) => ({
                                  ...prev,
                                  [m.mobile_number]: Number.parseInt(value) || 0,
                                }))
                              }
                            }}
                            disabled={!checked || method === "equal"}
                            style={{
                              MozAppearance: "textfield",
                            }}
                            className="[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {method === "amount" && <p className="text-xs text-muted-foreground">Sum of amounts must equal the total.</p>}
          {method === "percent" && <p className="text-xs text-muted-foreground">Sum of percentages must be 100%.</p>}
        </ScrollArea>

        <div className="flex gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
            className="flex-1 bg-purple-600 hover:bg-purple-700"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                {editingExpense ? "Updating..." : "Creating..."}
              </>
            ) : editingExpense ? (
              "Update Split"
            ) : (
              "Save Split"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
