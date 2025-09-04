"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Target, BarChart3, Bot, Users } from 'lucide-react'

const navItems = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/goals", icon: Target, label: "Goals" },
  { href: "/insights", icon: BarChart3, label: "Insights" },
  { href: "/split", icon: Users, label: "Split" },
  { href: "/finai", icon: Bot, label: "FinAI" },
]

export function BottomNavbar() {
  const pathname = usePathname()

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border/50 backdrop-blur-xl z-50 pb-safe">
      <div className="flex items-center justify-around h-16 px-2" style={{ minHeight: "calc(4rem + var(--safe-bottom))" }}>
        {navItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-2 px-3 rounded-lg transition-colors ${
                isActive 
                  ? "text-money-green-500 bg-money-green-500/10" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-5 w-5 mb-1" />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
