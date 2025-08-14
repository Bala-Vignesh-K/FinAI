"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { GroupSelectionDialog } from "./group-selection-dialog"
import { createClient } from "@/supabase/client"
import { toast } from "react-toastify"
import { Users } from "lucide-react"

interface Transaction {
  id: string
  description: string
  amount: number
  date: string
}

interface GroupMember {
  user_id: string
  user_name: string
  mobile_number: string
}

interface Participant {
  userId: string
  userName: string
  amount: number
  percentage: number
  shares: number
  isSelected: boolean
}

interface GroupExpense {
  id: string
  description: string
  total_amount: number
  paid_by: string
  paid_by_name: string
  expense_date: string
  original_expense_id: string | null
}

interface SplitExpenseDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Transaction | null
  selectedGroupId: string | null
  editingExpense?: GroupExpense | null
}

export function SplitExpenseDialog({
  isOpen,
  onClose,
  transaction,
  selectedGroupId,
  editingExpense = null,
}: SplitExpenseDialogProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>("")
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([])
  const [showGroupSelection, setShowGroupSelection] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if (isOpen) {
      if (selectedGroupId) {
        setSelectedGroup(selectedGroupId)
        loadGroupMembers(selectedGroupId)
      }
    }
  }, [isOpen, selectedGroupId])

  const loadGroupMembers = async (groupId: string) => {
    try {
      // First get the group members with their user IDs
      const { data: members, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id, mobile_number")
        .eq("group_id", groupId)

      if (membersError) {
        console.error("Error loading group members:", membersError)
        return
      }

      if (!members || members.length === 0) {
        setGroupMembers([])
        return
      }

      // Then get the user profiles for these members
      const userIds = members.map((m) => m.user_id)
      const { data: profiles, error: profilesError } = await supabase
        .from("user_profiles")
        .select("user_id, full_name")
        .in("user_id", userIds)

      if (profilesError) {
        console.error("Error loading user profiles:", profilesError)
        return
      }

      // Combine the data
      const combinedMembers: GroupMember[] = members
        .map((member) => {
          const profile = profiles?.find((p) => p.user_id === member.user_id)
          return {
            user_id: member.user_id,
            user_name: profile?.full_name || "Unknown User",
            mobile_number: member.mobile_number || "",
          }
        })
        .sort((a, b) => a.user_name.localeCompare(b.user_name))

      setGroupMembers(combinedMembers)
    } catch (error) {
      console.error("Error loading group members:", error)
    }
  }

  const handleGroupSelect = (groupId: string) => {
    setSelectedGroup(groupId)
    setShowGroupSelection(false)
    loadGroupMembers(groupId)
  }

  const handleSubmit = () => {
    if (!selectedGroup) {
      toast.error("Please select a group")
      return
    }

    window.location.href = `/split/group/${selectedGroup}`
    onClose()
  }

  const handleClose = () => {
    setSelectedGroup("")
    setGroupMembers([])
    onClose()
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl mx-auto bg-background">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedGroup ? "Create Split" : "Select Group"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {!selectedGroupId && (
              <div>
                <Button
                  variant="outline"
                  onClick={() => setShowGroupSelection(true)}
                  className="w-full justify-start border-money-green-200 hover:bg-money-green-50"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Select Group
                </Button>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                onClick={handleClose}
                className="flex-1 border-money-green-200 hover:bg-money-green-50 bg-transparent"
              >
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="flex-1 bg-money-green-500 hover:bg-money-green-600">
                {selectedGroup ? "Continue" : "Select Group"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <GroupSelectionDialog
        isOpen={showGroupSelection}
        onClose={() => setShowGroupSelection(false)}
        onSelect={handleGroupSelect}
      />
    </>
  )
}
