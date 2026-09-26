import { NextResponse } from 'next/server';
import { getWorkById, getWorkBySlug, getRecordingsForWork, getLyricsForWork, getSourcesForEntity } from '@/services/v2-database';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const work = (await getWorkById(id)) || (await getWorkBySlug(id));

    if (!work) {
      return NextResponse.json({ success: false, error: 'Work not found' }, { status: 404 });
    }

    const [recordings, lyrics, sources] = await Promise.all([
      getRecordingsForWork(work.id),
      work.lyrics_id ? getLyricsForWork(work.lyrics_id) : Promise.resolve(null),
      getSourcesForEntity(work.source_ids || [])
    ]);

    return NextResponse.json({
      success: true,
      data: {
        ...work,
        recordings,
        lyrics,
        sources
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
