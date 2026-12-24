import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRequestContext } from '@cloudflare/next-on-pages';
import type { Metadata } from 'next';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

type Row = {
  original: string;
  corrected: string;
  score: number;
  edits: number;
  created_at: string;
};

const AR = '٠١٢٣٤٥٦٧٨٩';
const toAr = (v: number | string) => String(v).replace(/[0-9]/g, (d) => AR[Number(d)]);

type CacheStore = {
  match: (request: string) => Promise<Response | undefined>;
  put: (request: string, response: Response) => Promise<void>;
};

type Loaded = { row: Row | null; failed: boolean };

// A shared link should not read the database on every view: the free D1 tier
// caps row reads per day. Cached at the edge for a day, and a database failure
// renders a short notice instead of a server error.
async function load(code: string): Promise<Loaded> {
  const store = (globalThis as { caches?: { default?: CacheStore } }).caches?.default;
  const cacheUrl = `https://musahih.saiff.cyou/__cache/s/${encodeURIComponent(code)}`;

  if (store) {
    try {
      const hit = await store.match(cacheUrl);
      if (hit) return { row: ((await hit.json()) as Row | null) ?? null, failed: false };
    } catch {
      /* cache miss */
    }
  }

  try {
    const { env } = getRequestContext();
    const db = (env as { DB?: D1Database }).DB;
    if (!db) return { row: null, failed: true };
    const row = await db
      .prepare('SELECT original, corrected, score, edits, created_at FROM checks WHERE code = ?')
      .bind(code)
      .first();
    const value = (row as Row | null) ?? null;
    if (store) {
      try {
        await store.put(
          cacheUrl,
          new Response(JSON.stringify(value), {
            headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' },
          }),
        );
      } catch {
        /* storing is best effort */
      }
    }
    return { row: value, failed: false };
  } catch {
    return { row: null, failed: true };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const { row } = await load(code);
  if (!row) return { title: 'تصحيح مش موجود' };
  return {
    title: `تصحيح محفوظ — درجة ${toAr(row.score)}/١٠٠`,
    description: row.corrected.slice(0, 150),
    robots: { index: false, follow: false },
  };
}

export default async function SharePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { row, failed } = await load(code);
  if (failed) {
    return (
      <>
        <header className="top">
          <div className="wrap top-in">
            <Link href="/" className="brand" aria-label="مُصحّح — الصفحة الرئيسية">
              <span className="brand-word">مُصحّح</span>
            </Link>
          </div>
        </header>
        <main className="wrap">
          <section className="result">
            <p style={{ padding: '24px 0', lineHeight: 1.9 }}>
              اللينك مش متاح دلوقتي. جرّب تحديث الصفحة بعد شوية، أو صحّح فقرة جديدة من{' '}
              <Link href="/" style={{ textDecoration: 'underline' }}>
                الصفحة الرئيسية
              </Link>
              .
            </p>
          </section>
        </main>
      </>
    );
  }
  if (!row) notFound();

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <Link href="/" className="brand" aria-label="مُصحّح — الصفحة الرئيسية">
            <span className="brand-word">مُصحّح</span>
            <svg className="brand-mark" viewBox="0 0 120 8" aria-hidden="true" focusable="false">
              <path d="M2 5c14-4 26 3 40 0s26-4 38 0 22 2 38-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </Link>
          <span className="top-host">musahih.saiff.cyou/s/{code}</span>
        </div>
      </header>

      <main className="wrap">
        <section className="result">
          <div className="result-head">
            <div className="score">
              <div className="score-num">
                {toAr(row.score)}
                <span className="score-of">/١٠٠</span>
              </div>
              <div className="score-meta">
                <div className="score-bar">
                  <span className="score-fill" style={{ width: `${row.score}%` }} />
                </div>
                <p className="score-cap">
                  درجة الوضوح — {toAr(row.edits)} تصحيح محفوظ في {toAr(row.created_at.slice(0, 10))}
                </p>
              </div>
            </div>
            <div className="result-actions">
              <Link className="ghost" href="/">
                صحّح فقرة تانية
              </Link>
            </div>
          </div>

          <div className="cols">
            <article className="col">
              <h2 className="col-title">المصحَّح</h2>
              <div className="paper-block fixed">{row.corrected}</div>
            </article>
            <article className="col">
              <h2 className="col-title">الأصل</h2>
              <div className="paper-block was">{row.original}</div>
            </article>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-in">
          <div>
            <span className="foot-brand">مُصحّح</span>
            <span className="foot-line">اللينك ده اتعمل بكود مشاركة من صاحب الفقرة.</span>
          </div>
          <div className="foot-links">
            <a href="https://github.com/sv1ffff/musahih" target="_blank" rel="noreferrer">
              الكود على GitHub
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
