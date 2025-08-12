"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Users, Loader2, HandCoins } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { SettleUpConfirmDialog } from "@/components/main/settle-up-confirm-dialog"

interface MemberBalance {
  user_id: string
  user_name: string
  mobile_number: string
  relationship: "owes_you" | "you_owe" | "settled"
  amount: number
}

interface BalanceDialogProps {
  isOpen: boolean
  onClose: () => void
  groupId: string
  groupName: string
  onBalanceSettled: () => void
}

export function BalanceDialog({ isOpen, onClose, groupId, groupName, onBalanceSettled }: BalanceDialogProps) {
  const [memberBalances, setMemberBalances] = useState<MemberBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [currentUserName, setCurrentUserName] = useState<string>("")
  const [showSettleDialog, setShowSettleDialog] = useState(false)
  const [selectedMember, setSelectedMember] = useState<MemberBalance | null>(null)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && groupId) {
      fetchMemberBalances()
    }
  }, [isOpen, groupId])

  const fetchMemberBalances = async () => {
    setLoading(true)
    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        console.error("Error getting user:", userError)
        return
      }

      // Get current user's profile
      const { data: currentUserProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single()

      if (profileError || !currentUserProfile) {
        console.error("Error getting user profile:", profileError)
        return
      }

      setCurrentUserName(currentUserProfile.full_name)

      // Get all group members
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)
        .neq("user_name", currentUserProfile.full_name) // Exclude current user

      if (membersError) {
        console.error("Error loading members:", membersError)
        return
      }

      // Get all expenses for this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, total_amount, paid_by_name")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        return
      }

      const expenseIds = expenses?.map((e) => e.id) || []

      // Calculate balances for each member relative to current user
      const balances: MemberBalance[] = []

      for (const member of members || []) {
        // Calculate what current user paid for this member
        let currentUserPaidForMember = 0

        // Get expenses paid by current user where this member participated
        const currentUserExpenses = expenses?.filter((e) => e.paid_by_name === currentUserProfile.full_name) || []

        for (const expense of currentUserExpenses) {
          const { data: participation, error: participationError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, is_settled")
            .eq("split_expense_id", expense.id)
            .eq("user_name", member.user_name)
            .single()

          if (!participationError && participation && !participation.is_settled) {
            currentUserPaidForMember += participation.amount_owed
          }
        }

        // Calculate what this member paid for current user
        let memberPaidForCurrentUser = 0

        // Get expenses paid by this member where current user participated
        const memberExpenses = expenses?.filter((e) => e.paid_by_name === member.user_name) || []

        for (const expense of memberExpenses) {
          const { data: participation, error: participationError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, is_settled")
            .eq("split_expense_id", expense.id)
            .eq("user_name", currentUserProfile.full_name)
            .single()

          if (!participationError && participation && !participation.is_settled) {
            memberPaidForCurrentUser += participation.amount_owed
          }
        }

        // Calculate net balance
        const netBalance = currentUserPaidForMember - memberPaidForCurrentUser

        let relationship: "owes_you" | "you_owe" | "settled"
        if (netBalance > 0) {
          relationship = "owes_you"
        } else if (netBalance < 0) {
          relationship = "you_owe"
        } else {
          relationship = "settled"
        }

        balances.push({
          user_id: member.user_id,
          user_name: member.user_name,
          mobile_number: member.mobile_number,
          relationship,
          amount: Math.abs(netBalance),
        })
      }

      // Sort by amount (highest first)
      balances.sort((a, b) => b.amount - a.amount)
      setMemberBalances(balances)
    } catch (error) {
      console.error("Error fetching member balances:", error)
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
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
        return
      }

      // Get current user's profile
      const { data: currentUserProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .single()

      if (profileError || !currentUserProfile) {
        toast.error("Failed to get user profile")
        return
      }

      // Get all expenses for this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id, paid_by_name")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load expenses")
        return
      }

      // Mark all unsettled participations between current user and selected member as settled
      const expenseIds = expenses?.map((e) => e.id) || []

      if (expenseIds.length > 0) {
        // Settle participations where current user paid and selected member participated
        const { error: settleError1 } = await supabase
          .from("split_expense_participants")
          .update({ is_settled: true, settled_at: new Date().toISOString() })
          .in("split_expense_id", expenseIds)
          .eq("user_name", selectedMember.user_name)
          .eq("is_settled", false)

        if (settleError1) {
          console.error("Error settling participations 1:", settleError1)
          toast.error("Failed to settle balances")
          return
        }

        // Settle participations where selected member paid and current user participated
        const { error: settleError2 } = await supabase
          .from("split_expense_participants")
          .update({ is_settled: true, settled_at: new Date().toISOString() })
          .in("split_expense_id", expenseIds)
          .eq("user_name", currentUserProfile.full_name)
          .eq("is_settled", false)

        if (settleError2) {
          console.error("Error settling participations 2:", settleError2)
          toast.error("Failed to settle balances")
          return
        }
      }

      toast.success(`Settled up with ${selectedMember.user_name}!`)
      setShowSettleDialog(false)
      setSelectedMember(null)
      fetchMemberBalances() // Refresh balances
      onBalanceSettled() // Notify parent to refresh
    } catch (error) {
      console.error("Error settling balance:", error)
      toast.error("Failed to settle balance")
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getRelationshipText = (relationship: string) => {
    switch (relationship) {
      case "owes_you":
        return "owes you"
      case "you_owe":
        return "you owe"
      case "settled":
        return "settled up"
      default:
        return ""
    }
  }

  const getRelationshipColor = (relationship: string) => {
    switch (relationship) {
      case "owes_you":
        return "text-money-green-500"
      case "you_owe":
        return "text-red-500"
      case "settled":
        return "text-muted-foreground"
      default:
        return "text-muted-foreground"
    }
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-money-green-500" />
              Member Balances
              <Badge variant="outline" className="border-money-green-500 text-money-green-500">
                {groupName}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-money-green-500" />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Current User Info */}
              <div className="bg-money-green-50 p-4 rounded-lg text-center border border-money-green-200">
                <p className="text-sm text-money-green-700 mb-1">Your balances with each member</p>
                <p className="text-lg font-bold text-money-green-600">{currentUserName}</p>
              </div>

              {/* Individual Member Balances */}
              <div>
                <h4 className="font-medium mb-3">Individual Balances</h4>
                <ScrollArea className="max-h-80">
                  <div className="space-y-3">
                    {memberBalances.map((member) => (
                      <div
                        key={member.user_id}
                        className="flex items-center justify-between p-3 bg-muted/20 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-money-green-100 text-money-green-600">
                              {getInitials(member.user_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{member.user_name}</p>
                            <p className="text-xs text-muted-foreground">{member.mobile_number}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            {member.amount > 0 ? (
                              <>
                                <div className="flex items-center gap-1">
                                  {member.relationship === "owes_you" ? (
                                    <TrendingUp className="h-4 w-4 text-money-green-500" />
                                  ) : (
                                    <TrendingDown className="h-4 w-4 text-red-500" />
                                  )}
                                  <span className={`font-bold ${getRelationshipColor(member.relationship)}`}>
                                    ₹{member.amount.toFixed(2)}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  {getRelationshipText(member.relationship)}
                                </p>
                              </>
                            ) : (
                              <>
                                <span className="font-bold text-muted-foreground">₹0.00</span>
                                <p className="text-xs text-muted-foreground">settled up</p>
                              </>
                            )}
                          </div>
                          {member.amount > 0 && (
                            <Button
                              size="sm"
                              className="bg-money-green-500 hover:bg-money-green-600 text-white text-xs px-3 py-1 h-8"
                              onClick={() => handleSettleUp(member)}
                            >
                              <HandCoins className="h-3 w-3 mr-1" />
                              Settle Up!
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}

                    {memberBalances.length === 0 && (
                      <div className="text-center py-4 text-muted-foreground">
                        <p>No other members in this group</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>

              <div className="bg-muted/20 p-3 rounded-lg">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-money-green-500">Green</strong> means they owe you money,{" "}
                  <strong className="text-red-500">Red</strong> means you owe them money.
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <SettleUpConfirmDialog
        isOpen={showSettleDialog}
        onClose={() => {
          setShowSettleDialog(false)
          setSelectedMember(null)
        }}
        onConfirm={handleConfirmSettle}
        member={selectedMember}
      />
    </>
  )
}
