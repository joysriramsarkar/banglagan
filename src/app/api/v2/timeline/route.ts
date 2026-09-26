import { NextResponse } from 'next/server';
import { getTimelineData, getPlatformStats } from '@/services/v2-database';

export async function GET() {
  try {
    const [timeline, stats] = await Promise.all([
      getTimelineData(),
      getPlatformStats()
    ]);
    return NextResponse.json({ success: true, data: { timeline, stats } });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
