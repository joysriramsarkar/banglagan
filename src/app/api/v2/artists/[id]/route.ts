import { NextResponse } from 'next/server';
import { getArtistById, getWorksByArtist, getSourcesForEntity } from '@/services/v2-database';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const artist = await getArtistById(id);

    if (!artist) {
      return NextResponse.json({ success: false, error: 'Artist not found' }, { status: 404 });
    }

    const [works, sources] = await Promise.all([
      getWorksByArtist(artist.id),
      getSourcesForEntity(artist.source_ids || [])
    ]);

    return NextResponse.json({
      success: true,
      data: {
        ...artist,
        works,
        sources
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
