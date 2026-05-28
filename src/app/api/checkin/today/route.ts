import { NextResponse } from 'next/server';
import { getTodayCheckin } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const checkin = await getTodayCheckin(user.id);
  return NextResponse.json({ checkin });
}
