"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Target, BarChart3, Bot, Users } from "lucide-react"

const leftNavItems = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/goals", icon: Target, label: "Goals" },
]

const rightNavItems = [
  { href: "/expenses", icon: BarChart3, label: "Expenses" },
  { href: "/split", icon: Users, label: "Split" },
]

const centerNavItem = { href: "/moneypal", icon: Bot, label: "MoneyPal" }

export function BottomNavbar() {
  const pathname = usePathname()

  const renderNavItem = (item: (typeof leftNavItems)[0], isCenter = false) => {
    const isActive = pathname === item.href
    const Icon = item.icon

    if (isCenter) {
      return (
        <Link key={item.href} href={item.href} className="relative flex flex-col items-center justify-center -mt-6">
          <div
            className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex flex-col items-center justify-center transition-all duration-300 ${
              isActive
                ? "bg-gradient-to-br from-money-green-400 to-money-green-600 shadow-lg shadow-money-green-500/30"
                : "bg-gradient-to-br from-muted-foreground/20 to-muted-foreground/40 shadow-lg shadow-muted-foreground/25"
            }`}
          >
            <div
              className={`absolute -inset-2 rounded-full bg-gradient-to-r ${
                isActive
                  ? "from-money-green-400 via-transparent to-money-green-400"
                  : "from-muted-foreground/30 via-transparent to-muted-foreground/30"
              } animate-spin-slow opacity-75`}
            ></div>
            <div className="absolute inset-1 rounded-full bg-gradient-to-br from-white/10 to-transparent"></div>

            <Icon className={`h-4 w-4 sm:h-5 sm:w-5 relative z-10 ${isActive ? "text-white" : "text-foreground"}`} />
            <span
              className={`text-[10px] font-medium relative z-10 mt-0.5 ${isActive ? "text-white" : "text-foreground"}`}
            >
              {item.label}
            </span>
          </div>
        </Link>
      )
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        className={`flex flex-col items-center justify-center py-2 px-1.5 sm:px-2 rounded-lg transition-colors ${
          isActive ? "text-white bg-money-green-500" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Icon className="h-4 w-4 sm:h-5 sm:w-5 mb-1" />
        <span className="text-xs font-medium">{item.label}</span>
      </Link>
    )
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-background/95 border-t border-border/50 backdrop-blur-xl z-50 pb-safe pb-8 overflow-x-hidden">
      <div
        className="flex items-end justify-between h-16 px-2 sm:px-6 max-w-screen-xl mx-auto relative w-full overflow-hidden"
        style={{ minHeight: "calc(4rem + var(--safe-bottom))" }}
      >
        {/* Left nav items */}
        <div className="flex items-center gap-0.5 sm:gap-2 flex-1 justify-end pr-0.5 sm:pr-2 min-w-0">
          {leftNavItems.map((item) => renderNavItem(item))}
        </div>

        {/* Center nav item */}
        <div className="flex-shrink-0 px-0.5 sm:px-2">{renderNavItem(centerNavItem, true)}</div>

        {/* Right nav items */}
        <div className="flex items-center gap-0.5 sm:gap-2 flex-1 justify-start pl-0.5 sm:pl-2 min-w-0">
          {rightNavItems.map((item) => renderNavItem(item))}
        </div>
      </div>
    </div>
  )
}
