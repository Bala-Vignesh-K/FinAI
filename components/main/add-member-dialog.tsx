"use client"

import { useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { UserPlus, Search, Loader2 } from "lucide-react"
import { toast } from "sonner"

type UserHit = {
  full_name: string
  mobile_number: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  groupId: string
  onMemberAdded: () => void
}

export function AddMemberDialog({ isOpen, onClose, groupId, onMemberAdded }: Props) {
  const [query, setQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<UserHit[]>([])
  const [adding, setAdding] = useState<string | null>(null)

  const abortRef = useRef<AbortController | null>(null)

  const initials = (n: string) =>
    n
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const handleClose = () => {
    setQuery("")
    setResults([])
    onClose()
  }

  async function search() {
    const q = query.trim()
    if (!q) {
      setResults([])
      return
    }

    setSearching(true)
    if (abortRef.current) abortRef.current.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const res = await fetch(`/api/split/search-users?q=${encodeURIComponent(q)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        signal: ctrl.signal,
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Search failed")
      const hits = (json?.users || []) as UserHit[]
      setResults(hits)
    } catch (e: any) {
      if (e?.name !== "AbortError") {
        toast.error(e?.message || "Failed to search")
      }
    } finally {
      setSearching(false)
    }
  }

  const addMember = async (mobile: string) => {
    setAdding(mobile)
    try {
      const res = await fetch("/api/split/add-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ groupId, mobile_number: mobile }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to add member")
      toast.success("Member added")
      onMemberAdded()
      setQuery("")
      setResults([])
    } catch (e: any) {
      toast.error(e?.message || "Failed to add member")
    } finally {
      setAdding(null)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md mx-auto bg-background border border-gray-800 max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader className="pb-2">
          <DialogTitle className="flex items-center gap-2 text-base">
            <UserPlus className="h-4 w-4" />
            Add Members
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="mobile" className="text-xs">
              Search by Mobile Number
            </Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="mobile"
                type="tel"
                inputMode="numeric"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Start typing a number..."
                className="flex-1 h-8 text-xs rounded-xl"
              />
              <Button
                size="icon"
                onClick={search}
                disabled={searching}
                aria-label="Search users"
                className="h-8 w-8 rounded-xl"
              >
                {searching ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />}
              </Button>
            </div>
          </div>

          {results.length > 0 && (
            <ScrollArea className="max-h-[50vh]">
              <div className="space-y-2">
                <Label className="text-xs">Results</Label>
                {results.map((u) => (
                  <div key={u.mobile_number} className="flex items-center justify-between p-2 bg-muted/20 rounded-xl">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="bg-purple-500/20 text-purple-600 text-xs">
                          {initials(u.full_name || "U")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-xs font-medium">{u.full_name}</div>
                        <div className="text-xs text-muted-foreground">{u.mobile_number}</div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-700 h-6 text-xs rounded-xl"
                      onClick={() => addMember(u.mobile_number)}
                      disabled={adding === u.mobile_number}
                    >
                      {adding === u.mobile_number ? "Adding..." : "Add"}
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        <div className="flex gap-2 pt-2 border-t">
          <Button variant="outline" onClick={handleClose} className="flex-1 bg-transparent h-8 text-xs rounded-xl">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
