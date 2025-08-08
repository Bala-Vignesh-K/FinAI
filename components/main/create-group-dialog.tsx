"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, Search, UserPlus, X, Loader2 } from 'lucide-react'
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

interface UserProfile {
  id: string
  full_name: string
  mobile_number: string
}

interface SelectedMember {
  id: string
  full_name: string
  mobile_number: string
}

interface CreateGroupDialogProps {
  isOpen: boolean
  onClose: () => void
  onGroupCreated: () => void
}

export function CreateGroupDialog({ isOpen, onClose, onGroupCreated }: CreateGroupDialogProps) {
  const [step, setStep] = useState<"details" | "members">("details")
  const [groupName, setGroupName] = useState("")
  const [groupDescription, setGroupDescription] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<UserProfile[]>([])
  const [selectedMembers, setSelectedMembers] = useState<SelectedMember[]>([])
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [creating, setCreating] = useState(false)

  const supabase = createClient()

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Search for users by mobile number with partial matching
      const { data, error } = await supabase
        .from("user_profiles")
        .select("id, full_name, mobile_number")
        .like("mobile_number", `%${searchQuery.trim()}%`)
        .neq("id", user.id) // Exclude current user
        .limit(10)

      if (error) {
        console.error("Search error:", error)
        throw error
      }

      console.log("Search results:", data)

      // Filter out already selected members
      const selectedIds = selectedMembers.map(m => m.id)
      const filteredResults = data?.filter(user => !selectedIds.includes(user.id)) || []

      setSearchResults(filteredResults)
    } catch (error) {
      console.error("Error searching users:", error)
      toast.error("Failed to search users")
    } finally {
      setSearching(false)
    }
  }

  const handleAddMember = (user: UserProfile) => {
    setSelectedMembers(prev => [...prev, {
      id: user.id,
      full_name: user.full_name,
      mobile_number: user.mobile_number
    }])
    setSearchQuery("")
    setSearchResults([])
  }

  const handleRemoveMember = (userId: string) => {
    setSelectedMembers(prev => prev.filter(m => m.id !== userId))
  }

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      toast.error("Please enter a group name")
      return
    }

    setCreating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      console.log("Creating group with user:", user.id)

      const { data: currentUserProfile, error: profileError } = await supabase
        .from("user_profiles")
        .select("full_name, mobile_number")
        .eq("id", user.id)
        .single()

      if (profileError) {
        console.error("Profile error:", profileError)
        throw profileError
      }

      if (!currentUserProfile) throw new Error("User profile not found")

      console.log("Current user profile:", currentUserProfile)

      // Create the group
      const { data: newGroup, error: groupError } = await supabase
        .from("split_groups")
        .insert({
          name: groupName.trim(),
          description: groupDescription.trim(),
          created_by: user.id
        })
        .select()
        .single()

      if (groupError) {
        console.error("Group creation error:", groupError)
        throw groupError
      }

      console.log("Created group:", newGroup)

      // Add current user as the first member
      const membersToAdd = [
        {
          group_id: newGroup.id,
          user_id: user.id,
          mobile_number: currentUserProfile.mobile_number,
          user_name: currentUserProfile.full_name,
          added_by: user.id
        },
        ...selectedMembers.map(member => ({
          group_id: newGroup.id,
          user_id: member.id,
          mobile_number: member.mobile_number,
          user_name: member.full_name,
          added_by: user.id
        }))
      ]

      console.log("Adding members:", membersToAdd)

      const { error: membersError } = await supabase
        .from("split_group_members")
        .insert(membersToAdd)

      if (membersError) {
        console.error("Members addition error:", membersError)
        throw membersError
      }

      toast.success(`Group "${groupName}" created successfully!`)
      
      // Reset form
      setGroupName("")
      setGroupDescription("")
      setSelectedMembers([])
      setStep("details")
      
      onGroupCreated()
      onClose()
    } catch (error) {
      console.error("Error creating group:", error)
      toast.error("Failed to create group")
    } finally {
      setCreating(false)
    }
  }

  const handleClose = () => {
    setGroupName("")
    setGroupDescription("")
    setSelectedMembers([])
    setSearchQuery("")
    setSearchResults([])
    setStep("details")
    onClose()
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg mx-auto bg-background border border-gray-800 max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {step === "details" ? "Create New Group" : "Add Members"}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh] pr-4">
          {step === "details" ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="groupName">Group Name *</Label>
                <Input
                  id="groupName"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Enter group name"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="groupDescription">Description (Optional)</Label>
                <Textarea
                  id="groupDescription"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="What's this group for?"
                  className="mt-1"
                  rows={3}
                />
              </div>

              <div className="bg-muted/20 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  You'll be automatically added as a member of this group. You can add other members in the next step.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Search Section */}
              <div>
                <Label htmlFor="memberSearch">Add Members by Mobile Number</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="memberSearch"
                    type="tel"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter mobile number (partial search)"
                    className="flex-1"
                  />
                  <Button onClick={handleSearch} disabled={searching} size="icon">
                    {searching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Enter any part of the mobile number to search
                </p>
              </div>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="space-y-2">
                  <Label>Search Results ({searchResults.length})</Label>
                  {searchResults.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-purple-500/20 text-purple-600">
                            {getInitials(user.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{user.full_name}</p>
                          <p className="text-xs text-muted-foreground">{user.mobile_number}</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleAddMember(user)}
                        size="sm"
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {searchQuery && searchResults.length === 0 && !searching && (
                <div className="text-center py-4 text-muted-foreground">
                  <p className="text-sm">No users found with this mobile number</p>
                </div>
              )}

              {/* Selected Members */}
              {selectedMembers.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected Members ({selectedMembers.length})</Label>
                  <div className="space-y-2">
                    {selectedMembers.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-green-500/20 text-green-600">
                              {getInitials(member.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{member.full_name}</p>
                            <p className="text-xs text-muted-foreground">{member.mobile_number}</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleRemoveMember(member.id)}
                          size="sm"
                          variant="ghost"
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-muted/20 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  You can add more members later from the group settings. Members will automatically see this group in their Split tab.
                </p>
              </div>
            </div>
          )}
        </ScrollArea>

        <div className="flex gap-3 pt-4 border-t">
          {step === "details" ? (
            <>
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={() => setStep("members")} 
                disabled={!groupName.trim()}
                className="flex-1 bg-purple-600 hover:bg-purple-700"
              >
                Next: Add Members
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep("details")} className="flex-1">
                Back
              </Button>
              <Button 
                onClick={handleCreateGroup} 
                disabled={creating}
                className="flex-1 bg-purple-600 hover:bg-purple-700"
              >
                {creating ? "Creating..." : "Create Group"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
