export function formatPrice(amount: number, currency = "INR") {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** Fixed time zone, so server and browser always print the same date. */
export function formatDate(iso: string, withTime = false) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export function formatMinutes(total: number) {
  if (!total) return "";
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const finalPrice = (c: { price: number; discountPrice: number | null }) => c.discountPrice ?? c.price;
/** Whole percent off the full price, or 0. */
export const percentOff = (c: { price: number; discountPrice: number | null }) => (c.price > 0 ? Math.round((1 - finalPrice(c) / c.price) * 100) : 0);

export function whatsappLink(number: string, message = "") {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}` : "";
}

/** The video id of a YouTube link (watch, youtu.be, embed, shorts or live), or null. */
export function youtubeId(link: string): string | null {
  const embed = embedUrl(link);
  return embed?.startsWith("https://www.youtube-nocookie.com/embed/") ? embed.slice(39) : null;
}

/** YouTube and Vimeo page links to their embeddable player. Anything else is refused. */
export function embedUrl(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const id = /^[\w-]{6,20}$/;
  if (host === "youtu.be") {
    const v = url.pathname.slice(1);
    return id.test(v) ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1] ?? "";
    return id.test(v) ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const [, v, hash] = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/(\w+))?/) ?? [];
    const h = hash ?? url.searchParams.get("h");
    return v ? `https://player.vimeo.com/video/${v}${h ? `?h=${encodeURIComponent(h)}` : ""}` : null;
  }
  return null;
}
