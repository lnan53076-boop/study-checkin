import { NextResponse } from 'next/server';
import { getAllUsers } from '@/lib/db';

export async function GET() {
  const users = getAllUsers();
  return NextResponse.json({ users });
}
