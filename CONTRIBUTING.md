# Contributing to مُصحّح

Small project, small rules.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

The main page works without any backend. The share code and the wording suggestion need Cloudflare bindings:

```bash
npm run pages:build
npx wrangler pages dev .vercel/output/static --d1 DB=musahih --ai AI
```

## Add or fix a correction rule

All rules live in `lib/corrections.ts`. Every rule has to return an `Edit` with:

- `start` / `end`: offsets in the **original** text (not the corrected one),
- `before` / `after`: the exact strings,
- `category`: one of `hamza`, `spelling`, `taa`, `punctuation`, `spacing`,
- `rule`: a short id,
- `reason`: one sentence in Arabic explaining why, written for a student, not for a linguist.

Two things get a rule rejected:

1. **A guess without a reason.** If you cannot write the reason, the rule does not ship.
2. **A rule that hits correct text.** Add a case for it in the test list before opening the PR.

Word rules are plain maps (`HAMZA_START`, `TAA`, `SPELLING`, ...). Phrase rules are regexes in `PHRASES`. Punctuation and spacing are functions because they need surrounding context.

## Score

`score = 100 - (weighted corrections per 100 words)`, clamped to 0..100. Weights live in `WEIGHT`. Do not change the formula to make a paragraph look better; change it only with a reason that holds for every text.

## Pull requests

- One concern per PR.
- Keep the interface Arabic-first and RTL. No LTR-only layouts.
- No tracking, no analytics, no third-party fonts or scripts at runtime.
- Run `npm run build` before pushing. It type-checks.
