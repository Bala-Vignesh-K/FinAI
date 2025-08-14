"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, UserPlus, Trash2, UserMinus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { AddMemberDialog } from "@/components/main/add-member-dialog"

interface GroupMember {
  id: string
  user_id: string
  user_name: string
  mobile_number: string
  joined_at: string
}

interface GroupData {
  id: string
  name: string
  description: string
  created_by: string
  created_at: string
  members: GroupMember[]
}

export default function GroupSettingsPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string
  const supabase = createClient()

  const [groupData, setGroupData] = useState<GroupData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddMember, setShowAddMember] = useState(false)
  const [showDeleteGroup, setShowDeleteGroup] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showRemoveMember, setShowRemoveMember] = useState<GroupMember | null>(null)
  const [isRemovingMember, setIsRemovingMember] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [showAdminOnlyDialog, setShowAdminOnlyDialog] = useState<string | null>(null)

  const loadGroupData = async () => {
    try {
      setLoading(true)

      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        toast.error("Please log in to continue")
        router.push("/login")
        return
      }

      setCurrentUserId(user.id)

      // Get group basic info
      const { data: group, error: groupError } = await supabase
        .from("split_groups")
        .select("id, name, description, created_by, created_at")
        .eq("id", groupId)
        .single()

      if (groupError || !group) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

      // Get group members
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("id, user_id, user_name, mobile_number, joined_at")
        .eq("group_id", groupId)
        .order("joined_at")

      if (membersError) {
        console.error("Error loading members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      setGroupData({
        id: group.id,
        name: group.name,
        description: group.description,
        created_by: group.created_by,
        created_at: group.created_at,
        members: members || [],
      })
    } catch (error) {
      console.error("Error loading group data:", error)
      toast.error("Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (groupId) {
      loadGroupData()
    }
  }, [groupId])

  const isCurrentUserAdmin = currentUserId && groupData && groupData.created_by === currentUserId

  const handleDeleteGroup = async () => {
    if (!groupData) return

    if (!isCurrentUserAdmin) {
      setShowAdminOnlyDialog("delete")
      return
    }

    try {
      setIsDeleting(true)

      // First, settle all balances between all group members
      const { data: groupExpenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error fetching group expenses:", expensesError)
        toast.error("Failed to settle group balances")
        return
      }

      const expenseIds = groupExpenses?.map((e) => e.id) || []

      if (expenseIds.length > 0) {
        // Mark all unsettled participant records as settled
        const { error: settleError } = await supabase
          .from("split_expense_participants")
          .update({ is_settled: true })
          .in("split_expense_id", expenseIds)
          .eq("is_settled", false)

        if (settleError) {
          console.error("Error settling group balances:", settleError)
          toast.error("Failed to settle group balances")
          return
        }
      }

      // Delete in correct order to avoid foreign key constraints
      // 1. Delete participants
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .in("split_expense_id", expenseIds)

      if (participantsError) {
        console.error("Error deleting participants:", participantsError)
      }

      // 2. Delete expenses
      const { error: expensesDeleteError } = await supabase.from("split_expenses").delete().eq("group_id", groupId)

      if (expensesDeleteError) {
        console.error("Error deleting expenses:", expensesDeleteError)
      }

      // 3. Delete members
      const { error: membersError } = await supabase.from("split_group_members").delete().eq("group_id", groupId)

      if (membersError) {
        console.error("Error deleting members:", membersError)
      }

      // 4. Delete group
      const { error: groupError } = await supabase.from("split_groups").delete().eq("id", groupId)

      if (groupError) {
        console.error("Error deleting group:", groupError)
        toast.error("Failed to delete group")
        return
      }

      toast.success("All balances settled and group deleted successfully")
      router.push("/split")
    } catch (error) {
      console.error("Error deleting group:", error)
      toast.error("Failed to delete group")
    } finally {
      setIsDeleting(false)
      setShowDeleteGroup(false)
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const handleRemoveMember = async (member: GroupMember) => {
    if (!member) return

    if (!isCurrentUserAdmin) {
      setShowAdminOnlyDialog("remove")
      return
    }

    try {
      setIsRemovingMember(true)

      // First, settle all balances for this member
      // Get all expenses in this group where the member is a participant
      const { data: groupExpenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error fetching group expenses:", expensesError)
        toast.error("Failed to settle member balances")
        return
      }

      const expenseIds = groupExpenses?.map((e) => e.id) || []

      if (expenseIds.length > 0) {
        // Mark all unsettled participant records for this member as settled
        const { error: settleError } = await supabase
          .from("split_expense_participants")
          .update({ is_settled: true })
          .eq("user_id", member.user_id)
          .in("split_expense_id", expenseIds)
          .eq("is_settled", false)

        if (settleError) {
          console.error("Error settling member balances:", settleError)
          toast.error("Failed to settle member balances")
          return
        }
      }

      // Then remove member from group
      const { error } = await supabase.from("split_group_members").delete().eq("id", member.id)

      if (error) {
        console.error("Error removing member:", error)
        toast.error("Failed to remove member")
        return
      }

      toast.success(`${member.user_name} removed from group and all balances settled`)
      loadGroupData() // Reload the group data
    } catch (error) {
      console.error("Error removing member:", error)
      toast.error("Failed to remove member")
    } finally {
      setIsRemovingMember(false)
      setShowRemoveMember(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          </div>
          <div className="space-y-4">
            <div className="h-64 bg-muted animate-pulse rounded-lg" />
            <div className="h-32 bg-muted animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (!groupData) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">Group not found</h1>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{groupData.name} Settings</h1>
              <p className="text-sm text-muted-foreground">Manage group members and settings</p>
            </div>
          </div>
        </div>

        {/* Members Section */}
        <Card className="mb-6 cred-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-money-green-500" />
                Members ({groupData.members.length})
              </CardTitle>
              <Button
                onClick={() => {
                  if (!isCurrentUserAdmin) {
                    setShowAdminOnlyDialog("add")
                    return
                  }
                  setShowAddMember(true)
                }}
                size="sm"
                className="bg-money-green-500 hover:bg-money-green-600 cred-button"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {groupData.members.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-money-green-100 text-money-green-600">
                      {getInitials(member.user_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{member.user_name}</p>
                      {member.user_id === groupData.created_by && (
                        <span className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded">Admin</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Joined {formatDate(member.joined_at)}</p>
                  </div>
                  {member.user_id !== groupData.created_by && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowRemoveMember(member)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    >
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Delete Group Section */}
        <Card className="border-red-200 cred-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
              <div>
                <h3 className="font-medium text-red-900">Delete Group</h3>
                <p className="text-sm text-red-700">
                  Permanently delete this group and all its expenses. This action cannot be undone.
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteGroup(true)}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 cred-button"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Group
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Add Member Dialog */}
        <AddMemberDialog
          isOpen={showAddMember}
          onClose={() => setShowAddMember(false)}
          groupId={groupId}
          onMemberAdded={loadGroupData}
        />

        {/* Remove Member Confirmation */}
        <AlertDialog open={!!showRemoveMember} onOpenChange={() => setShowRemoveMember(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Member</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to remove "{showRemoveMember?.user_name}" from this group?
                <br />
                <br />
                <strong>Important:</strong> Removing this member will automatically settle all outstanding balances
                between "{showRemoveMember?.user_name}" and all other members in this group. All their unsettled
                expenses will be marked as settled.
                <br />
                <br />
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isRemovingMember}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => showRemoveMember && handleRemoveMember(showRemoveMember)}
                disabled={isRemovingMember}
                className="bg-red-600 hover:bg-red-700"
              >
                {isRemovingMember ? "Removing..." : "Remove Member"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Group Confirmation */}
        <AlertDialog open={showDeleteGroup} onOpenChange={setShowDeleteGroup}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Group</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{groupData.name}"? This will permanently delete all expenses and member
                data. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteGroup}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700"
              >
                {isDeleting ? "Deleting..." : "Delete Group"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Admin Only Dialog */}
        <AlertDialog open={!!showAdminOnlyDialog} onOpenChange={() => setShowAdminOnlyDialog(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Admin Permission Required</AlertDialogTitle>
              <AlertDialogDescription>
                {showAdminOnlyDialog === "remove" && "Only the group admin can remove members from this group."}
                {showAdminOnlyDialog === "delete" && "Only the group admin can delete this group."}
                {showAdminOnlyDialog === "add" && "Only the group admin can add new members to this group."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={() => setShowAdminOnlyDialog(null)}>Understood</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
