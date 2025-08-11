"use client"

import { useEffect, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, UserPlus, Trash2, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { AddMemberDialog } from "@/components/main/add-member-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface GroupMember {
  user_id: string
  full_name: string
  mobile_number: string
  balance: number
}

interface Group {
  id: string
  name: string
  description: string | null
  member_count: number
  total_amount: number
}

export default function GroupSettingsPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddMember, setShowAddMember] = useState(false)
  const [showDeleteGroup, setShowDeleteGroup] = useState(false)

  const loadGroupData = useCallback(async () => {
    try {
      setLoading(true)
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to view group details")
        return
      }

      // Load group info
      const { data: groupData, error: groupError } = await supabase
        .from("split_groups")
        .select("id, name, description")
        .eq("id", groupId)
        .single()

      if (groupError || !groupData) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

      // Load members with balances
      const { data: memberData, error: memberError } = await supabase
        .from("split_group_members")
        .select(`
          user_id,
          user_profiles!inner(
            user_id,
            full_name,
            mobile_number
          )
        `)
        .eq("group_id", groupId)

      if (memberError) throw memberError

      // Calculate balances for each member
      const membersWithBalances = await Promise.all(
        (memberData || []).map(async (member: any) => {
          const userId = member.user_id
          const profile = member.user_profiles

          // Get total amount paid by this user in this group
          const { data: paidExpenses, error: paidError } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", groupId)
            .eq("paid_by", userId)

          if (paidError) throw paidError

          const totalPaid = (paidExpenses || []).reduce((sum: number, expense: any) => sum + expense.total_amount, 0)

          // Get total amount owed by this user in this group
          const { data: owedExpenses, error: owedError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, split_expenses!inner(group_id)")
            .eq("user_id", userId)
            .eq("split_expenses.group_id", groupId)

          if (owedError) throw owedError

          const totalOwed = (owedExpenses || []).reduce((sum: number, expense: any) => sum + expense.amount_owed, 0)

          // Net balance = totalPaid - totalOwed
          const balance = totalPaid - totalOwed

          return {
            user_id: userId,
            full_name: profile.full_name,
            mobile_number: profile.mobile_number,
            balance: Math.round(balance * 100) / 100, // Round to 2 decimal places
          }
        }),
      )

      // Load expenses to calculate total
      const { data: expenseData, error: expenseError } = await supabase
        .from("split_expenses")
        .select("total_amount")
        .eq("group_id", groupId)

      if (expenseError) throw expenseError

      const totalAmount = (expenseData || []).reduce((sum, expense) => sum + expense.total_amount, 0)
      const memberCount = membersWithBalances.length

      setGroup({
        id: groupData.id,
        name: groupData.name,
        description: groupData.description,
        member_count: memberCount,
        total_amount: totalAmount,
      })
      setMembers(membersWithBalances)
    } catch (error: any) {
      console.error("Error loading group data:", error)
      toast.error(error.message || "Failed to load group data")
    } finally {
      setLoading(false)
    }
  }, [groupId, supabase, router])

  useEffect(() => {
    loadGroupData()
  }, [loadGroupData])

  const handleDeleteGroup = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to delete group")
        return
      }

      // Delete in correct order to avoid foreign key constraints
      // 1. Delete participants
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .in(
          "split_expense_id",
          await supabase
            .from("split_expenses")
            .select("id")
            .eq("group_id", groupId)
            .then(({ data }) => (data || []).map((e) => e.id)),
        )

      if (participantsError) throw participantsError

      // 2. Delete expenses
      const { error: expensesError } = await supabase.from("split_expenses").delete().eq("group_id", groupId)

      if (expensesError) throw expensesError

      // 3. Delete members
      const { error: membersError } = await supabase.from("split_group_members").delete().eq("group_id", groupId)

      if (membersError) throw membersError

      // 4. Delete group
      const { error: groupError } = await supabase.from("split_groups").delete().eq("id", groupId)

      if (groupError) throw groupError

      toast.success("Group deleted successfully")
      router.push("/split")
    } catch (error: any) {
      console.error("Error deleting group:", error)
      toast.error(error.message || "Failed to delete group")
    }
    setShowDeleteGroup(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading group settings...</p>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Group not found</p>
          <Button onClick={() => router.push("/split")} className="mt-4">
            Back to Split
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-gray-800 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => router.push(`/split/group/${groupId}`)}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-foreground">Group Settings</h1>
              <p className="text-sm text-muted-foreground">{group.name}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Members */}
        <Card className="bg-background border-gray-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Members ({members.length})
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddMember(true)}
                className="bg-transparent border-gray-800"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {members.map((member) => (
              <div key={member.user_id} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <span className="text-sm font-medium text-purple-600">
                      {member.full_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{member.full_name}</p>
                    <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${member.balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {member.balance >= 0 ? "+" : ""}₹{Math.abs(member.balance)}
                  </p>
                  <p className="text-xs text-muted-foreground">{member.balance >= 0 ? "gets back" : "owes"}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="bg-background border-red-800">
          <CardHeader>
            <CardTitle className="text-red-600">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
              <div>
                <h3 className="font-medium text-red-600">Delete Group</h3>
                <p className="text-sm text-red-600/80">
                  Permanently delete this group and all its expenses. This action cannot be undone.
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteGroup(true)}
                className="bg-red-600 hover:bg-red-700"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Group
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Member Dialog */}
      <AddMemberDialog
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
        onMemberAdded={loadGroupData}
        groupId={groupId}
      />

      {/* Delete Group Confirmation Dialog */}
      <AlertDialog open={showDeleteGroup} onOpenChange={setShowDeleteGroup}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Group</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{group.name}"? This will permanently delete the group and all its
              expenses. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteGroup} className="bg-red-600 hover:bg-red-700">
              Delete Group
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
