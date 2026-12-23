import { NextResponse, type NextRequest } from "next/server";
import { DOMAIN } from "@/lib/config";
import { OWNER_COOKIE, ownerToken } from "@/lib/ownerAuth";

export async function middleware(req: NextRequest) {
  // One address for the whole site: www goes to the plain domain, so Google doesn't see two copies.
  // no-store, so Hostinger's CDN can never keep this redirect and serve it on the plain domain.
  if (req.headers.get("host") === `www.${DOMAIN}`) {
    const res = NextResponse.redirect(`https://${DOMAIN}${req.nextUrl.pathname}${req.nextUrl.search}`, 308);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  }

  // Server-side lock: /admin pages are only served to a browser holding the owner cookie.
  const c = req.cookies.get(OWNER_COOKIE)?.value;
  if (!c || c !== (await ownerToken())) {
    const url = req.nextUrl.clone();
    url.pathname = "/owner";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: [
    "/admin", "/admin/:path*",
    // Every www page. /api is left out so a www page that is already open keeps working until it is reloaded.
    { source: "/((?!api/).*)", has: [{ type: "host", value: "www.careerchinta.com" }] },
  ],
  runtime: "nodejs",
};
