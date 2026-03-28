"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, HandCoins, Info } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { SettleUpConfirmDialog } from "./settle-up-confirm-dialog"

interface MemberBalance {
  user_id: string
  user_name: string
  mobile_number: string
  amount: number
  relationship: "owes_you" | "you_owe"
}

interface SettlementTransfer {
  from_user_id: string
  from_user_name: string
  to_user_id: string
  to_user_name: string
  amount: number
}

interface GroupMemberRow {
  user_id: string
  user_name: string | null
  mobile_number: string | null
}

interface ExpenseRow {
  id: string
  paid_by: string | null
}

interface ParticipantRow {
  split_expense_id: string
  user_id: string | null
  amount_owed: number | string | null
  is_settled: boolean
}

interface SettlementRow {
  id: string
  group_id: string
  from_user_id: string
  to_user_id: string
  amount: number | string | null
  created_at: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  groupId: string
  groupName: string
  onBalanceSettled?: () => void
}

const MONEY_SCALE = 100

const toMinor = (value: number | string | null | undefined) => {
  return Math.round((Number(value) || 0) * MONEY_SCALE)
}

const fromMinor = (value: number) => {
  return value / MONEY_SCALE
}

const edgeKey = (from: string, to: string) => `${from}__${to}`

const parseEdgeKey = (key: string) => {
  const [from, to] = key.split("__")
  return { from, to }
}

const chunkArray = <T,>(arr: T[], size: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size))
  }
  return out
}

export function BalanceDialog({ isOpen, onClose, groupId, groupName, onBalanceSettled }: Props) {
  const [balances, setBalances] = useState<MemberBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [showSettleDialog, setShowSettleDialog] = useState(false)
  const [selectedMember, setSelectedMember] = useState<MemberBalance | null>(null)
  const [simplify, setSimplify] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [simplifiedSettlements, setSimplifiedSettlements] = useState<SettlementTransfer[]>([])

  const supabase = createClient()

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const getDisplayName = (member?: GroupMemberRow) => {
    const name = member?.user_name?.trim()
    if (name) return name

    const mobile = member?.mobile_number?.trim()
    if (mobile) return mobile

    return "Unknown member"
  }

  const addEdge = (graph: Map<string, number>, from: string, to: string, amountMinor: number) => {
    if (!from || !to || from === to || amountMinor <= 0) return
    const key = edgeKey(from, to)
    graph.set(key, (graph.get(key) || 0) + amountMinor)
  }

  const buildAdjacency = (graph: Map<string, number>) => {
    const adj = new Map<string, Array<{ to: string; amount: number }>>()

    for (const [key, amount] of graph.entries()) {
      if (amount <= 0) continue
      const { from, to } = parseEdgeKey(key)
      if (!adj.has(from)) adj.set(from, [])
      adj.get(from)!.push({ to, amount })
    }

    return adj
  }

  const findPath = (graph: Map<string, number>, start: string, target: string): string[] | null => {
    if (start === target) return [start]

    const adj = buildAdjacency(graph)
    const queue: string[] = [start]
    const visited = new Set<string>([start])
    const parent = new Map<string, string>()

    while (queue.length > 0) {
      const node = queue.shift()!
      const neighbors = adj.get(node) || []

      for (const { to, amount } of neighbors) {
        if (amount <= 0 || visited.has(to)) continue

        visited.add(to)
        parent.set(to, node)

        if (to === target) {
          const path: string[] = [target]
          let cur = target
          while (parent.has(cur)) {
            cur = parent.get(cur)!
            path.push(cur)
          }
          path.reverse()
          return path
        }

        queue.push(to)
      }
    }

    return null
  }

  const applySettlementToGraph = (
    graph: Map<string, number>,
    debtorId: string,
    creditorId: string,
    settlementMinor: number,
  ) => {
    let remaining = settlementMinor

    while (remaining > 0) {
      const path = findPath(graph, debtorId, creditorId)

      if (!path || path.length < 2) {
        break
      }

      let flow = remaining

      for (let i = 0; i < path.length - 1; i++) {
        const key = edgeKey(path[i], path[i + 1])
        const amt = graph.get(key) || 0
        flow = Math.min(flow, amt)
      }

      if (flow <= 0) break

      for (let i = 0; i < path.length - 1; i++) {
        const key = edgeKey(path[i], path[i + 1])
        const amt = graph.get(key) || 0
        const next = amt - flow
        if (next <= 0) {
          graph.delete(key)
        } else {
          graph.set(key, next)
        }
      }

      remaining -= flow
    }

    return remaining
  }

  const computeNetFromGraph = (members: GroupMemberRow[], graph: Map<string, number>) => {
    const netMinor: Record<string, number> = {}

    for (const member of members) {
      netMinor[member.user_id] = 0
    }

    for (const [key, amount] of graph.entries()) {
      if (amount <= 0) continue
      const { from, to } = parseEdgeKey(key)
      netMinor[from] = (netMinor[from] || 0) - amount
      netMinor[to] = (netMinor[to] || 0) + amount
    }

    return netMinor
  }

  const loadAdjustedGraph = async () => {
    const { data: members, error: membersError } = await supabase
      .from("split_group_members")
      .select("user_id, user_name, mobile_number")
      .eq("group_id", groupId)

    if (membersError || !members) {
      console.error("Error loading members:", membersError)
      throw new Error("Failed to load group members")
    }

    const typedMembers = members as GroupMemberRow[]
    const memberById = new Map<string, GroupMemberRow>(typedMembers.map((m) => [m.user_id, m]))

    const { data: expenses, error: expensesError } = await supabase
      .from("split_expenses")
      .select("id, paid_by")
      .eq("group_id", groupId)

    if (expensesError) {
      console.error("Error loading expenses:", expensesError)
      throw new Error("Failed to load expenses")
    }

    const typedExpenses = (expenses || []) as ExpenseRow[]
    const expenseIds = typedExpenses.map((e) => e.id)
    const expenseById = new Map<string, ExpenseRow>(typedExpenses.map((e) => [e.id, e]))

    const graph = new Map<string, number>()

    if (expenseIds.length > 0) {
      const chunks = chunkArray(expenseIds, 100)

      const partResults = await Promise.all(
        chunks.map((chunk) =>
          supabase
            .from("split_expense_participants")
            .select("split_expense_id, user_id, amount_owed, is_settled")
            .eq("is_settled", false)
            .in("split_expense_id", chunk),
        ),
      )

      const hasPartError = partResults.some((r) => r.error)
      if (hasPartError) {
        console.error("Error loading expense participants:", partResults)
        throw new Error("Failed to load expense participants")
      }

      const participants = partResults.flatMap((r) => (r.data || []) as ParticipantRow[])

      for (const p of participants) {
        const debtorId = p.user_id
        const expense = expenseById.get(p.split_expense_id)
        const creditorId = expense?.paid_by
        const amountMinor = toMinor(p.amount_owed)

        if (!debtorId || !creditorId) continue
        if (debtorId === creditorId) continue
        if (amountMinor <= 0) continue

        addEdge(graph, debtorId, creditorId, amountMinor)
      }
    }

    const { data: settlements, error: settlementsError } = await supabase
      .from("split_settlements")
      .select("id, group_id, from_user_id, to_user_id, amount, created_at")
      .eq("group_id", groupId)
      .order("created_at", { ascending: true })

    if (settlementsError) {
      console.error("Error loading settlements:", settlementsError)
      throw new Error("Failed to load settlements")
    }

    const typedSettlements = (settlements || []) as SettlementRow[]

    for (const settlement of typedSettlements) {
      const debtorId = settlement.from_user_id
      const creditorId = settlement.to_user_id
      const amountMinor = toMinor(settlement.amount)

      if (!debtorId || !creditorId || amountMinor <= 0) continue

      const leftover = applySettlementToGraph(graph, debtorId, creditorId, amountMinor)

      if (leftover > 0) {
        console.warn(
          "Settlement amount exceeded currently available obligation path",
          settlement.id,
          "unapplied minor units:",
          leftover,
        )
      }
    }

    const netMinor = computeNetFromGraph(typedMembers, graph)

    return {
      members: typedMembers,
      memberById,
      graph,
      netMinor,
    }
  }

  const buildNormalBalances = (
    currentUserId: string,
    members: GroupMemberRow[],
    graph: Map<string, number>,
  ): MemberBalance[] => {
    const results: MemberBalance[] = []

    for (const member of members) {
      if (member.user_id === currentUserId) continue

      const owesYouMinor = graph.get(edgeKey(member.user_id, currentUserId)) || 0
      const youOweMinor = graph.get(edgeKey(currentUserId, member.user_id)) || 0
      const net = owesYouMinor - youOweMinor

      if (Math.abs(net) > 0) {
        results.push({
          user_id: member.user_id,
          user_name: getDisplayName(member),
          mobile_number: member.mobile_number || "",
          amount: fromMinor(Math.abs(net)),
          relationship: net > 0 ? "owes_you" : "you_owe",
        })
      }
    }

    return results.sort((a, b) => b.amount - a.amount)
  }

  const buildSimplifiedSettlements = (
    netMinor: Record<string, number>,
    memberById: Map<string, GroupMemberRow>,
  ): SettlementTransfer[] => {
    const creditors = Object.entries(netMinor)
      .filter(([, amount]) => amount > 0)
      .map(([user_id, amount]) => ({ user_id, amount }))
      .sort((a, b) => b.amount - a.amount)

    const debtors = Object.entries(netMinor)
      .filter(([, amount]) => amount < 0)
      .map(([user_id, amount]) => ({ user_id, amount: Math.abs(amount) }))
      .sort((a, b) => b.amount - a.amount)

    const settlements: SettlementTransfer[] = []

    let i = 0
    let j = 0

    while (i < creditors.length && j < debtors.length) {
      const creditor = creditors[i]
      const debtor = debtors[j]
      const transferMinor = Math.min(creditor.amount, debtor.amount)

      if (transferMinor > 0) {
        settlements.push({
          from_user_id: debtor.user_id,
          from_user_name: getDisplayName(memberById.get(debtor.user_id)),
          to_user_id: creditor.user_id,
          to_user_name: getDisplayName(memberById.get(creditor.user_id)),
          amount: fromMinor(transferMinor),
        })

        creditor.amount -= transferMinor
        debtor.amount -= transferMinor
      }

      if (creditor.amount === 0) i++
      if (debtor.amount === 0) j++
    }

    return settlements
  }

  const buildCurrentUserViewFromSimplified = (
    currentUserId: string,
    settlements: SettlementTransfer[],
    memberById: Map<string, GroupMemberRow>,
  ): MemberBalance[] => {
    const map = new Map<string, MemberBalance>()

    for (const s of settlements) {
      if (s.from_user_id === currentUserId) {
        const member = memberById.get(s.to_user_id)
        const prev = map.get(s.to_user_id)

        map.set(s.to_user_id, {
          user_id: s.to_user_id,
          user_name: getDisplayName(member),
          mobile_number: member?.mobile_number || "",
          amount: (prev?.amount || 0) + s.amount,
          relationship: "you_owe",
        })
      } else if (s.to_user_id === currentUserId) {
        const member = memberById.get(s.from_user_id)
        const prev = map.get(s.from_user_id)

        map.set(s.from_user_id, {
          user_id: s.from_user_id,
          user_name: getDisplayName(member),
          mobile_number: member?.mobile_number || "",
          amount: (prev?.amount || 0) + s.amount,
          relationship: "owes_you",
        })
      }
    }

    return Array.from(map.values()).sort((a, b) => b.amount - a.amount)
  }

  const loadBalances = async (forcedSimplify?: boolean) => {
    if (!isOpen) return

    try {
      setLoading(true)

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      const { data: groupRow, error: groupError } = await supabase
        .from("split_groups")
        .select("simplify_balances")
        .eq("id", groupId)
        .single()

      if (groupError) {
        console.error("Error loading group setting:", groupError)
        toast.error("Failed to load group setting")
        return
      }

      const simplifyFlag = forcedSimplify ?? !!groupRow?.simplify_balances
      setSimplify(simplifyFlag)

      const { members, memberById, graph, netMinor } = await loadAdjustedGraph()

      if (!simplifyFlag) {
        const normalBalances = buildNormalBalances(user.id, members, graph)
        setBalances(normalBalances)
        setSimplifiedSettlements([])
        return
      }

      const settlements = buildSimplifiedSettlements(netMinor, memberById)
      const currentUserBalances = buildCurrentUserViewFromSimplified(user.id, settlements, memberById)

      setSimplifiedSettlements(settlements)
      setBalances(currentUserBalances)
    } catch (error) {
      console.error("Error loading balances:", error)
      toast.error("Failed to load balances")
    } finally {
      setLoading(false)
    }
  }

  const handleSettleUp = (member: MemberBalance) => {
    setSelectedMember(member)
    setShowSettleDialog(true)
  }

  const handleConfirmSettle = async () => {
    if (!selectedMember) return

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      const fromUserId = selectedMember.relationship === "you_owe" ? user.id : selectedMember.user_id
      const toUserId = selectedMember.relationship === "you_owe" ? selectedMember.user_id : user.id

      const { error } = await supabase.from("split_settlements").insert({
        group_id: groupId,
        from_user_id: fromUserId,
        to_user_id: toUserId,
        amount: selectedMember.amount,
        created_by: user.id,
      })

      if (error) {
        console.error("Error inserting settlement:", error)
        toast.error("Failed to record settlement")
        return
      }

      toast.success(`Settled up with ${selectedMember.user_name}`)
      setShowSettleDialog(false)
      setSelectedMember(null)
      await loadBalances()
      onBalanceSettled?.()
    } catch (error) {
      console.error("Error settling balance:", error)
      toast.error("Failed to settle balance")
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  useEffect(() => {
    loadBalances()
  }, [isOpen, groupId])

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-background border border-gray-800 max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader className="pb-2">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-money-green-500" />
              Balances in {groupName}
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center justify-between px-1 pb-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <button className="h-5 w-5 p-0 hover:opacity-80" onClick={() => setShowInfo((v) => !v)}>
                <Info className="h-3 w-3" />
              </button>
              {showInfo && (
                <span>
                  {simplify
                    ? "Shows reduced payment paths from the same adjusted group balances."
                    : "Shows current balances after accounting for expenses and recorded settlements."}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs">Simplify</span>
              <input
                type="checkbox"
                checked={simplify}
                onChange={async (e) => {
                  const checked = e.target.checked
                  setSimplify(checked)

                  const { error } = await supabase
                    .from("split_groups")
                    .update({ simplify_balances: checked })
                    .eq("id", groupId)

                  if (error) {
                    toast.error("Failed to update setting")
                    setSimplify(!checked)
                    return
                  }

                  await loadBalances(checked)
                }}
                className="h-4 w-7 accent-money-green-500"
              />
            </div>
          </div>

          <ScrollArea className="max-h-[65vh] pr-1">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2 p-2">
                    <div className="h-8 w-8 bg-muted animate-pulse rounded-full" />
                    <div className="flex-1">
                      <div className="h-3 w-20 bg-muted animate-pulse rounded mb-1" />
                      <div className="h-2 w-12 bg-muted animate-pulse rounded" />
                    </div>
                    <div className="h-6 w-16 bg-muted animate-pulse rounded" />
                  </div>
                ))}
              </div>
            ) : balances.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">All settled up!</p>
                <p className="text-xs">No outstanding balances in this group</p>
              </div>
            ) : (
              <div className="space-y-2">
                {simplify && simplifiedSettlements.length > 0 && (
                  <div className="mb-3 p-2 bg-money-green-50 dark:bg-money-green-950 rounded-lg border border-money-green-200 dark:border-money-green-800">
                    <p className="text-xs text-money-green-700 dark:text-money-green-300 font-medium mb-1">
                      Simplified Settlements ({simplifiedSettlements.length} transfers)
                    </p>
                    <p className="text-xs text-money-green-600 dark:text-money-green-400">
                      Reduced payment plan: only {simplifiedSettlements.length} payment
                      {simplifiedSettlements.length !== 1 ? "s" : ""} needed to settle all group debts.
                    </p>
                  </div>
                )}

                {balances.map((member) => (
                  <div
                    key={member.user_id}
                    className="flex items-center justify-between p-2 rounded-xl bg-muted/20 border"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-money-green-100 text-money-green-600 text-xs">
                          {initials(member.user_name)}
                        </AvatarFallback>
                      </Avatar>

                      <div>
                        <div className="font-medium flex items-center gap-2 text-sm">{member.user_name}</div>
                        {member.mobile_number && (
                          <div className="text-xs text-muted-foreground">{member.mobile_number}</div>
                        )}
                        <div className="text-xs">
                          {member.relationship === "owes_you" ? (
                            <span className="text-money-green-600">owes you {formatCurrency(member.amount)}</span>
                          ) : (
                            <span className="text-red-600">you owe {formatCurrency(member.amount)}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="bg-orange-500 hover:bg-orange-600 text-white h-6 text-xs rounded-xl"
                      onClick={() => handleSettleUp(member)}
                    >
                      <HandCoins className="h-3 w-3 mr-1" />
                      Settle Up!
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end pt-2 border-t">
            <Button variant="outline" onClick={onClose} className="bg-transparent h-8 text-xs rounded-xl">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <SettleUpConfirmDialog
        isOpen={showSettleDialog}
        onClose={() => {
          setShowSettleDialog(false)
          setSelectedMember(null)
        }}
        member={selectedMember}
        onConfirm={handleConfirmSettle}
      />
    </>
  )
}
