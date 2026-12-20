// Helpers for the phone app API (/api/v1). Same data and rules as the website; login is a bearer token instead of a cookie.
import { NextResponse } from "next/server";
import { currentSession } from "./api";
import type { SessionRec } from "./auth";

export const API_VERSION = "1.0.0";

const headers = { "cache-control": "no-store", "x-api-version": API_VERSION };
export const ok = (data: Record<string, unknown> = {}, status = 200) => NextResponse.json({ ok: true, ...data }, { status, headers });
export const err = (error: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ ok: false, error, ...extra }, { status, headers });

/** The app's logged-in account, or undefined. A verified email with no account yet has a session but no id. */
export const appSession = (): Promise<SessionRec | undefined> => currentSession();

export const readBody = async (req: Request) => (await req.json().catch(() => ({}))) as Record<string, unknown>;
