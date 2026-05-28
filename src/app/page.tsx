'use client';

import { useState, useEffect, useCallback } from 'react';

// ========== Types ==========
interface User {
  id: string;
  name: string;
  streak_count?: number;
  longest_streak?: number;
}

interface Checkin {
  id: string;
  user_id: string;
  date: string;
  content: string;
  duration: number;
  mood: string;
  created_at: string;
  user_name?: string;
}

interface Stats {
  totalCheckins: number;
  totalMinutes: number;
  currentStreak: number;
  longestStreak: number;
}

// ========== API helpers ==========
const api = {
  async post(url: string, body?: any) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  },
  async get(url: string) {
    const res = await fetch(url);
    return res.json();
  },
};

// ========== Mood options ==========
const MOODS = [
  { value: 'great', label: '超棒', emoji: '😄' },
  { value: 'good', label: '不错', emoji: '🙂' },
  { value: 'normal', label: '一般', emoji: '😐' },
  { value: 'tired', label: '疲惫', emoji: '😴' },
  { value: 'struggle', label: '艰难', emoji: '😤' },
];

// ========== Daily quotes ==========
const DAILY_QUOTES = [
  '顶刊在向你招手，今天也要加油写！',
  '论文不是一天写完的，但每天都要写一点。',
  '你不是在改论文，你是在让论文变得更好。',
  '导师说的对的时候很多，加油干！',
  '写论文就像跑马拉松，坚持就是胜利。',
  '引用文献不要偷懒，审稿人盯着呢。',
  '实验结果不理想？那叫"有待进一步探索"。',
  '今天不写论文，明天论文写你。',
  '数据不会骗人，但图表可以更美观。',
  '投稿被拒？恭喜你获得了宝贵的审稿意见。',
  'Research is what I\'m doing when I don\'t know what I\'m doing. — Wernher von Braun',
  'The best time to plant a tree was 20 years ago. The second best time is now.',
  '毕业论文：从入门到…再入门。',
  '你的参考文献列表比你的社交列表还长。',
  '博士生涯：读万卷书，改千遍稿，发百篇文。',
  '今天也是元气满满搞科研的一天！',
  'Research is to see what everybody else has seen, and to think what nobody else has thought.',
  '没有数据的夜晚是不完整的。',
  'You don\'t have to be great to start, but you have to start to be great.',
  '每一个你不起舞的日子，都是对生命的辜负。起来写论文！',
  '审稿人：minor revision → 三个月后 → 大改。',
  'PhD: Pour heart and soul into the Dissertation.',
  '今天的努力是明天顶刊的基石。',
  '人生苦短，我用 LaTeX。',
  '读博使我快乐，发论文使我更快乐。',
  '实验做不完？没事，论文也写不完。',
  '科研的道路上，你并不孤单，还有导师在催你。',
  '一篇论文改十遍，审稿人会觉得你很认真。',
  '不要问你的论文能为你做什么，问你能为你的论文做什么。',
  'The expert in anything was once a beginner. — Helen Hayes',
  '你的终点线是别人的起跑线——所以别停！',
];

function getDailyQuote() {
  const today = new Date();
  const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
  return DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length];
}

function getGraduationCountdown() {
  const gradDate = new Date('2028-04-30');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = gradDate.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diff / 86400000));
}

// ========== Main App ==========
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<'home' | 'checkin' | 'feed' | 'leaderboard' | 'profile'>('home');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/auth/me').then(data => {
      if (data.user) setUser(data.user);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="page-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>📚</div>
        <div style={{ color: 'var(--color-text-secondary)' }}>加载中...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <div className="page-container">
      <Header user={user} onLogout={() => { setUser(null); setPage('home'); }} />
      <main style={{ flex: 1 }}>
        {page === 'home' && <HomePage user={user} onNavigate={setPage} />}
        {page === 'checkin' && <CheckinPage user={user} onDone={() => setPage('home')} />}
        {page === 'feed' && <FeedPage />}
        {page === 'leaderboard' && <LeaderboardPage />}
        {page === 'profile' && <ProfilePage user={user} />}
      </main>
      <NavBar page={page} onNavigate={setPage} />
    </div>
  );
}

// ========== Login Page ==========
function LoginPage({ onLogin }: { onLogin: (u: User) => void }) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const data = await api.post('/api/auth', { name, password });
      if (data.error) {
        setError(data.error);
      } else {
        onLogin(data.user);
      }
    } catch {
      setError('网络错误，请重试');
    }
  }

  return (
    <div className="page-container" style={{ justifyContent: 'center', padding: '24px' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ fontSize: 64, marginBottom: 12 }}>🎓</div>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>学霸打卡</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 15 }}>
          和博士同学一起每天打卡学习
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <input
          type="text"
          placeholder="输入你的昵称"
          value={name}
          onChange={e => setName(e.target.value)}
          maxLength={20}
          required
        />
        <input
          type="password"
          placeholder="输入密码"
          value={password}
          onChange={e => setPassword(e.target.value)}
          minLength={1}
          required
        />
        {error && <div style={{ color: 'var(--color-danger)', fontSize: 14, textAlign: 'center' }}>{error}</div>}
        <button type="submit" className="btn-primary">
          {isRegister ? '注册并登录' : '登录 / 注册'}
        </button>
        <p
          style={{ textAlign: 'center', fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 4 }}
          onClick={() => setIsRegister(!isRegister)}
        >
          {isRegister ? '已有账号？点击登录' : '没有账号？输入昵称密码即可注册'}
        </p>
      </form>
    </div>
  );
}

// ========== Header ==========
function Header({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <div style={{
      padding: '16px 20px',
      background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
      color: 'white',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 24 }}>🎓</span>
        <span style={{ fontWeight: 600, fontSize: 18 }}>学霸打卡</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 14, opacity: 0.9 }}>{user.name}</span>
        <button
          onClick={onLogout}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: 'white',
            borderRadius: 8,
            padding: '4px 10px',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          退出
        </button>
      </div>
    </div>
  );
}

// ========== Home Page ==========
function HomePage({ user, onNavigate }: { user: User; onNavigate: (p: any) => void }) {
  const [todayCheckin, setTodayCheckin] = useState<Checkin | null | false>(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [monthCheckins, setMonthCheckins] = useState<Checkin[]>([]);

  useEffect(() => {
    api.get('/api/checkin/today').then(data => setTodayCheckin(data.checkin || null));
    api.get('/api/stats').then(data => setStats(data.stats));
    const now = new Date();
    api.get(`/api/checkin?year=${now.getFullYear()}&month=${now.getMonth() + 1}`).then(data => setMonthCheckins(data.checkins || []));
  }, []);

  const checkedDays = new Set(monthCheckins.map((c: Checkin) => parseInt(c.date.split('-')[2])));

  return (
    <div className="animate-slide-up">
      {/* Graduation Countdown */}
      <div className="card" style={{
        marginTop: 16,
        background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
        border: 'none',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 14, color: '#92400e', marginBottom: 4 }}>🎓 距离毕业（2028.04.30）还有</div>
        <div style={{ fontSize: 36, fontWeight: 800, color: '#b45309' }}>
          {getGraduationCountdown()}
          <span style={{ fontSize: 14, fontWeight: 400 }}> 天</span>
        </div>
      </div>

      {/* Daily Quote */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)',
        border: 'none',
      }}>
        <div style={{ fontSize: 14, color: '#6d28d9', marginBottom: 6 }}>💬 今日热语</div>
        <div style={{ fontSize: 15, lineHeight: 1.6, color: '#5b21b6', fontWeight: 500 }}>
          {getDailyQuote()}
        </div>
      </div>

      {/* Today Status */}
      <div className="card" style={{ textAlign: 'center' }}>
        {todayCheckin === false ? (
          <div style={{ padding: 20 }}>加载中...</div>
        ) : todayCheckin ? (
          <div className="checkin-success">
            <div style={{ fontSize: 48, marginBottom: 8 }}>✅</div>
            <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>今日已打卡</div>
            {todayCheckin.content && (
              <div style={{ color: 'var(--color-text-secondary)', fontSize: 14, marginTop: 8 }}>
                {todayCheckin.content}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="streak-fire" style={{ fontSize: 48, marginBottom: 8 }}>📝</div>
            <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>今天还没打卡</div>
            <button className="btn-primary" onClick={() => onNavigate('checkin')}>
              立即打卡
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      {stats && (
        <div className="card">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
            <StatItem label="连续天数" value={stats.currentStreak} unit="天" highlight />
            <StatItem label="最长连续" value={stats.longestStreak} unit="天" />
            <StatItem label="累计打卡" value={stats.totalCheckins} unit="天" />
            <StatItem label="学习时长" value={Math.round(stats.totalMinutes / 60)} unit="小时" />
          </div>
        </div>
      )}

      {/* Calendar */}
      <div className="card">
        <Calendar checkedDays={checkedDays} />
      </div>
    </div>
  );
}

function StatItem({ label, value, unit, highlight }: { label: string; value: number; unit: string; highlight?: boolean }) {
  return (
    <div>
      <div style={{
        fontSize: highlight ? 28 : 22,
        fontWeight: 700,
        color: highlight ? 'var(--color-primary)' : 'var(--color-text)',
      }}>
        {value}
        <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-text-secondary)' }}>{unit}</span>
      </div>
      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>{label}</div>
    </div>
  );
}

// ========== Calendar ==========
function Calendar({ checkedDays }: { checkedDays: Set<number> }) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

  const cells = [];
  // Empty cells for days before the first
  for (let i = 0; i < firstDay; i++) {
    cells.push(<div key={`e${i}`} />);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isChecked = checkedDays.has(d);
    const isToday = d === today;
    const isFuture = d > today;
    cells.push(
      <div
        key={d}
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 14,
          fontWeight: isToday ? 700 : 400,
          background: isChecked
            ? 'linear-gradient(135deg, #6366f1, #4f46e5)'
            : isToday
            ? 'rgba(99, 102, 241, 0.1)'
            : 'transparent',
          color: isChecked ? 'white' : isFuture ? 'var(--color-text-secondary)' : 'var(--color-text)',
          border: isToday && !isChecked ? '2px solid var(--color-primary)' : 'none',
        }}
      >
        {d}
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>
        {year}年 {monthNames[month]}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center' }}>
        {['日', '一', '二', '三', '四', '五', '六'].map(d => (
          <div key={d} style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 4 }}>{d}</div>
        ))}
        {cells}
      </div>
    </div>
  );
}

// ========== Checkin Page ==========
function CheckinPage({ user, onDone }: { user: User; onDone: () => void }) {
  const [content, setContent] = useState('');
  const [duration, setDuration] = useState('');
  const [mood, setMood] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await api.post('/api/checkin', {
        content,
        duration: Math.round((parseFloat(duration) || 0) * 60),
        mood,
      });
      if (data.error) {
        setError(data.error);
      } else {
        onDone();
      }
    } catch {
      setError('提交失败，请重试');
    }
    setSubmitting(false);
  }

  return (
    <div className="animate-slide-up" style={{ padding: '16px' }}>
      <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>📝 今日学习打卡</h2>

        {/* Mood Selection */}
        <div>
          <label style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, display: 'block' }}>
            今天感觉如何？
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {MOODS.map(m => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMood(m.value)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: mood === m.value ? '2px solid var(--color-primary)' : '2px solid var(--color-border)',
                  background: mood === m.value ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                  cursor: 'pointer',
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>{m.emoji}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Study Content */}
        <div>
          <label style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, display: 'block' }}>
            今天学了什么？
          </label>
          <textarea
            placeholder="记录一下今天的学习内容、收获或感想..."
            value={content}
            onChange={e => setContent(e.target.value)}
            maxLength={500}
          />
        </div>

        {/* Duration */}
        <div>
          <label style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, display: 'block' }}>
            学习时长（小时）
          </label>
          <input
            type="number"
            placeholder="例如：2.5"
            value={duration}
            onChange={e => setDuration(e.target.value)}
            min={0}
            max={24}
            step={0.5}
          />
        </div>

        {error && <div style={{ color: 'var(--color-danger)', fontSize: 14 }}>{error}</div>}

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? '提交中...' : '✅ 完成打卡'}
        </button>
      </form>
    </div>
  );
}

// ========== Feed Page ==========
function FeedPage() {
  const [feed, setFeed] = useState<(Checkin & { user_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/feed').then(data => {
      setFeed(data.feed || []);
      setLoading(false);
    });
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    api.get('/api/feed').then(data => {
      setFeed(data.feed || []);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-secondary)' }}>加载中...</div>;
  }

  return (
    <div className="animate-slide-up">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 16px 0' }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>📢 学习动态</h2>
        <button onClick={refresh} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', fontSize: 14 }}>
          刷新
        </button>
      </div>

      {feed.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
          暂无动态，快去打卡吧！
        </div>
      ) : (
        feed.map(item => (
          <div key={item.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                  color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, fontWeight: 600,
                }}>
                  {(item.user_name || '?')[0]}
                </div>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{item.user_name}</span>
              </div>
              <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {formatTime(item.created_at)}
              </span>
            </div>
            {item.content && <div style={{ fontSize: 14, marginBottom: 8, lineHeight: 1.6 }}>{item.content}</div>}
            <div style={{ display: 'flex', gap: 12, fontSize: 13, color: 'var(--color-text-secondary)' }}>
              {item.duration > 0 && <span>⏱ {(item.duration / 60).toFixed(1).replace(/\.0$/, '')}小时</span>}
              {item.mood && <span>{MOODS.find(m => m.value === item.mood)?.emoji} {MOODS.find(m => m.value === item.mood)?.label}</span>}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ========== Leaderboard Page ==========
function LeaderboardPage() {
  const [users, setUserList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/leaderboard').then(data => {
      setUserList(data.users || []);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-secondary)' }}>加载中...</div>;
  }

  return (
    <div className="animate-slide-up">
      <div style={{ padding: '16px 16px 0' }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>🏆 打卡排行</h2>
      </div>

      {users.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
          暂无数据
        </div>
      ) : (
        users.map((u, i) => (
          <div key={u.id} className="card" style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: 16,
            background: i === 0 ? 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(79,70,229,0.04))' : undefined,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: i === 0 ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' :
                         i === 1 ? 'linear-gradient(135deg, #94a3b8, #64748b)' :
                         i === 2 ? 'linear-gradient(135deg, #d97706, #b45309)' :
                         'var(--color-border)',
              color: i < 3 ? 'white' : 'var(--color-text-secondary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: i < 3 ? 18 : 14,
            }}>
              {i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{u.name}</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                最长连续 {u.longest_streak} 天
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: i === 0 ? 'var(--color-primary)' : 'var(--color-text)' }}>
                {u.streak_count}
              </div>
              <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>天连续</div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ========== Profile Page ==========
function ProfilePage({ user }: { user: User }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.get('/api/stats').then(data => setStats(data.stats));
  }, []);

  return (
    <div className="animate-slide-up">
      <div className="card" style={{ textAlign: 'center', marginTop: 16 }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'linear-gradient(135deg, #6366f1, #818cf8)',
          color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, fontWeight: 700, margin: '0 auto 12px',
        }}>
          {user.name[0]}
        </div>
        <div style={{ fontSize: 20, fontWeight: 600 }}>{user.name}</div>
      </div>

      {stats && (
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>📊 学习统计</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <ProfileStatRow label="当前连续打卡" value={`${stats.currentStreak} 天`} />
            <ProfileStatRow label="最长连续打卡" value={`${stats.longestStreak} 天`} />
            <ProfileStatRow label="累计打卡天数" value={`${stats.totalCheckins} 天`} />
            <ProfileStatRow label="累计学习时长" value={`${(stats.totalMinutes / 60).toFixed(1).replace(/\.0$/, '')} 小时`} />
            <ProfileStatRow label="平均每次时长" value={stats.totalCheckins > 0 ? `${(stats.totalMinutes / stats.totalCheckins / 60).toFixed(1).replace(/\.0$/, '')} 小时` : '-'} />
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileStatRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>{label}</span>
      <span style={{ fontWeight: 600 }}>{value}</span>
    </div>
  );
}

// ========== Navigation Bar ==========
function NavBar({ page, onNavigate }: { page: string; onNavigate: (p: any) => void }) {
  const items = [
    { id: 'home', label: '首页', icon: '🏠' },
    { id: 'checkin', label: '打卡', icon: '✏️' },
    { id: 'feed', label: '动态', icon: '📢' },
    { id: 'leaderboard', label: '排行', icon: '🏆' },
    { id: 'profile', label: '我的', icon: '👤' },
  ];

  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: 0, right: 0,
      background: 'white',
      borderTop: '1px solid var(--color-border)',
      display: 'flex', justifyContent: 'center',
      maxWidth: 480, margin: '0 auto',
      paddingBottom: 'env(safe-area-inset-bottom)',
      zIndex: 100,
    }}>
      {items.map(item => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.id)}
          style={{
            flex: 1, border: 'none', background: 'none',
            padding: '8px 0', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
            color: page === item.id ? 'var(--color-primary)' : 'var(--color-text-secondary)',
            fontSize: 11, fontWeight: page === item.id ? 600 : 400,
          }}
        >
          <span style={{ fontSize: 20 }}>{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}

// ========== Utils ==========
function formatTime(dateStr: string) {
  const d = new Date(dateStr + (dateStr.includes('Z') || dateStr.includes('+') ? '' : 'Z'));
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}天前`;
  return dateStr.split(' ')[0];
}
