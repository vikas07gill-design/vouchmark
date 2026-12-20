import { BRAND, DOMAIN } from "@/lib/config";
import { emailReady, smsReady } from "@/server/auth";
import { demoMode } from "@/server/storage";
import { ACTION_NAMES } from "@/lib/engine";
import { API_VERSION, ok } from "@/server/v1";

export const dynamic = "force-dynamic";

/** What the app checks on start: API version, which logins are open, and the list of endpoints. */
export async function GET() {
  const demo = await demoMode();
  return ok({
    api: "v1",
    version: API_VERSION,
    brand: BRAND,
    site: `https://${DOMAIN}`,
    login: { email: emailReady() || demo, sms: smsReady() || demo, demo },
    auth: "Send the token from POST /api/v1/auth/verify as: Authorization: Bearer <token>",
    endpoints: [
      "POST /api/v1/auth/code", "POST /api/v1/auth/verify", "POST /api/v1/auth/refresh", "POST /api/v1/auth/logout",
      "GET /api/v1/me", "POST /api/v1/actions/{name}",
      "GET /api/v1/jobs", "GET /api/v1/jobs/outside", "GET /api/v1/jobs/govt",
      "POST /api/v1/pay/quote", "POST /api/v1/pay/start", "POST /api/v1/pay/utr",
      "GET|PUT|DELETE /api/v1/files/{id}", "POST /api/v1/resume/parse", "GET /api/v1/public/resume/{code}",
    ],
    actions: ACTION_NAMES,
  });
}
