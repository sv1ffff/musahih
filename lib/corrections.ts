/**
 * محرك التصحيح — قواعد عربية حقيقية، كل تصحيح معاه سبب مكتوب.
 * مفيش أي استدعاء لـAPI هنا: الشغل كله على جهاز المستخدم.
 */

export type Category = 'hamza' | 'spelling' | 'taa' | 'punctuation' | 'spacing' | 'wording';

export const CATEGORIES: Category[] = ['hamza', 'spelling', 'taa', 'punctuation', 'spacing', 'wording'];

export const CATEGORY_META: Record<Category, { label: string; note: string; color: string }> = {
  hamza: { label: 'همزة', note: 'همزة القطع والوصل، والهمزة المتوسطة والمتطرفة', color: '#1F5AA6' },
  spelling: { label: 'إملاء', note: 'حروف بتتكتب غلط، والتنوين', color: '#A6402F' },
  taa: { label: 'تاء مربوطة', note: 'التاء المربوطة والهاء في آخر الكلمة', color: '#0F7368' },
  punctuation: { label: 'ترقيم', note: 'الفاصلة وعلامة الاستفهام، والمسافة قبلهم', color: '#8A6410' },
  spacing: { label: 'مسافات', note: 'مسافة زايدة أو ناقصة', color: '#4E6070' },
  wording: { label: 'صياغة', note: 'اقتراح من نموذج لغوي، مش قاعدة ثابتة', color: '#5B4A8C' },
};

export interface Edit {
  start: number;
  end: number;
  before: string;
  after: string;
  category: Category;
  rule: string;
  reason: string;
}

export interface Analysis {
  original: string;
  corrected: string;
  edits: Edit[];
  words: number;
  weighted: number;
  per100: number;
  score: number;
  counts: Record<Category, number>;
}

const PRIORITY: Record<Category, number> = {
  hamza: 6,
  spelling: 5,
  taa: 5,
  punctuation: 4,
  spacing: 3,
  wording: 2,
};

/** وزن كل نوع في حساب الدرجة: الهمزة والإملاء بيأثروا أكتر من مسافة زايدة. */
const WEIGHT: Record<Category, number> = {
  hamza: 1,
  spelling: 1,
  taa: 1,
  punctuation: 0.6,
  spacing: 0.4,
  wording: 0.7,
};

const HARAKAT = /[\u064B-\u0652\u0670\u0640]/g;
const stripHarakat = (w: string) => w.replace(HARAKAT, '');
const WORD_RE = /[\u0621-\u064A\u0671-\u06D3]+/g;

/* ------------------------------------------------------------------ */
/* قوائم الكلمات                                                       */
/* ------------------------------------------------------------------ */

/** كلمات بتبدأ بهمزة قطع وبتتكتب غلط بألف لوحدها. */
const HAMZA_START: Record<string, string> = {
  'انا': 'أنا',
  'انت': 'أنت',
  'انتم': 'أنتم',
  'انتن': 'أنتن',
  'الى': 'إلى',
  'اكثر': 'أكثر',
  'افضل': 'أفضل',
  'اقل': 'أقل',
  'اهم': 'أهم',
  'اول': 'أول',
  'اولى': 'أولى',
  'اخر': 'آخر',
  'اخير': 'أخير',
  'الان': 'الآن',
  'اصل': 'أصل',
  'اساس': 'أساس',
  'ادب': 'أدب',
  'انسان': 'إنسان',
  'اسلام': 'إسلام',
  'ايمان': 'إيمان',
  'ابداع': 'إبداع',
  'ادارة': 'إدارة',
  'اعمال': 'أعمال',
  'افكار': 'أفكار',
  'ايام': 'أيام',
  'احيانا': 'أحيانًا',
  'اصدقاء': 'أصدقاء',
  'اسرة': 'أسرة',
  'استاذ': 'أستاذ',
  'اكيد': 'أكيد',
  'ابدا': 'أبدًا',
  'اولا': 'أولًا',
  'ايضا': 'أيضًا',
  'اذا': 'إذا',
  'الا': 'إلا',
  'اما': 'أما',
  'اكبر': 'أكبر',
  'اخيرا': 'أخيرًا',
  'اسهل': 'أسهل',
  'اصعب': 'أصعب',
  'اهلا': 'أهلًا',
  'اراء': 'آراء',
  'اخبار': 'أخبار',
  'اسئلة': 'أسئلة',
  'اجابة': 'إجابة',
  'امس': 'أمس',
  'اهمية': 'أهمية',
  'اسلوب': 'أسلوب',
  'افضلية': 'أفضلية',
};

/** نفس الكلمات بعد «ال». */
const HAMZA_AL: Record<string, string> = {
  'الادب': 'الأدب',
  'الاكثر': 'الأكثر',
  'الافضل': 'الأفضل',
  'الاول': 'الأول',
  'الاولى': 'الأولى',
  'الاخير': 'الأخير',
  'الاهم': 'الأهم',
  'الاقل': 'الأقل',
  'الاكبر': 'الأكبر',
  'الاسهل': 'الأسهل',
  'الاصعب': 'الأصعب',
  'الايام': 'الأيام',
  'الاصدقاء': 'الأصدقاء',
  'الاسرة': 'الأسرة',
  'الاستاذ': 'الأستاذ',
  'الافكار': 'الأفكار',
  'الاعمال': 'الأعمال',
  'الادارة': 'الإدارة',
  'الانسان': 'الإنسان',
  'الاسلام': 'الإسلام',
  'الايمان': 'الإيمان',
  'الابداع': 'الإبداع',
  'الاجابة': 'الإجابة',
  'الاسئلة': 'الأسئلة',
  'الاراء': 'الآراء',
  'الاخبار': 'الأخبار',
  'الان': 'الآن',
};

/** الهمزة في وسط الكلمة وآخرها. */
const HAMZA_MIDDLE: Record<string, string> = {
  'شئ': 'شيء',
  'شئون': 'شؤون',
  'مسؤل': 'مسؤول',
  'مسئول': 'مسؤول',
  'مسؤلية': 'مسؤولية',
  'مسالة': 'مسألة',
  'مسالتين': 'مسألتين',
  'مسئلة': 'مسألة',
  'رايي': 'رأيي',
  'رايه': 'رأيه',
  'تهئنة': 'تهنئة',
  'جرئة': 'جرأة',
  'مبدء': 'مبدأ',
  'منشء': 'منشأ',
  'مبتدء': 'مبتدئ',
  'ملجء': 'ملجأ',
  'مسالتنا': 'مسألتنا',
};

/** التاء المربوطة اللي بتتكتب هاء، والهاء اللي بتتكتب تاء مربوطة. */
const TAA: Record<string, string> = {
  'مدرسه': 'مدرسة',
  'كليه': 'كلية',
  'مكتبه': 'مكتبة',
  'حياه': 'حياة',
  'مدينه': 'مدينة',
  'قصه': 'قصة',
  'فكره': 'فكرة',
  'ثقافه': 'ثقافة',
  'جامعه': 'جامعة',
  'طريقه': 'طريقة',
  'نتيجه': 'نتيجة',
  'صفحه': 'صفحة',
  'دراسه': 'دراسة',
  'مشكله': 'مشكلة',
  'خدمه': 'خدمة',
  'شركه': 'شركة',
  'فتره': 'فترة',
  'خطوه': 'خطوة',
  'جمله': 'جملة',
  'فقره': 'فقرة',
  'لغه': 'لغة',
  'مهاره': 'مهارة',
  'تجربه': 'تجربة',
  'اسره': 'أسرة',
  'سنه': 'سنة',
  'دوله': 'دولة',
  'تجاره': 'تجارة',
  'زراعه': 'زراعة',
  'صناعه': 'صناعة',
  'سياحه': 'سياحة',
  'عماره': 'عمارة',
  'قياده': 'قيادة',
  'سعاده': 'سعادة',
  'نقطه': 'نقطة',
  'كلمه': 'كلمة',
  'ماده': 'مادة',
  'درجه': 'درجة',
  'هذة': 'هذه',
  'هاذه': 'هذه',
  'وجة': 'وجه',
  'الوجة': 'الوجه',
  'مياة': 'مياه',
  'مدرستة': 'مدرسته',
};

/** إملاء عام: حروف وهمزات شائعة الغلط. */
const SPELLING: Record<string, string> = {
  'فى': 'في',
  'لاكن': 'لكن',
  'الذى': 'الذي',
  'التى': 'التي',
  'هاذا': 'هذا',
  'اللة': 'الله',
  'بأذن': 'بإذن',
  'إسم': 'اسم',
  'يقرا': 'يقرأ',
  'تقرا': 'تقرأ',
  'نقرا': 'نقرأ',
  'يبتدا': 'يبتدئ',
  'ينشا': 'ينشأ',
  'اكتر': 'أكتر',
  'شوف': 'شوف',
  'علشان': 'عشان',
  'بس': 'بس',
  'كدة': 'كده',
  'مفيش': 'مفيش',
  'إنشاءالله': 'إن شاء الله',
};

// كلمات مساعدة في القاموس مالهاش تصحيح: بتتشال قبل التحليل عشان منصححش كلام سليم.
const NOOP = new Set(['شوف', 'بس', 'كدة', 'مفيش', 'علشان']);
for (const k of Array.from(NOOP)) delete SPELLING[k];

const PREFIXES = ['', 'و', 'ف', 'ب', 'ل', 'ك', 'ال', 'وال', 'فال', 'بال', 'لل', 'ولل'];

function lookupWithPrefixes(token: string, map: Record<string, string>): string | null {
  const bare = stripHarakat(token);
  if (map[bare]) return map[bare];
  for (const p of PREFIXES) {
    if (!p) continue;
    if (bare.length > p.length + 2 && bare.startsWith(p)) {
      const stem = bare.slice(p.length);
      const hit = map[stem];
      if (hit) return p + hit;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* القواعد                                                             */
/* ------------------------------------------------------------------ */

function lexiconRule(text: string, map: Record<string, string>, category: Category, rule: string, reason: (before: string, after: string) => string): Edit[] {
  const out: Edit[] = [];
  WORD_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = WORD_RE.exec(text))) {
    const token = m[0];
    const fixed = lookupWithPrefixes(token, map);
    if (!fixed || fixed === token) continue;
    out.push({
      start: m.index,
      end: m.index + token.length,
      before: token,
      after: fixed,
      category,
      rule,
      reason: reason(token, fixed),
    });
  }
  return out;
}

function tanweenRule(text: string): Edit[] {
  const out: Edit[] = [];
  const re = /([\u0621-\u064A])ا([\u064B\u064C\u064D])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push({
      start: m.index,
      end: m.index + m[0].length,
      before: m[0],
      after: m[1] + m[2] + 'ا',
      category: 'spelling',
      rule: 'tanween',
      reason: 'تنوين الفتح بيتكتب على الحرف اللي قبل الألف: «' + m[1] + m[2] + 'ا» مش «' + m[0] + '».',
    });
  }
  return out;
}

function punctuationRules(text: string): Edit[] {
  const out: Edit[] = [];
  const isDigit = (c?: string) => !!c && /[0-9\u0660-\u0669]/.test(c);
  const isLatin = (c?: string) => !!c && /[A-Za-z]/.test(c);

  // ١) علامات الترقيم اللاتينية + المسافة اللي قبلها
  const marks: Record<string, { to: string; why: string }> = {
    ',': { to: '،', why: 'الفاصلة في العربي «،» مش «,»، وبتلزق في الكلمة اللي قبلها.' },
    ';': { to: '؛', why: 'الفاصلة المنقوطة في العربي «؛» مش «;».' },
    '?': { to: '؟', why: 'علامة الاستفهام في العربي «؟» مش «?».' },
  };
  const re1 = /([ \t]*)([,;?])/g;
  let m: RegExpExecArray | null;
  while ((m = re1.exec(text))) {
    const before = text[m.index - 1];
    const after = text[m.index + m[0].length];
    if (isDigit(before) || isDigit(after) || isLatin(before) || isLatin(after)) continue;
    const spec = marks[m[2]];
    out.push({
      start: m.index,
      end: m.index + m[0].length,
      before: m[0],
      after: spec.to,
      category: 'punctuation',
      rule: 'punct-latin',
      reason: spec.why,
    });
  }

  // ٢) مسافة ناقصة بعد علامة الترقيم
  const re2 = /([،؛؟!])(?=[^\s،؛؟!…"'»)\]])/g;
  while ((m = re2.exec(text))) {
    out.push({
      start: m.index,
      end: m.index + 1,
      before: m[1],
      after: m[1] + ' ',
      category: 'punctuation',
      rule: 'punct-space-after',
      reason: 'مسافة ناقصة بعد علامة الترقيم؛ الكلمة اللي بعدها بتبدأ بعد مسافة.',
    });
  }

  // ٣) مسافة قبل النقطة
  const re3 = /([ \t]+)(\.)(?!\.)/g;
  while ((m = re3.exec(text))) {
    if (isDigit(text[m.index - 1]) && isDigit(text[m.index + m[0].length])) continue;
    out.push({
      start: m.index,
      end: m.index + m[0].length,
      before: m[0],
      after: '.',
      category: 'punctuation',
      rule: 'punct-space-before-dot',
      reason: 'مسافة زايدة قبل النقطة؛ النقطة بتلزق في آخر الكلمة.',
    });
  }
  return out;
}

function spacingRules(text: string): Edit[] {
  const out: Edit[] = [];
  const re = /[ \t]{2,}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push({
      start: m.index,
      end: m.index + m[0].length,
      before: m[0],
      after: ' ',
      category: 'spacing',
      rule: 'double-space',
      reason: 'مسافة مكررة؛ مسافة واحدة بين الكلمات كفاية.',
    });
  }
  return out;
}

/** عبارات من كلمتين بتتكتب غلط كتير. */
const PHRASES: { re: RegExp; to: string; reason: string }[] = [
  { re: /إنشاء\s+الله/g, to: 'إن شاء الله', reason: '«إن شاء الله» بكلمتين: إن + شاء. «إنشاء» معناها البناء.' },
  { re: /انشاء\s+الله/g, to: 'إن شاء الله', reason: '«إن شاء الله» بكلمتين، وبهمزة كسر في أولها.' },
  { re: /ان\s+شاء\s+الله/g, to: 'إن شاء الله', reason: '«إن شاء الله» بهمزة كسر «إن» مش «ان».' },
  { re: /إنشالله/g, to: 'إن شاء الله', reason: '«إن شاء الله» بتتكتب بكلمتين منفصلتين.' },
  { re: /انشالله/g, to: 'إن شاء الله', reason: '«إن شاء الله» بتتكتب بكلمتين منفصلتين، وبهمزة كسر.' },
  { re: /ماشاء\s+الله/g, to: 'ما شاء الله', reason: '«ما شاء الله» بتتكتب بكلمتين منفصلتين.' },
  { re: /بأذن\s+الله/g, to: 'بإذن الله', reason: '«بإذن الله» بهمزة كسر بعد الباء.' },
];

function phraseRules(text: string): Edit[] {
  const out: Edit[] = [];
  for (const p of PHRASES) {
    p.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = p.re.exec(text))) {
      out.push({
        start: m.index,
        end: m.index + m[0].length,
        before: m[0],
        after: p.to,
        category: 'spelling',
        rule: 'phrase',
        reason: p.reason,
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* التجميع والحساب                                                     */
/* ------------------------------------------------------------------ */

export function countWords(text: string): number {
  const m = text.match(WORD_RE);
  return m ? m.length : 0;
}

export function applyEdits(text: string, edits: Edit[]): string {
  let out = '';
  let cursor = 0;
  for (const e of edits) {
    out += text.slice(cursor, e.start) + e.after;
    cursor = e.end;
  }
  out += text.slice(cursor);
  return out;
}

export function analyze(text: string, enabled: Category[] = CATEGORIES): Analysis {
  const on = new Set(enabled);
  const all: Edit[] = [];

  if (on.has('hamza')) {
    all.push(
      ...lexiconRule(text, HAMZA_START, 'hamza', 'hamza-start', (b, a) => `همزة قطع: الكلمة تبدأ بهمزة، فبتتكتب «${a}» مش «${b}».`),
      ...lexiconRule(text, HAMZA_AL, 'hamza', 'hamza-al', (b, a) => `الهمزة بعد «ال»: الصح «${a}» مش «${b}».`),
      ...lexiconRule(text, HAMZA_MIDDLE, 'hamza', 'hamza-middle', (b, a) => `الهمزة في وسط الكلمة أو آخرها: الرسم الصح «${a}» مش «${b}».`),
    );
  }
  if (on.has('taa')) {
    all.push(...lexiconRule(text, TAA, 'taa', 'taa', (b, a) => {
      const toTaa = a.endsWith('ة');
      return toTaa
        ? `آخر الكلمة تاء مربوطة «ة»: الصح «${a}» مش «${b}».`
        : `آخر الكلمة هاء «ه»: الصح «${a}» مش «${b}».`;
    }));
  }
  if (on.has('spelling')) {
    all.push(
      ...lexiconRule(text, SPELLING, 'spelling', 'spelling', (b, a) => `إملاء: الصح «${a}» مش «${b}».`),
      ...phraseRules(text),
      ...tanweenRule(text),
    );
  }
  if (on.has('punctuation')) all.push(...punctuationRules(text));
  if (on.has('spacing')) all.push(...spacingRules(text));

  // مفيش تصحيحين فوق بعض: الأولوية للنوع الأهم، وبعد كده للأطول.
  const sorted = all.sort((a, b) => a.start - b.start || PRIORITY[b.category] - PRIORITY[a.category] || b.end - b.start - (a.end - a.start));
  const edits: Edit[] = [];
  let lastEnd = -1;
  for (const e of sorted) {
    if (e.start < lastEnd) continue;
    edits.push(e);
    lastEnd = e.end;
  }
  edits.sort((a, b) => a.start - b.start);

  const words = Math.max(countWords(text), 8);
  const weighted = edits.reduce((sum, e) => sum + WEIGHT[e.category], 0);
  const per100 = (weighted / words) * 100;
  const score = Math.max(0, Math.min(100, Math.round(100 - per100)));

  const counts = CATEGORIES.reduce((acc, c) => {
    acc[c] = edits.filter((e) => e.category === c).length;
    return acc;
  }, {} as Record<Category, number>);

  return { original: text, corrected: applyEdits(text, edits), edits, words, weighted, per100, score, counts };
}

/** فقرة تجريبية فيها أخطاء حقيقية من اللي المحرك بيمسكها. */
export const SAMPLE = 'انا طالب فى الفرقة الاولى بكلية التربية النوعية , وبحب مادة اللغة العربية لانها بتربط بين الادب والفن . لازم الطالب يقرا كل يوم صفحة على الاقل , عشان يكتب بشكل افضل';
