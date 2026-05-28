import { sql } from '@vercel/postgres';

function getLocalDate(offsetDays: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let dbInitialized = false;

export async function ensureDbInitialized() {
  if (dbInitialized) return;
  await initDb();
  dbInitialized = true;
}

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(20) NOT NULL UNIQUE,
      avatar TEXT DEFAULT '',
      password TEXT NOT NULL,
      streak_count INTEGER DEFAULT 0,
      longest_streak INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS checkins (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) NOT NULL,
      date DATE NOT NULL,
      content TEXT DEFAULT '',
      duration INTEGER DEFAULT 0,
      mood VARCHAR(50) DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(user_id, date)
    )
  `;
}

// User operations
export async function createUser(id: string, name: string, password: string) {
  await ensureDbInitialized();
  return sql`INSERT INTO users (id, name, password) VALUES (${id}, ${name}, ${password})`;
}

export async function getUserByName(name: string) {
  await ensureDbInitialized();
  const result = await sql`SELECT * FROM users WHERE name = ${name}`;
  return result.rows[0] as DbUser | undefined;
}

export async function getUserById(id: string) {
  await ensureDbInitialized();
  const result = await sql`SELECT * FROM users WHERE id = ${id}`;
  return result.rows[0] as DbUser | undefined;
}

export async function getAllUsers() {
  await ensureDbInitialized();
  const result = await sql`SELECT id, name, avatar, streak_count, longest_streak, created_at FROM users ORDER BY streak_count DESC`;
  return result.rows as DbUserPublic[];
}

// Checkin operations
export async function createCheckin(id: string, userId: string, date: string, content: string, duration: number, mood: string) {
  await ensureDbInitialized();

  const existing = await sql`SELECT id FROM checkins WHERE user_id = ${userId} AND date = ${date}`;
  if (existing.rows.length > 0) {
    throw new Error('already_checked_in');
  }

  const result = await sql`
    INSERT INTO checkins (id, user_id, date, content, duration, mood)
    VALUES (${id}, ${userId}, ${date}, ${content}, ${duration}, ${mood})
  `;

  await updateStreak(userId, date);

  return result;
}

export async function getTodayCheckin(userId: string) {
  await ensureDbInitialized();
  const today = getLocalDate();
  const result = await sql`SELECT * FROM checkins WHERE user_id = ${userId} AND date = ${today}`;
  return result.rows[0] as DbCheckin | undefined;
}

export async function getCheckinsByMonth(userId: string, year: number, month: number) {
  await ensureDbInitialized();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const result = await sql`
    SELECT * FROM checkins WHERE user_id = ${userId} AND date::text LIKE ${prefix + '%'} ORDER BY date
  `;
  return result.rows as DbCheckin[];
}

export async function getRecentCheckins(limit: number = 20) {
  await ensureDbInitialized();
  const result = await sql`
    SELECT c.*, u.name as user_name, u.avatar as user_avatar
    FROM checkins c
    JOIN users u ON c.user_id = u.id
    ORDER BY c.created_at DESC
    LIMIT ${limit}
  `;
  return result.rows as (DbCheckin & { user_name: string; user_avatar: string })[];
}

async function updateStreak(userId: string, todayDate: string) {
  const yesterday = getLocalDate(-1);

  const yesterdayCheckin = await sql`SELECT id FROM checkins WHERE user_id = ${userId} AND date = ${yesterday}`;

  const user = await getUserById(userId);
  if (!user) return;

  let newStreak: number;
  if (yesterdayCheckin.rows.length > 0) {
    newStreak = user.streak_count + 1;
  } else {
    newStreak = 1;
  }

  const newLongest = Math.max(user.longest_streak, newStreak);

  await sql`UPDATE users SET streak_count = ${newStreak}, longest_streak = ${newLongest} WHERE id = ${userId}`;
}

export async function getUserStats(userId: string) {
  await ensureDbInitialized();
  const totalResult = await sql`SELECT COUNT(*) as count FROM checkins WHERE user_id = ${userId}`;
  const totalDurationResult = await sql`SELECT COALESCE(SUM(duration), 0) as total FROM checkins WHERE user_id = ${userId}`;
  const user = await getUserById(userId);

  return {
    totalCheckins: Number(totalResult.rows[0].count),
    totalMinutes: Number(totalDurationResult.rows[0].total),
    currentStreak: user?.streak_count || 0,
    longestStreak: user?.longest_streak || 0,
  };
}

// Types
export interface DbUser {
  id: string;
  name: string;
  avatar: string;
  password: string;
  streak_count: number;
  longest_streak: number;
  created_at: string;
}

export interface DbUserPublic {
  id: string;
  name: string;
  avatar: string;
  streak_count: number;
  longest_streak: number;
  created_at: string;
}

export interface DbCheckin {
  id: string;
  user_id: string;
  date: string;
  content: string;
  duration: number;
  mood: string;
  created_at: string;
}
