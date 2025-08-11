"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Plus } from "lucide-react"
import { toast } from "sonner"

interface AddMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  onMemberAdded: () => void
}

interface SearchResult {
  full_name: string
  mobile_number: string
}

export function AddMemberDialog({ open, onOpenChange, groupId, onMemberAdded }: AddMemberDialogProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isAdding, setIsAdding] = useState(false)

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

  const addMember = async (mobile_number: string) => {
    setIsAdding(true)
    try {
      const response = await fetch("/api/split/add-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ groupId, mobile_number }),
      })

      const data = await response.json()
      if (response.ok) {
        toast.success("Member added successfully!")
        onMemberAdded()
        onOpenChange(false)
        setSearchQuery("")
        setSearchResults([])
      } else {
        toast.error(data.error || "Failed to add member")
      }
    } catch (error) {
      toast.error("Failed to add member")
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Add Members
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Search by Mobile Number</label>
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
            <div className="space-y-2 max-h-48 overflow-y-auto">
              <div className="text-sm font-medium">Search Results:</div>
              {searchResults.map((user, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                  <div>
                    <div className="font-medium">{user.full_name}</div>
                    <div className="text-sm text-gray-500">{user.mobile_number}</div>
                  </div>
                  <Button size="sm" onClick={() => addMember(user.mobile_number)} disabled={isAdding}>
                    {isAdding ? "Adding..." : "Add"}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {searchQuery && !isSearching && searchResults.length === 0 && (
            <div className="text-sm text-gray-500">No users found</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
