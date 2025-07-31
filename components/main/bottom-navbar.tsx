"use client"

import { Home, Target, TrendingUp, Bot, User } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { track } from "@vercel/analytics"

const navItems = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    name: "Goals",
    href: "/goals",
    icon: Target,
  },
  {
    name: "Insights",
    href: "/insights",
    icon: TrendingUp,
  },
  {
    name: "FinAI",
    href: "/finai",
    icon: Bot,
  },
  {
    name: "Profile",
    href: "/profile",
    icon: User,
  },
]

export function BottomNavbar() {
  const pathname = usePathname()

  const handleNavClick = (name: string, href: string) => {
    track("Navigation Click", { page: name, href })
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
      <div className="flex items-center justify-around py-2 px-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => handleNavClick(item.name, item.href)}
              className={cn(
                "flex flex-col items-center justify-center min-w-0 flex-1 py-2 px-1 text-xs transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className={cn("h-5 w-5 mb-1", isActive && "text-primary")} />
              <span className="truncate">{item.name}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
