import { NextResponse } from 'next/server';
import { getAllArtists } from '@/services/v2-database';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 100;
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;

    const artists = await getAllArtists();
    const start = (page - 1) * limit;
    const paginated = artists.slice(start, start + limit);

    return NextResponse.json({
      success: true,
      total: artists.length,
      page,
      limit,
      data: paginated
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
