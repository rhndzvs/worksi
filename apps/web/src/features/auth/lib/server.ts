import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "../types";
import { getSafeRedirectPath } from "./redirect";

const SESSION_COOKIE_NAME = "worksi_session";
const SERVER_API_BASE_URL = (
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:8000"
).replace(/\/$/, "");

export async function getServerUser(): Promise<User | null> {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return null;
  }

  const response = await fetch(`${SERVER_API_BASE_URL}/api/v1/auth/me`, {
    headers: {
      Cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionToken)}`,
    },
    cache: "no-store",
  });
  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error("Unable to verify the current Worksi session.");
  }
  return (await response.json()) as User;
}

export async function requireUser(destination: string): Promise<User> {
  const user = await getServerUser();
  if (!user) {
    redirect(
      `/login?next=${encodeURIComponent(getSafeRedirectPath(destination))}`,
    );
  }
  return user;
}
