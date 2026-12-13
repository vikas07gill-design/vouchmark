import { NextResponse, type NextRequest } from "next/server";
import { OWNER_COOKIE, ownerToken } from "@/lib/ownerAuth";

// Server-side lock: /admin pages are only served to a browser holding the owner cookie.
export async function middleware(req: NextRequest) {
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

export const config = { matcher: ["/admin", "/admin/:path*"], runtime: "nodejs" };
