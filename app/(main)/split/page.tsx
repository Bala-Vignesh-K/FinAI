"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, Users, TrendingUp, TrendingDown, ChevronRight, Loader2, UserPlus } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { SplitExpenseDialog } from "@/components/main/split-expense-dialog"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"

interface Group {
  id: string
  name: string
  description: string
  member_count: number
  total_expenses: number
  your_balance: number
}

interface RecentSplit {
  id: string
  description: string
  total_amount: number
  paid_by_name: string
  expense_date: string
  group_name: string
  participants_count: number
}

export default function SplitPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [recentSplits, setRecentSplits] = useState<RecentSplit[]>([])
  const [loading, setLoading] = useState(true)
  const [totalBalance, setTotalBalance] = useState(0)
  const [isCreateSplitOpen, setIsCreateSplitOpen] = useState(false)
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("full_name")
          .eq("id", user.id)
          .single()
        
        setCurrentUser({
          id: user.id,
          name: profile?.full_name || "You"
        })
      }
    }
    getCurrentUser()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch groups where user is a member (not just created by them)
      const { data: groupsData, error: groupsError } = await supabase
        .from("split_groups")
        .select(`
          id,
          name,
          description,
          split_group_members!inner(user_id),
          split_expenses(total_amount)
        `)
        .eq("split_group_members.user_id", user.id)
        .order("name")

      if (groupsError) throw groupsError

      // Get member counts for each group
      const groupIds = groupsData?.map(g => g.id) || []
      const { data: memberCounts, error: memberCountError } = await supabase
        .from("split_group_members")
        .select("group_id")
        .in("group_id", groupIds)

      if (memberCountError) throw memberCountError

      // Count members per group
      const memberCountMap = new Map()
      memberCounts?.forEach(member => {
        const count = memberCountMap.get(member.group_id) || 0
        memberCountMap.set(member.group_id, count + 1)
      })

      // Fetch user's balance across all groups
      const { data: balanceData, error: balanceError } = await supabase
        .from("split_expense_participants")
        .select("amount_owed, is_settled")
        .eq("user_id", user.id)

      if (balanceError) throw balanceError

      const userBalance = balanceData?.reduce((sum, item) => {
        return sum + (item.is_settled ? 0 : item.amount_owed)
      }, 0) || 0

      setTotalBalance(userBalance)

      // Process groups data
      const processedGroups = groupsData?.map(group => ({
        id: group.id,
        name: group.name,
        description: group.description,
        member_count: memberCountMap.get(group.id) || 0,
        total_expenses: group.split_expenses?.reduce((sum: number, exp: any) => sum + exp.total_amount, 0) || 0,
        your_balance: 0 // This would need a more complex query to calculate per group
      })) || []

      setGroups(processedGroups)

      // Fetch recent splits from groups user is part of
      const { data: splitsData, error: splitsError } = await supabase
        .from("split_expenses")
        .select(`
          id,
          description,
          total_amount,
          paid_by_name,
          expense_date,
          split_groups!inner(name, split_group_members!inner(user_id)),
          split_expense_participants(count)
        `)
        .eq("split_groups.split_group_members.user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10)

      if (splitsError) throw splitsError

      const processedSplits = splitsData?.map(split => ({
        id: split.id,
        description: split.description,
        total_amount: split.total_amount,
        paid_by_name: split.paid_by_name,
        expense_date: split.expense_date,
        group_name: (split.split_groups as any)?.name || "Unknown Group",
        participants_count: (split.split_expense_participants as any)?.length || 0
      })) || []

      setRecentSplits(processedSplits)

    } catch (error) {
      console.error("Error fetching split data:", error)
      toast.error("Failed to load split data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleGroupClick = (groupId: string) => {
    router.push(`/split/group/${groupId}`)
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

    if (diffInDays === 0) return "Today"
    if (diffInDays === 1) return "Yesterday"
    if (diffInDays < 7) return `${diffInDays} days ago`
    
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short"
    })
  }

  const handleGroupCreated = () => {
    fetchData() // Refresh the data when a new group is created
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 flex items-center justify-center h-[calc(100vh-5rem)]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    )
  }

  return (
    <>
      <div className="container mx-auto p-2 sm:p-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold cred-heading">Split Expenses</h1>
            <p className="text-sm text-muted-foreground">Manage shared expenses with friends and family</p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsCreateGroupOpen(true)}
              variant="outline"
              className="flex items-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              Create Group
            </Button>
            <Button 
              onClick={() => setIsCreateSplitOpen(true)}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Split
            </Button>
          </div>
        </div>

        {/* Balance Summary */}
        <Card className="cred-card">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">Your Overall Balance</p>
              <p className={`text-2xl font-bold ${totalBalance >= 0 ? "text-green-500" : "text-red-500"}`}>
                {totalBalance >= 0 ? "+" : ""}₹{Math.abs(totalBalance).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {totalBalance >= 0 ? "You are owed" : "You owe"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Groups Section */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-500" />
              Your Groups
            </CardTitle>
          </CardHeader>
          <CardContent>
            {groups.length > 0 ? (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div
                    key={group.id}
                    onClick={() => handleGroupClick(group.id)}
                    className="flex items-center justify-between p-4 bg-muted/20 hover:bg-muted/40 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-purple-500/20 text-purple-600">
                          {getInitials(group.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{group.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {group.member_count} members • ₹{group.total_expenses.toLocaleString("en-IN")} total
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No groups yet</p>
                <p className="text-sm">Create your first group to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="cred-card">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recentSplits.length > 0 ? (
              <ScrollArea className="max-h-80">
                <div className="space-y-3">
                  {recentSplits.map((split) => (
                    <div
                      key={split.id}
                      className="flex items-center justify-between p-3 bg-muted/20 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-lg">
                          <Users className="h-4 w-4 text-purple-500" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{split.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {split.group_name} • Paid by {split.paid_by_name}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">₹{split.total_amount.toLocaleString("en-IN")}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(split.expense_date)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No recent activity</p>
                <p className="text-sm">Your split expenses will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <SplitExpenseDialog
        isOpen={isCreateSplitOpen}
        onClose={() => setIsCreateSplitOpen(false)}
        transaction={null}
        selectedGroup={null}
      />

      <CreateGroupDialog
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onGroupCreated={handleGroupCreated}
      />
    </>
  )
}
