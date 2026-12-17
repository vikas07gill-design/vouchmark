"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { fmtDate, inr } from "@/lib/format";
import type { PayRequest } from "@/lib/types";
import { Button, Card, cx } from "./ui";

type Result = {
  approved: { id: string; who: string; amount: number; utr: string }[];
  needsLook: { id: string; who: string; amount: number; utr: string; why: string }[];
  waiting: number;
};

const STATUS: Record<PayRequest["status"], [string, string]> = {
  awaiting: ["Not paid yet", "bg-slate-100 text-slate-700"],
  submitted: ["Paid, to check", "bg-amber-100 text-amber-800"],
  approved: ["Received", "bg-emerald-100 text-emerald-800"],
  rejected: ["Rejected", "bg-rose-100 text-rose-700"],
  failed: ["Needs a look", "bg-rose-100 text-rose-700"],
};

/** Owner: UPI ID setting, bank statement upload (auto-approves matches) and the list of UPI payments. */
export function OwnerUpiPayments() {
  const { db, setUpiPay, decidePayRequest, addPayRef, refresh } = useStore();
  const u = db.upiSetting ?? { upiId: "", payee: "", on: false };
  const [f, setF] = useState(u);
  const [msg, setMsg] = useState("");
  const [file, setFile] = useState<File>();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>();
  const [upErr, setUpErr] = useState("");
  const [show, setShow] = useState<"open" | "all">("open");
  const list = (db.payRequests ?? []).filter((r) => show === "all" || r.status === "submitted" || r.status === "failed" || r.status === "awaiting");
  const toCheck = (db.payRequests ?? []).filter((r) => r.status === "submitted");

  const save = async (on: boolean) => {
    setMsg("");
    const err = await setUpiPay({ ...f, on });
    if (err) setMsg(err);
    else { setF({ ...f, on }); setMsg(on ? "UPI payments are on. Customers now pay to your UPI ID." : "Saved."); }
  };
  const upload = async () => {
    if (!file) return;
    setBusy(true); setUpErr(""); setResult(undefined);
    const fd = new FormData();
    fd.append("file", file);
    if (password) fd.append("password", password);
    const r = await fetch("/api/admin/statement", { method: "POST", body: fd }).then((x) => x.json()).catch(() => ({ ok: false, error: "Network error. Please try again." }));
    setBusy(false);
    if (!r.ok) { setUpErr(r.error ?? "Couldn't read the statement."); return; }
    setResult(r.result as Result);
    await refresh();
  };
  const decide = async (id: string, approve: boolean) => {
    const note = approve ? "" : window.prompt("Reason (sent to the customer by email):", "Payment not found in our bank account") ?? undefined;
    if (note === undefined) return;
    const err = await decidePayRequest(id, approve, note);
    if (err) setMsg(err);
  };

  const addRef = async (r: PayRequest) => {
    const utr = window.prompt(`Bank reference (UTR / transaction ID) for ${r.who}, ${inr(r.amount)}. The next statement upload will match it:`, r.utr ?? "");
    if (!utr) return;
    const err = await addPayRef(r.id, utr);
    setMsg(err ?? "");
  };

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-lg font-bold">UPI payments</h2>
        <p className="text-sm text-slate-500">Customers pay straight to your UPI ID (no gateway fee), then type their UPI reference number (UTR). Upload your bank statement and every payment found in it opens automatically. If a customer forgot the UTR, press <b>Add UTR</b> and type the reference from your bank yourself.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm"><span className="font-semibold">Your UPI ID</span>
            <input className="mt-1 w-full" placeholder="e.g. careerchinta@okhdfcbank" value={f.upiId} onChange={(e) => { setF({ ...f, upiId: e.target.value }); setMsg(""); }} /></label>
          <label className="block text-sm"><span className="font-semibold">Name on the bank account</span>
            <input className="mt-1 w-full" placeholder="As your UPI app shows it" value={f.payee} onChange={(e) => { setF({ ...f, payee: e.target.value }); setMsg(""); }} /></label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className={cx("rounded-full px-3 py-1 text-xs font-semibold", u.on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600")}>{u.on ? "On" : "Off: nothing paid can be bought (only 100% codes)"}</span>
          {u.on ? <><Button variant="secondary" onClick={() => save(true)}>Save</Button><Button variant="ghost" onClick={() => save(false)}>Switch off</Button></>
            : <><Button variant="secondary" onClick={() => save(false)}>Save</Button><Button variant="gold" onClick={() => save(true)}>Switch UPI payments on</Button></>}
          {msg && <p className={cx("text-sm", msg.includes("on.") || msg === "Saved." ? "text-emerald-700" : "text-rose-600")}>{msg}</p>}
        </div>
        <p className="mt-2 text-xs text-slate-500">Tip: open your UPI app, tap your profile and copy the UPI ID exactly. Make one small test payment to yourself from another phone before switching on.</p>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Upload bank statement</h2>
        <p className="text-sm text-slate-500">Download it from net banking as <b>PDF or CSV</b> covering the days since your last upload. We look for each customer&apos;s UTR (or their note code) next to the right amount. The file is only read, never stored.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <input type="file" accept=".pdf,.csv,.txt,application/pdf,text/csv,text/plain" onChange={(e) => { setFile(e.target.files?.[0]); setUpErr(""); }} className="text-sm" />
          <label className="block text-sm"><span className="font-semibold">PDF password (if any)</span>
            <input type="password" autoComplete="off" className="mt-1 w-44" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <Button variant="gold" disabled={!file || busy} onClick={upload}>{busy ? "Checking…" : "Check payments"}</Button>
        </div>
        {upErr && <p className="mt-3 text-sm text-rose-600">{upErr}</p>}
        {result && (
          <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
            <p><b className="text-emerald-700">{result.approved.length} payment{result.approved.length === 1 ? "" : "s"} found and opened.</b>{result.waiting > 0 && ` ${result.waiting} not in this statement yet.`}</p>
            {result.approved.map((a) => <p key={a.id}>✓ {a.who} · {inr(a.amount)} · UTR {a.utr}</p>)}
            {result.needsLook.map((a) => <p key={a.id} className="text-amber-800">? {a.who} · {inr(a.amount)} · UTR {a.utr}: {a.why}. Check and approve below.</p>)}
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">UPI payments to check ({toCheck.length})</h2>
          <div className="flex gap-2 text-sm">
            <button className={cx("rounded-full px-3 py-1", show === "open" ? "bg-slate-900 text-white" : "ring-1 ring-slate-300")} onClick={() => setShow("open")}>Open</button>
            <button className={cx("rounded-full px-3 py-1", show === "all" ? "bg-slate-900 text-white" : "ring-1 ring-slate-300")} onClick={() => setShow("all")}>All</button>
          </div>
        </div>
        {list.length === 0 ? <p className="py-4 text-sm text-slate-500">Nothing here.</p> : (
          <table className="mt-3 w-full text-left text-sm">
            <thead><tr className="text-xs uppercase text-slate-500"><th className="py-2 pr-3">Started</th><th className="py-2 pr-3">From</th><th className="py-2 pr-3">For</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">UTR · note code</th><th className="py-2 pr-3">Status</th><th /></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 align-top">
                  <td className="py-2 pr-3">{fmtDate(r.createdAt.slice(0, 10))}</td>
                  <td className="py-2 pr-3 font-semibold">{r.who}<span className="block text-xs font-normal text-slate-500">{r.role === "company" ? "Company" : "Job seeker"}</span></td>
                  <td className="py-2 pr-3">{r.description}</td>
                  <td className="py-2 pr-3 font-semibold">{inr(r.amount)}</td>
                  <td className="py-2 pr-3">{r.utr ?? "—"}<span className="block text-xs text-slate-500">{r.ref}</span></td>
                  <td className="py-2 pr-3"><span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS[r.status][1])}>{STATUS[r.status][0]}</span>
                    {r.decidedAt && <span className="block text-xs text-slate-500">{r.decidedBy === "statement" ? "From statement" : "By you"} · {fmtDate(r.decidedAt.slice(0, 10))}</span>}
                    {r.note && <span className="block text-xs text-slate-500">{r.note}</span>}</td>
                  <td className="py-2">{(r.status === "submitted" || r.status === "awaiting" || r.status === "failed") && (
                    <div className="flex flex-wrap gap-2"><Button onClick={() => decide(r.id, true)}>Approve</Button><Button variant="secondary" onClick={() => addRef(r)}>{r.utr ? "Change UTR" : "Add UTR"}</Button><Button variant="ghost" onClick={() => decide(r.id, false)}>Reject</Button></div>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
