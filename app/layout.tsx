import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const site = 'https://musahih.saiff.cyou';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: 'مُصحّح — صحّح فقرتك قبل ما تسلّمها',
    template: '%s · مُصحّح',
  },
  description:
    'ارفع صورة أو PDF من صفحة دفتر، أو الصق النص، وتطلعلك الفقرة العربية مصححة: همزات، تاء مربوطة، إملاء، ترقيم، ومسافات. كل تصحيح متعلّم بلونه ومكتوب جنبه سببه، ومعاه درجة وضوح محسوبة من عدد التصحيحات.',
  keywords: ['تصحيح عربي', 'همزات', 'تاء مربوطة', 'تدقيق لغوي', 'مُصحّح'],
  authors: [{ name: 'Saif Fikry', url: 'https://saiff.cyou' }],
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    url: site,
    siteName: 'مُصحّح',
    title: 'مُصحّح — صحّح فقرتك قبل ما تسلّمها',
    description: 'فقرة عربية مصححة جنب الأصل، كل تصحيح بلونه وسببه، ودرجة وضوح محسوبة.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'مُصحّح — صحّح فقرتك قبل ما تسلّمها',
    description: 'فقرة عربية مصححة جنب الأصل، كل تصحيح بلونه وسببه، ودرجة وضوح محسوبة.',
  },
  icons: { icon: '/favicon.svg', apple: '/favicon.svg' },
  alternates: { canonical: site },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#1F5AA6',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
