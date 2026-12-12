"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Candidate, CourseId, DbState, Evaluation, GapItem, Hiring, InterviewSlot, Offer, Requirement, ShortlistEntry } from "./types";
import { mailsFor, nowISO, uid } from "./hiring";
import { SEED_STATE } from "./seed";
import { DAILY_INTERVIEW_CAP, DEMO_COMPANY } from "./config";
import { todayISO } from "./format";

const KEY = "grammerflow-db-v6";

type Store = {
  ready: boolean;
  db: DbState;
  me?: Candidate;
  slotsUsed: (date: string) => number;
  slotTaken: (date: string, time: string) => boolean;
  createCandidate: (c: Omit<Candidate, "id" | "status" | "gaps" | "verificationRequests" | "createdAt" | "chapter">) => string;
  updateCandidate: (id: string, patch: Partial<Candidate>) => void;
  bookSlot: (id: string, date: string, time: string) => { ok: boolean; reason?: string };
  requestVerification: (id: string) => void;
  publishEvaluation: (id: string, ev: Evaluation, gaps: CourseId[]) => void;
  setGapMode: (id: string, courseId: CourseId, mode: GapItem["mode"]) => void;
  requestRetest: (id: string) => void;
  toggleShortlist: (id: string) => void;
  unlock: (id: string) => void;
  markHired: (id: string) => void;
  isUnlocked: (id: string) => boolean;
  shortlistEntry: (id: string) => ShortlistEntry | undefined;
  signOutCandidate: () => void;
  signInAs: (id: string) => void;
  addRequirement: (r: Omit<Requirement, "id" | "createdAt">) => void;
  // hiring tracker
  hiringFor: (candidateId: string) => Hiring | undefined;
  proposeSlots: (hid: string, slots: Omit<InterviewSlot, "id" | "round" | "status">[]) => void;
  pickSlot: (hid: string, slotId: string) => void;
  askOtherTime: (hid: string, note: string) => void;
  markResult: (hid: string, outcome: NonNullable<Hiring["result"]>["outcome"], note: string) => void;
  sendOffer: (hid: string, offer: Offer) => void;
  answerOffer: (hid: string, accept: boolean, note?: string) => void;
  shareDocs: (hid: string) => void;
  confirmJoined: (hid: string, ref: string) => void;
  sendMessage: (hid: string, from: "company" | "candidate", text: string) => void;
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DbState>(SEED_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DbState;
        if (parsed.version === SEED_STATE.version) setDb(parsed);
      }
    } catch {
      /* corrupt storage: fall back to seed */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(db));
  }, [db, ready]);

  const patchCandidate = useCallback((id: string, fn: (c: Candidate) => Candidate) => {
    setDb((d) => ({ ...d, candidates: d.candidates.map((c) => (c.id === id ? fn(c) : c)) }));
  }, []);

  const slotsUsed = useCallback(
    (date: string) => db.candidates.filter((c) => c.slot?.date === date && c.status === "Pending Review").length,
    [db.candidates],
  );
  const slotTaken = useCallback(
    (date: string, time: string) => db.candidates.some((c) => c.slot?.date === date && c.slot.time === time && c.status === "Pending Review"),
    [db.candidates],
  );

  /** Apply a change to one hiring card, log the event and the auto emails. */
  const act = useCallback(
    (hid: string, by: "company" | "candidate" | "system", text: string, fn: (h: Hiring) => Hiring, mail?: string, extra?: Record<string, string>) =>
      setDb((d) => ({
        ...d,
        hirings: d.hirings.map((h) => {
          if (h.id !== hid) return h;
          const at = nowISO();
          const nh = fn(h);
          const c = d.candidates.find((x) => x.id === h.candidateId);
          const mails = mail && c ? mailsFor(mail, nh, c, extra).map((m) => ({ ...m, id: uid("m"), at })) : [];
          return { ...nh, updatedAt: at, events: text ? [...nh.events, { at, by, text }] : nh.events, emails: [...nh.emails, ...mails] };
        }),
      })),
    [],
  );

  const store = useMemo<Store>(() => {
    const entry = (id: string) => db.shortlist.find((s) => s.candidateId === id);
    const setEntry = (id: string, fn: (e: ShortlistEntry) => ShortlistEntry) =>
      setDb((d) => ({ ...d, shortlist: d.shortlist.map((s) => (s.candidateId === id ? fn(s) : s)) }));
    return {
      ready,
      db,
      me: db.candidates.find((c) => c.id === db.myCandidateId),
      slotsUsed,
      slotTaken,
      createCandidate: (input) => {
        const id = `vm${Math.floor(200 + Math.random() * 800)}`;
        const c: Candidate = { ...input, id, chapter: "finance", status: "Untested", gaps: [], verificationRequests: 0, createdAt: todayISO() };
        setDb((d) => ({ ...d, candidates: [c, ...d.candidates], myCandidateId: id }));
        return id;
      },
      updateCandidate: (id, patch) => patchCandidate(id, (c) => ({ ...c, ...patch })),
      bookSlot: (id, date, time) => {
        if (slotsUsed(date) >= DAILY_INTERVIEW_CAP) return { ok: false, reason: "All interview slots for this day are taken." };
        if (slotTaken(date, time)) return { ok: false, reason: "That time is already booked." };
        patchCandidate(id, (c) => ({ ...c, slot: { date, time }, status: "Pending Review", retestRequested: false }));
        return { ok: true };
      },
      requestVerification: (id) => patchCandidate(id, (c) => ({ ...c, verificationRequests: c.verificationRequests + 1 })),
      publishEvaluation: (id, ev, gaps) =>
        patchCandidate(id, (c) => ({
          ...c,
          status: "Tested",
          evaluation: ev,
          slot: undefined,
          retestRequested: false,
          gaps: gaps.map((g) => c.gaps.find((x) => x.courseId === g && x.mode !== "completed") ?? { courseId: g, mode: "not-started" }),
        })),
      setGapMode: (id, courseId, mode) =>
        patchCandidate(id, (c) => ({ ...c, gaps: c.gaps.map((g) => (g.courseId === courseId ? { ...g, mode } : g)) })),
      requestRetest: (id) => patchCandidate(id, (c) => ({ ...c, retestRequested: true })),
      toggleShortlist: (id) =>
        setDb((d) => {
          const has = d.shortlist.find((s) => s.candidateId === id);
          if (has && has.status !== "Shortlisted") return d; // keep paid/hired entries
          return {
            ...d,
            shortlist: has ? d.shortlist.filter((s) => s.candidateId !== id) : [...d.shortlist, { candidateId: id, status: "Shortlisted", addedAt: todayISO() }],
          };
        }),
      unlock: (id) =>
        setDb((d) => {
          const c = d.candidates.find((x) => x.id === id);
          const shortlist = d.shortlist.map((s) => (s.candidateId === id ? { ...s, status: "Unlocked" as const, unlockedAt: todayISO() } : s));
          if (!c || d.hirings.some((h) => h.candidateId === id)) return { ...d, shortlist };
          const at = nowISO();
          const h: Hiring = {
            id: uid("h"), candidateId: id, company: DEMO_COMPANY.name, role: c.role, stage: "Unlocked", round: 1, slots: [],
            events: [{ at, by: "company", text: "Contact unlocked. Hiring card opened." }], messages: [], emails: [], createdAt: at, updatedAt: at,
          };
          h.emails = mailsFor("unlocked", h, c).map((m) => ({ ...m, id: uid("m"), at }));
          return { ...d, shortlist, hirings: [h, ...d.hirings] };
        }),
      markHired: (id) => setEntry(id, (e) => ({ ...e, status: "Hired" })),
      isUnlocked: (id) => {
        const e = entry(id);
        return !!e && e.status !== "Shortlisted";
      },
      shortlistEntry: entry,
      signOutCandidate: () => setDb((d) => ({ ...d, myCandidateId: undefined })),
      signInAs: (id) => setDb((d) => ({ ...d, myCandidateId: id })),
      addRequirement: (r) =>
        setDb((d) => ({ ...d, requirements: [{ ...r, id: `rq${Date.now()}`, createdAt: todayISO() }, ...(d.requirements ?? [])] })),
      hiringFor: (cid) => db.hirings.find((h) => h.candidateId === cid),
      proposeSlots: (hid, slots) =>
        act(hid, "company", `Proposed ${slots.length} interview slot${slots.length > 1 ? "s" : ""}.`, (h) => ({
          ...h,
          stage: "Interview proposed",
          slots: [...h.slots.filter((x) => !(x.round === h.round && x.status === "proposed")), ...slots.map((x) => ({ ...x, id: uid("s"), round: h.round, status: "proposed" as const }))],
        }), "slots"),
      pickSlot: (hid, slotId) =>
        act(hid, "candidate", "Picked an interview slot. Calendar invites sent to both sides.", (h) => ({
          ...h,
          stage: "Interview confirmed",
          slots: h.slots.map((x) => (x.round !== h.round ? x : { ...x, status: x.id === slotId ? "confirmed" : "skipped" })),
        }), "confirmed"),
      askOtherTime: (hid, note) =>
        act(hid, "candidate", `Asked for another time: "${note}"`, (h) => ({
          ...h,
          stage: "Unlocked",
          slots: h.slots.map((x) => (x.round === h.round && x.status === "proposed" ? { ...x, status: "skipped" } : x)),
        }), "reschedule", { note }),
      markResult: (hid, outcome, note) =>
        act(hid, "company", `Interview result: ${outcome}.`, (h) => ({
          ...h,
          result: { outcome, note },
          stage: outcome === "Not selected" ? "Not selected" : outcome === "Next round" ? "Unlocked" : "Interview done",
          round: outcome === "Next round" ? h.round + 1 : h.round,
        }), "result"),
      sendOffer: (hid, offer) => act(hid, "company", `Offer sent: ${offer.designation}, joining ${offer.joiningDate}.`, (h) => ({ ...h, offer, stage: "Offer sent" }), "offer"),
      answerOffer: (hid, accept, note) =>
        act(hid, "candidate", accept ? "Offer accepted." : `Offer declined${note ? `: "${note}"` : "."}`, (h) => ({ ...h, stage: accept ? "Offer accepted" : "Withdrawn" }), accept ? "offer-accepted" : "offer-declined", { note: note ?? "" }),
      shareDocs: (hid) => act(hid, "candidate", "Shared joining documents from the vault.", (h) => ({ ...h, docsShared: true }), "docs"),
      confirmJoined: (hid, ref) => {
        const h = db.hirings.find((x) => x.id === hid);
        act(hid, "company", `Appointment letter ${ref} issued. Candidate joined. 90-day guarantee started.`, (x) => ({ ...x, appointmentRef: ref, stage: "Joined" }), "joined");
        if (h) setEntry(h.candidateId, (e) => ({ ...e, status: "Hired" }));
      },
      sendMessage: (hid, from, text) =>
        act(hid, from, "", (h) => ({ ...h, messages: [...h.messages, { id: uid("c"), at: nowISO(), from, text }] }), "message", { text, to: from === "company" ? "candidate" : "company" }),
      reset: () => setDb(SEED_STATE),
    };
  }, [db, ready, patchCandidate, slotsUsed, slotTaken, act]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
