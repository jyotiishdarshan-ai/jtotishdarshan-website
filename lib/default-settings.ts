import type { Media } from "@/lib/validations/common";
import type { HomeSection, SiteSettings } from "@/lib/validations/settings";

const art = (name: string, alt = ""): Media => ({
  publicId: "", url: `/images/${name}.webp`, resourceType: "image", deliveryType: "upload", format: "webp", width: 1600, height: 1000, alt,
});

const section = (type: HomeSection["type"], rest: Partial<HomeSection>): HomeSection => ({
  type, visible: true, title: "", subtitle: "", image: null, ctaLabel: "", ctaHref: "", cta2Label: "", cta2Href: "", limit: 3, items: [], ...rest,
});

/** Starting content. Everything here can be changed in /jyotish-admin; a saved group replaces its default. */
export const defaultSettings: SiteSettings = {
  general: {
    siteName: "Jyotiishdarshan",
    siteNameHindi: "ज्योतिष दर्शन",
    tagline: "Vedic astrology consultations and mentorship",
    logo: null,
    favicon: null,
  },
  theme: {
    primary: "#c01212", deep: "#f2a080", accent: "#f99030", background: "#f5e6da",
    headingFont: "cormorant", bodyFont: "inter", darkMode: true,
  },
  homepage: {
    sections: [
      section("hero", {
        title: "Understand your kundli, then decide with a clear mind",
        subtitle: "One-to-one astrology consultations over Google Meet, Zoom or phone, and personal mentorship for sincere students of Jyotish.",
        ctaLabel: "Book Consultation", ctaHref: "/book", cta2Label: "1 to 1 Mentorship", cta2Href: "/services/1-to-1-mentorship",
      }),
      section("services", {
        title: "Consultation",
        subtitle: "Career, marriage, health, property, finance or family: choose a 40 or 75 minute one-to-one consultation.",
        ctaLabel: "See all services", ctaHref: "/services", limit: 6,
      }),
      section("books", { title: "Books", subtitle: "Read and study Jyotish at home.", limit: 8 }),
      section("mentorship", {
        title: "Education and mentorship",
        subtitle: "Learn one to one, shaped around your goals and your level.",
        ctaLabel: "About the programme", ctaHref: "/services/1-to-1-mentorship",
      }),
      section("courses", {
        title: "Courses",
        subtitle: "Structured lessons you can follow at your own pace.",
        ctaLabel: "Browse all courses", ctaHref: "/courses", limit: 3,
      }),
      section("about", {
        visible: false, title: "Meet your astrologer",
        ctaLabel: "Read the full profile", ctaHref: "/about",
      }),
      section("why", { visible: false,
        title: "How we work",
        subtitle: "A reading is only useful if you can understand it and question it.",
        items: [
          { title: "Your chart, explained", text: "You see the chart on screen and hear the reasoning behind each point." },
          { title: "Plain language", text: "Hindi or English, without jargon. Sanskrit terms are translated as we go." },
          { title: "No fear, no pressure", text: "We never use fear to sell a remedy or a gemstone." },
          { title: "Private by default", text: "Your birth details and questions stay between you and the astrologer." },
        ],
      }),
      section("testimonials", { visible: false, title: "What people say", ctaLabel: "Read all testimonials", ctaHref: "/testimonials", limit: 8 }),
      section("blog", { visible: false, title: "From the journal", subtitle: "Short reads on charts, timing and tradition.", ctaLabel: "All articles", ctaHref: "/blog", limit: 3 }),
      section("faq", { visible: false, title: "Questions people ask first", limit: 8 }),
      section("cta", { visible: false,
        title: "Have a question you keep returning to?",
        subtitle: "Send your birth details and what is on your mind. We will suggest the right consultation.",
        ctaLabel: "Book Consultation", ctaHref: "/book", cta2Label: "Contact us", cta2Href: "/contact",
      }),
    ],
  },
  navigation: {
    headerMenu: [
      { label: "About", href: "/about" }, { label: "Services", href: "/services" }, { label: "Courses", href: "/courses" },
      { label: "Blog", href: "/blog" }, { label: "Gallery", href: "/gallery" }, { label: "Contact", href: "/contact" },
    ],
    footerColumns: [
      { title: "Explore", links: [
        { label: "Services", href: "/services" }, { label: "1 to 1 Mentorship", href: "/services/1-to-1-mentorship" }, { label: "Courses", href: "/courses" },
        { label: "Blog", href: "/blog" }, { label: "Testimonials", href: "/testimonials" } ] },
      { title: "Help", links: [
        { label: "Contact", href: "/contact" }, { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms", href: "/terms" }, { label: "Refund Policy", href: "/refund-policy" } ] },
    ],
    footerText: "Vedic astrology consultations and one-to-one mentorship, explained in plain language.",
    copyright: "Jyotiishdarshan. All rights reserved.",
  },
  contact: {
    phone: "+91 97122 57777", email: "jyotiishdarshan@gmail.com", address: "", hours: "Monday to Saturday, 10 am to 7 pm IST", mapUrl: "",
    whatsappNumber: "919712257777", whatsappMessage: "Namaste, I would like to know more about a consultation.",
    social: { facebook: "", instagram: "https://www.instagram.com/jyotiishdarshan/", youtube: "", x: "", telegram: "", linkedin: "" },
  },
  announcement: { enabled: false, text: "Admissions are open for the next beginner batch.", linkLabel: "See courses", href: "/courses" },
  seo: {
    title: "Jyotiishdarshan: Vedic astrology consultations and mentorship",
    description: "Book a 40 or 75 minute Vedic astrology consultation on career, marriage, health, property, finance or family, or join the 1 to 1 Jyotish mentorship programme.",
    keywords: ["Jyotiishdarshan", "Vedic astrology", "Jyotish", "Kundli", "astrology consultation", "astrology mentorship"],
    ogImage: null,
  },
  payments: { mode: "whatsapp", bookMode: "whatsapp", note: "Send us a message and we will share payment details and confirm your place.", upiQr: null, upiId: "", upiName: "" },
  about: {
    name: "Pruthviraj Gadhvi",
    title: "Vedic astrologer and teacher",
    photo: art("astrologer", "Illustration of a kundli and lamp"),
    intro: "Pruthviraj Gadhvi offers one-to-one astrology consultations and mentors sincere students of Jyotish. Every consultation includes a detailed analysis of your birth chart and practical lifestyle guidance.",
    bio: "<p>This is sample text. Replace it from <strong>Admin &gt; Pages &gt; About</strong> with your own story: your training, your teachers and the tradition you follow.</p><p>Visitors read this page to decide whether they can trust you with personal questions. Say what a first consultation is like, which languages you speak, and what you do not do.</p>",
    facts: [{ value: "12", label: "houses in every chart" }, { value: "9", label: "grahas to read" }, { value: "27", label: "nakshatras behind the timing" }],
    experience: [
      { period: "Add years", title: "Add a role or period of practice", text: "Describe what you did and where." },
      { period: "Add years", title: "Add your training", text: "Name the teacher, institution or tradition." },
    ],
    achievements: [{ title: "Add an award or certificate", text: "Mention who gave it and when." }],
    galleryTitle: "Photos",
  },
  pages: {
    about: { title: "About", subtitle: "The person behind the readings, and how they came to Jyotish." },
    services: { title: "Services", subtitle: "Consultations by Google Meet, Zoom, WhatsApp or phone, and personal mentorship in Jyotish. If you are unsure, message us and we will help you choose." },
    courses: { title: "Courses", subtitle: "Learn to read a chart yourself, at the pace that suits you." },
    blog: { title: "Journal", subtitle: "Articles on kundli reading, timing, festivals and everyday Jyotish." },
    gallery: { title: "Gallery", subtitle: "Workshops, classes and ceremonies." },
    testimonials: { title: "Testimonials", subtitle: "Words and videos from clients and students." },
    contact: { title: "Contact", subtitle: "Call, write or send a WhatsApp message. We reply within one working day." },
    booking: { title: "Book a consultation", subtitle: "Tell us what you need and when you are free. Consultations are scheduled at the earliest available time, usually within 48 hours." },
  },
  labels: { book: "Book Consultation", enroll: "Enroll Now", whatsapp: "WhatsApp Us" },
  legal: {
    privacy: "<h2>What we collect</h2><p>We store the details you give us in forms: your name, contact details, birth details and message. If you create an account we also store your course progress.</p><h2>How we use it</h2><p>We use these details to reply to you, prepare your consultation and run your courses. We do not sell them.</p><h2>Your choices</h2><p>Write to us to see, correct or delete your information.</p><p><em>This is starter text. Have it reviewed before you launch.</em></p>",
    terms: "<h2>Consultations</h2><p>Astrology offers guidance for reflection. It does not replace medical, legal or financial advice, and no outcome is guaranteed.</p><h2>Courses</h2><p>Course access is for the person who enrolled. Please do not share or resell the material.</p><p><em>This is starter text. Have it reviewed before you launch.</em></p>",
    refund: "<h2>Consultations</h2><p>Tell us at least 24 hours before your appointment to reschedule or cancel.</p><h2>Courses</h2><p>Write to us within 7 days of enrolling if the course is not right for you.</p><p><em>This is starter text. Set your own policy before you launch.</em></p>",
  },
};

/**
 * A homepage saved before the books and mentorship sections existed gets the present layout: the hero and the four offers.
 * Its other sections are kept but switched off. Once the admin saves the homepage, their own choice is used.
 */
export function currentHomepage(saved: SiteSettings["homepage"]): SiteSettings["homepage"] {
  if (saved.sections.some((s) => s.type === "books" || s.type === "mentorship")) return saved;
  const sections = defaultSettings.homepage.sections.map((base) => {
    const old = saved.sections.find((s) => s.type === base.type);
    if (!old) return base;
    if (base.type === "services" || base.type === "courses") return { ...old, visible: true, title: base.title, subtitle: base.subtitle };
    return base.visible ? old : { ...old, visible: false };
  });
  return { sections };
}
