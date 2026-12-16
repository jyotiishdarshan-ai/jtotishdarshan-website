/** Choices used by forms and filters. Kept apart from the Zod schemas so public pages stay light. */
export const CURRENCIES = ["INR", "USD", "GBP", "EUR", "AED", "AUD", "CAD"] as const;
export const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export const LANGUAGES = ["Hindi", "English"] as const;
export const MODES = ["Online", "Offline", "Recorded"] as const;
export const SERVICE_ICONS = [
  "chart", "rings", "home", "numbers", "gem", "calendar", "star", "sun", "moon", "compass", "hand", "briefcase", "heart", "book",
] as const;
