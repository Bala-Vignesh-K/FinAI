"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Target, BarChart3, Bot } from "lucide-react"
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
    icon: BarChart3,
  },
  {
    name: "MoneyPal",
    href: "/finai",
    icon: Bot,
  },
]

export function BottomNavbar() {
  const pathname = usePathname()

  const handleNavClick = (itemName: string) => {
    track("Tab Navigation", { tab: itemName })
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border/50 backdrop-blur-xl z-50">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center space-y-0.5 px-3 py-2 rounded-lg transition-colors ${
                isActive
                  ? "text-green-500 bg-green-500/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
              onClick={() => handleNavClick(item.name)}
            >
              <Icon className="h-4 w-4" />
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
