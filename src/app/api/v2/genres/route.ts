import { NextResponse } from 'next/server';
import { getAllGenres } from '@/services/v2-database';

export async function GET() {
  try {
    const genres = await getAllGenres();
    return NextResponse.json({ success: true, data: genres });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
