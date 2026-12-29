import type { BlogPostInput, CategoryInput, CourseInput, CourseModule, FaqInput, GalleryItemInput, Lesson, ServiceInput, TestimonialInput } from "@/lib/validations/content";
import type { Media } from "@/lib/validations/common";

const art = (name: string, alt: string): Media => ({ publicId: "", url: `/images/${name}.webp`, resourceType: "image", deliveryType: "upload", format: "webp", width: 1600, height: 1000, alt });
const noSeo = { title: "", description: "", ogImage: null };
const p = (...lines: string[]) => lines.map((l) => `<p>${l}</p>`).join("");

const lesson = (key: string, title: string, durationMinutes: number, content: string, isPreview = false): Lesson => ({
  key, title, durationMinutes, videoSource: "none", video: null, videoUrl: "", pdf: null, content, isPreview,
});
const notes = (topic: string) => p(`Sample lesson. Add your video, PDF or notes on <strong>${topic}</strong> from Admin &gt; Courses.`);

export const categories: CategoryInput[] = [
  { name: "Kundli", slug: "kundli", type: "course", description: "Reading and interpreting birth charts", order: 1 },
  { name: "Muhurat and timing", slug: "muhurat", type: "course", description: "Choosing the right time", order: 2 },
  { name: "Basics", slug: "basics", type: "blog", description: "Start here", order: 1 },
  { name: "Relationships", slug: "relationships", type: "blog", description: "Matching and marriage", order: 2 },
];

const instructor = { name: "Pruthviraj Gadhvi", title: "Vedic astrologer and teacher", bio: "Add the instructor's introduction from the course editor.", photo: art("astrologer", "Illustration of an oil lamp") };

type SeedCourse = Omit<CourseInput, "category" | "modules" | "monthlyPlan" | "months" | "monthlyPrice"> & { categorySlug: string; modules: Omit<CourseModule, "month">[] };
// Samples, kept as drafts until real courses are ready.
export const courses: SeedCourse[] = [
  {
    title: "Foundations of Vedic Astrology", slug: "foundations-of-vedic-astrology", categorySlug: "kundli",
    shortDescription: "Learn the grahas, rashis, houses and nakshatras, and draw your first kundli with confidence.",
    description: "<h2>Who this course is for</h2><p>Complete beginners. You do not need any background in astrology, Sanskrit or mathematics.</p><h2>How it works</h2><p>Each module builds on the last. You start with the sky, move to the twelve houses, then put both together in a North Indian chart. Short exercises follow every module.</p><blockquote>ज्योतिषां सूर्यादि ग्रहाणां बोधकं शास्त्रम्</blockquote><p>The science that gives knowledge of the luminaries, beginning with the Sun.</p>",
    thumbnail: art("course-foundations", "A kundli chart drawn on paper"), banner: null,
    price: 4999, discountPrice: 2999, currency: "INR", level: "Beginner", language: "Hindi", mode: "Recorded", duration: "6 weeks", tags: ["kundli", "grahas", "houses"], instructor,
    modules: [
      { key: "f-m1", title: "The sky and the zodiac", lessons: [
        lesson("f-1", "What Jyotish is, and what it is not", 18, "<h2>A map, not a verdict</h2><p>Jyotish reads the positions of nine grahas against twelve rashis and twenty-seven nakshatras at the moment of birth. The result is the kundli, a map of tendencies and timing.</p><h3>Three things to keep in mind</h3><ul><li>A chart describes conditions. Choices remain yours.</li><li>No single placement decides a life. Read the whole chart.</li><li>If a prediction frightens someone, it has been explained badly.</li></ul>", true),
        lesson("f-2", "The nine grahas", 32, "<h2>The nine grahas</h2><p>Surya, Chandra, Mangal, Budh, Guru, Shukra, Shani, Rahu and Ketu. The first seven are visible to the eye. Rahu and Ketu are the two points where the Moon's path crosses the Sun's path, always exactly opposite each other.</p>"),
        lesson("f-3", "The twelve rashis", 35, notes("the twelve rashis and their lords")),
      ] },
      { key: "f-m2", title: "The twelve houses", lessons: [
        lesson("f-4", "Lagna: where the chart begins", 28, notes("the lagna")),
        lesson("f-5", "Kendra, trikona and dusthana houses", 40, notes("house groups")),
      ] },
      { key: "f-m3", title: "Your first reading", lessons: [
        lesson("f-6", "Drawing a North Indian chart", 30, notes("drawing the chart")),
        lesson("f-7", "Reading a chart in seven steps", 45, notes("a step-by-step reading")),
      ] },
    ],
    outcomes: ["Name the nine grahas and what each one signifies", "Explain all twelve houses in plain words", "Draw a North Indian kundli by hand", "Give a simple, structured first reading"],
    requirements: ["No earlier knowledge needed", "A notebook and about three hours a week"],
    faqs: [{ question: "Do I need to know my birth time?", answer: "It helps when you practise on your own chart. Sample charts are included if you do not have it." }, { question: "Can I ask questions?", answer: "Yes. Send them on WhatsApp and they will be answered in batches." }],
    status: "draft", featured: true, seo: noSeo,
  },
  {
    title: "Kundli Reading and Prediction", slug: "kundli-reading-and-prediction", categorySlug: "kundli",
    shortDescription: "Move from describing a chart to timing events with yogas, divisional charts and Vimshottari dasha.",
    description: "<h2>From meaning to timing</h2><p>You know the houses and the grahas. This course shows how they act together, and when. We work on real chart patterns in live classes, so you can see how an experienced reader weighs conflicting signals.</p><h3>What we cover</h3><ul><li>Strength of grahas and house lords</li><li>Common yogas, and when they do not work</li><li>The 120-year Vimshottari dasha cycle</li><li>Navamsha (D9) and Dashamsha (D10)</li></ul>",
    thumbnail: art("course-prediction", "Planets moving along their orbits"), banner: null,
    price: 8999, discountPrice: 7499, currency: "INR", level: "Intermediate", language: "English", mode: "Online", duration: "10 weeks", tags: ["dasha", "yogas", "prediction"], instructor,
    modules: [
      { key: "p-m1", title: "Weighing a chart", lessons: [lesson("p-1", "Strength: own sign, exaltation and debilitation", 38, notes("planetary strength"), true), lesson("p-2", "House lords and their placement", 44, notes("house lords")), lesson("p-3", "Yogas that matter", 50, notes("yogas"))] },
      { key: "p-m2", title: "Timing with dasha", lessons: [lesson("p-4", "How Vimshottari dasha is calculated", 42, notes("Vimshottari dasha")), lesson("p-5", "Reading mahadasha and antardasha together", 55, notes("dasha periods"))] },
    ],
    outcomes: ["Judge the strength of any graha", "Recognise major yogas and their limits", "Read mahadasha and antardasha periods", "Use the navamsha to confirm a reading"],
    requirements: ["You know the houses, rashis and grahas", "You can read a North Indian chart"],
    faqs: [{ question: "Are the live classes recorded?", answer: "Yes. Recordings are added to your course page after each class." }],
    status: "draft", featured: true, seo: noSeo,
  },
  {
    title: "Muhurat: Choosing the Right Time", slug: "muhurat-choosing-the-right-time", categorySlug: "muhurat",
    shortDescription: "Use the panchang to select dates for weddings, housewarmings, journeys and new work.",
    description: "<h2>The five limbs of the day</h2><p>A panchang lists tithi, vara, nakshatra, yoga and karana. This course teaches you to read all five, then combine them with the person's own chart to choose a suitable time.</p><p>You will practise with a printed panchang, so you can check what an app tells you.</p>",
    thumbnail: art("course-muhurat", "A rising sun with rays marking the hours"), banner: null,
    price: 6499, discountPrice: null, currency: "INR", level: "Advanced", language: "Hindi", mode: "Offline", duration: "4 weekends", tags: ["muhurat", "panchang"], instructor,
    modules: [
      { key: "m-m1", title: "Reading the panchang", lessons: [lesson("m-1", "Tithi, vara, nakshatra, yoga and karana", 40, notes("the five limbs of the panchang"), true), lesson("m-2", "Rahu kaal and choghadiya", 30, notes("daily periods"))] },
      { key: "m-m2", title: "Choosing a muhurat", lessons: [lesson("m-3", "Weddings", 48, notes("vivah muhurat")), lesson("m-4", "Griha pravesh and new business", 42, notes("griha pravesh"))] },
    ],
    outcomes: ["Read a printed panchang without an app", "Shortlist dates for common life events", "Match a muhurat to a person's chart"],
    requirements: ["Comfort with nakshatras and dasha", "Attendance in person on all four weekends"],
    faqs: [], status: "draft", featured: true, seo: noSeo,
  },
];

/** The consultations and the mentorship programme, as listed in the WhatsApp Business catalogue. */
const service = (order: number, s: Pick<ServiceInput, "title" | "slug" | "icon" | "shortDescription" | "description" | "price" | "duration" | "benefits" | "faqs">): ServiceInput => ({
  ...s, order, image: null, currency: "INR", featured: true, status: "published", seo: noSeo,
});
const list = (...items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const consultation = (order: number, minutes: number, price: number) =>
  service(order, {
    title: `Consultation ${minutes} mins.`, slug: `consultation-${minutes}-mins`, icon: order === 1 ? "chart" : "star", price, duration: `${minutes} minutes`,
    shortDescription: `A ${minutes} minute astrology consultation with a detailed analysis of your birth chart and practical lifestyle guidance.`,
    benefits: ["Detailed analysis of your birth chart", "Practical lifestyle guidance", "Simple remedies you can perform yourself, if required", "Scheduled at the earliest available time, usually within 48 hours"],
    description:
      p("The consultation includes a detailed analysis of your birth chart along with practical lifestyle guidance. Simple and self-performable remedies will be suggested if required.") +
      "<h2>Areas covered</h2>" +
      list("Career and profession", "Marriage and relationships", "Health and well-being", "Property matters", "Legal disputes", "Financial concerns", "Education", "Business and investments", "Family matters", "Other life-related queries") +
      "<h2>Consultation mode</h2>" + list("Google Meet or Zoom (preferred)", "WhatsApp audio or video call", "Regular audio or video call") +
      "<h2>Scheduling</h2>" + p("Consultations are scheduled at the earliest available time, usually within 48 hours."),
    faqs: [{ question: "What do I need to share?", answer: "Your date, time and place of birth. If the time is uncertain, tell us how you know it and we will work with that." }],
  });
export const services: ServiceInput[] = [
  consultation(1, 40, 3000),
  consultation(2, 75, 5000),
  // No fee: the page shows an enquiry form instead of a booking form.
  service(3, {
    title: "1 to 1 Mentorship Programme", slug: "1-to-1-mentorship", icon: "book", price: null, duration: "",
    shortDescription: "A personalised learning journey for sincere students of Jyotish who want to build a professional career in astrology.",
    benefits: ["Deep knowledge of Jyotish", "Practical chart analysis", "Independent thinking", "A deeper understanding of Vedic astrology"],
    description:
      p("This programme is designed for individuals who are genuinely interested in building a professional career in astrology.", "The mentorship will be structured according to your individual requirements, learning goals and level of understanding."),
    faqs: [],
  }),
];

export const testimonials: Omit<TestimonialInput, "course">[] = [
  ["Sample client", "Sample text: replace with a real testimonial", "Use this space for a client's own words about a consultation. Two or three sentences with one specific detail work best."],
  ["Sample student", "Sample text: replace with a real testimonial", "Use this space for a student's view of a course: what they could not do before, and what they can do now."],
  ["Sample family", "Sample text: replace with a real testimonial", "Use this space for feedback on matching, muhurat or vastu. Ask permission before you publish a name or a photo."],
].map(([name, role, quote], i) => ({ name, role, quote, kind: "text", photo: null, videoUrl: "", video: null, rating: 5, visible: true, order: i + 1 }));

export const faqs: FaqInput[] = [
  ["What do I need for a consultation?", "Your date, time and place of birth, and the questions on your mind. A birth certificate or hospital record is the best source for the time."],
  ["I do not know my exact birth time. Can you still help?", "Often, yes. Some questions can be answered from the Moon chart, and we can discuss narrowing down the time from past events."],
  ["How do consultations take place?", "Online or by phone. Google Meet or Zoom is preferred. A WhatsApp call or a regular audio or video call also works."],
  ["How soon can I get a consultation?", "At the earliest available time, usually within 48 hours."],
  ["Which languages do you speak?", "Hindi and English."],
  ["Will you suggest remedies?", "Only if required. They are simple remedies that you can perform yourself."],
  ["How do I get access to a course after paying?", "Log in and open My Courses. Your course appears there as soon as your enrollment is confirmed."],
].map(([question, answer], i) => ({ question, answer, visible: true, order: i + 1 }));

export const gallery: GalleryItemInput[] = [
  ["Sample: vastu workshop", "Workshops", "gallery-vastu", "Nine-part vastu grid with a compass"], ["Sample: yantra drawing class", "Classes", "gallery-yantra", "A yantra with lotus petals"],
  ["Sample: evening sky session", "Workshops", "blog-nakshatra", "Crescent moon ringed by twenty-seven stars"], ["Sample: lamp lighting", "Ceremonies", "astrologer", "An oil lamp"],
].map(([title, album, file, alt], i) => ({ title, album, image: art(file, alt), visible: true, order: i + 1 }));

type SeedPost = Omit<BlogPostInput, "category" | "publishedAt"> & { categorySlug: string; daysAgo: number };
export const posts: SeedPost[] = [
  {
    title: "The twelve houses of a kundli, in plain words", slug: "twelve-houses-of-a-kundli", categorySlug: "basics", daysAgo: 4, author: "Pruthviraj Gadhvi", tags: ["houses", "beginners"],
    excerpt: "Every question you bring to a chart belongs to a house. Here is what each of the twelve covers.", cover: art("blog-houses", "Twelve petals around a small kundli"), status: "published", seo: noSeo,
    content: "<p>A kundli divides life into twelve areas, called bhavas or houses. The sign rising in the east at your birth becomes the first house, and the others follow in order.</p><h2>The first six</h2><ol><li>Self, body and temperament</li><li>Family, speech and savings</li><li>Courage, siblings and effort</li><li>Home, mother and peace of mind</li><li>Children, learning and creativity</li><li>Illness, debt and daily work</li></ol><h2>The last six</h2><ol start=\"7\"><li>Marriage and partnership</li><li>Longevity, change and what is hidden</li><li>Dharma, teachers and fortune</li><li>Career and public standing</li><li>Income, friends and gains</li><li>Expense, distance and release</li></ol><h2>How to use this</h2><p>Start with the house that matches your question. Look at the sign in it, any graha placed there, and where the lord of that sign sits. Those three facts answer more than a long list of yogas.</p>",
  },
  {
    title: "Why your nakshatra matters more than you think", slug: "why-your-nakshatra-matters", categorySlug: "basics", daysAgo: 12, author: "Pruthviraj Gadhvi", tags: ["nakshatra", "moon", "beginners"],
    excerpt: "The Moon's nakshatra at birth decides where your dasha cycle begins. That makes it the key to timing.", cover: art("blog-nakshatra", "Crescent moon ringed by twenty-seven stars"), status: "published", seo: noSeo,
    content: "<p>The zodiac has twelve rashis, but it is also divided into twenty-seven nakshatras of 13°20′ each. The Moon crosses roughly one a day.</p><h2>Your birth star</h2><p>The nakshatra the Moon occupied when you were born is your janma nakshatra. Each nakshatra is ruled by one of the nine grahas, and that ruler gives your first mahadasha.</p><h2>Why that matters</h2><p>The Vimshottari cycle runs for 120 years in a fixed order. If you know the starting point, you can work out which period you are in at any age.</p>",
  },
  {
    title: "Guna Milan: what the 36 points do and do not tell you", slug: "guna-milan-36-points", categorySlug: "relationships", daysAgo: 20, author: "Pruthviraj Gadhvi", tags: ["matching", "marriage"],
    excerpt: "A high score is encouraging. A low one is not a refusal. Here is how the eight kootas add up.", cover: art("blog-matching", "Two kundli charts side by side"), status: "published", seo: noSeo,
    content: "<p>Guna Milan compares the Moon's position in two charts across eight factors, or kootas. Together they add up to 36 points.</p><h2>The eight kootas</h2><ul><li>Varna: 1 point</li><li>Vashya: 2 points</li><li>Tara: 3 points</li><li>Yoni: 4 points</li><li>Graha Maitri: 5 points</li><li>Gana: 6 points</li><li>Bhakoot: 7 points</li><li>Nadi: 8 points</li></ul><h2>What the score leaves out</h2><p>The score uses only the Moon. It says nothing about the seventh house, its lord or the dasha periods each person is entering. Treat 18 points as the traditional starting line, then read both charts in full.</p>",
  },
];
