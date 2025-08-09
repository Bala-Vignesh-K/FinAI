"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, Users, ChevronRight } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import type { Expense } from "@/app/(main)/insights/page"
import { SplitExpenseDialog } from "./split-expense-dialog"

interface Group {
  id: string
  name: string
  description: string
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

  const fetchGroups = async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("split_groups")
        .select(`
          id,
          name,
          description,
          split_group_members!inner(count)
        `)
        .order("name")

      if (error) throw error

      const formattedGroups = data.map(group => ({
        id: group.id,
        name: group.name,
        description: group.description,
        member_count: group.split_group_members?.length || 0
      }))

      setGroups(formattedGroups)
    } catch (error) {
      console.error("Error fetching groups:", error)
      toast.error("Failed to load groups")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchGroups()
    }
  }, [isOpen])

  const handleGroupSelect = (group: Group) => {
    setSelectedGroup(group)
    setIsSplitDialogOpen(true)
    onClose()
  }

  const handleCreateNewGroup = () => {
    // For now, we'll just show the split dialog without a group
    // In a full implementation, you'd want a create group dialog first
    setSelectedGroup(null)
    setIsSplitDialogOpen(true)
    onClose()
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

          <div className="space-y-4">
            <Button
              onClick={handleCreateNewGroup}
              className="w-full bg-green-600 hover:bg-green-700 text-white justify-start"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create New Split
            </Button>

            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading groups...
              </div>
            ) : groups.length > 0 ? (
              <ScrollArea className="max-h-60">
                <div className="space-y-2">
                  {groups.map((group) => (
                    <Button
                      key={group.id}
                      variant="ghost"
                      onClick={() => handleGroupSelect(group)}
                      className="w-full justify-between p-4 h-auto bg-muted/20 hover:bg-muted/40"
                    >
                      <div className="text-left">
                        <p className="font-medium">{group.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {group.member_count} members
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No groups found</p>
                <p className="text-sm">Create your first group to start splitting expenses</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <SplitExpenseDialog
        isOpen={isSplitDialogOpen}
        onClose={() => setIsSplitDialogOpen(false)}
        transaction={transaction}
        selectedGroup={selectedGroup}
      />
    </>
  )
}
