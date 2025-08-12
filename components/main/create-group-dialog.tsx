"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, Search, X, Loader2 } from "lucide-react"
import { toast } from "sonner"

type UserHit = {
  full_name: string
  mobile_number: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onGroupCreated: () => void
}

export function CreateGroupDialog({ isOpen, onClose, onGroupCreated }: Props) {
  const [step, setStep] = useState<"details" | "members">("details")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [query, setQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<UserHit[]>([])
  const [selected, setSelected] = useState<UserHit[]>([])
  const [creating, setCreating] = useState(false)

  const abortRef = useRef<AbortController | null>(null)

  const initials = useMemo(
    () => (n: string) =>
      n
        .split(" ")
        .filter(Boolean)
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    [],
  )

  const handleClose = () => {
    setStep("details")
    setName("")
    setDescription("")
    setQuery("")
    setResults([])
    setSelected([])
    onClose()
  }

  // Manual search (still available on button), but we also auto-search on input below.
  async function search() {
    const q = query.trim()
    if (!q) {
      setResults([])
      return
    }
    // Cancel any in-flight request
    if (abortRef.current) abortRef.current.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl

    setSearching(true)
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
      setResults(hits.filter((h) => !selected.some((s) => s.mobile_number === h.mobile_number)))
    } catch (e: any) {
      if (e?.name !== "AbortError") {
        toast.error(e?.message || "Failed to search")
      }
    } finally {
      setSearching(false)
    }
  }

  // Auto-search as user types (debounced)
  useEffect(() => {
    const q = query.trim()
    // Clear existing results when query is empty
    if (!q) {
      setResults([])
      if (abortRef.current) abortRef.current.abort()
      setSearching(false)
      return
    }

    setSearching(true)
    // Cancel previous
    if (abortRef.current) abortRef.current.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl

    const t = setTimeout(async () => {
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
        setResults(hits.filter((h) => !selected.some((s) => s.mobile_number === h.mobile_number)))
      } catch (e: any) {
        if (e?.name !== "AbortError") {
          toast.error(e?.message || "Failed to search")
        }
      } finally {
        setSearching(false)
      }
    }, 300) // debounce 300ms

    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [query, selected])

  function add(u: UserHit) {
    setSelected((prev) => (prev.some((p) => p.mobile_number === u.mobile_number) ? prev : [...prev, u]))
    setQuery("")
    setResults([])
  }

  function remove(mobile: string) {
    setSelected((prev) => prev.filter((u) => u.mobile_number !== mobile))
  }

  async function create() {
    if (!name.trim()) {
      toast.error("Please enter a group name")
      return
    }
    setCreating(true)
    try {
      const res = await fetch("/api/split/create-group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          memberMobiles: selected.map((u) => u.mobile_number),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to create group")
      toast.success("Group created")
      onGroupCreated()
      handleClose()
    } catch (e: any) {
      toast.error(e?.message || "Failed to create group")
    } finally {
      setCreating(false)
    }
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

        <ScrollArea className="max-h-[70vh] pr-1">
          {step === "details" ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Group Name *</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="desc">Description (Optional)</Label>
                <Textarea
                  id="desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1"
                  placeholder="What's this group for?"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="mobile">Search by Mobile Number</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="mobile"
                    type="tel"
                    inputMode="numeric"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Start typing a number (e.g., 9, 93, 933...)"
                  />
                  <Button onClick={search} size="icon" disabled={searching} aria-label="Search users">
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              {results.length > 0 && (
                <div className="space-y-2">
                  <Label>Results</Label>
                  {results.map((u) => (
                    <div key={u.mobile_number} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-money-green-100 dark:bg-money-green-900 text-money-green-600 dark:text-money-green-400">
                            {initials(u.full_name || "U")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="text-sm font-medium">{u.full_name}</div>
                          <div className="text-xs text-muted-foreground">{u.mobile_number}</div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="bg-money-green-500 hover:bg-money-green-600 text-white"
                        onClick={() => add(u)}
                      >
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {selected.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected ({selected.length})</Label>
                  <div className="space-y-2">
                    {selected.map((u) => (
                      <div
                        key={u.mobile_number}
                        className="flex items-center justify-between p-3 rounded-lg border border-money-green-200 dark:border-money-green-800 bg-money-green-50 dark:bg-money-green-950"
                      >
                        <div className="text-sm">
                          <div className="font-medium">{u.full_name}</div>
                          <div className="text-xs text-muted-foreground">{u.mobile_number}</div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                          onClick={() => remove(u.mobile_number)}
                          aria-label={`Remove ${u.full_name}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <div className="flex gap-2 pt-3 border-t">
          {step === "details" ? (
            <>
              <Button variant="outline" onClick={handleClose} className="flex-1 bg-transparent">
                Cancel
              </Button>
              <Button
                onClick={() => setStep("members")}
                disabled={!name.trim()}
                className="flex-1 bg-money-green-500 hover:bg-money-green-600 text-white"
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
                onClick={create}
                disabled={creating}
                className="flex-1 bg-money-green-500 hover:bg-money-green-600 text-white"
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
