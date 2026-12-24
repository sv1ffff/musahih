// بينسخ ملفات OCR والـPDF من node_modules (وموديل العربي من tessdata) لمجلد public.
// الملفات دي مش في الريبو عشان حجمها، وبتتولد بالأمر: npm run assets
import { copyFile, mkdir, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const jobs = [];

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

async function copy(from, to) {
  try {
    await access(from, constants.R_OK);
    await copyFile(from, to);
    console.log('copied', to);
  } catch {
    console.warn('skipped (missing):', from);
  }
}

async function main() {
  await ensureDir(join(root, 'public/tesseract'));
  await ensureDir(join(root, 'public/tessdata'));
  await ensureDir(join(root, 'public/pdf'));

  const tesseractDist = join(root, 'node_modules/tesseract.js/dist');
  await copy(join(tesseractDist, 'worker.min.js'), join(root, 'public/tesseract/worker.min.js'));

  const core = join(root, 'node_modules/tesseract.js-core');
  for (const f of [
    'tesseract-core-lstm.js',
    'tesseract-core-lstm.wasm',
    'tesseract-core-lstm.wasm.js',
    'tesseract-core-relaxedsimd-lstm.js',
    'tesseract-core-relaxedsimd-lstm.wasm',
    'tesseract-core-relaxedsimd-lstm.wasm.js',
    'tesseract-core-simd-lstm.js',
    'tesseract-core-simd-lstm.wasm',
    'tesseract-core-simd-lstm.wasm.js',
  ]) {
    await copy(join(core, f), join(root, 'public/tesseract', f));
  }

  await copy(join(root, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'), join(root, 'public/pdf/pdf.worker.min.mjs'));

  const lang = join(root, 'public/tessdata/ara.traineddata.gz');
  try {
    await access(lang, constants.R_OK);
    console.log('tessdata already there');
  } catch {
    const url = 'https://tessdata.projectnaptha.com/4.0.0/ara.traineddata.gz';
    const res = await fetch(url);
    if (!res.ok) throw new Error('tessdata download failed: ' + res.status);
    const { writeFile } = await import('node:fs/promises');
    await writeFile(lang, Buffer.from(await res.arrayBuffer()));
    console.log('downloaded ara.traineddata.gz');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
