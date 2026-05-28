import { cookies } from 'next/headers';
import { getUserById } from './db';

const SESSION_COOKIE = 'study_checkin_user';

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!userId) return null;

  const user = await getUserById(userId);
  if (!user) return null;

  const { password: _, ...safeUser } = user;
  return safeUser;
}

export function setSessionCookie(userId: string): string {
  return `${SESSION_COOKIE}=${userId}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${60 * 60 * 24 * 30}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
}
