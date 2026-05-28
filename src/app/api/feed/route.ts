import { NextResponse } from 'next/server';
import { getRecentCheckins } from '@/lib/db';

export async function GET() {
  const feed = await getRecentCheckins(30);
  return NextResponse.json({ feed });
}
