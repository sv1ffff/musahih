import { getRequestContext } from '@cloudflare/next-on-pages';

export const runtime = 'edge';

const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

function makeCode(): string {
  const bytes = new Uint8Array(7);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

type Body = { original?: string; corrected?: string; score?: number; edits?: number };

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ ok: false, error: 'bad-json' }, { status: 400 });
  }

  const original = (body.original ?? '').trim();
  const corrected = (body.corrected ?? '').trim();
  if (original.length < 20 || corrected.length < 20) {
    return Response.json({ ok: false, error: 'short' }, { status: 400 });
  }
  if (original.length > 8000 || corrected.length > 8000) {
    return Response.json({ ok: false, error: 'long' }, { status: 400 });
  }

  const score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
  const edits = Math.max(0, Math.min(999, Math.round(Number(body.edits) || 0)));

  try {
    const { env } = getRequestContext();
    const db = (env as { DB?: D1Database }).DB;
    if (!db) return Response.json({ ok: false, error: 'no-db' }, { status: 503 });

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const code = makeCode();
      const exists = await db.prepare('SELECT 1 FROM checks WHERE code = ?').bind(code).first();
      if (exists) continue;
      await db
        .prepare('INSERT INTO checks (code, original, corrected, score, edits) VALUES (?, ?, ?, ?, ?)')
        .bind(code, original, corrected, score, edits)
        .run();
      return Response.json({ ok: true, code, url: `https://musahih.saiff.cyou/s/${code}` });
    }
    return Response.json({ ok: false, error: 'collision' }, { status: 500 });
  } catch {
    return Response.json({ ok: false, error: 'db' }, { status: 500 });
  }
}
