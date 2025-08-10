"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Users, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Expense } from "@/app/(main)/insights/page"

interface Group {
  id: string
  name: string
  description: string | null
}

interface Member {
  user_id: string
  user_name: string
  mobile_number: string
}

type SplitMode = "equal" | "amount" | "percent"

interface SplitExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  group: Group
  transaction?: Expense | null
}

export function SplitExpenseDialog({ isOpen, onClose, group, transaction }: SplitExpenseDialogProps) {
  const supabase = createClient()
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)

  const [description, setDescription] = useState(transaction?.description ?? transaction?.category ?? "")
  const [amount, setAmount] = useState<number>(transaction?.amount ? Number(transaction.amount) : 0)
  const [date, setDate] = useState<Date>(transaction ? new Date(transaction.date) : new Date())

  const [paidByRef, setPaidByRef] = useState<string>("") // opaque ref from mobile_number
  const [selected, setSelected] = useState<Record<string, boolean>>({}) // mobile_number -> selected
  const [mode, setMode] = useState<SplitMode>("equal")
  const [amounts, setAmounts] = useState<Record<string, number>>({}) // mobile_number -> value

  // derive selected mob list
  const selectedMobiles = useMemo(() => Object.keys(selected).filter((m) => selected[m]), [selected])

  useEffect(() => {
    const loadMembers = async () => {
      if (!isOpen) return
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from("split_group_members")
          .select("user_id,user_name,mobile_number")
          .eq("group_id", group.id)
        if (error) throw error
        const ms: Member[] = (data || []) as any
        setMembers(ms)
        // default: everyone selected
        const initialSel: Record<string, boolean> = {}
        const initialAmts: Record<string, number> = {}
        ms.forEach((m) => {
          initialSel[m.mobile_number] = true
          initialAmts[m.mobile_number] = 0
        })
        setSelected(initialSel)
        setAmounts(initialAmts)
        // default paidBy = current user in group if found, else first member
        const {
          data: { user },
        } = await supabase.auth.getUser()
        const me = user ? ms.find((m) => m.user_id === user.id) : undefined
        setPaidByRef((me?.mobile_number || ms[0]?.mobile_number) ?? "")
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    loadMembers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, group.id])

  const recalcEqual = () => {
    const count = selectedMobiles.length
    if (!amount || amount <= 0 || count === 0) return
    const share = Math.round((amount / count) * 100) / 100
    const next: Record<string, number> = { ...amounts }
    selectedMobiles.forEach((m) => (next[m] = share))
    setAmounts(next)
  }

  useEffect(() => {
    if (mode === "equal") recalcEqual()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, amount, JSON.stringify(selected)])

  const submit = async () => {
    try {
      if (!description.trim()) return alert("Description is required")
      if (!amount || amount <= 0) return alert("Amount must be greater than 0")
      if (!paidByRef) return alert("Please choose who paid")

      setSubmitLoading(true)

      // Build participants map by mobile number
      const participants: Record<string, number> = {}
      selectedMobiles.forEach((m) => {
        const val = Number(amounts[m] || 0)
        if (val > 0) participants[m] = val
      })

      const res = await fetch("/api/split/create-split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: group.id,
          description: description.trim(),
          total_amount: Number(amount),
          expense_date: date.toISOString().slice(0, 10),
          paid_by_mobile: paidByRef,
          participants,
          original_expense_id: transaction?.id ?? null,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to create split")
      onClose()
    } catch (e: any) {
      alert(e?.message || "Failed to create split")
      console.error(e)
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg mx-auto bg-background border border-gray-800 max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Split Expense {group?.name ? `• ${group.name}` : ""}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : (
          <ScrollArea className="max-h-[70vh] pr-2">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Description</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div>
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    value={Number.isFinite(amount) ? String(amount) : ""}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    min={0}
                    step="0.01"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Paid by</Label>
                  <Select value={paidByRef} onValueChange={setPaidByRef}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select payer" />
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
                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={date.toISOString().slice(0, 10)}
                    onChange={(e) => setDate(new Date(e.target.value))}
                  />
                </div>
              </div>

              <Separator />

              <div>
                <Label>Split method</Label>
                <div className="flex gap-2 mt-2">
                  <Button
                    type="button"
                    variant={mode === "equal" ? "default" : "outline"}
                    onClick={() => setMode("equal")}
                    className={mode === "equal" ? "bg-purple-600 hover:bg-purple-700" : ""}
                  >
                    Equal
                  </Button>
                  <Button
                    type="button"
                    variant={mode === "amount" ? "default" : "outline"}
                    onClick={() => setMode("amount")}
                  >
                    Amount
                  </Button>
                  <Button
                    type="button"
                    variant={mode === "percent" ? "default" : "outline"}
                    onClick={() => setMode("percent")}
                  >
                    Percent
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Select members and set shares</Label>
                {members.map((m) => {
                  const checked = !!selected[m.mobile_number]
                  return (
                    <div key={m.mobile_number} className="flex items-center justify-between p-3 rounded-md bg-muted/20">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => setSelected((prev) => ({ ...prev, [m.mobile_number]: !!v }))}
                          id={`sel-${m.mobile_number}`}
                        />
                        <label htmlFor={`sel-${m.mobile_number}`} className="text-sm">
                          {m.user_name} <span className="text-xs text-muted-foreground">({m.mobile_number})</span>
                        </label>
                      </div>

                      <div className="w-32">
                        {mode === "percent" ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={amounts[m.mobile_number] ?? 0}
                              onChange={(e) =>
                                setAmounts((prev) => ({ ...prev, [m.mobile_number]: Number(e.target.value) }))
                              }
                            />
                            <span className="text-xs text-muted-foreground">%</span>
                          </div>
                        ) : (
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={amounts[m.mobile_number] ?? 0}
                            onChange={(e) =>
                              setAmounts((prev) => ({ ...prev, [m.mobile_number]: Number(e.target.value) }))
                            }
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {mode === "percent" && (
                <p className="text-xs text-muted-foreground">
                  Percent is interpreted over the total amount. Participants with 0% are ignored.
                </p>
              )}
            </div>
          </ScrollArea>
        )}

        <div className="flex gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancel
          </Button>
          <Button onClick={submit} disabled={submitLoading} className="flex-1 bg-purple-600 hover:bg-purple-700">
            {submitLoading ? "Saving..." : "Save Split"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
