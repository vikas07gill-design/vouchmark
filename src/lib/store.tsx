"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Candidate, CourseId, DbState, Evaluation, GapItem, Requirement, ShortlistEntry } from "./types";
import { SEED_STATE } from "./seed";
import { DAILY_INTERVIEW_CAP } from "./config";
import { todayISO } from "./format";

const KEY = "grammerflow-db-v3";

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
      unlock: (id) => setEntry(id, (e) => ({ ...e, status: "Unlocked", unlockedAt: todayISO() })),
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
      reset: () => setDb(SEED_STATE),
    };
  }, [db, ready, patchCandidate, slotsUsed, slotTaken]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
