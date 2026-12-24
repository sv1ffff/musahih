/**
 * قراءة الملفات على جهاز المستخدم: صور بـTesseract.js (عربي) وPDF بـpdf.js.
 * مفيش أي رفع لأي سيرفر في المسار ده.
 */

export type Progress = (label: string, pct: number) => void;

const MAX_PDF_PAGES = 2;

function clean(text: string): string {
  return text
    .replace(/\u0640/g, '')
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, ' ')
    .replace(/\n{2,}/g, ' ')
    .trim();
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('مقدرتش أقرا الملف.'));
    reader.readAsDataURL(file);
  });
}

async function withWorker<T>(onProgress: Progress, job: (worker: any) => Promise<T>): Promise<T> {
  onProgress('بجهز محرك القراءة…', 4);
  const { createWorker } = await import('tesseract.js');
  const worker = await (createWorker as unknown as (lang: string, oem: number, opts: Record<string, unknown>) => Promise<any>)('ara', 1, {
    workerPath: '/tesseract/worker.min.js',
    corePath: '/tesseract',
    langPath: '/tessdata',
    logger: (m: { status?: string; progress?: number }) => {
      if (m.status === 'recognizing text') {
        onProgress('بقرا الحروف…', Math.max(8, Math.round((m.progress ?? 0) * 100)));
      }
    },
  });
  try {
    return await job(worker);
  } finally {
    try {
      await worker.terminate();
    } catch {
      /* ignore */
    }
  }
}

async function pdfToImages(file: File, onProgress: Progress): Promise<string[]> {
  onProgress('بفتح الـPDF…', 10);
  const pdfjs: any = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf/pdf.worker.min.mjs';
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data, disableFontFace: true }).promise;
  const total = Math.min(doc.numPages, MAX_PDF_PAGES);
  const images: string[] = [];
  for (let i = 1; i <= total; i += 1) {
    onProgress(`بجهز صفحة ${i} من ${total}…`, 10 + Math.round((i / total) * 30));
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    images.push(canvas.toDataURL('image/png'));
  }
  if (!images.length) throw new Error('الـPDF مفيهوش صفحات تتقرا.');
  return images;
}

export async function fileToText(file: File, onProgress: Progress): Promise<string> {
  const name = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || name.endsWith('.pdf');
  const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/.test(name);

  if (isPdf) {
    const images = await pdfToImages(file, onProgress);
    const text = await withWorker(onProgress, async (worker) => {
      let out = '';
      for (let i = 0; i < images.length; i += 1) {
        onProgress(`بقرا صفحة ${i + 1} من ${images.length}…`, 45 + Math.round((i / images.length) * 50));
        const { data } = await worker.recognize(images[i]);
        out += ' ' + (data?.text ?? '');
      }
      return out;
    });
    return clean(text);
  }

  if (isImage) {
    const url = await readAsDataURL(file);
    const text = await withWorker(onProgress, async (worker) => {
      const { data } = await worker.recognize(url);
      return data?.text ?? '';
    });
    return clean(text);
  }

  throw new Error('نوع الملف مش مدعوم. اختار صورة (PNG أو JPG) أو PDF.');
}
