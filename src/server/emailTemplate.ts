// Branded HTML emails. Table layout + inline styles so they look right in Gmail, Outlook and phone mail apps.
import { BRAND, DOMAIN } from "@/lib/config";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const SITE = `https://${DOMAIN}`;
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
// Dark navy with a soft gold glow, like the website. Mail apps that can't draw the glow show plain navy.
const HEADER = "background-color:#020617;background-image:radial-gradient(circle at 100% 0%,rgba(254,154,0,.32),rgba(254,154,0,0) 60%)";

type Mail = { preheader: string; eyebrow?: string; heading: string; intro?: string; code?: string; paragraphs?: string[]; button?: { label: string; url: string }; note?: string };

export function renderEmail(m: Mail): string {
  const codeBlock = m.code
    ? `<tr><td align="center" style="padding:8px 32px 4px">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" valign="middle" style="padding:12px 18px 12px 30px;font-family:${FONT};font-size:34px;font-weight:800;line-height:40px;letter-spacing:12px;color:#0f172a;background:#fffbeb;border:2px solid #fe9a00;border-radius:14px;user-select:all;-webkit-user-select:all">${esc(m.code)}</td></tr></table>
        <p style="margin:14px 0 0;font:500 13px ${FONT};color:#64748b">⏱ Valid for 10 minutes · use it only on <b style="color:#0f172a">${DOMAIN}</b></p>
      </td></tr>`
    : "";
  const paras = (m.paragraphs ?? []).map((p) => {
    const lines = p.split("\n");
    // A block of "Label: value" lines becomes a neat details card.
    if (lines.length > 1 && lines.every((l) => /^[^:]{1,30}: .+/.test(l)))
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px">${lines.map((l, i) => {
        const k = l.slice(0, l.indexOf(":")), v = l.slice(l.indexOf(":") + 1).trim();
        return `<tr><td style="padding:10px 16px;${i ? "border-top:1px solid #e2e8f0;" : ""}font:500 13px ${FONT};color:#64748b;width:35%">${esc(k)}</td><td style="padding:10px 16px;${i ? "border-top:1px solid #e2e8f0;" : ""}font:700 14px ${FONT};color:#0f172a;text-align:right">${esc(v)}</td></tr>`;
      }).join("")}</table>`;
    return `<p style="margin:0 0 14px;font:400 15px/1.6 ${FONT};color:#334155">${esc(p).replace(/\n/g, "<br>")}</p>`;
  }).join("");
  const button = m.button
    ? `<tr><td align="center" style="padding:8px 32px 8px"><a href="${esc(m.button.url)}" style="display:inline-block;background:#fe9a00;color:#0f172a;text-decoration:none;font:700 15px ${FONT};padding:14px 28px;border-radius:999px">${esc(m.button.label)} →</a></td></tr>`
    : "";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(m.heading)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(m.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.08)">
    <tr><td bgcolor="#020617" style="${HEADER};padding:26px 32px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="width:40px;height:40px;background:#111827;border:1px solid #334155;border-radius:12px;text-align:center;font:900 18px/40px ${FONT};color:#ffffff;letter-spacing:-1px">${esc(BRAND[0])}<span style="color:#f97316;font-size:15px">${esc(BRAND[0].toLowerCase())}</span></td>
        <td style="padding-left:12px;font:800 20px ${FONT};color:#ffffff;letter-spacing:-.3px">${esc(BRAND)}</td>
      </tr></table>
      <p style="margin:18px 0 0;font:600 12px ${FONT};letter-spacing:1.5px;text-transform:uppercase;color:#ffb900">${esc(m.eyebrow ?? "Career ki chinta chhodo")}</p>
      <h1 style="margin:6px 0 0;font:800 24px/1.3 ${FONT};color:#ffffff">${esc(m.heading)}</h1>
    </td></tr>
    <tr><td style="height:24px"></td></tr>
    ${m.intro ? `<tr><td style="padding:0 32px 12px;font:400 15px/1.6 ${FONT};color:#334155">${esc(m.intro)}</td></tr>` : ""}
    ${codeBlock}
    ${paras ? `<tr><td style="padding:8px 32px 0">${paras}</td></tr>` : ""}
    ${button}
    ${m.note ? `<tr><td style="padding:16px 32px 0"><div style="background:#f8fafc;border-left:4px solid #fe9a00;border-radius:8px;padding:12px 14px;font:400 13px/1.5 ${FONT};color:#475569">${esc(m.note)}</div></td></tr>` : ""}
    <tr><td style="padding:28px 32px 26px">
      <div style="border-top:1px solid #e2e8f0;padding-top:18px;font:400 12px/1.6 ${FONT};color:#94a3b8">
        Verified candidates for every job. Transparent salaries.<br>
        <a href="${SITE}" style="color:#64748b">${DOMAIN}</a> · <a href="${SITE}/contact" style="color:#64748b">Help</a> · <a href="${SITE}/privacy" style="color:#64748b">Privacy</a> · <a href="${SITE}/terms" style="color:#64748b">Terms</a>
      </div>
    </td></tr>
  </table>
  <p style="margin:14px 0 0;font:400 11px ${FONT};color:#94a3b8">This is an automatic email from ${esc(BRAND)}. Replies go to our support team.</p>
</td></tr></table>
</body></html>`;
}

export const loginCodeEmail = (code: string) => renderEmail({
  preheader: `${code} is your ${BRAND} login code. It expires in 10 minutes.`,
  eyebrow: "Secure login",
  heading: "Here's your login code",
  intro: `Enter this code on ${BRAND} to sign in. New here? The same code creates your free account.`,
  code,
  note: `Didn't try to log in? You can safely ignore this email. Nobody can get into your account without this code, and ${BRAND} will never ask you to share it.`,
});

/** Turns a plain reminder text into the branded layout: the first link becomes a button, "Hello …," becomes the intro. */
export function reminderEmail(subject: string, text: string): string {
  const url = text.match(/https?:\/\/\S+/)?.[0];
  const label = !url ? "" : url.includes("/invoice/") ? "View invoice" : url.includes("billing") ? "Open billing" : url.includes("/talent/") ? "Open profile" : url.includes("/candidate/") ? "Open my dashboard" : `Open ${BRAND}`;
  const body = url ? text.replace(new RegExp(`^[^\\n:]{1,20}: *${url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"), "").replace(url, "") : text;
  const blocks = body.split(/\n\s*\n/).map((b) => b.trim().replace(/:$/, ".")).filter((b) => b && b !== BRAND);
  const intro = /^Hello /.test(blocks[0] ?? "") ? blocks.shift() : undefined;
  return renderEmail({ preheader: subject, eyebrow: "Reminder", heading: subject, intro, paragraphs: blocks, button: url ? { label, url } : undefined });
}
