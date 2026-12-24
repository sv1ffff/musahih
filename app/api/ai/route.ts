import { getRequestContext } from '@cloudflare/next-on-pages';

export const runtime = 'edge';

type Body = { text?: string };

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ ok: false, error: 'bad-json' }, { status: 400 });
  }
  const text = (body.text ?? '').trim();
  if (text.length < 20 || text.length > 2000) {
    return Response.json({ ok: false, error: 'length' }, { status: 400 });
  }

  try {
    const { env } = getRequestContext();
    const ai = (env as { AI?: { run: (model: string, input: unknown) => Promise<unknown> } }).AI;
    if (!ai) return Response.json({ ok: false, error: 'no-ai', keys: Object.keys(env as object) }, { status: 200 });

    const res = (await ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        {
          role: 'system',
          content:
            'أنت محرر عربي. بتعيد كتابة الفقرة بعربية فصحى سليمة وبسيطة، بنفس المعنى ونفس طول الفقرة تقريبًا. ممنوع تضيف معلومات جديدة، وممنوع تشرح، وممنوع تحط مقدمات أو علامات تنصيص. ردّ بالنص بس.',
        },
        { role: 'user', content: text },
      ],
      max_tokens: 900,
      temperature: 0.2,
    })) as { response?: string };

    const out = (res?.response ?? '').trim().replace(/^["«]|["»]$/g, '');
    if (out.length < 10) return Response.json({ ok: false, error: 'empty' }, { status: 200 });
    return Response.json({ ok: true, text: out });
  } catch (e) {
    return Response.json({ ok: false, error: 'ai', detail: e instanceof Error ? e.message : String(e) }, { status: 200 });
  }
}
