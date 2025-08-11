"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { X, Search, Plus, ArrowLeft } from "lucide-react"
import { toast } from "sonner"

interface CreateGroupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onGroupCreated: () => void
}

interface SearchResult {
  full_name: string
  mobile_number: string
}

export function CreateGroupDialog({ open, onOpenChange, onGroupCreated }: CreateGroupDialogProps) {
  const [step, setStep] = useState(1)
  const [groupName, setGroupName] = useState("")
  const [description, setDescription] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [selectedMembers, setSelectedMembers] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  // Debounced search effect
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    const timeoutId = setTimeout(() => {
      search(searchQuery)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const search = async (query: string) => {
    if (!query.trim()) return

    setIsSearching(true)
    try {
      const response = await fetch(`/api/split/search-users?q=${encodeURIComponent(query)}`, {
        credentials: "include",
      })
      if (response.ok) {
        const data = await response.json()
        setSearchResults(data.users || [])
      } else {
        console.error("Search failed:", response.statusText)
        setSearchResults([])
      }
    } catch (error) {
      console.error("Search error:", error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }

  const addMember = (user: SearchResult) => {
    if (!selectedMembers.find((m) => m.mobile_number === user.mobile_number)) {
      setSelectedMembers([...selectedMembers, user])
    }
    setSearchQuery("")
    setSearchResults([])
  }

  const removeMember = (mobile_number: string) => {
    setSelectedMembers(selectedMembers.filter((m) => m.mobile_number !== mobile_number))
  }

  const create = async () => {
    if (!groupName.trim()) {
      toast.error("Group name is required")
      return
    }

    setIsCreating(true)
    try {
      const response = await fetch("/api/split/create-group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: groupName,
          description: description || null,
          memberMobiles: selectedMembers.map((m) => m.mobile_number),
        }),
      })

      const data = await response.json()
      if (response.ok) {
        toast.success("Group created successfully!")
        onGroupCreated()
        onOpenChange(false)
        // Reset form
        setStep(1)
        setGroupName("")
        setDescription("")
        setSelectedMembers([])
        setSearchQuery("")
        setSearchResults([])
      } else {
        toast.error(data.error || "Failed to create group")
      }
    } catch (error) {
      toast.error("Failed to create group")
    } finally {
      setIsCreating(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
    setStep(1)
    setGroupName("")
    setDescription("")
    setSelectedMembers([])
    setSearchQuery("")
    setSearchResults([])
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {step === 2 && (
              <Button variant="ghost" size="sm" onClick={() => setStep(1)} className="p-1 h-auto">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <Plus className="h-5 w-5" />
            Create Group
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Group Name *</label>
              <Input placeholder="Enter group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Textarea
                placeholder="Enter group description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <Button onClick={() => setStep(2)} className="w-full" disabled={!groupName.trim()}>
              Next
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Add Members</label>
              <div className="relative">
                <Input
                  placeholder="Start typing a number (e.g., 9, 93, 933...)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-10"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {isSearching && <div className="text-sm text-gray-500">Searching...</div>}

            {searchResults.length > 0 && (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {searchResults.map((user, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 border rounded hover:bg-gray-50 cursor-pointer"
                    onClick={() => addMember(user)}
                  >
                    <div className="text-sm">
                      <div className="font-medium">{user.full_name}</div>
                      <div className="text-gray-500">{user.mobile_number}</div>
                    </div>
                    <Plus className="h-4 w-4 text-gray-400" />
                  </div>
                ))}
              </div>
            )}

            {selectedMembers.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Selected Members ({selectedMembers.length})</div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {selectedMembers.map((member, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div className="text-sm">
                        <div className="font-medium">{member.full_name}</div>
                        <div className="text-gray-500">{member.mobile_number}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMember(member.mobile_number)}
                        className="p-1 h-auto text-red-500 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={create} className="w-full" disabled={isCreating}>
              {isCreating ? "Creating..." : "Create Group"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
