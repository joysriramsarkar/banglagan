import { NextResponse } from 'next/server';
import { searchAllV2 } from '@/services/v2-database';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    if (!query.trim()) {
      return NextResponse.json({ success: true, count: 0, data: [], artists: [], albums: [] });
    }

    const { works, artists, albums } = await searchAllV2(query);
    return NextResponse.json({
      success: true,
      query,
      count: works.length,
      data: works,
      artists,
      albums,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
