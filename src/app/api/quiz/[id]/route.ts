import { NextResponse } from 'next/server';

// This route is intentionally kept minimal.
// Quiz data for the share page is now fetched directly 
// from the client-side Firebase SDK to avoid firebase-admin
// credential issues. This file can be removed if not needed.
export async function GET() {
  return NextResponse.json(
    { error: 'This endpoint is deprecated. Quiz data is fetched client-side.' },
    { status: 410 }
  );
}
