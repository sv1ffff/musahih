import Link from 'next/link';
import MusahihTool from '../components/MusahihTool';

export default function Home() {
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
          <nav className="top-nav">
            <a href="#how">إزاي بيشتغل</a>
            <a href="#rules">اللي بيتصحح</a>
            <a href="#faq">أسئلة</a>
          </nav>
          <span className="top-host">musahih.saiff.cyou</span>
        </div>
      </header>

      <main>
        <MusahihTool />

        <section className="wrap band" id="how">
          <h2 className="band-title">إزاي بيشتغل</h2>
          <ol className="steps">
            <li>
              <span className="step-n">١</span>
              <h3>صورة، PDF، أو نص</h3>
              <p>
                صوّر صفحة الدفتر بالموبايل أو ارفع PDF. لو الملف مش واضح، الصق النص بالملزوق. القراءة بتحصل على
                جهازك بـTesseract العربي.
              </p>
            </li>
            <li>
              <span className="step-n">٢</span>
              <h3>قواعد، مش تخمين</h3>
              <p>
                المحرك بيمشي على قواعد مكتوبة: همزة القطع والوصل، التاء المربوطة والهاء، التنوين، علامات الترقيم
                العربية، والمسافات. كل تصحيح بيطلع معاه سبب.
              </p>
            </li>
            <li>
              <span className="step-n">٣</span>
              <h3>النتيجة جنب الأصل</h3>
              <p>
                النص المصحح جنب الأصلي، وكل تصحيح متعلّم بلونه. تنسخ، تحمّل، أو تعمل كود مشاركة يفتح لينك ثابت.
              </p>
            </li>
          </ol>
        </section>

        <section className="wrap band" id="rules">
          <h2 className="band-title">اللي بيتصحح</h2>
          <div className="rules-grid">
            <article className="rule">
              <h3>همزة القطع والوصل</h3>
              <p>
                <span className="ex-was">انا</span> <span className="ex-fix">أنا</span> ·{' '}
                <span className="ex-was">الى</span> <span className="ex-fix">إلى</span> ·{' '}
                <span className="ex-was">الادب</span> <span className="ex-fix">الأدب</span>
              </p>
              <p className="rule-note">الكلمة اللي بتبدأ بهمزة بتتكتب بهمزة، و«ال» مش بتشيل الهمزة.</p>
            </article>
            <article className="rule">
              <h3>الهمزة المتوسطة والمتطرفة</h3>
              <p>
                <span className="ex-was">شئ</span> <span className="ex-fix">شيء</span> ·{' '}
                <span className="ex-was">مسئول</span> <span className="ex-fix">مسؤول</span> ·{' '}
                <span className="ex-was">رايي</span> <span className="ex-fix">رأيي</span>
              </p>
              <p className="rule-note">الهمزة بتتكتب على حرف يناسب حركة اللي قبلها، مش على السطر على طول.</p>
            </article>
            <article className="rule">
              <h3>التاء المربوطة والهاء</h3>
              <p>
                <span className="ex-was">مدرسه</span> <span className="ex-fix">مدرسة</span> ·{' '}
                <span className="ex-was">وجة</span> <span className="ex-fix">وجه</span> ·{' '}
                <span className="ex-was">هذة</span> <span className="ex-fix">هذه</span>
              </p>
              <p className="rule-note">آخر الكلمة يا تاء مربوطة يا هاء، والفرق بينهم بيفرق في المعنى.</p>
            </article>
            <article className="rule">
              <h3>الإملاء والتنوين</h3>
              <p>
                <span className="ex-was">فى</span> <span className="ex-fix">في</span> ·{' '}
                <span className="ex-was">يقرا</span> <span className="ex-fix">يقرأ</span> ·{' '}
                <span className="ex-was">كتاباً</span> <span className="ex-fix">كتابًا</span>
              </p>
              <p className="rule-note">تنوين الفتح بيتحط على الحرف اللي قبل الألف، مش على الألف نفسها.</p>
            </article>
            <article className="rule">
              <h3>الترقيم</h3>
              <p>
                <span className="ex-was">,</span> <span className="ex-fix">،</span> ·{' '}
                <span className="ex-was">?</span> <span className="ex-fix">؟</span> ·{' '}
                <span className="ex-was">الكلمة ،</span> <span className="ex-fix">الكلمة،</span>
              </p>
              <p className="rule-note">الفاصلة العربية بتلزق في الكلمة اللي قبلها وبتسيب مسافة بعدها.</p>
            </article>
            <article className="rule">
              <h3>المسافات</h3>
              <p>
                <span className="ex-was">كلمة␣␣تانية</span> <span className="ex-fix">كلمة␣تانية</span> ·{' '}
                <span className="ex-was">الجملة.التانية</span> <span className="ex-fix">الجملة. التانية</span>
              </p>
              <p className="rule-note">مسافة واحدة بين الكلمات، ومسافة بعد علامة الترقيم مش قبلها.</p>
            </article>
          </div>
        </section>

        <section className="wrap band">
          <h2 className="band-title">الدرجة منين</h2>
          <div className="score-explain">
            <p>
              درجة الوضوح = ١٠٠ ناقص عدد الأخطاء المرجّحة لكل ١٠٠ كلمة. الهمزة والإملاء والتاء المربوطة وزنهم ١،
              الترقيم ٠٫٦، والمسافة ٠٫٤ — لأن مسافة زايدة مش زي همزة غلط.
            </p>
            <p>
              مفيش رقم بيتولد من غير حساب: الدرجة بتتحسب من نفس التصحيحات اللي شايفها على الشاشة، وبتحسب تاني لو
              شلت نوع من الأنواع.
            </p>
          </div>
        </section>

        <section className="wrap band">
          <h2 className="band-title">الخصوصية</h2>
          <div className="score-explain">
            <p>
              قراءة الصور والـPDF بتحصل جوه المتصفح. الصورة مش بتترفع على أي سيرفر، والتطبيق بيشتغل من غير حساب
              ومن غير تسجيل دخول.
            </p>
            <p>
              الحاجة الوحيدة اللي بتتخزن على السيرفر هي لما تدوس «كود مشاركة» بنفسك: ساعتها النص الأصلي
              والمصحَّح والدرجة بيتخزنوا عشان اللينك يفتح. لو مش عايز، متدوسش الزرار.
            </p>
          </div>
        </section>

        <section className="wrap band" id="faq">
          <h2 className="band-title">أسئلة</h2>
          <div className="faq">
            <details>
              <summary>النتيجة بديلة عن المدقق البشري؟</summary>
              <p>
                لأ. المحرك بيمسك الأخطاء اللي القواعد بتغطيها. الأسلوب والمعنى والكلمات اللي مش في القاموس
                محتاجة عين بشر.
              </p>
            </details>
            <details>
              <summary>ليه فيه اقتراح صياغة منفصل؟</summary>
              <p>
                لأن الصياغة رأي مش قاعدة. عشان كده بتظهر في بلوك لوحدها، ومكتوب إنها من نموذج لغوي، وكل تغيير
                فيها مكتوب جنبه إيه اللي اتغير.
              </p>
            </details>
            <details>
              <summary>بيدعم الفصحى ولا العامية؟</summary>
              <p>
                القواعد مبنية على الإملاء والترقيم العربي، فبتنفع في الاتنين. الاقتراحات اللغوية بتتحسن مع
                الفصحى.
              </p>
            </details>
            <details>
              <summary>الـPDF بياخد وقت ليه؟</summary>
              <p>
                أول مرة بتحمّل محرك القراءة وموديل العربي مرة واحدة (حوالي ٣ ميجا)، وبعدها بيتخزنوا في المتصفح
                فبيبقى أسرع.
              </p>
            </details>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-in">
          <div>
            <span className="foot-brand">مُصحّح</span>
            <span className="foot-line">تصحيح فقرة عربية بقواعد مكتوبة وسبب لكل تصحيح.</span>
          </div>
          <div className="foot-links">
            <a href="https://github.com/sv1ffff/musahih" target="_blank" rel="noreferrer">
              الكود على GitHub
            </a>
            <a href="https://saiff.cyou" target="_blank" rel="noreferrer">
              Saif Fikry
            </a>
          </div>
        </div>
      
        <div
          dir="ltr"
          className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[9.5px] uppercase tracking-[0.16em] text-[var(--muted)]"
        >
          <a href="https://saiff.cyou" target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
            Developed by Saif Fikry
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="https://instagram.com/ostrevon"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by Ostrevon"
            className="inline-flex items-center gap-1.5 hover:opacity-80"
          >
            <span>Powered by</span>
            <span
              aria-hidden="true"
              className="inline-block h-[11px] w-[70px]"
              style={{
                backgroundColor: 'currentColor',
                WebkitMaskImage: 'url(/ostrevon-wordmark.svg)',
                maskImage: 'url(/ostrevon-wordmark.svg)',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskSize: 'contain'
              }}
            />
          </a>
        </div>
      </footer>
    </>
  );
}
