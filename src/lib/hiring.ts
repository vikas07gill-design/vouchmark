import type { Candidate, EmailLog, Hiring, HiringStage, InterviewSlot } from "./types";
import { BRAND, DOMAIN } from "./config";
import { inr } from "./format";

/** Hide phone numbers and emails typed before a contact is unlocked. */
export const maskContacts = (t: string) =>
  t.replace(/[\w.+-]+@[\w-]+(?:\.\w+)+/g, "[email hidden until unlock]")
   .replace(/(\+?\(?\d[\d\s().-]{8,}\d)/g, (m) => (m.replace(/\D/g, "").length >= 10 ? "[number hidden until unlock]" : m))
   .replace(SPOKEN_RUN, (m) => (spokenDigits(m) >= 10 ? "[number hidden until unlock]" : m));

// A mobile number written in words ("nine eight seven ...", "nau aath saat ...", "double five"), mixed with digits.
const DIGIT_WORDS = "zero|oh|one|two|three|four|five|six|seven|eight|nine|shunya|ek|do|teen|tin|char|chaar|panch|paanch|chhe|che|cheh|saat|sat|aath|ath|nau|no";
const SPOKEN_RUN = new RegExp(`(?<![a-z])(?:(?:double|triple)\\s+)?(?:\\d+|${DIGIT_WORDS})(?:[\\s,.\\-/]+(?:(?:double|triple)\\s+)?(?:\\d+|${DIGIT_WORDS}))+(?![a-z])`, "gi");
function spokenDigits(run: string): number {
  let n = 0, times = 1;
  for (const w of run.toLowerCase().split(/[\s,.\-/]+/).filter(Boolean)) {
    if (w === "double") { times = 2; continue; }
    if (w === "triple") { times = 3; continue; }
    n += (/^\d+$/.test(w) ? w.length : 1) * times;
    times = 1;
  }
  return n;
}

export const nowISO = () => new Date().toISOString();
export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const fmtSlot = (s: Pick<InterviewSlot, "date" | "time">) =>
  `${new Date(s.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, ${to12(s.time)}`;
export const to12 = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export const STAGE_STYLE: Record<HiringStage, string> = {
  Applied: "bg-teal-100 text-teal-800",
  Unlocked: "bg-slate-100 text-slate-700",
  "Interview proposed": "bg-sky-100 text-sky-800",
  "Interview confirmed": "bg-indigo-100 text-indigo-800",
  "Interview done": "bg-violet-100 text-violet-800",
  "Offer sent": "bg-amber-100 text-amber-800",
  "Offer accepted": "bg-orange-100 text-orange-800",
  Joined: "bg-emerald-100 text-emerald-800",
  "Not selected": "bg-rose-100 text-rose-700",
  Withdrawn: "bg-rose-100 text-rose-700",
};

/** What each side has to do next, in plain words. */
export function nextAction(h: Hiring): { company?: string; candidate?: string } {
  switch (h.stage) {
    case "Applied": return { company: "Review application: accept or decline", candidate: "Waiting for the company to review" };
    case "Unlocked": return { company: "Propose interview slots", candidate: "Waiting for interview slots" };
    case "Interview proposed": return { candidate: "Pick an interview slot", company: "Waiting for candidate to pick a slot" };
    case "Interview confirmed": return { company: "Mark the interview result after it happens", candidate: "Attend the interview" };
    case "Interview done": return h.result?.outcome === "Selected" ? { company: "Send the offer" } : { company: "Decide: next round or close" };
    case "Offer sent": return { candidate: "Accept or decline the offer", company: "Waiting for candidate's answer" };
    case "Offer accepted": return h.docsShared ? { company: "Upload appointment letter & confirm joining" } : { candidate: "Share joining documents", company: "Waiting for joining documents" };
    default: return {};
  }
}

/** Auto emails for each hiring-card event. Shown on the card and emailed by the server (see server/eventMail.ts). */
export function mailsFor(kind: string, h: Hiring, c: Candidate, extra: Record<string, string> = {}): Omit<EmailLog, "id" | "at">[] {
  const name = c.contact.fullName.split(" ")[0];
  const link = `https://${DOMAIN}/candidate/hiring/${h.id}`;
  const sig = `\n\n— Team ${BRAND}`;
  const slots = h.slots.filter((s) => s.status === "proposed" && s.round === h.round);
  const conf = h.slots.find((s) => s.status === "confirmed" && s.round === h.round);
  switch (kind) {
    case "unlocked":
      return [
        { to: "candidate", subject: `${h.company} is interested in your profile`, body: `Hi ${name},\n\n${h.company} has unlocked your ${BRAND} profile for the ${h.role} role. They will share interview slots soon. Track everything here: ${link}${sig}` },
        { to: "company", subject: `Unlocked: ${c.contact.fullName} (${c.id.toUpperCase()})`, body: `Contact details, resume and documents of ${c.contact.fullName} are now open on your hiring board. Next step: propose interview slots.${sig}` },
      ];
    case "slots":
      return [{ to: "candidate", subject: `Pick your interview time: ${h.company}${h.round > 1 ? ` (round ${h.round})` : ""}`, body: `Hi ${name},\n\n${h.company} would like to interview you. Please pick one of these times:\n${slots.map((s) => `• ${fmtSlot(s)} · ${s.mode}`).join("\n")}\n\nChoose here: ${link}${sig}` }];
    case "confirmed":
      return conf ? [
        { to: "candidate", subject: `Interview confirmed: ${fmtSlot(conf)}`, body: `Hi ${name},\n\nYour interview with ${h.company} is confirmed.\nWhen: ${fmtSlot(conf)}\nHow: ${conf.mode} · ${conf.place}${sig}` },
        { to: "company", subject: `${c.contact.fullName} confirmed ${fmtSlot(conf)}`, body: `${c.contact.fullName} accepted the ${conf.mode.toLowerCase()} interview on ${fmtSlot(conf)}. Resume: ${DOMAIN}/resume/${c.id}${sig}` },
      ] : [];
    case "applied":
      return [
        { to: "company", subject: `New application: ${c.role}, ${c.experienceYears} yrs, ${c.city}`, body: `A ${c.status === "Tested" ? "tested" : "new"} accountant applied to your ${h.role} job. Accepting the application opens their contact details and hiring card.${sig}` },
        { to: "candidate", subject: `Application sent to ${h.company}`, body: `Hi ${name},\n\nYour ${BRAND} resume was sent to ${h.company} for the ${h.role} role. We'll email you as soon as they respond.${sig}` },
      ];
    case "reschedule":
      return [{ to: "company", subject: `${c.contact.fullName} asked for another time`, body: `Message from the candidate: "${extra.note}". Please propose new slots on the hiring card.${sig}` }];
    case "result":
      if (h.result?.outcome === "Selected") return [{ to: "candidate", subject: `Good news from ${h.company}`, body: `Hi ${name},\n\nYou have been selected after the interview. Your offer will follow shortly.${sig}` }];
      if (h.result?.outcome === "Next round") return [{ to: "candidate", subject: `You're through to the next round`, body: `Hi ${name},\n\n${h.company} would like to meet you again. New interview slots will be shared soon.${sig}` }];
      if (h.result?.outcome === "Not selected") return [{ to: "candidate", subject: `Update on your application at ${h.company}`, body: `Hi ${name},\n\nThank you for your time. ${h.company} has decided not to move ahead this time. Your profile stays visible to other companies on ${BRAND}.${sig}` }];
      return [{ to: "candidate", subject: `Your application is on hold`, body: `Hi ${name},\n\n${h.company} has put your application on hold for now. We will update you as soon as they decide.${sig}` }];
    case "offer":
      return h.offer ? [{ to: "candidate", subject: `Offer letter: ${h.offer.designation} at ${h.company}`, body: `Hi ${name},\n\nCongratulations! ${h.company} has sent you an offer.\nDesignation: ${h.offer.designation}\nSalary: ${inr(h.offer.monthlySalary)} / month\nJoining date: ${h.offer.joiningDate}\n\nAccept or decline here: ${link}${sig}` }] : [];
    case "offer-accepted":
      return [
        { to: "company", subject: `${c.contact.fullName} accepted your offer`, body: `${c.contact.fullName} accepted the offer. Joining date: ${h.offer?.joiningDate}. Joining documents will be shared from their ${BRAND} vault.${sig}` },
        { to: "candidate", subject: `Joining checklist for ${h.company}`, body: `Hi ${name},\n\nPlease share your joining documents (ID photo, education certificates, last relieving letter) from your ${BRAND} vault in one tap: ${link}${sig}` },
      ];
    case "offer-declined":
      return [{ to: "company", subject: `${c.contact.fullName} declined the offer`, body: `Reason given: "${extra.note || "not shared"}".${sig}` }];
    case "docs":
      return [{ to: "company", subject: `Joining documents received: ${c.contact.fullName}`, body: `${c.contact.fullName} shared their verified joining documents. Open the hiring card to view them, then upload the appointment letter.${sig}` }];
    case "joined":
      return [
        { to: "candidate", subject: `Welcome to ${h.company}! 🎉`, body: `Hi ${name},\n\nYour appointment (ref ${h.appointmentRef}) is confirmed. This job is now added to your ${BRAND} resume as a verified employment.${sig}` },
        { to: "company", subject: `Placement confirmed · invoice and guarantee`, body: `${c.contact.fullName} has joined. The placement invoice is on your billing page and the 90-day free replacement guarantee has started.${sig}` },
      ];
    case "message":
      return [{ to: extra.to as "candidate" | "company", subject: `New message about ${h.role} at ${h.company}`, body: `"${extra.text}"\n\nReply on the hiring card: ${link}${sig}` }];
    default:
      return [];
  }
}
