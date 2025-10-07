// This page can redirect to the onboarding flow or dashboard if already onboarded.
// For now, let's redirect to onboarding.
import { redirect } from "next/navigation"

export default function HomePage() {
  redirect("/onboarding/step-1")
  return null // Or a loading spinner
}
