import { NextResponse } from 'next/server';
import { searchV2 } from '@/services/v2-database';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    
    if (!query.trim()) {
      return NextResponse.json({ success: true, count: 0, data: [] });
    }

    const results = await searchV2(query);
    return NextResponse.json({
      success: true,
      query,
      count: results.length,
      data: results
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
