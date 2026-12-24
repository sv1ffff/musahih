'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import gsap from 'gsap';
import {
  analyze,
  CATEGORIES,
  CATEGORY_META,
  SAMPLE,
  type Analysis,
  type Category,
  type Edit,
} from '../lib/corrections';
import { fileToText } from '../lib/ocr';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toAr = (v: number | string) => String(v).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

const DEFAULT_ON: Category[] = ['hamza', 'spelling', 'taa', 'punctuation', 'spacing'];
const MAX_BYTES = 10 * 1024 * 1024;

type Busy = { label: string; pct: number } | null;
type AiState = { status: 'idle' | 'loading' | 'done' | 'off' | 'error'; text?: string; edits?: Edit[] };

function diffWords(before: string, after: string): Edit[] {
  const a = before.split(/(\s+)/);
  const b = after.split(/(\s+)/);
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: Edit[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  // مقارنة كلمة بكلمة على المحاذاة البسيطة كفاية لعرض الاقتراح
  const wa = before.match(/[^\s]+/g) ?? [];
  const wb = after.match(/[^\s]+/g) ?? [];
  const len = Math.min(wa.length, wb.length);
  for (let k = 0; k < len; k += 1) {
    if (wa[k] !== wb[k]) {
      out.push({
        start: 0,
        end: 0,
        before: wa[k],
        after: wb[k],
        category: 'wording',
        rule: 'ai-wording',
        reason: `صياغة مقترحة: «${wa[k]}» ← «${wb[k]}». النموذج بيقترح، ومش قاعدة ثابتة.`,
      });
    }
  }
  return out.slice(0, 40);
}

function Marked({
  text,
  edits,
  mode,
  active,
  onPick,
}: {
  text: string;
  edits: Edit[];
  mode: 'before' | 'after';
  active: number | null;
  onPick: (i: number | null) => void;
}) {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  edits.forEach((e, i) => {
    if (e.start > cursor) nodes.push(text.slice(cursor, e.start));
    const seg = mode === 'before' ? text.slice(e.start, e.end) : e.after;
    nodes.push(
      <mark
        key={`${mode}-${i}`}
        className={`mk mk-${e.category} ${mode === 'before' ? 'mk-was' : 'mk-fix'} ${active === i ? 'is-on' : ''}`}
        onMouseEnter={() => onPick(i)}
        onMouseLeave={() => onPick(null)}
        onClick={() => onPick(i)}
        title={e.reason}
      >
        {seg}
        <span className="mk-n">{toAr(i + 1)}</span>
      </mark>,
    );
    cursor = e.end;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return <>{nodes}</>;
}

export default function MusahihTool() {
  const [text, setText] = useState('');
  const [enabled, setEnabled] = useState<Category[]>(DEFAULT_ON);
  const [result, setResult] = useState<Analysis | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [share, setShare] = useState<{ status: 'idle' | 'loading' | 'done' | 'error'; url?: string }>({ status: 'idle' });
  const [ai, setAi] = useState<AiState>({ status: 'idle' });
  const [dragging, setDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!heroRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-line', { y: 14, opacity: 0, duration: 0.55, stagger: 0.09, ease: 'power2.out' });
      gsap.from('.hero-tool', { y: 18, opacity: 0, duration: 0.6, delay: 0.18, ease: 'power2.out' });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!result || !resultRef.current) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ctx = gsap.context(() => {
        gsap.from('.result-head', { y: 10, opacity: 0, duration: 0.45, ease: 'power2.out' });
        gsap.from('.mk-fix', { opacity: 0, y: 3, duration: 0.3, stagger: 0.015, delay: 0.1, ease: 'power1.out' });
        gsap.from('.score-fill', { width: 0, duration: 0.8, ease: 'power2.out' });
      }, resultRef);
      resultRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return () => ctx.revert();
    }
    resultRef.current.scrollIntoView({ block: 'start' });
  }, [result]);

  const run = useCallback(
    (raw?: string) => {
      const src = (raw ?? text).trim();
      if (src.length < 10) {
        setError('اكتب فقرة أطول شوية (١٠ حروف على الأقل) أو ارفع صورة.');
        return;
      }
      setError(null);
      setShare({ status: 'idle' });
      setAi({ status: 'idle' });
      setResult(analyze(src, enabled));
    },
    [text, enabled],
  );

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (file.size > MAX_BYTES) {
      setError('الملف أكبر من ١٠ ميجا. صغّره أو صوّر صفحة واحدة بس.');
      return;
    }
    setBusy({ label: 'بجهز الملف…', pct: 2 });
    try {
      const out = await fileToText(file, (label, pct) => setBusy({ label, pct }));
      if (!out || out.length < 10) {
        setError('مقدرتش أطلع نص واضح من الملف. جرّب صورة أوضح أو الصق النص.');
      } else {
        setText(out);
        setResult(analyze(out, enabled));
        setShare({ status: 'idle' });
        setAi({ status: 'idle' });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حصلت مشكلة في قراءة الملف.');
    } finally {
      setBusy(null);
    }
  }, [enabled]);

  const toggle = (c: Category) => {
    setEnabled((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.corrected);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('المتصفح منع النسخ. علّم النص وانسخه بإيدك.');
    }
  };

  const download = () => {
    if (!result) return;
    const blob = new Blob([result.corrected], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'musahih-corrected.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const makeShare = async () => {
    if (!result) return;
    setShare({ status: 'loading' });
    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          original: result.original,
          corrected: result.corrected,
          score: result.score,
          edits: result.edits.length,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (data?.ok && data.url) setShare({ status: 'done', url: data.url });
      else setShare({ status: 'error' });
    } catch {
      setShare({ status: 'error' });
    }
  };

  const askAi = async () => {
    if (!result) return;
    setAi({ status: 'loading' });
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: result.corrected }),
      });
      const data = (await res.json()) as { ok?: boolean; text?: string; error?: string };
      if (data?.ok && data.text) {
        setAi({ status: 'done', text: data.text, edits: diffWords(result.corrected, data.text) });
      } else if (data?.error === 'no-ai') {
        setAi({ status: 'off' });
      } else {
        setAi({ status: 'error' });
      }
    } catch {
      setAi({ status: 'error' });
    }
  };

  const legend = useMemo(
    () => CATEGORIES.filter((c) => c !== 'wording' && result && result.counts[c] > 0),
    [result],
  );

  return (
    <div ref={heroRef}>
      <section className="hero">
        <div className="wrap">
          <h1 className="hero-line">صحّح فقرتك قبل ما تسلّمها</h1>
          <p className="hero-sub hero-line">
            صورة من الدفتر، أو PDF، أو نص ملزوق. تطلعلك الفقرة مصححة جنب الأصل، وكل تصحيح متعلّم بلونه ومكتوب
            جنبه سببه.
          </p>
        </div>
      </section>

      <section className="wrap hero-tool">
        <div className="sheet">
          <div className="sheet-top">
            <span className="sheet-label">الفقرة</span>
            <span className="sheet-hint">الصور بتتقري على جهازك — مفيش رفع لأي سيرفر</span>
          </div>

          <div className="input-grid">
            <div
              className={`drop ${dragging ? 'is-drag' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void handleFile(f);
              }}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
              }}
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFile(f);
                  e.currentTarget.value = '';
                }}
              />
              <p className="drop-title">اسحب صورة الدفتر هنا</p>
              <p className="drop-sub">أو دوس تختار ملف من جهازك</p>
              <p className="drop-meta">PNG · JPG · PDF — لحد ١٠ ميجا</p>
            </div>

            <div className="type-side">
              <textarea
                className="paper-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="أو الصق الفقرة هنا…"
                rows={7}
                spellCheck={false}
                aria-label="نص الفقرة"
              />
              <button type="button" className="linkish" onClick={() => setText(SAMPLE)}>
                جرّب على فقرة فيها أخطاء
              </button>
            </div>
          </div>

          <div className="controls">
            <span className="controls-label">اللي بيتصحح</span>
            <div className="chips">
              {CATEGORIES.filter((c) => c !== 'wording').map((c) => (
                <label key={c} className={`chip ${enabled.includes(c) ? 'is-on' : ''}`}>
                  <input type="checkbox" checked={enabled.includes(c)} onChange={() => toggle(c)} />
                  <span>{CATEGORY_META[c].label}</span>
                </label>
              ))}
            </div>
            <button type="button" className="primary" onClick={() => run()} disabled={!!busy}>
              صحّح الفقرة
            </button>
          </div>

          {busy && (
            <div className="busy" aria-live="polite">
              <div className="busy-bar">
                <span style={{ width: `${busy.pct}%` }} />
              </div>
              <span className="busy-label">
                {busy.label} {toAr(busy.pct)}٪
              </span>
            </div>
          )}
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
        </div>
      </section>

      {result && (
        <section className="wrap result" ref={resultRef} aria-live="polite">
          <div className="result-head">
            <div className="score">
              <div className="score-num">
                {toAr(result.score)}
                <span className="score-of">/١٠٠</span>
              </div>
              <div className="score-meta">
                <div className="score-bar">
                  <span className="score-fill" style={{ width: `${result.score}%` }} />
                </div>
                <p className="score-cap">
                  درجة الوضوح — {toAr(result.edits.length)} تصحيح في {toAr(result.words)} كلمة (يعني{' '}
                  {toAr(Math.round(result.per100))} لكل ١٠٠ كلمة).
                </p>
              </div>
            </div>
            <div className="result-actions">
              <button type="button" className="ghost" onClick={copy}>
                {copied ? 'اتنسخ' : 'نسخ النص'}
              </button>
              <button type="button" className="ghost" onClick={download}>
                تحميل
              </button>
              <button type="button" className="ghost" onClick={makeShare} disabled={share.status === 'loading'}>
                {share.status === 'loading' ? 'بيتعمل…' : 'كود مشاركة'}
              </button>
            </div>
          </div>

          {share.status === 'done' && share.url && (
            <p className="share-line">
              لينك التصحيح:{' '}
              <a href={share.url} target="_blank" rel="noreferrer">
                {share.url.replace('https://', '')}
              </a>
            </p>
          )}
          {share.status === 'error' && <p className="err">مقدرتش أحفظ كود المشاركة دلوقتي.</p>}

          <div className="legend">
            {legend.map((c) => (
              <span key={c} className={`lg lg-${c}`}>
                <i />
                {CATEGORY_META[c].label}
                <em>{toAr(result.counts[c])}</em>
              </span>
            ))}
          </div>

          <div className="cols">
            <article className="col">
              <h2 className="col-title">المصحَّح</h2>
              <div className="paper-block fixed">
                <Marked text={result.corrected} edits={result.edits} mode="after" active={active} onPick={setActive} />
              </div>
            </article>
            <article className="col">
              <h2 className="col-title">الأصل</h2>
              <div className="paper-block was">
                <Marked text={result.original} edits={result.edits} mode="before" active={active} onPick={setActive} />
              </div>
            </article>
          </div>

          {result.edits.length > 0 && (
            <div className="fixes" ref={previewRef}>
              <h2 className="col-title">التصحيحات وسبب كل واحد</h2>
              <ol className="fix-list">
                {result.edits.map((e, i) => (
                  <li
                    key={i}
                    className={`fix-row ${active === i ? 'is-on' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                  >
                    <span className="fix-n">{toAr(i + 1)}</span>
                    <span className="fix-pair">
                      <span className="fix-before">{e.before}</span>
                      <span className="fix-arrow" aria-hidden="true">
                        ←
                      </span>
                      <span className={`fix-after c-${e.category}`}>{e.after.trim() === '' ? '⟨مسافة⟩' : e.after}</span>
                    </span>
                    <span className={`fix-tag c-${e.category}`}>{CATEGORY_META[e.category].label}</span>
                    <span className="fix-why">{e.reason}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="ai-block">
            <div className="ai-head">
              <h2 className="col-title">الصياغة</h2>
              <button type="button" className="ghost" onClick={askAi} disabled={ai.status === 'loading'}>
                {ai.status === 'loading' ? 'بيبص…' : 'اقترح صياغة أرقى'}
              </button>
            </div>
            <p className="ai-note">
              التصحيحات فوق كلها قواعد ثابتة. الاقتراح ده بيجي من نموذج لغوي، فبيتقري كرأي مش كقاعدة — كل تغيير
              مكتوب جنبه إيه اللي اتغيّر.
            </p>
            {ai.status === 'off' && <p className="ai-note">خدمة الصياغة مش متاحة على السيرفر دلوقتي.</p>}
            {ai.status === 'error' && <p className="err">الاقتراح مارجعش. جرّب تاني بعد شوية.</p>}
            {ai.status === 'done' && ai.text && (
              <>
                <div className="paper-block fixed ai-text">{ai.text}</div>
                {ai.edits && ai.edits.length > 0 && (
                  <ul className="ai-edits">
                    {ai.edits.map((e, i) => (
                      <li key={i}>
                        <span className="fix-before">{e.before}</span>
                        <span className="fix-arrow" aria-hidden="true">
                          ←
                        </span>
                        <span className="c-wording">{e.after}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
