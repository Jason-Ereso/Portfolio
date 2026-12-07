import { NextResponse, type NextRequest } from 'next/server';

/**
 * Public write endpoints accept only same-origin JSON. Blocks cross-site form posts
 * (which can't send application/json without a CORS preflight) and foreign Origins.
 */
export function guardWrite(req: NextRequest): NextResponse | null {
  // Without a salt, stored IP hashes could be reversed by hashing every IPv4 address. Refuse instead.
  if (process.env.NODE_ENV === 'production' && !process.env.IP_SALT)
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
    return NextResponse.json({ error: 'unsupported_media_type' }, { status: 415 });
  const origin = req.headers.get('origin');
  if (origin) {
    let host: string | null = null;
    try { host = new URL(origin).host; } catch { /* malformed */ }
    if (host !== (req.headers.get('host') ?? req.nextUrl.host))
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  return null;
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const v = await req.json();
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
