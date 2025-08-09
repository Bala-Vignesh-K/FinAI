"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users2, Plus, SplitSquareHorizontal } from "lucide-react"

type Group = {
  id: string
  name: string
  created_at: string
}

export default function SplitHomePage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const run = async () => {
      const res = await fetch("/api/splits/groups")
      if (res.ok) {
        const data = await res.json()
        setGroups(data.groups || [])
      }
      setLoading(false)
    }
    run()
  }, [])

  return (
    <div className="container mx-auto p-2 sm:p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold cred-heading">Split</h1>
          <p className="text-sm text-muted-foreground">Settle shared expenses with friends</p>
        </div>
        <Button asChild className="bg-green-600 hover:bg-green-700">
          <Link href="/split/create">
            <Plus className="h-4 w-4 mr-2" />
            Create New Split
          </Link>
        </Button>
      </div>

      <Card className="cred-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <SplitSquareHorizontal className="h-5 w-5 text-green-500" />
            Your Groups
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-10 bg-muted rounded"></div>
              <div className="h-10 bg-muted rounded"></div>
            </div>
          ) : groups.length ? (
            <div className="grid grid-cols-1 gap-3">
              {groups.map((g) => (
                <Link
                  href={`/split/groups/${g.id}`}
                  key={g.id}
                  className="p-4 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="circular-icon w-10 h-10">
                      <Users2 className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold">{g.name}</div>
                      <div className="text-xs text-muted-foreground">
                        Created {new Date(g.created_at).toLocaleDateString("en-IN")}
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    View
                  </Button>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">You are not part of any group yet.</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
