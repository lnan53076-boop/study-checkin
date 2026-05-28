import BetterSqlite3 from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'study.db');

let db: BetterSqlite3.Database;

function getLocalDate(offsetDays: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDb(): BetterSqlite3.Database {
  if (!db) {
    db = new BetterSqlite3(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initDb(db);
  }
  return db;
}

function initDb(db: BetterSqlite3.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      avatar TEXT DEFAULT '',
      password TEXT NOT NULL,
      streak_count INTEGER DEFAULT 0,
      longest_streak INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      content TEXT DEFAULT '',
      duration INTEGER DEFAULT 0,
      mood TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(user_id, date)
    );
  `);
}

// User operations
export function createUser(id: string, name: string, password: string) {
  return getDb().prepare(
    'INSERT INTO users (id, name, password) VALUES (?, ?, ?)'
  ).run(id, name, password);
}

export function getUserByName(name: string) {
  return getDb().prepare('SELECT * FROM users WHERE name = ?').get(name) as DbUser | undefined;
}

export function getUserById(id: string) {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as DbUser | undefined;
}

export function getAllUsers() {
  return getDb().prepare('SELECT id, name, avatar, streak_count, longest_streak, created_at FROM users ORDER BY streak_count DESC').all() as DbUserPublic[];
}

// Checkin operations
export function createCheckin(id: string, userId: string, date: string, content: string, duration: number, mood: string) {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM checkins WHERE user_id = ? AND date = ?').get(userId, date);
  if (existing) {
    throw new Error('already_checked_in');
  }

  const result = db.prepare(
    'INSERT INTO checkins (id, user_id, date, content, duration, mood) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, userId, date, content, duration, mood);

  updateStreak(userId, date);

  return result;
}

export function getTodayCheckin(userId: string) {
  const today = getLocalDate();
  return getDb().prepare('SELECT * FROM checkins WHERE user_id = ? AND date = ?').get(userId, today) as DbCheckin | undefined;
}

export function getCheckinsByMonth(userId: string, year: number, month: number) {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return getDb().prepare(
    "SELECT * FROM checkins WHERE user_id = ? AND date LIKE ? || '%' ORDER BY date"
  ).all(userId, prefix) as DbCheckin[];
}

export function getRecentCheckins(limit: number = 20) {
  return getDb().prepare(`
    SELECT c.*, u.name as user_name, u.avatar as user_avatar
    FROM checkins c
    JOIN users u ON c.user_id = u.id
    ORDER BY c.created_at DESC
    LIMIT ?
  `).all(limit) as (DbCheckin & { user_name: string; user_avatar: string })[];
}

function updateStreak(userId: string, todayDate: string) {
  const db = getDb();
  const yesterday = getLocalDate(-1);

  const yesterdayCheckin = db.prepare(
    'SELECT id FROM checkins WHERE user_id = ? AND date = ?'
  ).get(userId, yesterday);

  const user = getUserById(userId);
  if (!user) return;

  let newStreak: number;
  if (yesterdayCheckin) {
    newStreak = user.streak_count + 1;
  } else {
    newStreak = 1;
  }

  const newLongest = Math.max(user.longest_streak, newStreak);

  db.prepare(
    'UPDATE users SET streak_count = ?, longest_streak = ? WHERE id = ?'
  ).run(newStreak, newLongest, userId);
}

export function getUserStats(userId: string) {
  const db = getDb();
  const total = db.prepare('SELECT COUNT(*) as count FROM checkins WHERE user_id = ?').get(userId) as { count: number };
  const totalDuration = db.prepare('SELECT COALESCE(SUM(duration), 0) as total FROM checkins WHERE user_id = ?').get(userId) as { total: number };
  const user = getUserById(userId);

  return {
    totalCheckins: total.count,
    totalMinutes: totalDuration.total,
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
