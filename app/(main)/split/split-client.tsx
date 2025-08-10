"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { CreateGroupDialog } from "@/components/main/create-group-dialog"

export function CreateGroupClient() {
  const [open, setOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <>
      <Button onClick={() => setOpen(true)} className="bg-purple-600 hover:bg-purple-700">
        <Plus className="h-4 w-4 mr-1" />
        Create Group
      </Button>
      <CreateGroupDialog
        isOpen={open}
        onClose={() => {
          setOpen(false)
          // Trigger a soft reload to fetch new groups
          setRefreshKey((k) => k + 1)
          if (typeof window !== "undefined") {
            window.location.reload()
          }
        }}
        onGroupCreated={() => {}}
      />
    </>
  )
}
