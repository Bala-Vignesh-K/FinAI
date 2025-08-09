"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type Member = { full_name: string; mobile_number: string }
type SplitMethod = "equal" | "amounts" | "percent" | "shares"

interface TransactionLite {
  id: string
  description: string | null
  amount: number
  date: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
  transaction: TransactionLite | null
  selectedGroupId: string | null
}

export function SplitExpenseDialog({ isOpen, onClose, onCreated, transaction, selectedGroupId }: Props) {
  const supabase = createClient()
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([])
  const [groupId, setGroupId] = useState<string | null>(selectedGroupId)
  const [members, setMembers] = useState<Member[]>([])
  const [loadingMembers, setLoadingMembers] = useState(false)

  const [description, setDescription] = useState(transaction?.description || "")
  const [amount, setAmount] = useState<number>(transaction?.amount || 0)
  const [date, setDate] = useState<string>(transaction?.date || new Date().toISOString().slice(0, 10))
  const [paidByMobile, setPaidByMobile] = useState<string>("")
  const [selectedMobiles, setSelectedMobiles] = useState<string[]>([])
  const [method, setMethod] = useState<SplitMethod>("equal")
  const [inputs, setInputs] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState(false)

  // Load user groups for dropdown if not provided
  useEffect(() => {
    const loadGroups = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data: gm } = await supabase.from("split_group_members").select("group_id").eq("user_id", user.id)
      const groupIds = (gm || []).map((x: any) => x.group_id)
      if (groupIds.length === 0) {
        setGroups([])
        return
      }
      const { data: gs } = await supabase.from("split_groups").select("id,name").in("id", groupIds).order("name")
      setGroups((gs || []) as any)
      // default selected
      if (!selectedGroupId && gs && gs.length > 0) setGroupId(gs[0].id)
    }
    if (isOpen) loadGroups()
  }, [isOpen, selectedGroupId, supabase])

  // Load members when group changes
  useEffect(() => {
    const loadMembers = async () => {
      if (!groupId) {
        setMembers([])
        return
      }
      setLoadingMembers(true)
      try {
        const { data, error } = await supabase
          .from("split_group_members")
          .select("user_name,mobile_number")
          .eq("group_id", groupId)
          .order("user_name")
        if (error) throw error
        const list = (data || []).map((r: any) => ({ full_name: r.user_name, mobile_number: r.mobile_number }))
        setMembers(list)
        const myMobile = list.find((m) => m.full_name.toLowerCase() === "you")?.mobile_number // fallback
        setPaidByMobile(myMobile || list[0]?.mobile_number || "")
        setSelectedMobiles(list.map((m) => m.mobile_number))
      } catch (e) {
        toast.error("Failed to load group members")
      } finally {
        setLoadingMembers(false)
      }
    }
    if (isOpen && groupId) loadMembers()
  }, [groupId, isOpen, supabase])

  useEffect(() => {
    // Prefill description/amount/date when transaction changes
    if (transaction) {
      setDescription(transaction.description || "")
      setAmount(transaction.amount || 0)
      setDate(transaction.date)
    }
  }, [transaction])

  const equalShare = useMemo(() => {
    if (method !== "equal") return 0
    const count = selectedMobiles.length || 1
    return Math.round(((amount || 0) / count) * 100) / 100
  }, [amount, method, selectedMobiles.length])

  const canSubmit = useMemo(() => {
    if (!groupId) return false
    if (!description.trim() || amount <= 0 || !date) return false
    if (!paidByMobile || selectedMobiles.length === 0) return false
    if (method === "amounts") {
      const sum = selectedMobiles.reduce((acc, m) => acc + (inputs[m] || 0), 0)
      return Math.abs(sum - amount) < 0.01
    }
    if (method === "percent") {
      const sum = selectedMobiles.reduce((acc, m) => acc + (inputs[m] || 0), 0)
      return Math.abs(sum - 100) < 0.01
    }
    if (method === "shares") {
      const sum = selectedMobiles.reduce((acc, m) => acc + (inputs[m] || 0), 0)
      return sum > 0
    }
    return true
  }, [groupId, description, amount, date, paidByMobile, selectedMobiles, method, inputs])

  const computeAmounts = () => {
    if (method === "equal") {
      const each = equalShare
      return Object.fromEntries(selectedMobiles.map((m) => [m, each]))
    }
    if (method === "amounts") {
      return Object.fromEntries(selectedMobiles.map((m) => [m, inputs[m] || 0]))
    }
    if (method === "percent") {
      const map: Record<string, number> = {}
      selectedMobiles.forEach((m) => {
        map[m] = Math.round(((amount * (inputs[m] || 0)) / 100) * 100) / 100
      })
      return map
    }
    // shares
    const totalShares = selectedMobiles.reduce((acc, m) => acc + (inputs[m] || 0), 0) || 1
    const map: Record<string, number> = {}
    selectedMobiles.forEach((m) => {
      map[m] = Math.round(((amount * (inputs[m] || 0)) / totalShares) * 100) / 100
    })
    return map
  }

  const submit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    try {
      const participants = computeAmounts()
      const res = await fetch("/api/split/create-split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          description: description.trim(),
          total_amount: amount,
          expense_date: date,
          paid_by_mobile: paidByMobile,
          participants, // {mobile -> amount}
          original_expense_id: transaction?.id || null,
        }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || "Failed to create split")
      toast.success("Split created")
      onClose()
      onCreated?.()
    } catch (e: any) {
      toast.error(e?.message || "Failed to create split")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg mx-auto bg-background border border-gray-800 max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{transaction ? "Split This Expense" : "Create a Split"}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-2 space-y-4">
          {/* Group */}
          <div className="space-y-1">
            <Label>Group</Label>
            <Select value={groupId || undefined} onValueChange={(v) => setGroupId(v)}>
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
          </div>

          {/* Details */}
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
                type="number"
                inputMode="decimal"
                value={Number.isFinite(amount) ? amount : 0}
                onChange={(e) => setAmount(Number.parseFloat(e.target.value) || 0)}
                min={0}
                step="0.01"
                disabled={!!transaction}
              />
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Paid By</Label>
              <Select
                value={paidByMobile}
                onValueChange={setPaidByMobile}
                disabled={loadingMembers || members.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payer" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.mobile_number} value={m.mobile_number}>
                      {m.full_name} ({m.mobile_number})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Participants */}
          <div className="space-y-2">
            <Label>Split With</Label>
            {loadingMembers ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading members...
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {members.map((m) => {
                  const checked = selectedMobiles.includes(m.mobile_number)
                  return (
                    <label
                      key={m.mobile_number}
                      className={`flex items-center justify-between p-2 rounded-md border cursor-pointer ${
                        checked ? "bg-purple-500/10 border-purple-500/30" : "bg-muted/20"
                      }`}
                    >
                      <div className="text-sm">
                        <p className="font-medium">{m.full_name}</p>
                        <p className="text-xs text-muted-foreground">{m.mobile_number}</p>
                      </div>
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-purple-600"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedMobiles((prev) =>
                            e.target.checked ? [...prev, m.mobile_number] : prev.filter((x) => x !== m.mobile_number),
                          )
                        }}
                      />
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          {/* Method */}
          <div className="space-y-2">
            <Label>Split Method</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(["equal", "amounts", "percent", "shares"] as SplitMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`px-3 py-2 rounded-md text-sm border ${
                    method === m ? "bg-purple-600 text-white border-transparent" : "bg-muted/20"
                  }`}
                >
                  {m === "equal" ? "Equal" : m === "amounts" ? "Amounts" : m === "percent" ? "Percent" : "Shares"}
                </button>
              ))}
            </div>
          </div>

          {/* Inputs per participant depending on method */}
          {method !== "equal" && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedMobiles.map((mobile) => (
                  <div key={mobile} className="space-y-1">
                    <Label className="text-xs">{mobile}</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder={method === "amounts" ? "₹" : method === "percent" ? "%" : "Shares"}
                      value={inputs[mobile] ?? ""}
                      onChange={(e) =>
                        setInputs((prev) => ({
                          ...prev,
                          [mobile]: Number.parseFloat(e.target.value) || 0,
                        }))
                      }
                      min={0}
                      step="0.01"
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {method === "amounts" && "Sum must equal the total amount."}
                {method === "percent" && "Sum must equal 100%."}
                {method === "shares" && "Any positive total shares are allowed."}
              </p>
            </div>
          )}

          {/* Preview */}
          <div className="space-y-1">
            <Label>Preview</Label>
            <div className="bg-muted/20 p-3 rounded-md text-sm">
              {selectedMobiles.length === 0 ? (
                <p className="text-muted-foreground">Select participants to see the split preview.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {Object.entries(computeAmounts()).map(([mobile, amt]) => (
                    <div key={mobile} className="flex justify-between">
                      <span>{mobile}</span>
                      <span>₹{amt.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        <div className="flex gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={!canSubmit || submitting}
            className="flex-1 bg-purple-600 hover:bg-purple-700"
          >
            {submitting ? "Saving..." : "Save Split"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
