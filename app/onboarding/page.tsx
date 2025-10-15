"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"

export default function OnboardingIntro() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [showImage, setShowImage] = useState(false)

  const introSteps = [
    {
      text: "Hi, I am your Money Pal",
      duration: 2500,
    },
    {
      text: "I can help you track your expenses automatically",
      duration: 3000,
    },
    {
      text: "Set and achieve your financial goals",
      duration: 3000,
    },
    {
      text: "Get AI-powered insights on your spending",
      duration: 3000,
    },
    {
      text: "Connect your Gmail to auto-detect bank transactions",
      duration: 3000,
    },
    {
      text: "Let's get started on your financial journey!",
      duration: 2500,
    },
  ]

  useEffect(() => {
    if (currentStep < introSteps.length) {
      const timer = setTimeout(() => {
        setCurrentStep((prev) => prev + 1)
      }, introSteps[currentStep].duration)

      // Show image after first step
      if (currentStep === 1) {
        setShowImage(true)
      }

      return () => clearTimeout(timer)
    } else {
      // Navigate to step-1 after all steps complete
      const finalTimer = setTimeout(() => {
        router.push("/onboarding/step-1")
      }, 1000)
      return () => clearTimeout(finalTimer)
    }
  }, [currentStep, router])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-money-green-50 via-white to-money-green-50/50 dark:from-gray-950 dark:via-gray-900 dark:to-money-green-950/20 p-4 overflow-hidden">
      <div className="w-full max-w-md relative">
        {/* Animated background circles */}
        <motion.div
          className="absolute -top-20 -left-20 w-40 h-40 bg-money-green-200/30 dark:bg-money-green-800/20 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 4,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute -bottom-20 -right-20 w-40 h-40 bg-money-green-300/30 dark:bg-money-green-700/20 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.5, 0.3, 0.5],
          }}
          transition={{
            duration: 4,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="flex justify-center mb-8"
        >
          <img src="/moneypal-logo.png" alt="MoneyPal" className="w-32 h-auto" />
        </motion.div>

        {/* Animated Image */}
        <AnimatePresence>
          {showImage && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                duration: 0.8,
                ease: "easeOut",
              }}
              className="flex justify-center mb-8"
            >
              <motion.div
                animate={{
                  y: [0, -10, 0],
                }}
                transition={{
                  duration: 3,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }}
                className="relative"
              >
                <img src="/onboarding-step-1.png" alt="Money Pal" className="w-64 h-auto rounded-2xl shadow-2xl" />
                {/* Floating coins animation */}
                <motion.div
                  className="absolute -top-4 -right-4 text-4xl"
                  animate={{
                    y: [0, -20, 0],
                    rotate: [0, 10, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                  }}
                >
                  💰
                </motion.div>
                <motion.div
                  className="absolute -bottom-4 -left-4 text-3xl"
                  animate={{
                    y: [0, -15, 0],
                    rotate: [0, -10, 0],
                  }}
                  transition={{
                    duration: 2.5,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                    delay: 0.5,
                  }}
                >
                  💳
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Text Animation */}
        <div className="min-h-[120px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            {currentStep < introSteps.length && (
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.6 }}
                className="text-center"
              >
                <motion.h1
                  className="text-2xl sm:text-3xl font-bold text-money-green-700 dark:text-money-green-300 px-4"
                  animate={{
                    scale: [1, 1.02, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                  }}
                >
                  {introSteps[currentStep].text}
                </motion.h1>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 mt-8">
          {introSteps.map((_, index) => (
            <motion.div
              key={index}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentStep
                  ? "w-8 bg-money-green-500"
                  : index < currentStep
                    ? "w-2 bg-money-green-400"
                    : "w-2 bg-gray-300 dark:bg-gray-700"
              }`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: index * 0.1 }}
            />
          ))}
        </div>

        {/* Skip button */}
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          onClick={() => router.push("/onboarding/step-1")}
          className="absolute top-4 right-4 text-sm text-gray-500 hover:text-money-green-600 dark:text-gray-400 dark:hover:text-money-green-400 transition-colors"
        >
          Skip
        </motion.button>
      </div>
    </div>
  )
}
