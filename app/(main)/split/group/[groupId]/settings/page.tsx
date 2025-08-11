"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, UserPlus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { AddMemberDialog } from "@/components/main/add-member-dialog"

interface GroupMember {
  user_name: string
  mobile_number: string
  balance: number
}

interface GroupDetails {
  id: string
  name: string
  created_by: string
  created_at: string
}

export default function GroupSettingsPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [group, setGroup] = useState<GroupDetails | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddMember, setShowAddMember] = useState(false)
  const [showDeleteGroup, setShowDeleteGroup] = useState(false)

  useEffect(() => {
    loadGroupData()
  }, [groupId])

  const loadGroupData = async () => {
    try {
      setLoading(true)

      // Load group details
      const { data: groupData, error: groupError } = await supabase
        .from("split_groups")
        .select("*")
        .eq("id", groupId)
        .single()

      if (groupError) throw groupError
      setGroup(groupData)

      // Load member balances
      await loadMemberBalances()
    } catch (error: any) {
      console.error("Error loading group data:", error)
      toast.error(error.message || "Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  const loadMemberBalances = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      // Get all group members
      const { data: membersData, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_name, mobile_number, user_id")
        .eq("group_id", groupId)

      if (membersError) throw membersError

      // Calculate balances for each member
      const memberBalances = await Promise.all(
        (membersData || []).map(async (member: any) => {
          // Get total amount paid by this member
          const { data: paidExpenses, error: paidError } = await supabase
            .from("split_expenses")
            .select("total_amount")
            .eq("group_id", groupId)
            .eq("paid_by", member.user_id)

          if (paidError) throw paidError

          const totalPaid = (paidExpenses || []).reduce((sum: number, expense: any) => sum + expense.total_amount, 0)

          // Get total amount owed by this member
          const { data: owedExpenses, error: owedError } = await supabase
            .from("split_expense_participants")
            .select("amount_owed, split_expenses!inner(group_id)")
            .eq("user_id", member.user_id)
            .eq("split_expenses.group_id", groupId)

          if (owedError) throw owedError

          const totalOwed = (owedExpenses || []).reduce((sum: number, expense: any) => sum + expense.amount_owed, 0)

          // Net balance = totalPaid - totalOwed
          const balance = totalPaid - totalOwed

          return {
            user_name: member.user_name,
            mobile_number: member.mobile_number,
            balance: Math.round(balance * 100) / 100, // Round to 2 decimal places
          }
        }),
      )

      setMembers(memberBalances)
    } catch (error: any) {
      console.error("Error loading member balances:", error)
    }
  }

  const handleDeleteGroup = async () => {
    try {
      // Delete in order: participants -> expenses -> members -> group

      // Get all expense IDs for this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) throw expensesError

      // Delete all participants for these expenses
      if (expenses && expenses.length > 0) {
        const expenseIds = expenses.map((e) => e.id)
        const { error: participantsError } = await supabase
          .from("split_expense_participants")
          .delete()
          .in("split_expense_id", expenseIds)

        if (participantsError) throw participantsError
      }

      // Delete all expenses
      const { error: expensesDeleteError } = await supabase.from("split_expenses").delete().eq("group_id", groupId)

      if (expensesDeleteError) throw expensesDeleteError

      // Delete all group members
      const { error: membersError } = await supabase.from("split_group_members").delete().eq("group_id", groupId)

      if (membersError) throw membersError

      // Delete the group
      const { error: groupError } = await supabase.from("split_groups").delete().eq("id", groupId)

      if (groupError) throw groupError

      toast.success("Group deleted successfully")
      router.push("/split")
    } catch (error: any) {
      console.error("Error deleting group:", error)
      toast.error(error.message || "Failed to delete group")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Group not found</p>
          <Button onClick={() => router.back()} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-gray-800 px-4 py-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-semibold text-foreground">Group Settings</h1>
            <p className="text-sm text-muted-foreground">{group.name}</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Members Section */}
        <Card className="bg-background border-gray-800">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Members ({members.length})
            </CardTitle>
            <Button size="sm" onClick={() => setShowAddMember(true)} className="bg-purple-600 hover:bg-purple-700">
              <UserPlus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {members.map((member) => (
              <div key={member.mobile_number} className="flex items-center justify-between p-3 rounded-md bg-muted/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white font-medium">
                    {member.user_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{member.user_name}</p>
                    <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${member.balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {member.balance >= 0 ? "+" : ""}₹{member.balance}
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
            <div className="flex items-center justify-between p-4 rounded-md bg-red-50 dark:bg-red-950/20">
              <div>
                <h3 className="font-medium text-red-600">Delete Group</h3>
                <p className="text-sm text-red-600/80">
                  Permanently delete this group and all its expenses. This action cannot be undone.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setShowDeleteGroup(true)}
                className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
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

      {/* Delete Group Confirmation */}
      <AlertDialog open={showDeleteGroup} onOpenChange={setShowDeleteGroup}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Group</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{group.name}"? This will permanently delete:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>All group expenses</li>
                <li>All member data</li>
                <li>All transaction history</li>
              </ul>
              This action cannot be undone.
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
