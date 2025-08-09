"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { UserPlus, Search } from "lucide-react"

type Member = {
  user_id: string
  full_name: string | null
  email: string | null
  mobile_number: string | null
}

export function GroupMembersDialog({
  groupId,
  open,
  onOpenChange,
}: {
  groupId: string
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState<Member[]>([])
  const [query, setQuery] = useState("")
  const [searchResult, setSearchResult] = useState<Member | null>(null)
  const [adding, setAdding] = useState(false)

  const fetchMembers = async () => {
    setLoading(true)
    const res = await fetch(`/api/splits/groups/${groupId}/members`)
    if (res.ok) {
      const data = await res.json()
      setMembers(data.members || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    if (open) fetchMembers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleSearch = async () => {
    if (!query.trim()) return
    const res = await fetch(`/api/splits/search-user?mobile=${encodeURIComponent(query.trim())}`)
    if (res.ok) {
      const data = await res.json()
      setSearchResult(data.user || null)
    } else {
      setSearchResult(null)
    }
  }

  const handleAdd = async () => {
    if (!searchResult) return
    setAdding(true)
    const res = await fetch(`/api/splits/groups/${groupId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: searchResult.user_id }),
    })
    setAdding(false)
    if (res.ok) {
      setQuery("")
      setSearchResult(null)
      fetchMembers()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="cred-heading">Group Members</DialogTitle>
          <DialogDescription>View and add members using their mobile number.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Input placeholder="Enter mobile number" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Button variant="outline" onClick={handleSearch}>
              <Search className="h-4 w-4 mr-1" /> Search
            </Button>
          </div>

          {searchResult && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
              <div>
                <div className="font-medium">{searchResult.full_name || "Unnamed User"}</div>
                <div className="text-xs text-muted-foreground">
                  {searchResult.mobile_number} {searchResult.email ? `• ${searchResult.email}` : ""}
                </div>
              </div>
              <Button size="sm" onClick={handleAdd} disabled={adding}>
                <UserPlus className="h-4 w-4 mr-1" /> {adding ? "Adding..." : "Add to Group"}
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Members</div>
            <div className="grid grid-cols-1 gap-2">
              {loading ? (
                <div className="animate-pulse space-y-2">
                  <div className="h-8 bg-muted rounded"></div>
                  <div className="h-8 bg-muted rounded"></div>
                </div>
              ) : members.length ? (
                members.map((m) => (
                  <div key={m.user_id} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
                    <div>
                      <div className="font-medium">{m.full_name || "Unnamed User"}</div>
                      <div className="text-xs text-muted-foreground">
                        {m.mobile_number} {m.email ? `• ${m.email}` : ""}
                      </div>
                    </div>
                    <Badge variant="secondary">Member</Badge>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">No members yet.</div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
