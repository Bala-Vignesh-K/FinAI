import {
  SmartphoneIcon as Smart,
  Plane,
  CreditCardIcon as Credit,
  Calculator,
  Zap,
  Gift,
  GraduationCap,
  Home,
  Car,
  Heart,
  Baby,
  Building,
  Briefcase,
  Laptop,
  Camera,
  GamepadIcon as Game,
  Watch,
  Palette,
  Shield,
  Target,
  StethoscopeIcon,
  BarChart3,
  CrownIcon,
  Headphones,
  Bike,
  PiggyBank,
  DollarSign,
  TrendingUp,
} from "lucide-react"

// Define keyword mappings for different goal categories
const GOAL_KEYWORDS = {
  // Emergency & Safety
  emergency: { icon: Shield, keywords: ["emergency", "contingency", "safety", "backup", "reserve"] },

  // Technology & Gadgets
  phone: { icon: Smart, keywords: ["phone", "mobile", "smartphone", "iphone", "android", "cell"] },
  laptop: { icon: Laptop, keywords: ["laptop", "computer", "macbook", "notebook", "pc"] },
  gaming: { icon: Game, keywords: ["gaming", "game", "console", "xbox", "playstation", "nintendo", "pc gaming"] },
  camera: { icon: Camera, keywords: ["camera", "photography", "photo", "dslr", "mirrorless"] },
  headphones: { icon: Headphones, keywords: ["headphones", "earphones", "airpods", "audio", "music"] },

  // Travel & Transportation
  travel: {
    icon: Plane,
    keywords: ["travel", "vacation", "trip", "holiday", "tour", "journey", "abroad", "international"],
  },
  car: { icon: Car, keywords: ["car", "vehicle", "auto", "automobile", "sedan", "suv", "hatchback"] },
  bike: { icon: Bike, keywords: ["bike", "bicycle", "motorcycle", "scooter", "two wheeler"] },

  // Housing & Real Estate
  house: { icon: Home, keywords: ["house", "home", "property", "real estate", "apartment", "flat", "villa"] },
  rent: { icon: Building, keywords: ["rent", "rental", "deposit", "lease", "accommodation"] },
  furniture: { icon: Home, keywords: ["furniture", "furnishing", "sofa", "bed", "table", "chair", "decor"] },

  // Education & Career
  education: {
    icon: GraduationCap,
    keywords: [
      "education",
      "course",
      "degree",
      "certification",
      "training",
      "skill",
      "learning",
      "study",
      "school",
      "college",
      "university",
      "masters",
      "mba",
    ],
  },
  business: { icon: Briefcase, keywords: ["business", "startup", "entrepreneur", "freelance", "company", "venture"] },

  // Health & Medical
  medical: {
    icon: StethoscopeIcon,
    keywords: ["medical", "health", "doctor", "hospital", "treatment", "surgery", "medicine", "healthcare"],
  },

  // Family & Relationships
  wedding: { icon: Heart, keywords: ["wedding", "marriage", "engagement", "ceremony", "bride", "groom"] },
  baby: { icon: Baby, keywords: ["baby", "child", "kid", "maternity", "paternity", "pregnancy", "newborn"] },

  // Appliances & Home Items
  appliance: {
    icon: Zap,
    keywords: ["appliance", "ac", "air conditioner", "washing machine", "refrigerator", "fridge", "microwave", "oven"],
  },

  // Financial & Investment
  investment: {
    icon: DollarSign,
    keywords: ["investment", "invest", "mutual fund", "sip", "stock", "equity", "portfolio", "corpus"],
  },
  retirement: {
    icon: TrendingUp,
    keywords: ["retirement", "pension", "epf", "ppf", "nps", "fire", "financial independence"],
  },
  debt: {
    icon: Credit,
    keywords: ["debt", "loan", "emi", "credit card", "personal loan", "education loan", "mortgage"],
  },

  // Lifestyle & Luxury
  luxury: { icon: CrownIcon, keywords: ["luxury", "premium", "expensive", "high-end", "designer", "branded"] },
  watch: { icon: Watch, keywords: ["watch", "timepiece", "rolex", "smartwatch", "apple watch"] },

  // Entertainment & Hobbies
  entertainment: { icon: Game, keywords: ["entertainment", "music", "concert", "movie", "theatre", "show"] },
  art: { icon: Palette, keywords: ["art", "painting", "drawing", "creative", "artist", "canvas"] },

  // Gifts & Donations
  gift: { icon: Gift, keywords: ["gift", "present", "donation", "charity", "giving", "festival"] },

  // Insurance & Protection
  insurance: { icon: Shield, keywords: ["insurance", "life insurance", "health insurance", "protection", "coverage"] },

  // Budget & Savings
  budget: { icon: Calculator, keywords: ["budget", "budgeting", "expense", "tracking", "saving", "savings"] },

  // Credit & Financial Health
  credit: { icon: BarChart3, keywords: ["credit score", "cibil", "financial health", "credit rating"] },

  // Generic financial goal
  money: { icon: DollarSign, keywords: ["money", "fund", "amount", "cash", "finance", "financial"] },
}

// Color mappings for different card types
const CARD_COLORS = ["financial-card-blue", "financial-card-green", "financial-card-purple", "financial-card-orange"]

const goalIconMap: Record<string, any> = {
  house: Home,
  home: Home,
  car: Car,
  vehicle: Car,
  education: GraduationCap,
  school: GraduationCap,
  college: GraduationCap,
  travel: Plane,
  vacation: Plane,
  trip: Plane,
  wedding: Heart,
  marriage: Heart,
  business: Briefcase,
  work: Briefcase,
  emergency: Shield,
  savings: PiggyBank,
  retirement: TrendingUp,
  phone: Smart,
  mobile: Smart,
  gadget: Smart,
  gift: Gift,
  present: Gift,
  default: Target,
}

export function getGoalIconAndColor(goalName: string, index = 0) {
  const lowerGoalName = goalName.toLowerCase()

  // Find the best matching category based on keywords
  let bestMatch = null
  let maxMatches = 0

  for (const [category, config] of Object.entries(GOAL_KEYWORDS)) {
    const matches = config.keywords.filter((keyword) => lowerGoalName.includes(keyword.toLowerCase())).length

    if (matches > maxMatches) {
      maxMatches = matches
      bestMatch = config
    }
  }

  // Return the matched icon or default to Target icon
  const IconComponent = bestMatch?.icon || goalIconMap[lowerGoalName] || Target
  const cardType = CARD_COLORS[index % CARD_COLORS.length]

  return {
    icon: <IconComponent className="text-white" />,
    card_type: cardType,
  }
}

// Export getGoalIcon for backward compatibility
export function getGoalIcon(goalName: string) {
  const name = goalName.toLowerCase()

  if (name.includes("emergency") || name.includes("fund")) {
    return Shield
  }
  if (name.includes("car") || name.includes("vehicle")) {
    return Car
  }
  if (name.includes("house") || name.includes("home") || name.includes("mortgage")) {
    return Home
  }
  if (name.includes("education") || name.includes("college") || name.includes("school")) {
    return GraduationCap
  }
  if (name.includes("vacation") || name.includes("travel") || name.includes("trip")) {
    return Plane
  }
  if (name.includes("wedding") || name.includes("marriage")) {
    return Heart
  }
  if (name.includes("retirement") || name.includes("pension")) {
    return TrendingUp
  }
  if (name.includes("business") || name.includes("startup")) {
    return Briefcase
  }
  if (name.includes("phone") || name.includes("laptop") || name.includes("computer")) {
    return Smart
  }
  if (name.includes("gift") || name.includes("present")) {
    return Gift
  }
  if (name.includes("save") || name.includes("saving")) {
    return PiggyBank
  }

  return Target // Default icon
}
