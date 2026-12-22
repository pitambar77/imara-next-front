// All text, options and images for the trip planner live here.

export const BRAND = {
  replyNote: "Reply within 24 hours · Tailored to your preferences",
  kiliMinAge: 12,
  kiliMaxAge: 70,
};

// Photos are the ones already on imarakilelenisafaris.com (your Cloudinary).
// Swap any path for another URL or a file in /public.
const img = (path) =>
  `https://res.cloudinary.com/dq0ug85oe/image/upload/c_fill,g_auto,w_520,h_360,q_auto,f_auto/${path.replace("~", "imarakileleni_uploads/")}`;

export const TRIP_TYPES = [
  { id: "safari", label: "Safari", image: img("v1778584608/~uawf3vcakjjmkgjsrxj2.webp") },
  { id: "kilimanjaro", label: "Kilimanjaro", image: img("v1766403702/~melzfgsunorv2yyibmlr.webp") },
  { id: "zanzibar", label: "Zanzibar", image: img("v1766590959/~i8qdalga5dduc2oplsh5.webp") },
  { id: "other", label: "Other Tours", image: img("v1770213984/~gtqjv8ymnuezhufywqux.webp") },
];

export const PARTIES = [
  { id: "solo", label: "Solo", image: img("v1766142716/~huruwdtfj3nodmlp1oeb.webp") },
  { id: "partner", label: "Partner", image: img("v1766157705/~yeotxqql71x5no7epzrs.webp") },
  { id: "family", label: "Family", image: img("v1766137911/~tsaogiypd6n9mbu8tag9.webp") },
  { id: "group", label: "Group", image: img("v1766137278/~w6zr4jk8uyqgen3kjwpz.webp") },
];

// Season guide shown under the month / date picker. Match these to your own rates.
export const SEASONS = {
  peak: { label: "Peak Season", icon: "☀️", range: "July - Oct / 20 Dec - 6 Jan", note: "Best months to visit Tanzania", tone: "bg-[#f9d596] text-[#6b4a12]" },
  high: { label: "High Season", icon: "⛅", range: "7 Jan - Mar / June / Nov / 1-19 Dec", note: "Great months to visit Tanzania", tone: "bg-[#fde9ae] text-[#6b5512]" },
  low: { label: "Low Season", icon: "🌧️", range: "April / May", note: "Good months to visit Tanzania", tone: "bg-[#f3e6d8] text-[#6b4a33]" },
};

// month: 0 = January. Pass `day` when an exact date is known.
export function seasonFor(month, day) {
  if (month >= 6 && month <= 9) return SEASONS.peak;
  if (month === 3 || month === 4) return SEASONS.low;
  if (month === 11) return !day || day >= 20 ? SEASONS.peak : SEASONS.high;
  if (month === 0 && day && day <= 6) return SEASONS.peak;
  return SEASONS.high;
}

export const FLEXIBILITY = ["Exact dates", "± 1 day", "± 2 days", "± 3 days", "± 7 days"];

// `days` is the number sent to the backend.
export const DURATIONS = {
  safari: {
    question: "How many days would you like to spend on safari?",
    options: [
      { label: "2 to 3 days", min: 2, days: 3, note: "A short safari getaway", image: img("v1770213987/~w54rnbaptqsccgburcwl.webp") },
      { label: "4 to 6 days", min: 4, days: 6, note: "Tanzania safari highlights", image: img("v1766556872/~g1p80nepxxro2kmql7uq.webp") },
      { label: "7 to 9 days", min: 7, days: 9, note: "The classic safari experience", recommended: true, image: img("v1766155003/~y5ggxzr1i41fzvyovduk.webp") },
      { label: "10+ days", min: 10, days: 10, note: "The ultimate safari adventure", image: img("v1766157818/~okhhxiyjtztj6rcnzetv.webp") },
    ],
  },
  kilimanjaro: {
    question: "Choose the length of your Kilimanjaro climb",
    options: [
      { label: "5 days", min: 5, days: 5, note: "Fast ascent, for experienced trekkers", image: img("v1779552200/~mn3rowuobfihkuoyez9y.webp") },
      { label: "6 days", min: 6, days: 6, note: "A little more time to adjust", image: img("v1766406823/~c8ue7s9xgqrsoayxunzs.webp") },
      { label: "7 days", min: 7, days: 7, note: "Good acclimatisation", recommended: true, image: img("v1766401457/~bt895jnmwssfyh6840nr.webp") },
      { label: "8 days", min: 8, days: 8, note: "The gentlest pace", image: img("v1766414891/~nznpbxsdpuf9y74grqr7.webp") },
    ],
  },
  zanzibar: {
    question: "How many days would you like to spend on your beach holiday?",
    options: [
      { label: "2 to 5 days", min: 2, days: 5, note: "A taste of island life", image: img("v1766590963/~uzhcv4loecmghisvfuip.webp") },
      { label: "6 to 9 days", min: 6, days: 9, note: "A complete beach getaway", recommended: true, image: img("v1766590959/~yvkja4lv0lkm1nel9swz.webp") },
      { label: "10+ days", min: 10, days: 10, note: "The ultimate island holiday", image: img("v1766590959/~mgwttducqjmuahfz4lvt.webp") },
    ],
  },
  other: {
    question: "How many days would you like for activities and excursions?",
    options: [
      { label: "2 to 5 days", min: 2, days: 5, note: "A short getaway", image: img("v1766590961/~jlfe0zxrdl1ssnxraev7.webp") },
      { label: "6 to 9 days", min: 6, days: 9, note: "A complete experience", recommended: true, image: img("v1766413446/~gcsvqmgmxzzmwlrr8nra.webp") },
      { label: "10+ days", min: 10, days: 10, note: "An adventure to remember", image: img("v1766409552/~awg5wi21cwm24qqukjxg.webp") },
    ],
  },
};

// `id` matches the Tour Type values your current form already sends.
// Add `price: "$150 - $300 per night"` to show your own rates.
export const STANDARDS = [
  { id: "Midrange", stars: 3, label: "Midrange", note: "Comfortable lodges and camps" },
  { id: "Luxury", stars: 4, label: "Luxury", note: "Superior lodges and tented camps" },
  { id: "Ultra Luxury", stars: 5, label: "Ultra Luxury", note: "The finest properties" },
];

export const CLIMB_STYLES = ["Group", "Private", "Not sure"];
export const BUDGETS = ["Under $2,500", "$2,500–$4,000", "$4,000–$6,000", "$6,000+"];
export const CONTACT_METHODS = ["WhatsApp", "Email", "Phone call"];
