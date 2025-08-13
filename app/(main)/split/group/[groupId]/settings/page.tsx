"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Users, Trash2, UserPlus, Settings } from "lucide-react"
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { AddMemberDialog } from "@/components/main/add-member-dialog"

interface GroupMember {
  user_id: string
  user_name: string
  mobile_number: string
  is_admin: boolean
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
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [showAddMember, setShowAddMember] = useState(false)

  const initials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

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
        .select("user_id, user_name, mobile_number, is_admin")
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

  const handleRemoveMember = async (memberUserId: string, memberName: string) => {
    try {
      // First, settle all balances for this member
      const { data: expenses, error: expensesError } = await supabase
        .from("split_expenses")
        .select("id")
        .eq("group_id", groupId)

      if (expensesError) {
        console.error("Error loading expenses:", expensesError)
        toast.error("Failed to load group expenses")
        return
      }

      const expenseIds = expenses?.map((e) => e.id) || []

      if (expenseIds.length > 0) {
        // Mark all unsettled participant records for this member as settled
        const { error: settlementError } = await supabase
          .from("split_expense_participants")
          .update({
            is_settled: true,
            settled_at: new Date().toISOString(),
          })
          .eq("user_name", memberName)
          .eq("is_settled", false)
          .in("split_expense_id", expenseIds)

        if (settlementError) {
          console.error("Error settling member balances:", settlementError)
          toast.error("Failed to settle member balances")
          return
        }
      }

      // Remove the member from the group
      const { error: removeError } = await supabase
        .from("split_group_members")
        .delete()
        .eq("group_id", groupId)
        .eq("user_id", memberUserId)

      if (removeError) {
        console.error("Error removing member:", removeError)
        toast.error("Failed to remove member")
        return
      }

      toast.success(`${memberName} has been removed from the group and all balances have been settled`)
      loadGroupData() // Reload data
    } catch (error) {
      console.error("Error removing member:", error)
      toast.error("Failed to remove member")
    }
  }

  const handleMemberAdded = () => {
    setShowAddMember(false)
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
            <div className="h-32 bg-muted animate-pulse rounded-lg" />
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

  const currentUserMember = groupData.members.find((m) => m.user_id === currentUserId)
  const isCurrentUserAdmin = currentUserMember?.is_admin || false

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
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Settings className="h-6 w-6 text-money-green-500" />
                {groupData.name} Settings
              </h1>
              <p className="text-sm text-muted-foreground">{groupData.description}</p>
            </div>
          </div>
        </div>

        {/* Group Info */}
        <Card className="mb-6 cred-card">
          <CardHeader>
            <CardTitle>Group Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Group Name</label>
              <p className="text-lg">{groupData.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Description</label>
              <p className="text-lg">{groupData.description}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Created</label>
              <p className="text-lg">{new Date(groupData.created_at).toLocaleDateString()}</p>
            </div>
          </CardContent>
        </Card>

        {/* Members */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-money-green-500" />
                Members ({groupData.members.length})
              </div>
              {isCurrentUserAdmin && (
                <Button
                  size="sm"
                  className="bg-money-green-500 hover:bg-money-green-600 text-white"
                  onClick={() => setShowAddMember(true)}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Member
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {groupData.members.map((member) => (
              <div key={member.user_id} className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-money-green-100 text-money-green-600">
                      {initials(member.user_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium flex items-center gap-2">
                      {member.user_name}
                      {member.is_admin && (
                        <span className="text-xs bg-money-green-100 text-money-green-600 px-2 py-1 rounded">Admin</span>
                      )}
                      {member.user_id === currentUserId && (
                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">You</span>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">{member.mobile_number}</div>
                  </div>
                </div>
                {isCurrentUserAdmin && member.user_id !== currentUserId && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 bg-transparent">
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove Member</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to remove <strong>{member.user_name}</strong> from this group?
                          <br />
                          <br />
                          <span className="text-orange-600 font-medium">
                            Note: Removing this member will automatically settle all balances between {member.user_name}{" "}
                            and every other member in this group.
                          </span>
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleRemoveMember(member.user_id, member.user_name)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Remove Member
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Add Member Dialog */}
        <AddMemberDialog
          isOpen={showAddMember}
          onClose={() => setShowAddMember(false)}
          onMemberAdded={handleMemberAdded}
          groupId={groupId}
        />
      </div>
    </div>
  )
}
