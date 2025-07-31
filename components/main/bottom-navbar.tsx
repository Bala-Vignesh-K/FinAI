"use client"

import { Home, Target, TrendingUp, Bot, User } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { track } from "@vercel/analytics"

const navItems = [
  { href: "/dashboard", icon: Home, label: "Dashboard" },
  { href: "/goals", icon: Target, label: "Goals" },
  { href: "/insights", icon: TrendingUp, label: "Insights" },
  { href: "/finai", icon: Bot, label: "FinAI" },
  { href: "/profile", icon: User, label: "Profile" },
]

export function BottomNavbar() {
  const pathname = usePathname()

  const handleNavClick = (label: string) => {
    track("bottom_nav_click", { page: label })
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-50">
      <div className="flex items-center justify-around py-2 px-4">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href
          return (
            <Link
              key={href}
              href={href}
              onClick={() => handleNavClick(label)}
              className={cn(
                "flex flex-col items-center justify-center p-2 rounded-lg transition-colors",
                "min-w-[60px] min-h-[60px]",
                isActive ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-accent",
              )}
            >
              <Icon className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
