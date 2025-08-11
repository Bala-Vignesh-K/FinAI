"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, UserPlus, Trash2, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { AddMemberDialog } from "@/components/main/add-member-dialog"

interface GroupMember {
  user_id: string
  user_name: string
  mobile_number: string
}

interface GroupData {
  id: string
  name: string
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
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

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
        .select("id, name, created_by, created_at")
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
        .select("user_id, user_name, mobile_number")
        .eq("group_id", groupId)
        .order("user_name")

      if (membersError) {
        console.error("Error loading members:", membersError)
        toast.error("Failed to load group members")
        return
      }

      setGroupData({
        id: group.id,
        name: group.name,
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

  const handleDeleteGroup = async () => {
    try {
      // Delete in order: participants -> expenses -> members -> group

      // First, get all expenses for this group
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error fetching expenses:", expensesError)
        toast.error("Failed to delete group")
        return
      }

      // Delete all participants for all expenses
      if (expenses && expenses.length > 0) {
        const expenseIds = expenses.map((e) => e.id)
        const { error: participantsError } = await supabase
          .from("split_expense_participants")
          .delete()
          .in("split_expense_id", expenseIds)

        if (participantsError) {
          console.error("Error deleting participants:", participantsError)
          toast.error("Failed to delete group")
          return
        }
      }

      // Delete all expenses
      const { error: expensesDeleteError } = await supabase.from("split_expenses").delete().eq("group_id", groupId)

      if (expensesDeleteError) {
        console.error("Error deleting expenses:", expensesDeleteError)
        toast.error("Failed to delete group")
        return
      }

      // Delete all members
      const { error: membersError } = await supabase.from("split_group_members").delete().eq("group_id", groupId)

      if (membersError) {
        console.error("Error deleting members:", membersError)
        toast.error("Failed to delete group")
        return
      }

      // Finally, delete the group
      const { error: groupError } = await supabase.from("split_groups").delete().eq("id", groupId)

      if (groupError) {
        console.error("Error deleting group:", groupError)
        toast.error("Failed to delete group")
        return
      }

      toast.success("Group deleted successfully")
      router.push("/split")
    } catch (error) {
      console.error("Error deleting group:", error)
      toast.error("Failed to delete group")
    }
  }

  const handleMemberAdded = () => {
    setShowAddMemberDialog(false)
    loadGroupData()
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
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{groupData.name} Settings</h1>
            <p className="text-sm text-muted-foreground">Manage group members and settings</p>
          </div>
        </div>

        {/* Members Section */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Members ({groupData.members.length})
              </CardTitle>
              <Button onClick={() => setShowAddMemberDialog(true)} size="sm">
                <UserPlus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {groupData.members.map((member) => (
              <div key={member.user_id} className="flex items-center justify-between p-3 rounded-md bg-muted/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <span className="text-sm font-medium text-purple-600">
                      {member.user_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{member.user_name}</p>
                    <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
                  </div>
                </div>
                {member.user_id === groupData.created_by && <Badge variant="secondary">Admin</Badge>}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Danger Zone
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 border border-red-200 rounded-md">
              <div>
                <h3 className="font-medium text-red-600">Delete Group</h3>
                <p className="text-sm text-muted-foreground">
                  Permanently delete this group and all its expenses. This action cannot be undone.
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Group
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete the group "{groupData.name}" and all its expenses and members. This
                      action cannot be undone.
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
          </CardContent>
        </Card>

        {/* Add Member Dialog */}
        <AddMemberDialog
          isOpen={showAddMemberDialog}
          onClose={() => setShowAddMemberDialog(false)}
          onMemberAdded={handleMemberAdded}
          groupId={groupId}
        />
      </div>
    </div>
  )
}
