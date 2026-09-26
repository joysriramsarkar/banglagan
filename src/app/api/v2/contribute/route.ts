import { NextResponse } from 'next/server';
import { submitContribution, getRecentContributions } from '@/services/v2-database';

export async function GET() {
  try {
    const list = await getRecentContributions();
    return NextResponse.json({ success: true, count: list.length, data: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, target_id, data, contributor_name, contributor_email, notes } = body;

    if (!type || !contributor_name) {
      return NextResponse.json(
        { success: false, error: 'Type and contributor_name are required fields.' },
        { status: 400 }
      );
    }

    const contribution = await submitContribution({
      type: type || 'new_song',
      target_id,
      data: data || {},
      contributor_name,
      contributor_email,
      notes
    });

    return NextResponse.json({
      success: true,
      message: 'আপনার অবদানের জন্য ধন্যবাদ! এটি পর্যালোচনার পর ডেটাবেসে যুক্ত করা হবে।',
      contribution
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
