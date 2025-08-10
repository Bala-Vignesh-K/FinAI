"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Search, UserPlus, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface UserPublic {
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
  const [searchResults, setSearchResults] = useState<UserPublic[]>([])
  const [loading, setLoading] = useState(false)
  const [addingMobile, setAddingMobile] = useState<string | null>(null)
  const [unauthorized, setUnauthorized] = useState(false)
  const { toast } = useToast()

  const getInitials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  async function handleSearch() {
    const q = searchQuery.trim()
    if (!q) {
      setSearchResults([])
      return
    }
    setLoading(true)
    setUnauthorized(false)
    try {
      const res = await fetch(`/api/split/search-users?q=${encodeURIComponent(q)}`, {
        method: "GET",
        credentials: "include", // ensure auth cookies are sent
        cache: "no-store",
      })
      if (res.status === 401) {
        setUnauthorized(true)
        setSearchResults([])
        return
      }
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}))
        throw new Error(payload?.error || "Search failed")
      }
      const data = (await res.json()) as { users: UserPublic[] }
      setSearchResults(data.users || [])
      if (!data.users || data.users.length === 0) {
        toast({ title: "No matches", description: "No users matched those digits.", variant: "default" })
      }
    } catch (e: any) {
      toast({ title: "Search error", description: e?.message || "Failed to search users", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  async function addMember(mobile_number: string) {
    setAddingMobile(mobile_number)
    try {
      const res = await fetch("/api/split/add-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ groupId, mobile_number }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || "Failed to add member")
      toast({ title: "Member added", description: "The member has been added to the group." })
      setSearchQuery("")
      setSearchResults([])
      onMemberAdded()
      onClose()
    } catch (e: any) {
      toast({ title: "Add member failed", description: e?.message || "Unable to add member", variant: "destructive" })
    } finally {
      setAddingMobile(null)
    }
  }

  function handleClose() {
    setSearchQuery("")
    setSearchResults([])
    setUnauthorized(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md mx-auto bg-background">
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
                inputMode="numeric"
                pattern="[0-9]*"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type a few digits, e.g. 899"
                className="flex-1"
              />
              <Button onClick={handleSearch} disabled={loading} size="icon" aria-label="Search users">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Partial search is supported.</p>
            {unauthorized && (
              <p className="mt-2 text-sm text-destructive">
                You are not signed in. Please log in again and retry the search.
              </p>
            )}
          </div>

          {searchResults.length > 0 && (
            <div className="space-y-2">
              <Label>Search Results</Label>
              {searchResults.map((u) => (
                <div
                  key={`${u.mobile_number}`}
                  className="flex items-center justify-between p-3 bg-muted/40 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-purple-500/20 text-purple-600">
                        {getInitials(u.full_name || "U")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{u.full_name}</p>
                      <p className="text-sm text-muted-foreground">{u.mobile_number}</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => addMember(u.mobile_number)}
                    disabled={addingMobile === u.mobile_number}
                    size="sm"
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    {addingMobile === u.mobile_number ? "Adding..." : "Add"}
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="bg-muted/20 p-3 rounded-lg">
            <p className="text-xs text-muted-foreground">
              Privacy: We don{"'"}t expose user IDs in the browser. IDs are resolved securely on the server.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
