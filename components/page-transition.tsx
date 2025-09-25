"use client"

import { motion, AnimatePresence } from "framer-motion"
import { usePathname } from "next/navigation"
import { type ReactNode, useEffect, useState } from "react"

const getOS = () => {
  if (typeof window === "undefined") return "unknown"
  const userAgent = window.navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(userAgent)) return "ios"
  if (/android/.test(userAgent)) return "android"
  return "web"
}

const getTransitionVariants = (transitionType: string, os: string) => {
  const baseConfig = {
    ios: {
      push: {
        initial: { x: "-100%", opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: "30%", opacity: 0.8 },
        transition: { duration: 0.24, ease: [0.4, 0.0, 0.2, 1] },
      },
      back: {
        initial: { x: "-30%", opacity: 0.8 },
        animate: { x: 0, opacity: 1 },
        exit: { x: "100%", opacity: 0 },
        transition: { duration: 0.2, ease: [0.4, 0.0, 0.2, 1] },
      },
      modal: {
        initial: { y: "100%", opacity: 0 },
        animate: { y: 0, opacity: 1 },
        exit: { y: "100%", opacity: 0 },
        transition: { duration: 0.28, ease: [0.4, 0.0, 0.2, 1] },
      },
      tab: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.22, ease: [0.4, 0.0, 0.2, 1] },
      },
      detail: {
        initial: { scale: 0.95, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        exit: { scale: 1.05, opacity: 0 },
        transition: { duration: 0.27, ease: [0.4, 0.0, 0.2, 1] },
      },
    },
    android: {
      push: {
        initial: { x: "-100%", opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: "100%", opacity: 0 },
        transition: { duration: 0.25, ease: [0.4, 0.0, 0.2, 1] },
      },
      back: {
        initial: { x: "100%", opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: "-100%", opacity: 0 },
        transition: { duration: 0.2, ease: [0.4, 0.0, 0.2, 1] },
      },
      modal: {
        initial: { y: "100%", opacity: 0 },
        animate: { y: 0, opacity: 1 },
        exit: { y: "100%", opacity: 0 },
        transition: { duration: 0.28, ease: [0.4, 0.0, 0.2, 1] },
      },
      tab: {
        initial: { opacity: 0, x: 20 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -20 },
        transition: { duration: 0.22, ease: [0.4, 0.0, 0.2, 1] },
      },
      detail: {
        initial: { scale: 0.9, opacity: 0, y: 20 },
        animate: { scale: 1, opacity: 1, y: 0 },
        exit: { scale: 0.9, opacity: 0, y: -20 },
        transition: { duration: 0.27, ease: [0.4, 0.0, 0.2, 1] },
      },
    },
  }

  const osConfig = baseConfig[os as keyof typeof baseConfig] || baseConfig.android
  return osConfig[transitionType as keyof typeof osConfig] || osConfig.push
}

const getTransitionType = (currentPath: string, previousPath: string | null) => {
  // Tab navigation (main app bottom nav)
  const mainTabs = ["/dashboard", "/expenses", "/goals", "/split", "/moneypal"]
  if (mainTabs.includes(currentPath) && previousPath && mainTabs.includes(previousPath)) {
    return "tab"
  }

  // Modal/sheet patterns
  if (currentPath.includes("/settings") || currentPath.includes("/profile")) {
    return "modal"
  }

  // Detail pages
  if (currentPath.includes("/group/") || currentPath.includes("/goal/")) {
    return "detail"
  }

  // Login flow (login -> OTP -> dashboard)
  const loginPages = ["/login", "/back", "/otp"]
  const currentLoginIndex = loginPages.indexOf(currentPath)
  const previousLoginIndex = previousPath ? loginPages.indexOf(previousPath) : -1

  if (currentLoginIndex > -1 && previousLoginIndex > -1) {
    return currentLoginIndex > previousLoginIndex ? "push" : "back"
  }

  // Login to dashboard progression
  if (currentPath === "/dashboard" && previousPath === "/login") {
    return "push"
  }

  // Onboarding flow (forward progression)
  const onboardingSteps = ["/onboarding/step-1", "/onboarding/step-2", "/onboarding/step-3", "/onboarding/step-5"]
  const currentStepIndex = onboardingSteps.indexOf(currentPath)
  const previousStepIndex = previousPath ? onboardingSteps.indexOf(previousPath) : -1

  if (currentStepIndex > -1 && previousStepIndex > -1) {
    return currentStepIndex > previousStepIndex ? "push" : "back"
  }

  // Default to push for deeper navigation
  return "push"
}

interface PageTransitionProps {
  children: ReactNode
  className?: string
}

export default function PageTransition({ children, className = "" }: PageTransitionProps) {
  const pathname = usePathname()
  const [previousPath, setPreviousPath] = useState<string | null>(null)
  const [os, setOS] = useState<string>("unknown")

  useEffect(() => {
    setOS(getOS())
  }, [])

  useEffect(() => {
    // Store current pathname as previous before it changes
    return () => {
      setPreviousPath(pathname)
    }
  }, [pathname])

  const transitionType = getTransitionType(pathname, previousPath)
  const variants = getTransitionVariants(transitionType, os)

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={variants.initial}
        animate={variants.animate}
        exit={variants.exit}
        transition={variants.transition}
        className={`${className}`}
        style={{ willChange: "transform, opacity" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
