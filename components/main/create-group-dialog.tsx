"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Loader2, Plus, Search, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

type PublicUser = { full_name: string; mobile_number: string }

export function CreateGroupDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreated?: (groupId: string) => void
}) {
  const [step, setStep] = useState<"details" | "members">("details")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [query, setQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<PublicUser[]>([])
  const [selected, setSelected] = useState<PublicUser[]>([])
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!open) {
      setStep("details")
      setName("")
      setDescription("")
      setQuery("")
      setResults([])
      setSelected([])
      setSubmitting(false)
      setSearching(false)
    }
  }, [open])

  const selectedMobiles = useMemo(() => new Set(selected.map((u) => u.mobile_number)), [selected])

  async function search() {
    const q = query.trim()
    if (!q) {
      setResults([])
      return
    }
    setSearching(true)
    try {
      const res = await fetch(`/api/split/search-users?q=${encodeURIComponent(q)}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      })
      if (res.status === 401) {
        toast({ title: "Unauthorized", description: "Please log in again.", variant: "destructive" })
        setResults([])
        return
      }
      const data = (await res.json()) as { users?: PublicUser[]; error?: string }
      if (data.error) throw new Error(data.error)
      setResults(data.users || [])
      if (!data.users || data.users.length === 0) {
        toast({ title: "No matching users", description: "No mobile numbers matched your search." })
      }
    } catch (e: any) {
      toast({
        title: "Search failed",
        description: e?.message || "Could not search users",
        variant: "destructive",
      })
    } finally {
      setSearching(false)
    }
  }

  function addUser(u: PublicUser) {
    if (selectedMobiles.has(u.mobile_number)) return
    setSelected((prev) => [...prev, u])
  }

  function removeUser(mobile: string) {
    setSelected((prev) => prev.filter((u) => u.mobile_number !== mobile))
  }

  async function createGroup() {
    if (!name.trim()) {
      toast({ title: "Name required", description: "Please enter a group name.", variant: "destructive" })
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/split/create-group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || undefined,
          member_mobiles: selected.map((u) => u.mobile_number),
        }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || "Failed to create group")
      toast({ title: "Group created" })
      onOpenChange(false)
      if (payload?.groupId && onCreated) onCreated(payload.groupId)
    } catch (e: any) {
      toast({ title: "Create group failed", description: e?.message || "Try again", variant: "destructive" })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-background">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Create group
          </DialogTitle>
        </DialogHeader>

        {step === "details" && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Group name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Goa Trip" />
            </div>
            <div>
              <Label htmlFor="desc">Description (optional)</Label>
              <Input
                id="desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Friends trip in Sep"
              />
            </div>
            <div className="flex justify-end">
              <Button
                className="bg-purple-600 hover:bg-purple-700"
                onClick={() => setStep("members")}
                disabled={!name.trim()}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        {step === "members" && (
          <div className="space-y-4">
            <div>
              <Label>Search members by mobile number</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type digits e.g. 899"
                  inputMode="numeric"
                />
                <Button onClick={search} disabled={searching} variant="outline">
                  {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {results.length > 0 && (
              <div className="space-y-2">
                <Label>Results</Label>
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {results.map((u) => (
                    <div key={u.mobile_number} className="flex items-center justify-between p-2 rounded-md bg-muted/40">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback>{(u.full_name || "U").slice(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{u.full_name}</div>
                          <div className="text-sm text-muted-foreground">{u.mobile_number}</div>
                        </div>
                      </div>
                      <Button size="sm" onClick={() => addUser(u)} disabled={selectedMobiles.has(u.mobile_number)}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Separator className="my-2" />
              <Label>Selected members</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {selected.map((u) => (
                  <button
                    key={u.mobile_number}
                    type="button"
                    className="px-2 py-1 rounded-full bg-purple-600/15 text-purple-600 text-sm"
                    onClick={() => removeUser(u.mobile_number)}
                    title="Remove"
                  >
                    {u.full_name} · {u.mobile_number}
                  </button>
                ))}
                {selected.length === 0 && (
                  <span className="text-sm text-muted-foreground">
                    No members selected yet. You can add them later too.
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("details")}>
                Back
              </Button>
              <Button className="bg-purple-600 hover:bg-purple-700" onClick={createGroup} disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create group"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
