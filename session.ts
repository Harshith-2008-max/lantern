import { cookies } from "next/headers";

export const SESSION_COOKIE = "lantern_member";

export async function getSessionMemberId(): Promise<number | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

export async function setSessionMemberId(id: number | null) {
  const store = await cookies();
  if (id === null) {
    store.delete(SESSION_COOKIE);
    return;
  }
  store.set(SESSION_COOKIE, String(id), {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 90,
  });
}
