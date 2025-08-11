"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ArrowLeft, Users, UserPlus, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface GroupDetails {
  id: string
  name: string
  description: string
  created_by: string
  created_at: string
}

interface GroupMember {
  id: string
  user_id: string
  user_name: string
  mobile_number: string
  joined_at: string
}

export default function GroupSettingsPage() {
  const params = useParams()
  const router = useRouter()
  const groupId = params.groupId as string

  const [group, setGroup] = useState<GroupDetails | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [loading, setLoading] = useState(true)
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const supabase = createClient()

  const fetchGroupData = async () => {
    setLoading(true)
    try {
      // Fetch group details
      const { data: groupData, error: groupError } = await supabase
        .from("split_groups")
        .select("*")
        .eq("id", groupId)
        .single()

      if (groupError) throw groupError
      setGroup(groupData)

      // Fetch group members
      const { data: membersData, error: membersError } = await supabase
        .from("split_group_members")
        .select("*")
        .eq("group_id", groupId)
        .order("joined_at")

      if (membersError) throw membersError
      setMembers(membersData || [])
    } catch (error) {
      console.error("Error fetching group data:", error)
      toast.error("Failed to load group data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (groupId) {
      fetchGroupData()
    }
  }, [groupId])

  const handleDeleteGroup = async () => {
    setIsDeleting(true)
    try {
      // Delete in correct order to avoid foreign key constraints

      // 1. Delete all expense participants
      const { error: participantsError } = await supabase
        .from("split_expense_participants")
        .delete()
        .in("split_expense_id", supabase.from("split_expenses").select("id").eq("group_id", groupId))

      if (participantsError) throw participantsError

      // 2. Delete all expenses
      const { error: expensesError } = await supabase.from("split_expenses").delete().eq("group_id", groupId)

      if (expensesError) throw expensesError

      // 3. Delete all group members
      const { error: membersError } = await supabase.from("split_group_members").delete().eq("group_id", groupId)

      if (membersError) throw membersError

      // 4. Delete the group
      const { error: groupError } = await supabase.from("split_groups").delete().eq("id", groupId)

      if (groupError) throw groupError

      toast.success("Group deleted successfully")
      router.push("/split")
    } catch (error) {
      console.error("Error deleting group:", error)
      toast.error("Failed to delete group")
    } finally {
      setIsDeleting(false)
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

  if (loading) {
    return (
      <div className="container mx-auto p-4 flex items-center justify-center h-[calc(100vh-5rem)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="container mx-auto p-4 text-center">
        <p>Group not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="container mx-auto p-2 sm:p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold cred-heading">Group Settings</h1>
            <p className="text-sm text-muted-foreground">{group.name}</p>
          </div>
        </div>

        {/* Members Section */}
        <Card className="cred-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-500" />
                Members ({members.length})
              </CardTitle>
              <Button onClick={() => setIsAddMemberOpen(true)} size="sm" className="flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                Add Member
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {members.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-purple-500/20 text-purple-600">
                        {getInitials(member.user_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{member.user_name}</p>
                      <p className="text-sm text-muted-foreground">{member.mobile_number}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="cred-card border-red-500/20">
          <CardHeader>
            <CardTitle className="text-red-500">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="font-medium text-red-500">Delete Group</h3>
                <p className="text-sm text-muted-foreground">
                  This will permanently delete the group and all its expenses. This action cannot be undone.
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    Delete Group
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Group</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete "{group.name}"? This will permanently delete all expenses,
                      participants, and group data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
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
            </div>
          </CardContent>
        </Card>
      </div>

      <AddMemberDialog
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        groupId={groupId}
        onMemberAdded={fetchGroupData}
      />
    </>
  )
}
