"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Users, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { Expense } from "@/app/(main)/expenses/page"
import { SplitExpenseDialog } from "./split-expense-dialog"

interface Group {
  id: string
  name: string
  description: string | null
  member_count: number
}

interface GroupSelectionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Expense | null
}

export function GroupSelectionDialog({ isOpen, onClose, transaction }: GroupSelectionDialogProps) {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null)
  const [isSplitDialogOpen, setIsSplitDialogOpen] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen) {
      fetchUserGroups()
    }
  }, [isOpen])

  const fetchUserGroups = async () => {
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      // Get groups where user is a member
      const { data: memberData, error: memberError } = await supabase
        .from("split_group_members")
        .select("group_id")
        .eq("user_id", user.id)

      if (memberError) throw memberError

      const groupIds = memberData?.map((m) => m.group_id) || []
      if (groupIds.length === 0) {
        setGroups([])
        return
      }

      // Get group details
      const { data: groupsData, error: groupsError } = await supabase
        .from("split_groups")
        .select("id, name, description")
        .in("id", groupIds)
        .order("name")

      if (groupsError) throw groupsError

      // Get member counts for each group
      const groupsWithCounts = await Promise.all(
        (groupsData || []).map(async (group) => {
          const { count } = await supabase
            .from("split_group_members")
            .select("*", { count: "exact", head: true })
            .eq("group_id", group.id)

          return {
            ...group,
            member_count: count || 0,
          }
        }),
      )

      setGroups(groupsWithCounts)
    } catch (error) {
      console.error("Error fetching groups:", error)
      toast.error("Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  const handleGroupSelect = (group: Group) => {
    setSelectedGroup(group)
    setIsSplitDialogOpen(true)
    onClose()
  }

  const handleSplitDialogClose = () => {
    setIsSplitDialogOpen(false)
    setSelectedGroup(null)
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Select Group to Split With
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
              </div>
            ) : groups.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">You're not part of any groups yet.</p>
                <p className="text-sm text-muted-foreground">
                  Create a group in the Split tab to start splitting expenses.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div
                    key={group.id}
                    onClick={() => handleGroupSelect(group)}
                    className="p-4 rounded-lg border border-gray-700 hover:border-purple-500 cursor-pointer transition-colors bg-card hover:bg-card/80"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{group.name}</h3>
                        {group.description && <p className="text-sm text-muted-foreground mt-1">{group.description}</p>}
                      </div>
                      <Badge variant="outline" className="ml-2">
                        {group.member_count} members
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="flex justify-end pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {selectedGroup && (
        <SplitExpenseDialog
          isOpen={isSplitDialogOpen}
          onClose={handleSplitDialogClose}
          transaction={transaction}
          selectedGroupId={selectedGroup.id}
        />
      )}
    </>
  )
}
