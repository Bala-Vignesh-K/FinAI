"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, Search, X, Loader2 } from "lucide-react"

interface UserPublic {
  full_name: string
  mobile_number: string
  ref: string // opaque reference (not user_id) returned by API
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
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<UserPublic[]>([])
  const [selectedMembers, setSelectedMembers] = useState<UserPublic[]>([])
  const [creating, setCreating] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)

  const handleSearch = async () => {
    const q = searchQuery.trim()
    if (!q) {
      setSearchResults([])
      return
    }
    setSearching(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/split/search-users?q=${encodeURIComponent(q)}`, { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Search failed")
      const users = (json?.users || []) as UserPublic[]
      const filtered = users.filter((u) => !selectedMembers.some((s) => s.ref === u.ref))
      setSearchResults(filtered)
      if (filtered.length === 0) setErrorMsg("No matching users or already selected.")
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to search users")
    } finally {
      setSearching(false)
    }
  }

  const addMember = (u: UserPublic) => {
    setSelectedMembers((prev) => [...prev, u])
    setSearchQuery("")
    setSearchResults([])
    setErrorMsg(null)
  }

  const removeMember = (ref: string) => {
    setSelectedMembers((prev) => prev.filter((m) => m.ref !== ref))
  }

  const createGroup = async () => {
    if (!groupName.trim()) {
      setErrorMsg("Please enter a group name")
      return
    }
    setCreating(true)
    setErrorMsg(null)
    try {
      const res = await fetch("/api/split/create-group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: groupName.trim(),
          description: groupDescription.trim() || null,
          memberRefs: selectedMembers.map((m) => m.ref),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to create group")
      // reset
      setGroupName("")
      setGroupDescription("")
      setSelectedMembers([])
      setStep("details")
      onGroupCreated()
      onClose()
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to create group")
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
    setErrorMsg(null)
    setStep("details")
    onClose()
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

        <ScrollArea className="max-h-[70vh] pr-2">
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
                <Label htmlFor="groupDesc">Description (Optional)</Label>
                <Textarea
                  id="groupDesc"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="What's this group for?"
                  rows={3}
                  className="mt-1"
                />
              </div>
              <div className="bg-muted/20 p-3 rounded-md text-sm text-muted-foreground">
                You will be added as a member automatically. Add others in the next step.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="search">Add Members by Mobile Number</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="search"
                    type="tel"
                    inputMode="numeric"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type any part of the mobile number"
                  />
                  <Button onClick={handleSearch} size="icon" disabled={searching}>
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Partial search is supported</p>
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-2">
                  <Label>Results</Label>
                  {searchResults.map((u) => (
                    <div key={u.ref} className="flex items-center justify-between p-3 bg-muted/20 rounded-md">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-purple-500/20 text-purple-600">
                            {u.full_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()
                              .slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{u.full_name}</p>
                          <p className="text-xs text-muted-foreground">{u.mobile_number}</p>
                        </div>
                      </div>
                      <Button size="sm" className="bg-purple-600 hover:bg-purple-700" onClick={() => addMember(u)}>
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {selectedMembers.length > 0 && (
                <div className="space-y-2">
                  <Label>Selected members ({selectedMembers.length})</Label>
                  <div className="space-y-2">
                    {selectedMembers.map((m) => (
                      <div
                        key={m.ref}
                        className="flex items-center justify-between p-3 border border-green-500/20 bg-green-500/10 rounded-md"
                      >
                        <div>
                          <p className="font-medium text-sm">{m.full_name}</p>
                          <p className="text-xs text-muted-foreground">{m.mobile_number}</p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                          onClick={() => removeMember(m.ref)}
                          aria-label={`Remove ${m.full_name}`}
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

          {errorMsg ? <p className="text-sm text-red-500 mt-3">{errorMsg}</p> : null}
        </ScrollArea>

        <div className="flex gap-2 pt-3 border-t">
          {step === "details" ? (
            <>
              <Button variant="outline" onClick={handleClose} className="flex-1 bg-transparent">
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
              <Button onClick={createGroup} disabled={creating} className="flex-1 bg-purple-600 hover:bg-purple-700">
                {creating ? "Creating..." : "Create Group"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
