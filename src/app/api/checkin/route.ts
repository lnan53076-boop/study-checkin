import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createCheckin, getCheckinsByMonth } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 });
    }

    const { content, duration, mood } = await req.json();
    const today = (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })();

    const id = uuid();
    await createCheckin(id, user.id, today, content || '', duration || 0, mood || '');

    return NextResponse.json({ ok: true, id });
  } catch (e: any) {
    if (e.message === 'already_checked_in') {
      return NextResponse.json({ error: '今天已经打卡过了' }, { status: 400 });
    }
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()));
  const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1));

  const checkins = await getCheckinsByMonth(user.id, year, month);
  return NextResponse.json({ checkins });
}
