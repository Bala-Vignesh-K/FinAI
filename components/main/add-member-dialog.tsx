"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Search, UserPlus, Loader2 } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

interface UserProfile {
  id: string
  full_name: string
  mobile_number: string
}

interface AddMemberDialogProps {
  isOpen: boolean
  onClose: () => void
  groupId: string
  onMemberAdded: () => void
}

export function AddMemberDialog({ isOpen, onClose, groupId, onMemberAdded }: AddMemberDialogProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)

  const supabase = createClient()

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Search for users by mobile number (exact match for security)
      const { data, error } = await supabase
        .from("user_profiles")
        .select("id, full_name, mobile_number")
        .eq("mobile_number", searchQuery.trim())
        .limit(5)

      if (error) throw error

      // Filter out users already in the group
      const { data: existingMembers, error: membersError } = await supabase
        .from("split_group_members")
        .select("user_id")
        .eq("group_id", groupId)

      if (membersError) throw membersError

      const existingUserIds = existingMembers?.map(m => m.user_id) || []
      const filteredResults = data?.filter(user => !existingUserIds.includes(user.id)) || []

      setSearchResults(filteredResults)

      if (filteredResults.length === 0 && data && data.length > 0) {
        toast.info("This user is already a member of the group")
      }
    } catch (error) {
      console.error("Error searching users:", error)
      toast.error("Failed to search users")
    } finally {
      setLoading(false)
    }
  }

  const handleAddMember = async (user: UserProfile) => {
    setAdding(true)
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (!currentUser) throw new Error("Not authenticated")

      const { error } = await supabase
        .from("split_group_members")
        .insert({
          group_id: groupId,
          user_id: user.id,
          mobile_number: user.mobile_number,
          user_name: user.full_name,
          added_by: currentUser.id
        })

      if (error) throw error

      toast.success(`${user.full_name} added to group!`)
      setSearchQuery("")
      setSearchResults([])
      onMemberAdded()
      onClose()
    } catch (error) {
      console.error("Error adding member:", error)
      toast.error("Failed to add member")
    } finally {
      setAdding(false)
    }
  }

  const handleClose = () => {
    setSearchQuery("")
    setSearchResults([])
    onClose()
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Add Member to Group
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="mobile">Search by Mobile Number</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="mobile"
                type="tel"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter exact mobile number"
                className="flex-1"
              />
              <Button onClick={handleSearch} disabled={loading} size="icon">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Enter the exact mobile number registered with FinAI
            </p>
          </div>

          {searchResults.length > 0 && (
            <div className="space-y-2">
              <Label>Search Results</Label>
              {searchResults.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-purple-500/20 text-purple-600">
                        {getInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{user.full_name}</p>
                      <p className="text-sm text-muted-foreground">{user.mobile_number}</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleAddMember(user)}
                    disabled={adding}
                    size="sm"
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    {adding ? "Adding..." : "Add"}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {searchQuery && searchResults.length === 0 && !loading && (
            <div className="text-center py-8 text-muted-foreground">
              <p>No users found with this mobile number</p>
              <p className="text-sm">Make sure the user is registered on FinAI</p>
            </div>
          )}

          <div className="bg-muted/20 p-3 rounded-lg">
            <p className="text-xs text-muted-foreground">
              <strong>Privacy Note:</strong> Only registered users can be added to groups. User details are kept secure and private.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
