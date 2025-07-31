"use client"

import { Home, Target, TrendingUp, MessageCircle, User } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { track } from "@vercel/analytics"

const navItems = [
  { href: "/dashboard", icon: Home, label: "Dashboard" },
  { href: "/goals", icon: Target, label: "Goals" },
  { href: "/insights", icon: TrendingUp, label: "Insights" },
  { href: "/finai", icon: MessageCircle, label: "FinAI" },
  { href: "/profile", icon: User, label: "Profile" },
]

export function BottomNavbar() {
  const pathname = usePathname()

  const handleNavClick = (label: string) => {
    track("bottom_nav_click", { page: label })
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 z-50">
      <div className="flex justify-around items-center max-w-md mx-auto">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href
          return (
            <Link
              key={href}
              href={href}
              onClick={() => handleNavClick(label)}
              className={cn(
                "flex flex-col items-center py-2 px-3 rounded-lg transition-colors",
                isActive ? "text-blue-600 bg-blue-50" : "text-gray-600 hover:text-gray-900",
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
