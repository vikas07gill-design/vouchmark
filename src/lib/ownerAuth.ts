// Owner access lock. The passcode lives only in the server environment variable OWNER_PASSCODE
// (set it in Hostinger → Website → Node.js app → Environment variables). It is never sent to the browser.
export const OWNER_COOKIE = "gf_owner";

export async function ownerToken(): Promise<string> {
  const code = process.env.OWNER_PASSCODE;
  if (!code) return "open"; // not configured yet: private address only
  const data = new TextEncoder().encode(`owner:${code}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const passcodeSet = () => !!process.env.OWNER_PASSCODE;
