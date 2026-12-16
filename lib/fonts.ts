import { Cormorant_Garamond, Inter, Marcellus, Mukta, Noto_Sans_Devanagari, Playfair_Display, Poppins, Tiro_Devanagari_Hindi } from "next/font/google";

// Only the default pair is preloaded. The rest download if the admin selects them.
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", preload: false });
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-marcellus", preload: false });
const poppins = Poppins({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600"], variable: "--font-poppins", preload: false });
const mukta = Mukta({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600"], variable: "--font-mukta", preload: false });
const tiro = Tiro_Devanagari_Hindi({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-tiro", preload: false });
const notoDevanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-noto-devanagari", preload: false });

export const fontVariables = [cormorant, inter, playfair, marcellus, poppins, mukta, tiro, notoDevanagari].map((f) => f.variable).join(" ");
