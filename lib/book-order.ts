import type { SiteSettings } from "@/lib/validations/settings";
import type { Book } from "@/types";

/** How books are sold right now. `mode` is already checked: it is "whatsapp" when the chosen way is not set up. */
export type BookSelling = { whatsappNumber: string; mode: SiteSettings["payments"]["bookMode"] };
export type OrderWay = "shop" | "razorpay" | "upi" | "whatsapp" | "contact";

/** Where the button of one book leads. A shop link always wins, and a book without a price cannot be paid for here. */
export function orderWay(book: Pick<Book, "buyUrl" | "price" | "currency">, { mode, whatsappNumber }: BookSelling): OrderWay {
  if (book.buyUrl) return "shop";
  if (book.price && mode === "razorpay") return "razorpay";
  if (book.price && mode === "upi" && book.currency === "INR") return "upi"; // UPI only moves rupees
  return whatsappNumber ? "whatsapp" : "contact";
}

export const MAX_COPIES = 10;
/** Short enough to read out on the phone. */
export const orderNumber = (id: string) => id.slice(-6).toUpperCase();
