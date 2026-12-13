"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Seminar } from "./types";
import type { Candidate, Company, CourseId, DbState, Evaluation, GapItem, Hiring, InterviewSlot, Offer, Payment, Requirement, Role, ShortlistEntry } from "./types";
import { mailsFor, maskContacts, nowISO, uid } from "./hiring";
import { SEED_STATE } from "./seed";
import { DAILY_INTERVIEW_CAP, PLACEMENT_FEE_PCT, UNLOCK_FEE, BRAND, courseById } from "./config";
import { digits10, newShareCode, todayISO } from "./format";

const KEY = "grammerflow-db-v9";

type Store = {
  ready: boolean;
  db: DbState;
  role?: Role;
  me?: Candidate;
  company?: Company;
  /** active = can unlock and post; pending = awaiting owner approval; expired = plan ended */
  companyAccess?: "active" | "pending" | "expired";
  myShortlist: ShortlistEntry[];
  login: (role: Role, id?: string) => void;
  logout: () => void;
  applyToJob: (reqId: string) => string | undefined;
  acceptApplication: (hid: string) => void;
  declineApplication: (hid: string) => void;
  markPaid: (pid: string) => void;
  remind: (pid: string) => void;
  approveCompany: (cid: string) => void;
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
  confirmJoined: (hid: string, ref: string, by?: "company" | "candidate") => void;
  sendMessage: (hid: string, from: "company" | "candidate", text: string) => void;
  // training
  enroll: (courseId: CourseId) => void;
  lessonDone: (courseId: CourseId) => void;
  toggleSeminar: (seminarId: string) => void;
  addSeminar: (s: Omit<Seminar, "id" | "registered">) => void;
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

  // An owner session in this browser is only kept if the server-side owner cookie is valid.
  const ownerRole = db.session?.role === "owner";
  useEffect(() => {
    if (!ready || !ownerRole) return;
    fetch("/api/owner-status", { cache: "no-store" })
      .then((r) => r.json())
      .then((s: { authed: boolean }) => { if (!s.authed) setDb((d) => ({ ...d, session: undefined })); })
      .catch(() => {});
  }, [ready, ownerRole]);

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
    const role = db.session?.role;
    const co = role === "company" ? db.companies.find((c) => c.id === db.session?.id) : undefined;
    const coId = co?.id ?? "";
    const access: "active" | "pending" | "expired" | undefined = !co ? undefined : !co.approved ? "pending" : co.subscription && co.subscription.end < todayISO() ? "expired" : "active";
    const canAct = role === "owner" || access === "active";
    const mine = role === "owner" ? db.shortlist : db.shortlist.filter((s) => s.companyId === coId);
    const entry = (id: string) => mine.find((s) => s.candidateId === id);
    const setEntry = (id: string, fn: (e: ShortlistEntry) => ShortlistEntry, companyId = coId) =>
      setDb((d) => ({ ...d, shortlist: d.shortlist.map((s) => (s.candidateId === id && s.companyId === companyId ? fn(s) : s)) }));
    const pay = (companyId: string, kind: Payment["kind"], amount: number, note: string, paid: boolean, dueDays = 0): Payment => {
      const t = todayISO();
      return { id: uid("p"), companyId, kind, amount, note, raisedAt: t, dueDate: new Date(Date.now() + dueDays * 86400000).toISOString().slice(0, 10), paidAt: paid ? t : undefined, reminders: 0 };
    };
    /** Opens contact access + a hiring card (or upgrades an application). */
    const openCard = (d: DbState, candidateId: string, companyId: string, existing?: Hiring): DbState => {
      const c = d.candidates.find((x) => x.id === candidateId);
      const company = d.companies.find((x) => x.id === companyId);
      if (!c || !company) return d;
      const at = nowISO();
      const has = d.shortlist.find((s) => s.candidateId === candidateId && s.companyId === companyId);
      const shortlist = has
        ? d.shortlist.map((s) => (s === has ? { ...s, status: "Unlocked" as const, unlockedAt: todayISO() } : s))
        : [...d.shortlist, { companyId, candidateId, status: "Unlocked" as const, addedAt: todayISO(), unlockedAt: todayISO() }];
      const payments = [pay(companyId, "Unlock", UNLOCK_FEE, `Unlock: ${c.contact.fullName} (${c.id.toUpperCase()})`, true), ...d.payments];
      let hirings = d.hirings;
      const h0 = existing ?? d.hirings.find((h) => h.candidateId === candidateId && h.companyId === companyId);
      if (h0) {
        const nh: Hiring = { ...h0, stage: "Unlocked", updatedAt: at, events: [...h0.events, { at, by: "company", text: "Application accepted. Contact unlocked." }] };
        nh.emails = [...h0.emails, ...mailsFor("unlocked", nh, c).map((m) => ({ ...m, id: uid("m"), at }))];
        hirings = d.hirings.map((h) => (h.id === h0.id ? nh : h));
      } else {
        const h: Hiring = {
          id: uid("h"), candidateId, companyId, company: company.name, role: c.role, stage: "Unlocked", round: 1, slots: [],
          events: [{ at, by: "company", text: "Contact unlocked. Hiring card opened." }], messages: [], emails: [], createdAt: at, updatedAt: at,
        };
        h.emails = mailsFor("unlocked", h, c).map((m) => ({ ...m, id: uid("m"), at }));
        hirings = [h, ...d.hirings];
      }
      return { ...d, shortlist, payments, hirings };
    };
    return {
      ready,
      db,
      role: db.session?.role,
      me: db.session?.role === "candidate" ? db.candidates.find((c) => c.id === db.myCandidateId) : undefined,
      company: co,
      companyAccess: access,
      myShortlist: mine,
      login: (role, id) =>
        setDb((d) => ({
          ...d,
          session: { role, id },
          myCandidateId: role === "candidate" ? id : d.myCandidateId,
          companies: role === "company" ? d.companies.map((c) => (c.id === id ? { ...c, lastLogin: todayISO() } : c)) : d.companies,
        })),
      logout: () => setDb((d) => ({ ...d, session: undefined })),
      slotsUsed,
      slotTaken,
      createCandidate: (input) => {
        const id = `vm${Math.floor(200 + Math.random() * 800)}`;
        const c: Candidate = { ...input, id, shareCode: newShareCode(), chapter: "finance", status: "Untested", gaps: [], verificationRequests: 0, createdAt: todayISO() };
        setDb((d) => ({ ...d, candidates: [c, ...d.candidates], myCandidateId: id, session: { role: "candidate", id } }));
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
          if (!coId) return d;
          const has = d.shortlist.find((s) => s.candidateId === id && s.companyId === coId);
          if (has && has.status !== "Shortlisted") return d; // keep paid/hired entries
          return {
            ...d,
            shortlist: has ? d.shortlist.filter((s) => s !== has) : [...d.shortlist, { companyId: coId, candidateId: id, status: "Shortlisted", addedAt: todayISO() }],
          };
        }),
      unlock: (id) => setDb((d) => (coId && canAct ? openCard(d, id, coId) : d)),
      markHired: (id) => setEntry(id, (e) => ({ ...e, status: "Hired" })),
      isUnlocked: (id) => {
        if (role === "owner") return true;
        const e = entry(id);
        return !!e && e.status !== "Shortlisted";
      },
      shortlistEntry: entry,
      signOutCandidate: () => setDb((d) => ({ ...d, session: undefined })),
      signInAs: (id) => setDb((d) => ({ ...d, myCandidateId: id, session: { role: "candidate", id } })),
      addRequirement: (r) =>
        canAct && setDb((d) => ({ ...d, requirements: [{ ...r, companyId: coId || r.companyId, company: co?.name ?? r.company, id: `rq${Date.now()}`, createdAt: todayISO() }, ...(d.requirements ?? [])] })),
      applyToJob: (reqId) => {
        const req = db.requirements.find((r) => r.id === reqId);
        const c = db.candidates.find((x) => x.id === db.myCandidateId);
        if (!req || !c) return;
        const dup = db.hirings.find((h) => h.candidateId === c.id && h.companyId === req.companyId);
        if (dup) return dup.id;
        const at = nowISO();
        const h: Hiring = {
          id: uid("h"), candidateId: c.id, companyId: req.companyId, requirementId: req.id, company: req.company, role: req.role, stage: "Applied", round: 1, slots: [],
          events: [{ at, by: "candidate", text: `Applied to the job post: ${req.role}, ${req.city}.` }], messages: [], emails: [], createdAt: at, updatedAt: at,
        };
        h.emails = mailsFor("applied", h, c).map((m) => ({ ...m, id: uid("m"), at }));
        setDb((d) => ({ ...d, hirings: [h, ...d.hirings] }));
        return h.id;
      },
      acceptApplication: (hid) =>
        setDb((d) => {
          const h = d.hirings.find((x) => x.id === hid);
          return h && canAct ? openCard(d, h.candidateId, h.companyId, h) : d;
        }),
      declineApplication: (hid) => act(hid, "company", "Application declined.", (h) => ({ ...h, stage: "Not selected", result: { outcome: "Not selected", note: "" } }), "result"),
      markPaid: (pid) => setDb((d) => ({ ...d, payments: d.payments.map((p) => (p.id === pid ? { ...p, paidAt: todayISO() } : p)) })),
      remind: (pid) => setDb((d) => ({ ...d, payments: d.payments.map((p) => (p.id === pid ? { ...p, reminders: p.reminders + 1 } : p)) })),
      approveCompany: (cid) =>
        setDb((d) => ({
          ...d,
          companies: d.companies.map((c) => (c.id === cid ? { ...c, approved: true, subscription: c.subscription ?? { plan: "Free trial", amount: 0, start: todayISO(), end: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), autoRenew: false } } : c)),
        })),
      hiringFor: (cid) => db.hirings.find((h) => h.candidateId === cid && (role === "owner" || h.companyId === coId)),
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
      confirmJoined: (hid, ref, by = "company") => {
        const h = db.hirings.find((x) => x.id === hid);
        if (!h || h.stage === "Joined") return;
        act(hid, by, by === "company" ? `Appointment letter ${ref} issued. Candidate joined. 90-day guarantee started.` : "Candidate confirmed joining. 90-day guarantee started.", (x) => ({ ...x, appointmentRef: ref, stage: "Joined" }), "joined");
        // the job goes onto the candidate's resume as a platform-verified employment
        setDb((d) => ({
          ...d,
          candidates: d.candidates.map((c) => {
            if (c.id !== h.candidateId) return c;
            const r = c.resume ?? { summary: "", education: [], jobs: [], certifications: [], languages: [], docs: {} };
            const from = (h.offer?.joiningDate ?? todayISO()).slice(0, 7);
            const prevEnd = new Date(from + "-01"); prevEnd.setMonth(prevEnd.getMonth() - 1);
            const jobs = r.jobs.map((j) => (j.to ? j : { ...j, to: prevEnd.toISOString().slice(0, 7) }));
            return {
              ...c,
              contact: { ...c.contact, currentEmployer: h.company },
              resume: { ...r, jobs: [{ id: uid("j"), company: h.company, title: h.offer?.designation ?? h.role, from, duties: "", verifiedBy: `Hired via platform · ref ${ref}`, docIds: {} }, ...jobs] },
            };
          }),
        }));
        {
          setEntry(h.candidateId, (e) => ({ ...e, status: "Hired" }), h.companyId);
          const monthly = h.offer?.monthlySalary ?? 0;
          const fee = Math.max(0, Math.round((monthly * 12 * PLACEMENT_FEE_PCT) / 100) - UNLOCK_FEE);
          const name = db.candidates.find((c) => c.id === h.candidateId)?.contact.fullName ?? h.candidateId;
          setDb((d) => ({ ...d, payments: [pay(h.companyId, "Placement fee", fee, `Placement: ${name}, ${h.role} (₹${monthly * 12} CTC × ${PLACEMENT_FEE_PCT}% − unlock fee)`, false, 15), ...d.payments] }));
        }
      },
      sendMessage: (hid, from, raw) => {
        const h0 = db.hirings.find((x) => x.id === hid);
        const locked = !h0 || h0.stage === "Applied" || ((h0.stage === "Not selected" || h0.stage === "Withdrawn") && !h0.events.some((e) => e.text.includes("unlocked")));
        const text = locked ? maskContacts(raw) : raw;
        act(hid, from, "", (h) => ({ ...h, messages: [...h.messages, { id: uid("c"), at: nowISO(), from, text }] }), "message", { text, to: from === "company" ? "candidate" : "company" });
      },
      enroll: (courseId) =>
        setDb((d) => {
          const me = d.candidates.find((c) => c.id === d.myCandidateId);
          if (!me || d.enrollments.some((e) => e.candidateId === me.id && e.courseId === courseId)) return d;
          const course = courseById(courseId);
          return {
            ...d,
            enrollments: [...d.enrollments, { candidateId: me.id, courseId, enrolledAt: todayISO(), done: 0 }],
            candidates: d.candidates.map((c) => (c.id === me.id ? { ...c, gaps: c.gaps.map((g) => (g.courseId === courseId && g.mode !== "completed" ? { ...g, mode: "enrolled" } : g)) } : c)),
            payments: course.price > 0 ? [{ ...pay("", "Course fee", course.price, `Course: ${course.title} (${me.contact.fullName})`, true), candidateId: me.id }, ...d.payments] : d.payments,
          };
        }),
      lessonDone: (courseId) =>
        setDb((d) => {
          const me = d.candidates.find((c) => c.id === d.myCandidateId);
          if (!me) return d;
          const total = courseById(courseId).lessons.length;
          let finished = false;
          const enrollments = d.enrollments.map((e) => {
            if (e.candidateId !== me.id || e.courseId !== courseId || e.completedAt) return e;
            const done = Math.min(total, e.done + 1);
            finished = done === total;
            return { ...e, done, completedAt: finished ? todayISO() : undefined };
          });
          if (!finished) return { ...d, enrollments };
          const cert = `${BRAND} certificate: ${courseById(courseId).title}`;
          return {
            ...d,
            enrollments,
            candidates: d.candidates.map((c) => {
              if (c.id !== me.id) return c;
              const r = c.resume;
              return {
                ...c,
                gaps: c.gaps.map((g) => (g.courseId === courseId ? { ...g, mode: "completed" } : g)),
                resume: r && !r.certifications.includes(cert) ? { ...r, certifications: [...r.certifications, cert] } : r,
              };
            }),
          };
        }),
      toggleSeminar: (sid) =>
        setDb((d) => {
          const me = d.candidates.find((c) => c.id === d.myCandidateId);
          const sm = d.seminars.find((x) => x.id === sid);
          if (!me || !sm) return d;
          const isIn = sm.registered.includes(me.id);
          if (!isIn && sm.registered.length >= sm.seats) return d;
          return {
            ...d,
            seminars: d.seminars.map((x) => (x.id === sid ? { ...x, registered: isIn ? x.registered.filter((y) => y !== me.id) : [...x.registered, me.id] } : x)),
            payments: !isIn && sm.price > 0 ? [{ ...pay("", "Seminar fee", sm.price, `Seminar: ${sm.title} (${me.contact.fullName})`, true), candidateId: me.id }, ...d.payments] : d.payments,
          };
        }),
      addSeminar: (sm) => setDb((d) => ({ ...d, seminars: [...d.seminars, { ...sm, id: uid("sm"), registered: [] }].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)) })),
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
