"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import ReCAPTCHA from "react-google-recaptcha";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import DateField from "./DateField";
import { ImageCard, Pill, InfoCard, Counter, Photo, SeasonBadge } from "./ui";
import {
  BRAND, TRIP_TYPES, PARTIES, FLEXIBILITY, DURATIONS, STANDARDS,
  CLIMB_STYLES, BUDGETS, CONTACT_METHODS, seasonFor,
} from "./config";

const API_URL = process.env.NEXT_PUBLIC_ENQUIRY_URL || "https://imarabackend.imarakilelenisafaris.com/api/enquiry";
// reCAPTCHA *site* key (public) already used on the live site.
const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "6Ley2CIuAAAAAL_h1tuWkfd5WYxylU82BcDmnHWP";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const INITIAL = {
  trips: [], party: "",
  adults: 1, teens: 0, children: 0, childAges: [],
  dateMode: "", start: "", end: "", flex: "", month: null,
  durations: {}, standard: "", climb: "", budget: "", ideas: "",
  firstName: "", lastName: "", email: "", phone: "", dialCode: "", country: "",
  contact: "WhatsApp",
};

const isoDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const prettyDay = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const NAME = /^\p{L}[\p{L}\p{M}' .-]*$/u;
const MAX_TRIP_DAYS = 60;

const hasKili = (f) => f.trips.includes("kilimanjaro");
const hasOtherThanKili = (f) => !f.trips.length || f.trips.some((t) => t !== "kilimanjaro");

function stepsFor(f) {
  return [
    "type", "party", "dates", "duration",
    hasKili(f) && "climb",
    hasOtherThanKili(f) && "standard",
    hasOtherThanKili(f) && "budget",
    "ideas", "contact",
  ].filter(Boolean);
}

// Trip types in the order they are shown, not the order they were clicked.
const chosenTrips = (f) => TRIP_TYPES.filter((t) => f.trips.includes(t.id));
const chosenDuration = (f, id) => DURATIONS[id].options.find((o) => o.label === f.durations[id]);

function contactErrors(f) {
  const e = {};
  const first = f.firstName.trim();
  const last = f.lastName.trim();
  if (!first) e.firstName = "Enter your first name.";
  else if (first.length < 2 || !NAME.test(first)) e.firstName = "Use at least 2 letters, with no numbers or symbols.";
  if (!last) e.lastName = "Enter your last name.";
  else if (!NAME.test(last)) e.lastName = "Use letters only.";
  if (!f.email.trim()) e.email = "Enter your email address.";
  else if (!EMAIL.test(f.email.trim()) || f.email.includes("..")) e.email = "Enter a valid email, like name@example.com.";
  const local = f.phone.length - f.dialCode.length;
  if (local <= 0) e.phone = "Enter your phone number.";
  else if (local < 6 || f.phone.length > 15) e.phone = "Check the number: it looks too short or too long.";
  return e;
}

// Returns a message when the step is not complete, otherwise "".
function validate(step, f) {
  switch (step) {
    case "type":
      return f.trips.length ? "" : "Choose at least one destination.";

    case "party": {
      if (!f.party) return "Choose who you are traveling with.";
      const total = f.adults + f.teens + f.children;
      if (f.party === "family" && total < 2) return "A family trip needs at least 2 travelers. Add a person or choose Solo.";
      if (f.party === "group" && total < 3) return "A group needs at least 3 travelers. Add people or choose Partner.";
      const ages = Array.from({ length: f.children }, (_, i) => f.childAges[i]);
      if (f.party === "family" && ages.some((a) => !a)) return "Select the age of every child.";
      const tooYoung = f.party === "family" ? ages.some((a) => Number(a) < BRAND.kiliMinAge) : f.party === "group" && f.children > 0;
      if (hasKili(f) && tooYoung)
        return `Kilimanjaro climbers must be at least ${BRAND.kiliMinAge}. Remove Kilimanjaro or contact us to discuss.`;
      return "";
    }

    case "dates": {
      if (!f.dateMode) return "Choose when you would like to travel.";
      if (f.dateMode === "flexible") return "";
      if (f.dateMode !== "specific") return f.month === null ? "Select a month." : "";
      if (!f.start || !f.end) return "Enter both a start date and an end date.";
      if (f.start < isoDay(1)) return "The start date must be tomorrow or later.";
      if (f.start > isoDay(365 * 3)) return "Choose a start date within the next 3 years.";
      if (f.end <= f.start) return "The end date must be after the start date.";
      if (rangeDays(f) > MAX_TRIP_DAYS) return `Trips can be up to ${MAX_TRIP_DAYS} days.`;
      return f.flex ? "" : "Tell us how flexible your dates are.";
    }

    case "duration": {
      const missing = chosenTrips(f).find((t) => !chosenDuration(f, t.id));
      if (missing) return `Choose a duration for ${missing.label}.`;
      if (f.dateMode !== "specific") return "";
      const needed = chosenTrips(f).reduce((sum, t) => sum + chosenDuration(f, t.id).min, 0);
      const slack = 2 * (Number(f.flex.replace(/\D/g, "")) || 0);
      return needed > rangeDays(f) + slack
        ? `Your choices need at least ${needed} days, but your dates cover ${rangeDays(f)}. Change the durations or your dates.`
        : "";
    }

    case "climb":
      return f.climb ? "" : "Choose a group or private climb.";
    case "standard":
      return f.standard ? "" : "Choose an accommodation standard.";
    case "budget":
      return f.budget ? "" : "Choose a budget, or “Not sure yet”.";
    case "contact":
      return Object.keys(contactErrors(f)).length ? "Please correct the highlighted fields." : "";
    default:
      return "";
  }
}

const rangeDays = (f) => Math.round((Date.parse(f.end) - Date.parse(f.start)) / 86400000) + 1;

const TITLES = {
  type: "Where would you like to go?",
  party: "Who will you be traveling with?",
  dates: "When would you like to travel?",
  duration: "Tour Duration",
  standard: "Just a few more details",
  climb: "Just a few more details",
  budget: "What’s your budget per person?",
  ideas: "Tell us about your ideal trip",
  contact: "Just a few more details",
};

function datesText(f) {
  if (f.dateMode === "specific") return `${prettyDay(f.start)} to ${prettyDay(f.end)} (${f.flex})`;
  if (f.dateMode === "flexible") return "Flexible";
  return `${MONTHS[f.month]} ${f.dateMode}`;
}

function travellersText(f) {
  const parts = [`${f.adults} adult${f.adults > 1 ? "s" : ""}`];
  if (f.teens) parts.push(`${f.teens} teenager${f.teens > 1 ? "s" : ""}`);
  if (f.children) {
    const ages = f.childAges.slice(0, f.children).filter(Boolean);
    parts.push(`${f.children} child${f.children > 1 ? "ren" : ""}${ages.length ? ` (${ages.join(", ")} y.o.)` : ""}`);
  }
  return parts.join(", ");
}

export default function PlanTripForm({ formType = "enquiry" }) {
  const router = useRouter();
  const [f, setF] = useState(INITIAL);
  const [index, setIndex] = useState(0);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const topRef = useRef(null);
  const captchaRef = useRef(null);
  const moved = useRef(false);

  const set = (patch) => {
    setError("");
    setF((prev) => ({ ...prev, ...patch }));
  };
  const steps = stepsFor(f);
  const step = steps[index];

  useEffect(() => {
    if (!moved.current) return;
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [index]);

  const go = (i) => {
    moved.current = true;
    setError("");
    setToken(""); // the reCAPTCHA widget remounts, so the old token is dropped
    setIndex(i);
  };

  const toggleTrip = (id) =>
    set({ trips: f.trips.includes(id) ? f.trips.filter((t) => t !== id) : [...f.trips, id] });

  const chooseParty = (party) => {
    if (party === f.party) return;
    set({ party, adults: party === "partner" ? 2 : 1, teens: 0, children: 0, childAges: [] });
  };

  const chooseDateMode = (mode) => {
    if (mode === f.dateMode) return;
    set({ dateMode: mode, month: null, flex: "", start: f.start || isoDay(1), end: f.end || isoDay(7) });
  };

  const errors = contactErrors(f);
  const fieldError = (key) =>
    touched && errors[key] ? <p className="mt-1 text-sm text-red-600">{errors[key]}</p> : null;

  const next = () => {
    const message = validate(step, f);
    if (message) setError(message);
    else go(index + 1);
  };

  async function submit(e) {
    e.preventDefault();
    if (step !== "contact") return;
    setTouched(true);
    setError("");
    // Re-check every step, in case an earlier answer was edited.
    const failed = steps.find((s) => validate(s, f));
    if (failed) {
      if (failed !== "contact") go(steps.indexOf(failed));
      return setError(validate(failed, f));
    }
    if (!token) return setError("Please tick the “I’m not a robot” box.");

    const trip = chosenTrips(f).map((t) => t.label).join(", ");
    const durationText = chosenTrips(f).map((t) => `${t.label}: ${f.durations[t.id]}`).join(", ");
    const days = chosenTrips(f).reduce((sum, t) => sum + chosenDuration(f, t.id).days, 0);
    const tourType = hasOtherThanKili(f) ? f.standard : `${f.climb} climb`;

    // Everything is repeated in `message`, so nothing is lost in the enquiry email.
    const message = [
      `Destinations: ${trip}`,
      `Travelling: ${f.party}, ${travellersText(f)}`,
      `Dates: ${datesText(f)}`,
      `Duration: ${durationText}`,
      hasKili(f) && `Climb: ${f.climb}`,
      hasOtherThanKili(f) && `Accommodation: ${f.standard}`,
      hasOtherThanKili(f) && `Budget per person: ${f.budget}`,
      `Preferred contact: ${f.contact}`,
      f.ideas.trim() && `Notes: ${f.ideas.trim()}`,
    ].filter(Boolean).join("\n");

    let travelDate = "";
    let departureDate = "";
    if (f.dateMode === "specific") [travelDate, departureDate] = [f.start, f.end];
    else if (f.dateMode !== "flexible") travelDate = `${f.dateMode}-${String(f.month + 1).padStart(2, "0")}-01`;

    setSending(true);
    try {
      await axios.post(API_URL, {
        formType,
        name: `${f.firstName.trim()} ${f.lastName.trim()}`,
        email: f.email.trim(),
        phone: `+${f.phone}`,
        countryCode: `+${f.dialCode}`,
        country: f.country,
        adults: f.adults,
        children: f.teens + f.children,
        destination: trip,
        tourType,
        travelDate,
        departureDate,
        days,
        message,
        captchaToken: token,
      });
      router.push("/thank-you");
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed. Please try again.");
      captchaRef.current?.reset();
      setToken("");
      setSending(false);
    }
  }

  const heading = "text-center text-base font-semibold text-[#3C2313]";
  const row = "flex flex-wrap justify-center gap-3";
  const field = (bad) =>
    `w-full rounded-xl border bg-white px-4 py-3.5 text-[#3C2313] outline-none focus:border-[#D87028] ${touched && bad ? "border-red-500" : "border-[#e8ded5]"}`;

  const thisYear = new Date().getFullYear();
  const thisMonth = new Date().getMonth();

  const summary = [
    ["Destinations", chosenTrips(f).map((t) => t.label).join(", "), "type"],
    ["Tour dates", step === "contact" && f.dateMode ? datesText(f) : "", "dates"],
    [`Travellers (${f.adults + f.teens + f.children})`, travellersText(f), "party"],
    ["Duration", chosenTrips(f).map((t) => `${t.label}: ${f.durations[t.id] || "-"}`).join(", "), "duration"],
    hasKili(f) && ["Climb style", f.climb, "climb"],
    hasOtherThanKili(f) && ["Comfort & budget", `${f.standard}, ${f.budget}`, "standard"],
  ].filter(Boolean);

  const season =
    f.dateMode === "specific" && f.start
      ? { title: prettyDay(f.start), ...seasonFor(Number(f.start.slice(5, 7)) - 1, Number(f.start.slice(8))) }
      : /^\d{4}$/.test(f.dateMode) && f.month !== null
        ? { title: MONTHS[f.month], ...seasonFor(f.month) }
        : null;

  return (
    <form onSubmit={submit} noValidate ref={topRef} className="mx-auto w-full max-w-[860px] scroll-mt-28 px-4 py-10 text-[#3C2313]">
      <div className="flex items-center justify-between text-sm">
        <p>
          <strong>Step {index + 1}</strong> <span className="text-[#9a7f6b]">out of {steps.length}</span>
        </p>
        <p className="text-[#D87028]">◷ Takes about 2 minutes</p>
      </div>
      <div className="mt-3 h-1 rounded bg-[#e5ddd6]" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index + 1}>
        <div className="h-full rounded bg-[#D87028] transition-all duration-500" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
      </div>

      <h2 className="mt-8 text-[#1a1a1a] text-center text-2xl font-semibold sm:text-3xl">{TITLES[step]}</h2>

      <div className="mt-8 space-y-8">
        {step === "type" && (
          <>
            <p className="text-center text-sm text-[#7a6353]">Select one or more.</p>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
              {TRIP_TYPES.map((t) => (
                <ImageCard key={t.id} image={t.image} label={t.label} active={f.trips.includes(t.id)} onClick={() => toggleTrip(t.id)} />
              ))}
            </div>
          </>
        )}

        {step === "party" && (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5 ">
              {PARTIES.map((p) => (
                <ImageCard key={p.id} image={p.image} label={p.label} active={f.party === p.id} onClick={() => chooseParty(p.id)} />
              ))}
            </div>

            {(f.party === "family" || f.party === "group") && (
              <div className="space-y-5">
                <p className={heading}>How many people will be traveling?</p>
                <div className="flex flex-wrap justify-center gap-6">
                  <Counter label="Adults" value={f.adults} min={1} onChange={(adults) => set({ adults })} />
                  {f.party === "group" && (
                    <Counter label="Teenagers" hint="(12–15 yrs)" value={f.teens} min={0} onChange={(teens) => set({ teens })} />
                  )}
                  <Counter label="Children" hint={f.party === "group" ? "(under 12)" : "(under 18)"} value={f.children} min={0} max={10} onChange={(children) => set({ children })} />
                </div>
              </div>
            )}

            {f.party === "family" && f.children > 0 && (
              <div className="space-y-4">
                <p className={heading}>How old will they be when you travel?</p>
                <div className="flex flex-wrap justify-center gap-3">
                  {Array.from({ length: f.children }, (_, i) => (
                    <label key={i} className="flex items-center gap-2 rounded-xl border border-[#e8ded5] bg-white p-2">
                      <span className="rounded-lg bg-[#f6d9c2] px-3 py-2 text-sm">#{i + 1} Child</span>
                      <select className="bg-transparent px-3 py-2 outline-none" value={f.childAges[i] || ""}
                        onChange={(e) => {
                          const childAges = [...f.childAges];
                          childAges[i] = e.target.value;
                          set({ childAges });
                        }}>
                        <option value="">Age</option>
                        {Array.from({ length: 17 }, (_, a) => <option key={a + 1} value={a + 1}>{a + 1}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <p className="text-center text-sm text-[#7a6353]">Hotels and national parks price children by exact age.</p>
              </div>
            )}

            {hasKili(f) && f.party && (
              <div className="text-center">
                <p className={heading}>Kilimanjaro age requirements</p>
                <p className="mt-2 text-sm text-[#7a6353]">
                  Climbers should be between {BRAND.kiliMinAge} and {BRAND.kiliMaxAge} years old. Contact us to discuss an exception.
                </p>
              </div>
            )}
          </>
        )}

        {step === "dates" && (
          <>
            <div className={row}>
              <Pill active={f.dateMode === "specific"} onClick={() => chooseDateMode("specific")}>SPECIFIC DATES</Pill>
              {[thisYear, thisYear + 1, thisYear + 2].map((y) => (
                <Pill key={y} active={f.dateMode === String(y)} onClick={() => chooseDateMode(String(y))}>{y}</Pill>
              ))}
              <Pill active={f.dateMode === "flexible"} onClick={() => chooseDateMode("flexible")}>I’M FLEXIBLE</Pill>
            </div>

            {f.dateMode === "specific" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-center gap-3">
                  <DateField label="Trip Start" value={f.start} min={isoDay(1)} max={isoDay(365 * 3)}
                    rangeStart={f.start} rangeEnd={f.end}
                    onChange={(start) => set({ start, end: f.end < start ? start : f.end })} />
                  <DateField label="Trip End" align="right" value={f.end} min={f.start || isoDay(1)}
                    rangeStart={f.start} rangeEnd={f.end} onChange={(end) => set({ end })} />
                </div>
                <div className={row}>
                  {FLEXIBILITY.map((x) => <Pill key={x} active={f.flex === x} onClick={() => set({ flex: x })}>{x}</Pill>)}
                </div>
                <p className="text-center text-sm text-[#7a6353]">
                  Plans not final yet? You can add comments in the next steps and discuss details with your consultant.
                </p>
              </div>
            )}

            {f.dateMode && !["specific", "flexible"].includes(f.dateMode) && (
              <div className="space-y-4">
                <p className={heading}>Select a month</p>
                <div className={row}>
                  {MONTHS.map((m, i) => (
                    <Pill key={m} active={f.month === i} disabled={Number(f.dateMode) === thisYear && i < thisMonth} onClick={() => set({ month: i })}>{m}</Pill>
                  ))}
                </div>
              </div>
            )}
            {season && <SeasonBadge title={season.title} season={season} />}
          </>
        )}

        {step === "duration" &&
          chosenTrips(f).map((t) => (
            <fieldset key={t.id} className="space-y-6">
              <p className={heading}>{DURATIONS[t.id].question}</p>
              <div className="flex flex-wrap justify-center gap-4">
                {DURATIONS[t.id].options.map((o) => (
                  <div key={o.label} className="flex w-[calc(50%-0.5rem)] md:w-48">
                    <InfoCard active={f.durations[t.id] === o.label} badge={o.recommended && "Recommended"}
                      onClick={() => set({ durations: { ...f.durations, [t.id]: o.label } })}>
                      <Photo src={o.image} className="h-28 overflow-hidden rounded-t-[14px]" />
                      <span className="mt-3 font-medium uppercase">{o.label}</span>
                      <span className="mx-4 mt-3 border-t border-[#e8ded5] pt-3 text-sm">{o.note}</span>
                    </InfoCard>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}

        {step === "standard" && (
          <>
            <p className={heading}>What is your preferred accommodation standard?</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {STANDARDS.map((s) => (
                <InfoCard key={s.id} active={f.standard === s.id} onClick={() => set({ standard: s.id })}>
                  <span className="h-4" />
                  <span className="text-[#f2a93b]">{"★".repeat(s.stars)}</span>
                  <span className="mt-2 font-medium uppercase">{s.label}</span>
                  <span className="mt-1 px-3 text-sm">{s.price || s.note}</span>
                </InfoCard>
              ))}
            </div>
          </>
        )}

        {step === "climb" && (
          <>
            <p className={heading}>Would you prefer a group or private climb?</p>
            <div className={row}>
              {CLIMB_STYLES.map((c) => <Pill key={c} active={f.climb === c} onClick={() => set({ climb: c })}>{c.toUpperCase()}</Pill>)}
            </div>
          </>
        )}

        {step === "budget" && (
          <div className="space-y-5 text-center">
            <p className="text-sm text-[#7a6353]">A rough estimate is fine. Please exclude international flights.</p>
            <div className={row}>
              {BUDGETS.map((b) => <Pill key={b} active={f.budget === b} onClick={() => set({ budget: b })}>{b}</Pill>)}
            </div>
            <button type="button" aria-pressed={f.budget === "Not sure yet"} onClick={() => {
              set({ budget: "Not sure yet" });
              go(index + 1);
            }}
              className={`text-sm text-[#D87028] ${f.budget === "Not sure yet" ? "font-bold underline" : "hover:underline"}`}>
              Not sure yet
            </button>
          </div>
        )}

        {step === "ideas" && (
          <div className="space-y-5">
            <p className="text-center text-sm text-[#7a6353]">
              Share any ideas, interests or special requests: places you’d like to visit, trekking experience, or a special occasion.
            </p>
            <textarea rows={6} maxLength={1500} value={f.ideas} onChange={(e) => set({ ideas: e.target.value })}
              aria-label="Your ideal trip" placeholder="Here’s what I have in mind..." className={field(false)} />
          </div>
        )}

        {step === "contact" && (
          <div className="mx-auto max-w-[720px] space-y-8">
            <div className="rounded-2xl border border-[#efe9e2] bg-[#faf7f3] p-6">
              <p className="mb-4 text-sm font-semibold uppercase">Your trip summary</p>
              <ul className="space-y-2 text-sm">
                {summary.map(([label, value, target]) => (
                  <li key={label} className="flex items-start gap-3">
                    <button type="button" onClick={() => go(steps.indexOf(target))} aria-label={`Edit ${label}`}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded bg-[#eee4db] hover:bg-[#f6d9c2]">✎</button>
                    <span className="w-32 shrink-0 text-[#7a6353]">{label}:</span>
                    <span>{value}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className={heading}>Your contact details</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["firstName", "First name", "given-name", "text"],
                ["lastName", "Last name", "family-name", "text"],
                ["email", "Email", "email", "email"],
              ].map(([key, label, auto, type]) => (
                <div key={key}>
                  <input className={field(errors[key])} placeholder={label} aria-label={label} aria-invalid={!!(touched && errors[key])}
                    type={type} autoComplete={auto} maxLength={key === "email" ? 100 : 50} value={f[key]}
                    onChange={(e) => set({ [key]: e.target.value })} />
                  {fieldError(key)}
                </div>
              ))}
              <div>
              <PhoneInput country="us" enableSearch value={f.phone}
                onChange={(phone, c) => set({ phone, dialCode: c.dialCode || "", country: c.name || "" })}
                inputProps={{ "aria-label": "Phone number", autoComplete: "tel" }}
                inputStyle={{ width: "100%", height: 54, borderRadius: 12, borderColor: touched && errors.phone ? "#ef4444" : "#e8ded5" }}
                buttonStyle={{ borderRadius: "12px 0 0 12px", borderColor: "#e8ded5", background: "#fff" }} />
                {fieldError("phone")}
              </div>
            </div>

            <div className="space-y-4">
              <p className={heading}>How would you prefer us to contact you?</p>
              <div className={row}>
                {CONTACT_METHODS.map((c) => <Pill key={c} active={f.contact === c} onClick={() => set({ contact: c })}>{c}</Pill>)}
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 border-t border-dashed border-[#e5ddd6] pt-8">
              <ReCAPTCHA ref={captchaRef} sitekey={SITE_KEY} onChange={(t) => { setError(""); setToken(t || ""); }} />
              <button type="submit" disabled={sending}
                className="rounded-xl bg-[#D87028] px-6 py-4 font-semibold capitalize cursor-pointer text-white transition hover:bg-[#bf5f1c] disabled:opacity-60">
                {sending ? "Sending..." : "Get my free trip plan →"}
              </button>
              <p className="text-center text-sm text-[#D87028]">{BRAND.replyNote}</p>
            </div>
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-8 text-center text-sm font-medium text-red-600">{error}</p>}

      <div className="mt-10 flex items-center justify-end gap-5">
        {index > 0 && (
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous step"
            className="grid h-11 w-11 place-items-center rounded-full border border-[#d9c9bb] text-[#9a7f6b] hover:border-[#D87028] hover:text-[#D87028] cursor-pointer">‹</button>
        )}
        {step !== "contact" && (
          // key stops React reusing this node as the submit button
          <button key="next" type="button" onClick={next}
            className="rounded-full bg-[#D87028] px-9 py-3 font-medium text-white transition hover:bg-[#bf5f1c] cursor-pointer">
            Next
          </button>
        )}
      </div>
    </form>
  );
}
