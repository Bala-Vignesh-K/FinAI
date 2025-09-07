"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, UserPlus, Trash2, UserMinus, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Switch } from "@/components/ui/switch"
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
  const [simplifyBalances, setSimplifyBalances] = useState(false)
  const [showInfoTooltip, setShowInfoTooltip] = useState(false)

  const loadGroupData = async () => {
    try {
      setLoading(true)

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

      const { data: group, error: groupError } = await supabase
        .from("split_groups")
        .select("id, name, description, created_by, created_at, simplify_balances")
        .eq("id", groupId)
        .single()

      if (groupError || !group) {
        toast.error("Group not found")
        router.push("/split")
        return
      }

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
      setSimplifyBalances(!!(group as any).simplify_balances)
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

      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .in("split_expense_id", expenseIds)

      if (participantsError) {
        console.error("Error deleting participants:", participantsError)
      }

      const { error: expensesDeleteError } = await supabase.from("split_expenses").delete().eq("group_id", groupId)

      if (expensesDeleteError) {
        console.error("Error deleting expenses:", expensesDeleteError)
      }

      const { error: membersError } = await supabase.from("split_group_members").delete().eq("group_id", groupId)

      if (membersError) {
        console.error("Error deleting members:", membersError)
      }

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

      const { error } = await supabase.from("split_group_members").delete().eq("id", member.id)

      if (error) {
        console.error("Error removing member:", error)
        toast.error("Failed to remove member")
        return
      }

      toast.success(`${member.user_name} removed from group and all balances settled`)
      loadGroupData()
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
      <div className="min-h-screen bg-background p-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="h-6 w-32 bg-muted animate-pulse rounded" />
          </div>
          <div className="space-y-3">
            <div className="h-48 bg-muted animate-pulse rounded-lg" />
            <div className="h-24 bg-muted animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    )
  }

  if (!groupData) {
    return (
      <div className="min-h-screen bg-background p-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-lg font-bold">Group not found</h1>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-3">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-lg font-bold">{groupData.name} Settings</h1>
              <p className="text-xs text-muted-foreground">Manage group members and settings</p>
            </div>
          </div>
        </div>

        {/* Members Section */}
        <Card className="mb-4 cred-card">
          <CardHeader className="pb-2 px-2">
            <div className="flex items-center justify-between px-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-money-green-500" />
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
                className="bg-money-green-500 hover:bg-money-green-600 cred-button h-7 text-xs"
              >
                <UserPlus className="h-3 w-3 mr-1" />
                Add Member
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-1 p-1">
            {groupData.members.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-xl mx-1">
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-money-green-100 text-money-green-600 text-xs">
                      {getInitials(member.user_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{member.user_name}</p>
                      {member.user_id === groupData.created_by && (
                        <span className="text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">Admin</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{member.mobile_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Joined {formatDate(member.joined_at)}</p>
                  </div>
                  {member.user_id !== groupData.created_by && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowRemoveMember(member)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 h-6 w-6 p-0"
                    >
                      <UserMinus className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Simplify Balances Section */}
        <Card className="mb-4 cred-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Simplify balances</span>
                <div className="relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0 hover:bg-muted/50"
                    onClick={() => setShowInfoTooltip(!showInfoTooltip)}
                  >
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Button>
                  {showInfoTooltip && (
                    <>
                      {/* Backdrop to close tooltip when clicked outside */}
                      <div className="fixed inset-0 z-10" onClick={() => setShowInfoTooltip(false)} />
                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 z-20 w-64 p-3 bg-popover border rounded-lg shadow-lg">
                        <p className="text-xs text-popover-foreground">
                          Toggle this and If Tony owes Steve and Steve owes Natasha, then Tony will straight up owe
                          Natasha
                        </p>
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-border" />
                      </div>
                    </>
                  )}
                </div>
              </div>
              <Switch
                checked={simplifyBalances}
                onCheckedChange={async (checked) => {
                  setSimplifyBalances(checked)
                  const { error } = await supabase
                    .from("split_groups")
                    .update({ simplify_balances: checked })
                    .eq("id", groupId)
                  if (error) {
                    console.error("Error updating simplify_balances:", error)
                    toast.error("Failed to update setting")
                    // Revert UI on error
                    setSimplifyBalances(!checked)
                  } else {
                    toast.success(`Simplify balances ${checked ? "enabled" : "disabled"}`)
                  }
                }}
                className="data-[state=unchecked]:bg-gray-300 dark:data-[state=unchecked]:bg-gray-600"
              />
            </div>
          </CardContent>
        </Card>

        {/* Delete Group Section */}
        <Card className="border-red-200 cred-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
              <div>
                <h3 className="font-medium text-red-900 text-sm">Delete Group</h3>
                <p className="text-xs text-red-700">
                  Permanently delete this group and all its expenses. This action cannot be undone.
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteGroup(true)}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 cred-button h-8 text-xs"
              >
                <Trash2 className="h-3 w-3 mr-1" />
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
          <AlertDialogContent className="max-w-sm mx-auto rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base">Remove Member</AlertDialogTitle>
              <AlertDialogDescription className="text-xs">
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
              <AlertDialogCancel disabled={isRemovingMember} className="text-xs rounded-xl">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => showRemoveMember && handleRemoveMember(showRemoveMember)}
                disabled={isRemovingMember}
                className="bg-red-600 hover:bg-red-700 text-xs rounded-xl"
              >
                {isRemovingMember ? "Removing..." : "Remove Member"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Group Confirmation */}
        <AlertDialog open={showDeleteGroup} onOpenChange={setShowDeleteGroup}>
          <AlertDialogContent className="max-w-sm mx-auto rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base">Delete Group</AlertDialogTitle>
              <AlertDialogDescription className="text-xs">
                Are you sure you want to delete "{groupData.name}"? This will permanently delete all expenses and member
                data. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting} className="text-xs rounded-xl">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteGroup}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 text-xs rounded-xl"
              >
                {isDeleting ? "Deleting..." : "Delete Group"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Admin Only Dialog */}
        <AlertDialog open={!!showAdminOnlyDialog} onOpenChange={() => setShowAdminOnlyDialog(null)}>
          <AlertDialogContent className="max-w-sm mx-auto rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base">Admin Permission Required</AlertDialogTitle>
              <AlertDialogDescription className="text-xs">
                {showAdminOnlyDialog === "remove" && "Only the group admin can remove members from this group."}
                {showAdminOnlyDialog === "delete" && "Only the group admin can delete this group."}
                {showAdminOnlyDialog === "add" && "Only the group admin can add new members to this group."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={() => setShowAdminOnlyDialog(null)} className="text-xs rounded-xl">
                Understood
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
