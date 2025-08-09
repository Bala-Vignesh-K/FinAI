"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { CalendarIcon, Users2 } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

type Group = { id: string; name: string }
type Member = { user_id: string; full_name: string | null }
type Expense = {
  id: string
  category: string
  amount: number
  date: string
}

type AllocationType = "equal" | "percentage" | "amount" | "shares"

export default function CreateSplitPage() {
  const sp = useSearchParams()
  const expenseId = sp.get("expenseId")
  const router = useRouter()

  const [groups, setGroups] = useState<Group[]>([])
  const [groupId, setGroupId] = useState<string>("")
  const [members, setMembers] = useState<Member[]>([])
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [payerId, setPayerId] = useState<string>("")
  const [date, setDate] = useState<Date>(new Date())
  const [allocation, setAllocation] = useState<AllocationType>("equal")
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState<string>("")

  const [percentages, setPercentages] = useState<Record<string, number>>({})
  const [amounts, setAmounts] = useState<Record<string, number>>({})
  const [shares, setShares] = useState<Record<string, number>>({})

  const [loading, setLoading] = useState(false)

  // Prefill from expense if provided
  useEffect(() => {
    const bootstrap = async () => {
      const gRes = await fetch("/api/splits/groups")
      if (gRes.ok) {
        const gData = await gRes.json()
        setGroups(gData.groups || [])
      }
      if (expenseId) {
        const res = await fetch(`/api/expenses/${expenseId}`)
        if (res.ok) {
          const data = await res.json()
          const exp = data.expense as Expense
          setDescription(exp.category || "Split Expense")
          setAmount(String(exp.amount ?? ""))
          setDate(new Date(exp.date))
        }
      }
    }
    bootstrap()
  }, [expenseId])

  useEffect(() => {
    const loadMembers = async () => {
      if (!groupId) return
      const res = await fetch(`/api/splits/groups/${groupId}/members`)
      if (res.ok) {
        const data = await res.json()
        const ms: Member[] = (data.members || []).map((m: any) => ({
          user_id: m.user_id,
          full_name: m.full_name,
        }))
        setMembers(ms)
        setSelectedMembers(ms.map((m) => m.user_id))
        if (!payerId && ms.length) setPayerId(ms[0].user_id)
      }
    }
    loadMembers()
    // reset allocations when group changes
    setPercentages({})
    setAmounts({})
    setShares({})
  }, [groupId]) // eslint-disable-line react-hooks/exhaustive-deps

  const total = Number(amount || 0)
  const computedAmounts = useMemo(() => {
    const sel = selectedMembers
    if (sel.length === 0 || total <= 0) return {}
    const result: Record<string, number> = {}
    if (allocation === "equal") {
      const each = Math.round((total / sel.length) * 100) / 100
      sel.forEach((u) => (result[u] = each))
    } else if (allocation === "percentage") {
      sel.forEach((u) => (result[u] = Math.round((percentages[u] || 0) * total) / 100))
      // normalize if sum differs
      const sum = Object.values(result).reduce((s, v) => s + v, 0)
      if (sum !== total && sum > 0) {
        const factor = total / sum
        sel.forEach((u) => (result[u] = Math.round(result[u] * factor * 100) / 100))
      }
    } else if (allocation === "amount") {
      sel.forEach((u) => (result[u] = Math.round((amounts[u] || 0) * 100) / 100))
    } else if (allocation === "shares") {
      const shareSum = sel.reduce((s, u) => s + (shares[u] || 0), 0)
      sel.forEach((u) => {
        const sh = shares[u] || 0
        result[u] = shareSum > 0 ? Math.round(total * (sh / shareSum) * 100) / 100 : 0
      })
    }
    return result
  }, [allocation, amounts, percentages, shares, selectedMembers, total])

  const sumComputed = Object.values(computedAmounts).reduce((s, v) => s + (v || 0), 0)

  const handleSave = async () => {
    if (!groupId || !payerId || !description.trim() || total <= 0 || selectedMembers.length === 0) return
    setLoading(true)
    try {
      const sharesPayload = selectedMembers.map((u) => ({
        user_id: u,
        share_type: allocation,
        share_value:
          allocation === "percentage"
            ? percentages[u] || 0
            : allocation === "amount"
              ? amounts[u] || 0
              : allocation === "shares"
                ? shares[u] || 0
                : 1,
        amount: computedAmounts[u] || 0,
      }))
      const res = await fetch("/api/splits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group_id: groupId,
          expense_id: expenseId ?? null,
          description,
          amount: total,
          date: format(date, "yyyy-MM-dd"),
          paid_by: payerId,
          shares: sharesPayload,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        router.push(`/split/groups/${groupId}`)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-2 sm:p-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold cred-heading">Create Split</h1>
        <p className="text-sm text-muted-foreground">
          {expenseId ? "Splitting a transaction" : "Create a custom split"}
        </p>
      </div>

      <Card className="cred-card">
        <CardHeader className="pb-2">
          <CardTitle>Select Group</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={groupId} onValueChange={setGroupId}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a group" />
            </SelectTrigger>
            <SelectContent>
              {groups.map((g) => (
                <SelectItem value={g.id} key={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!groupId && <div className="text-xs text-muted-foreground">You must select a group to continue.</div>}
        </CardContent>
      </Card>

      <Card className="cred-card">
        <CardHeader className="pb-2">
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Dinner at Cafe"
              />
            </div>
            <div className="grid gap-2">
              <Label>Amount (₹)</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn("justify-start text-left font-normal", !date && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            <div className="grid gap-2">
              <Label>Spent by</Label>
              <Select value={payerId} onValueChange={setPayerId} disabled={!groupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose payer" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.user_id} value={m.user_id}>
                      {m.full_name || "User"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="cred-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Users2 className="h-5 w-5 text-green-500" /> Split With
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {members.map((m) => {
              const checked = selectedMembers.includes(m.user_id)
              return (
                <label
                  key={m.user_id}
                  className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer ${
                    checked ? "bg-muted/40 border-green-600" : "bg-muted/20 border-transparent"
                  }`}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => {
                      setSelectedMembers((prev) => (v ? [...prev, m.user_id] : prev.filter((id) => id !== m.user_id)))
                    }}
                  />
                  <span className="text-sm">{m.full_name || "User"}</span>
                </label>
              )
            })}
          </div>

          <div className="grid sm:grid-cols-4 gap-2">
            <Button variant={allocation === "equal" ? "default" : "outline"} onClick={() => setAllocation("equal")}>
              Equal
            </Button>
            <Button
              variant={allocation === "percentage" ? "default" : "outline"}
              onClick={() => setAllocation("percentage")}
            >
              Percentage
            </Button>
            <Button variant={allocation === "amount" ? "default" : "outline"} onClick={() => setAllocation("amount")}>
              Amounts
            </Button>
            <Button variant={allocation === "shares" ? "default" : "outline"} onClick={() => setAllocation("shares")}>
              Shares
            </Button>
          </div>

          {/* Allocation inputs */}
          {allocation === "percentage" && (
            <div className="grid sm:grid-cols-2 gap-3">
              {selectedMembers.map((u) => (
                <div className="grid gap-1" key={u}>
                  <Label>{members.find((m) => m.user_id === u)?.full_name || "User"}</Label>
                  <Input
                    type="number"
                    placeholder="%"
                    value={percentages[u] ?? ""}
                    onChange={(e) => setPercentages({ ...percentages, [u]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
          )}
          {allocation === "amount" && (
            <div className="grid sm:grid-cols-2 gap-3">
              {selectedMembers.map((u) => (
                <div className="grid gap-1" key={u}>
                  <Label>{members.find((m) => m.user_id === u)?.full_name || "User"}</Label>
                  <Input
                    type="number"
                    placeholder="₹"
                    value={amounts[u] ?? ""}
                    onChange={(e) => setAmounts({ ...amounts, [u]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
          )}
          {allocation === "shares" && (
            <div className="grid sm:grid-cols-2 gap-3">
              {selectedMembers.map((u) => (
                <div className="grid gap-1" key={u}>
                  <Label>{members.find((m) => m.user_id === u)?.full_name || "User"}</Label>
                  <Input
                    type="number"
                    placeholder="shares"
                    value={shares[u] ?? ""}
                    onChange={(e) => setShares({ ...shares, [u]: Number(e.target.value) })}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="text-xs text-muted-foreground">
            Total: <span className="font-semibold">₹{total.toLocaleString("en-IN")}</span> • Allocated:{" "}
            <span
              className={`font-semibold ${Math.abs(sumComputed - total) < 0.01 ? "text-green-600" : "text-red-600"}`}
            >
              ₹{sumComputed.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              className="bg-green-600 hover:bg-green-700"
              disabled={!groupId || !payerId || !description || total <= 0 || selectedMembers.length === 0 || loading}
            >
              {loading ? "Saving..." : "Save Split"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
