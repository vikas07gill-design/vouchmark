"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { HIRING_FLOW, type Hiring, type InterviewMode } from "@/lib/types";
import { REPLACEMENT_DAYS, joiningFeeAmount, joiningFeeLabel, unlockFeeFor, FREE_NOW } from "@/lib/config";
import { IJoinedForm, JoinSteps } from "./JoinTracker";
import { DocChip } from "./Docs";
import { fmtDateTime, fmtSlot, nextAction, STAGE_STYLE } from "@/lib/hiring";
import { inr, todayISO } from "@/lib/format";
import { Button, Card, Glow, cx } from "./ui";

type Side = "company" | "candidate";

export function StagePill({ stage }: { stage: Hiring["stage"] }) {
  return <span className={cx("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", STAGE_STYLE[stage])}>{stage}</span>;
}

export function HiringRoom({ h, as }: { h: Hiring; as: Side }) {
  const { db } = useStore();
  const c = db.candidates.find((x) => x.id === h.candidateId)!;
  const co = db.companies.find((x) => x.id === h.companyId);
  const next = nextAction(h)[as];
  const closed = h.stage === "Not selected" || h.stage === "Withdrawn";
  const stepIdx = HIRING_FLOW.indexOf(h.stage);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-7 text-white sm:p-9">
        <Glow />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">Hiring card · {as === "company" ? "Company view" : "Your application"}</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{as === "company" ? c.contact.fullName : h.company}</h1>
            <p className="text-sm text-slate-400">
              {h.role} · {as === "company" ? `${c.experienceYears} yrs · ${c.city} · ${c.id.toUpperCase()}` : co?.city ?? ""}
              {h.round > 1 && ` · Round ${h.round}`}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StagePill stage={h.stage} />
            {as === "company" && <Link href={h.stage === "Applied" ? `/talent/${c.id}` : `/resume/${c.id}`} className="text-sm font-semibold text-slate-300 underline">{h.stage === "Applied" ? "View profile" : "View resume"}</Link>}
          </div>
        </div>
        {next && !closed && (
          <p className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy">
            Next step: {next}
          </p>
        )}
        {closed && <p className="relative mt-6 rounded-xl bg-white/10 p-3 text-sm">This hiring card is closed ({h.stage.toLowerCase()}). The full record stays here.</p>}
      </section>

      {/* Progress */}
      <Card>
        <ol className="grid gap-3 sm:grid-cols-7">
          {HIRING_FLOW.map((s, i) => {
            const done = !closed && i <= stepIdx;
            return (
              <li key={s} className="flex items-center gap-2 sm:flex-col sm:items-start">
                <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold", done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400")}>{done ? "✓" : i + 1}</span>
                <span className={cx("text-xs font-semibold", !done && "text-slate-400")}>{s}</span>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {!closed && <Actions h={h} as={as} />}
          {as === "company" && <SharedDocs h={h} />}
          {h.joinClaim && (
            <Card>
              <h2 className="mb-3 text-lg font-bold">Joining &amp; coupon</h2>
              <JoinSteps h={h} />
            </Card>
          )}
          <Interviews h={h} />
          {h.offer && (
            <Card>
              <h2 className="text-lg font-bold">Offer</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <Fact k="Designation" v={h.offer.designation} />
                <Fact k="Salary" v={`${inr(h.offer.monthlySalary)} / month`} />
                <Fact k="Joining date" v={new Date(h.offer.joiningDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} />
              </dl>
              {h.offer.note && <p className="mt-3 text-sm text-slate-600">{h.offer.note}</p>}
              {h.docsShared && (
                <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
                  ✓ Joining documents shared from the vault.{" "}
                  {as === "company" && <Link href={`/resume/${c.id}`} className="font-semibold underline">Open documents</Link>}
                </p>
              )}
              {h.stage === "Joined" && (
                <p className="mt-3 rounded-xl bg-navy p-3 text-sm text-white">Joined · Appointment ref {h.appointmentRef} · {REPLACEMENT_DAYS}-day replacement guarantee active.</p>
              )}
            </Card>
          )}
          <Timeline h={h} />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Chat h={h} as={as} />
          <Outbox h={h} as={as} />
        </div>
      </div>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <dt className="text-xs text-slate-500">{k}</dt>
      <dd className="font-semibold text-navy">{v}</dd>
    </div>
  );
}

/* ---------------- Actions ---------------- */
function Actions({ h, as }: { h: Hiring; as: Side }) {
  const s = useStore();
  const me = s.db.candidates.find((x) => x.id === h.candidateId)!;
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState("");
  const [asking, setAsking] = useState(false);

  if (as === "company") {
    if (h.stage === "Applied")
      return (
        <Card className="space-y-3 ring-2 ring-navy">
          <h2 className="text-lg font-bold">New application</h2>
          <p className="text-sm text-slate-600">
            {me.contact.fullName} applied to your job. Accepting opens their phone, email and verified documents, and moves them to interview scheduling. {FREE_NOW ? "Accepting is free right now; a joining fee applies only if they join you." : `You pay only the unlock fee (${inr(unlockFeeFor(me.status))}); no plan is needed.`}
          </p>
          <div className="flex gap-2">
            <Button variant="main" disabled={s.role === "company" && s.companyAccess === "pending"} onClick={() => s.acceptApplication(h.id)}>{s.pendingPay("acceptApplication", [h.id]) ? "Payment pending · Enter UTR" : "Accept & unlock"}</Button>
            <Button variant="ghost" className="text-rose-700" onClick={() => s.declineApplication(h.id)}>Decline</Button>
          </div>
        </Card>
      );
    if (h.stage === "Unlocked") return <SlotForm h={h} />;
    if (h.stage === "Interview confirmed" || (h.stage === "Interview done" && h.result?.outcome === "On hold"))
      return (
        <Card className="space-y-3 ring-2 ring-navy">
          <h2 className="text-lg font-bold">How did the interview go?</h2>
          <textarea rows={2} placeholder="Private note (e.g. strong on client handling, needs work on reports)" value={note} onChange={(e) => setNote(e.target.value)} className="w-full" />
          <div className="flex flex-wrap gap-2">
            <Button variant="main" onClick={() => s.markResult(h.id, "Selected", note)}>Selected</Button>
            <Button variant="secondary" onClick={() => s.markResult(h.id, "Next round", note)}>Next round</Button>
            {h.result?.outcome !== "On hold" && <Button variant="secondary" onClick={() => s.markResult(h.id, "On hold", note)}>On hold</Button>}
            <Button variant="ghost" className="text-rose-700" onClick={() => s.markResult(h.id, "Not selected", note)}>Not selected</Button>
          </div>
          <p className="text-xs text-slate-500">The candidate gets an automatic email with the outcome. Your note stays private.</p>
        </Card>
      );
    if (h.stage === "Interview done") return <OfferForm h={h} expected={me.expectedSalary} />;
    if (h.joinClaim?.status === "Submitted" && h.stage !== "Joined") return <JoinForm h={h} />;
    if (h.stage === "Offer accepted" && h.docsShared) return <JoinForm h={h} />;
    return null;
  }

  // candidate side
  if (h.stage === "Interview proposed") {
    const open = h.slots.filter((x) => x.round === h.round && x.status === "proposed");
    return (
      <Card className="space-y-3 ring-2 ring-navy">
        <h2 className="text-lg font-bold">Pick your interview time</h2>
        <div className="space-y-2">
          {open.map((x) => (
            <label key={x.id} className={cx("flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm", picked === x.id ? "border-navy bg-slate-50" : "border-slate-200")}>
              <span className="flex items-center gap-3">
                <input type="radio" name="slot" checked={picked === x.id} onChange={() => setPicked(x.id)} />
                <b>{fmtSlot(x)}</b>
              </span>
              <span className="text-slate-500">{x.mode}</span>
            </label>
          ))}
        </div>
        {asking ? (
          <div className="space-y-2">
            <input placeholder="e.g. I can only come after 5 PM on weekdays" value={note} onChange={(e) => setNote(e.target.value)} className="w-full" />
            <div className="flex gap-2">
              <Button disabled={!note.trim()} onClick={() => s.askOtherTime(h.id, note.trim())}>Send request</Button>
              <Button variant="ghost" onClick={() => setAsking(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="main" disabled={!picked} onClick={() => s.pickSlot(h.id, picked)}>Confirm this time</Button>
            <Button variant="secondary" onClick={() => setAsking(true)}>None of these work</Button>
          </div>
        )}
      </Card>
    );
  }
  if (h.stage === "Offer sent")
    return (
      <Card className="space-y-3 ring-2 ring-navy">
        <h2 className="text-lg font-bold">You have an offer</h2>
        <p className="text-sm text-slate-600">{h.offer?.designation} · {inr(h.offer?.monthlySalary ?? 0)} / month · joining {h.offer?.joiningDate}</p>
        {asking ? (
          <div className="space-y-2">
            <input placeholder="Reason (optional, shared with the company)" value={note} onChange={(e) => setNote(e.target.value)} className="w-full" />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => s.answerOffer(h.id, false, note.trim())}>Decline offer</Button>
              <Button variant="ghost" onClick={() => setAsking(false)}>Back</Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button variant="main" onClick={() => s.answerOffer(h.id, true)}>Accept offer</Button>
            <Button variant="ghost" onClick={() => setAsking(true)}>Decline</Button>
          </div>
        )}
      </Card>
    );
  if (h.stage === "Offer accepted" && h.docsShared && (!h.joinClaim || h.joinClaim.status === "Not confirmed") && (!h.offer || h.offer.joiningDate <= todayISO()))
    return (
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Have you joined {h.company}?</h2>
        <p className="text-sm text-slate-600">Press I Joined once you start. {h.company} confirms it, the job goes on your resume as verified, and you get a movie or food coupon.</p>
        <IJoinedForm h={h} />
      </Card>
    );
  if (h.stage === "Offer accepted" && !h.docsShared) {
    const docs = Object.values(me.resume?.docs ?? {});
    return (
      <Card className="space-y-3 ring-2 ring-navy">
        <h2 className="text-lg font-bold">Share your joining documents</h2>
        <p className="text-sm text-slate-600">
          Send your ID photo, certificates and last relieving letter to {h.company} straight from your vault. No scanning or emailing needed.
        </p>
        <p className="text-sm"><b>{docs.length}</b> document{docs.length === 1 ? "" : "s"} in your vault · {docs.filter((d) => d.verified).length} verified</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="main" onClick={() => s.shareDocs(h.id)}>Share documents</Button>
          <Link href="/candidate/resume" className="inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300">Add more documents</Link>
        </div>
      </Card>
    );
  }
  return null;
}

function SlotForm({ h }: { h: Hiring }) {
  const { proposeSlots, db } = useStore();
  const addr = db.companies.find((x) => x.id === h.companyId)?.address ?? "Office address";
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const blank = { date: tomorrow, time: "11:00", mode: "Office" as InterviewMode, place: addr };
  const [rows, setRows] = useState([blank, { ...blank, time: "15:00" }]);
  const set = (i: number, p: Partial<typeof blank>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <Card className="space-y-4 ring-2 ring-navy">
      <div>
        <h2 className="text-lg font-bold">Propose interview slots{h.round > 1 ? ` · Round ${h.round}` : ""}</h2>
        <p className="text-sm text-slate-500">Give 2–3 options. The candidate picks one with a single tap from email or the dashboard.</p>
      </div>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_0.7fr_0.7fr_1.6fr_auto]">
          <input type="date" min={todayISO()} value={r.date} onChange={(e) => set(i, { date: e.target.value })} />
          <input type="time" value={r.time} onChange={(e) => set(i, { time: e.target.value })} />
          <select value={r.mode} onChange={(e) => {
            const mode = e.target.value as InterviewMode;
            set(i, { mode, place: mode === "Office" ? addr : mode === "Video" ? "Google Meet link sent after confirmation" : "We will call your registered number" });
          }}>
            <option>Office</option><option>Video</option><option>Phone</option>
          </select>
          <input value={r.place} onChange={(e) => set(i, { place: e.target.value })} />
          <button className="text-sm text-slate-400 hover:text-rose-600" onClick={() => setRows(rows.filter((_, j) => j !== i))} disabled={rows.length === 1}>✕</button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {rows.length < 3 && <Button variant="secondary" onClick={() => setRows([...rows, blank])}>+ Add slot</Button>}
        <Button variant="main" onClick={() => proposeSlots(h.id, rows)}>Send to candidate</Button>
      </div>
    </Card>
  );
}

function OfferForm({ h, expected }: { h: Hiring; expected: number }) {
  const { sendOffer } = useStore();
  const [designation, setD] = useState(h.role);
  const [salary, setS] = useState(expected);
  const [joining, setJ] = useState(new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10));
  const [note, setN] = useState("");
  return (
    <Card className="space-y-3 ring-2 ring-navy">
      <h2 className="text-lg font-bold">Send the offer</h2>
      {h.result?.note && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><b>Your interview note:</b> {h.result.note}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Designation<input value={designation} onChange={(e) => setD(e.target.value)} className="mt-1 w-full" /></label>
        <label className="text-sm">Monthly salary (₹)<input type="number" step={1000} value={salary} onChange={(e) => setS(Number(e.target.value))} className="mt-1 w-full" /></label>
        <label className="text-sm">Joining date<input type="date" value={joining} onChange={(e) => setJ(e.target.value)} className="mt-1 w-full" /></label>
      </div>
      <input placeholder="Note to candidate (optional)" value={note} onChange={(e) => setN(e.target.value)} className="w-full" />
      <p className="text-xs text-slate-500">Candidate expects {inr(expected)} / month.</p>
      <Button variant="main" disabled={!designation || !salary} onClick={() => sendOffer(h.id, { designation, monthlySalary: salary, joiningDate: joining, note: note || undefined })}>Send offer</Button>
    </Card>
  );
}

/** Documents this company may open (shared with them, or on an unlocked verified profile). */
function SharedDocs({ h }: { h: Hiring }) {
  const { db } = useStore();
  const c = db.candidates.find((x) => x.id === h.candidateId);
  const docs = Object.values(c?.resume?.docs ?? {}).filter((m) => m.kind !== "photo");
  if (!docs.length) return null;
  return (
    <Card>
      <h2 className="text-lg font-bold">Documents you can open</h2>
      <div className="mt-3 flex flex-wrap gap-2">{docs.map((m) => <DocChip key={m.id} m={m} />)}</div>
    </Card>
  );
}

function JoinForm({ h }: { h: Hiring }) {
  const { confirmJoined, rejectJoinClaim, db } = useStore();
  const [ref, setRef] = useState(`APT/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`);
  const [why, setWhy] = useState("");
  const j = h.joinClaim?.status === "Submitted" ? h.joinClaim : undefined;
  const letter = j?.letterDocId ? db.candidates.find((c) => c.id === h.candidateId)?.resume?.docs[j.letterDocId] : undefined;
  const monthly = j?.monthlySalary || h.offer?.monthlySalary || 0;
  const fee = joiningFeeAmount(db.joiningFee, monthly);
  return (
    <Card className="space-y-3 ring-2 ring-navy">
      <h2 className="text-lg font-bold">{j ? "The candidate says they have joined" : "Issue appointment & confirm joining"}</h2>
      {j ? (
        <>
          <p className="text-sm text-slate-600">Joined on <b>{j.joiningDate}</b> as <b>{j.designation}</b> at <b>{inr(j.monthlySalary)}</b> / month. Please confirm.</p>
          {letter && <p className="flex flex-wrap items-center gap-2 text-sm">Joining letter: <DocChip m={letter} /></p>}
        </>
      ) : (
        <p className="text-sm text-slate-600">Documents are in. Enter the appointment letter reference once the candidate joins.</p>
      )}
      <p className="text-sm text-slate-600">Confirming starts the {REPLACEMENT_DAYS}-day guarantee, adds a verified job to their resume and raises the joining fee: <b>{inr(fee)}</b> ({joiningFeeLabel(db.joiningFee)}).</p>
      <div className="flex flex-wrap gap-2">
        <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Appointment letter ref" />
        <Button variant="main" disabled={!ref.trim()} onClick={() => confirmJoined(h.id, ref.trim())}>Confirm joined</Button>
      </div>
      {j && (
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <input className="flex-1" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="If not joined, tell us why (optional)" />
          <Button variant="ghost" className="text-rose-700" onClick={() => rejectJoinClaim(h.id, why.trim())}>Not joined</Button>
        </div>
      )}
    </Card>
  );
}

/* ---------------- Record ---------------- */
function Interviews({ h }: { h: Hiring }) {
  if (!h.slots.length) return null;
  const rounds = [...new Set(h.slots.map((x) => x.round))].sort((a, b) => b - a);
  return (
    <Card>
      <h2 className="text-lg font-bold">Interviews</h2>
      <div className="mt-3 space-y-4">
        {rounds.map((r) => (
          <div key={r}>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Round {r}</p>
            <ul className="mt-2 space-y-2">
              {h.slots.filter((x) => x.round === r).map((x) => (
                <li key={x.id} className={cx("flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm", x.status === "confirmed" ? "border-emerald-300 bg-emerald-50" : "border-slate-200", x.status === "skipped" && "opacity-50")}>
                  <span><b>{fmtSlot(x)}</b> · {x.mode}</span>
                  <span className="text-slate-500">{x.status === "confirmed" ? `✓ Confirmed · ${x.place}` : x.status === "proposed" ? "Waiting for candidate" : "Not chosen"}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Timeline({ h }: { h: Hiring }) {
  return (
    <Card>
      <h2 className="text-lg font-bold">Track record</h2>
      <p className="text-sm text-slate-500">Every step, time-stamped. Both sides see the same record.</p>
      <ol className="mt-4 space-y-3 border-l-2 border-slate-100 pl-4">
        {[...h.events].reverse().map((e, i) => (
          <li key={i} className="relative text-sm">
            <span className={cx("absolute -left-[1.4rem] top-1 h-2.5 w-2.5 rounded-full", e.by === "company" ? "bg-navy" : e.by === "candidate" ? "bg-slate-500" : "bg-slate-300")} />
            <p className="text-navy">{e.text}</p>
            <p className="text-xs text-slate-500">{fmtDateTime(e.at)} · {e.by === "company" ? "Company" : e.by === "candidate" ? "Candidate" : "System"}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Chat({ h, as }: { h: Hiring; as: Side }) {
  const { sendMessage } = useStore();
  const [text, setText] = useState("");
  const send = () => { if (text.trim()) { sendMessage(h.id, as, text.trim()); setText(""); } };
  return (
    <Card className="flex flex-col">
      <h2 className="text-lg font-bold">Conversation</h2>
      <p className="text-xs text-slate-500">Messages stay on {`this card`}; the other side also gets an email alert.</p>
      <div className="mt-3 max-h-96 min-h-32 space-y-2 overflow-y-auto">
        {h.messages.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No messages yet.</p>}
        {h.messages.map((m) => (
          <div key={m.id} className={cx("flex", m.from === as ? "justify-end" : "justify-start")}>
            <div className={cx("max-w-[85%] rounded-2xl px-3 py-2 text-sm", m.from === as ? "bg-navy text-white" : "bg-slate-100 text-navy")}>
              <p>{m.text}</p>
              <p className={cx("mt-1 text-[10px]", m.from === as ? "text-slate-400" : "text-slate-500")}>{m.from === "company" ? "Company" : "Candidate"} · {fmtDateTime(m.at)}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Type a message…" className="min-w-0 flex-1" />
        <Button onClick={send} disabled={!text.trim()}>Send</Button>
      </div>
    </Card>
  );
}

function Outbox({ h, as }: { h: Hiring; as: Side }) {
  const [open, setOpen] = useState<string | null>(null);
  const mine = [...h.emails].filter((m) => m.to === as).reverse();
  return (
    <Card>
      <h2 className="text-lg font-bold">Automatic emails</h2>
      <p className="text-xs text-slate-500">Sent to {as === "company" ? "you" : "your email"} at each step. Also emailed to the address on the account.</p>
      <ul className="mt-3 space-y-2">
        {mine.length === 0 && <li className="text-sm text-slate-400">None yet.</li>}
        {mine.map((m) => (
          <li key={m.id} className="rounded-xl border border-slate-200">
            <button className="flex w-full items-start justify-between gap-2 p-3 text-left text-sm" onClick={() => setOpen(open === m.id ? null : m.id)}>
              <span className="font-semibold">✉️ {m.subject}</span>
              <span className="shrink-0 text-xs text-slate-500">{fmtDateTime(m.at)}</span>
            </button>
            {open === m.id && <pre className="whitespace-pre-wrap border-t border-slate-100 p-3 font-sans text-xs text-slate-600">{m.body}</pre>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
