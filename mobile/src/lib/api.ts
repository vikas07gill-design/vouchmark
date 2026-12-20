// Talks to the CareerChinta server (/api/v1). The address comes from app.json -> expo.extra.apiUrl.
import Constants from "expo-constants";
import { getToken } from "./store";

export const API_URL: string = (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://careerchinta.com";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function api<T = Record<string, unknown>>(path: string, body?: unknown, method?: string): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("No internet connection. Please try again.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok || data.ok === false) throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  return data as T;
}

/** Run one action on the server (same names as the website, e.g. applyToJob). */
export const act = <T = unknown>(name: string, ...args: unknown[]) => api<{ value: T }>(`/actions/${name}`, { args });
