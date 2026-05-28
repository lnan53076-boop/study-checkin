import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { createUser, getUserByName } from '@/lib/db';
import { setSessionCookie } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { name, password } = await req.json();

    if (!name || !password) {
      return NextResponse.json({ error: '请输入昵称和密码' }, { status: 400 });
    }
    if (name.length > 20) {
      return NextResponse.json({ error: '昵称不能超过20个字符' }, { status: 400 });
    }

    const existing = await getUserByName(name);
    if (existing) {
      if (existing.password !== password) {
        return NextResponse.json({ error: '密码错误' }, { status: 401 });
      }
      return NextResponse.json(
        { user: { id: existing.id, name: existing.name } },
        { headers: { 'Set-Cookie': setSessionCookie(existing.id) } }
      );
    }

    const id = uuid();
    await createUser(id, name, password);

    return NextResponse.json(
      { user: { id, name } },
      { headers: { 'Set-Cookie': setSessionCookie(id) } }
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
