import type { Category } from "./types";

// Keyword-based categorization. Order matters: the first list whose keyword
// appears in the (lowercased) description wins. Tuned for Indian banks/UPI,
// food-delivery, ride-hailing, OTT, and common biller names.
//
// This is intentionally simple and transparent — no ML, no network call.
// Easy to extend: add merchant keywords to the relevant bucket.

const RULES: { category: Category; keywords: string[] }[] = [
  {
    category: "Subscriptions",
    // Recurring digital services. Checked before Entertainment so Netflix/Spotify
    // land here rather than in the generic entertainment bucket.
    keywords: [
      "netflix", "spotify", "prime video", "amazon prime", "hotstar", "disney",
      "youtube premium", "jiosaavn", "gaana", "sony liv", "zee5", "audible",
      "icloud", "google one", "dropbox", "notion", "canva", "adobe", "github",
      "chatgpt", "openai", "linkedin premium", "cult.fit", "cultfit",
      "subscription", "recurring", "membership", "renewal",
    ],
  },
  {
    category: "Food",
    keywords: [
      "swiggy", "zomato", "zepto", "blinkit", "bigbasket", "dunzo", "instamart",
      "eatfit", "faasos", "behrouz", "dominos", "pizza", "mcdonald", "kfc",
      "burger", "starbucks", "cafe", "coffee", "restaurant", "biryani", "dhaba",
      "bakery", "grocery", "kirana", "supermarket", "more retail", "dmart",
      "reliance fresh", "food", "barbeque", "haldiram",
    ],
  },
  {
    category: "Transport",
    keywords: [
      "ola", "uber", "rapido", "namma yatri", "irctc", "redbus", "metro",
      "bmtc", "dtc", "fuel", "petrol", "diesel", "indian oil", "iocl", "hpcl",
      "bharat petroleum", "bpcl", "fastag", "toll", "parking", "auto",
      "cab", "railway", "indigo", "spicejet", "air india", "vistara", "akasa",
      "flight", " tax", "yatra", "makemytrip", "goibibo", "cleartrip",
    ],
  },
  {
    category: "Bills",
    keywords: [
      "electricity", "bescom", "tneb", "mseb", "adani electricity", "tata power",
      "water bill", "gas", "indane", "hp gas", "broadband", "airtel", "jio",
      "vodafone", "vi ", "bsnl", "act fibernet", "hathway", "recharge",
      "postpaid", "dth", "tata sky", "insurance", "lic", "premium", "policy",
      "rent", "maintenance", "loan", "emi", "credit card payment", "cc payment",
      "income tax", "gst", "property tax",
    ],
  },
  {
    category: "Entertainment",
    keywords: [
      "bookmyshow", "book my show", "pvr", "inox", "cinema", "movie", "imax",
      "gaming", "steam", "playstation", "xbox", "nintendo", "dream11", "mpl",
      "concert", "event", "tickets", "wonderla", "amusement", "bar", "pub",
      "brewery", "lounge",
    ],
  },
  {
    category: "Shopping",
    keywords: [
      "amazon", "flipkart", "myntra", "ajio", "meesho", "nykaa", "tatacliq",
      "tata cliq", "snapdeal", "lenskart", "decathlon", "ikea", "croma",
      "reliance digital", "vijay sales", "lifestyle", "shoppers stop",
      "westside", "zara", "h&m", "uniqlo", "pharmeasy", "1mg", "apollo",
      "netmeds", "purplle", "firstcry", "urban company", "store", "mall",
      "shopping", "retail",
    ],
  },
];

/**
 * Assign a category to a transaction description using keyword matching.
 * Falls back to "Other" when nothing matches.
 */
export function categorize(description: string): Category {
  const text = description.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return rule.category;
    }
  }
  return "Other";
}
