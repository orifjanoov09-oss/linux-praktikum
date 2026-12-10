# Contributing

Thanks for helping. Bug reports, wrong or unclear lesson text, new exercises and translations are all welcome.
By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

Requires Node.js 22 or newer.

```bash
git clone https://github.com/orifjanoov09-oss/linux-praktikum.git
cd linux-praktikum
npm ci
npm run dev        # http://localhost:5173
npm test           # must pass before you open a pull request
npx tsc --noEmit   # type check (also run by `npm run build`)
```

Without a `.env.local` the app runs in guest mode, which is enough for almost all work.

## Workflow

1. Open an issue for larger changes first, so we can agree on the approach.
2. Fork, then create a branch from `main`: `fix/ch05-grep-exercise`, `feat/less-search`, `i18n/uz-ch07`.
3. Make focused commits using [Conventional Commits](https://www.conventionalcommits.org/):
   `fix(content): ...`, `feat(engine): ...`, `docs: ...`, `i18n(uz): ...`, `chore: ...`.
4. Run `npm test` and `npx tsc --noEmit`. CI runs the same checks.
5. Open a pull request against `main` and fill in the template.

## Adding or fixing an exercise

Chapters live in `src/content/<lang>/chNN.ts`. A topic has a `tasks` array built with `term(...)` and `pick(...)`
from `src/content/kit.ts`; types are in `src/content/types.ts`.

- `pick(id, 'predict' | 'choose', question, options, answerIndex, why)` is a multiple-choice question.
- `term(id, 'repeat' | 'fix' | 'do', goal, { checks, hints, solution })` is a terminal task. It starts in the shared
  sandbox unless you pass `files`. `checks` inspect the final state (files, cwd, output, variables, ...), not the exact text typed,
  so any correct solution passes. `solution` is the reference solution.
- Task ids are unique and stable: progress is stored by id. Do not renumber existing ones.

`npm test` runs every `solution` in the emulator and fails if the checks are not satisfied, and it verifies the output of
every lesson example in both languages. If a task or example is correct in real bash but fails here, the emulator
(`src/engine`) needs fixing, not the content.

Write original text. Do not copy passages from the book or other sources; content is licensed under CC BY-SA 4.0
([LICENSE-CONTENT.md](LICENSE-CONTENT.md)).

## Translations

Interface strings are in `src/i18n/<lang>.ts`; course content in `src/content/<lang>/`. Chapters without a translation
fall back to Russian and are marked as untranslated.

1. Open a "Translation" issue naming the chapters you take, so work does not overlap.
2. Copy the structure of the Russian chapter file; keep ids, `checks`, `solution` and `files` identical, translate
   only the text for the reader (titles, explanations, goals, hints, quiz options). Command output in `examples` must still match.
3. Follow the terminology in [docs/glossary-uz.md](docs/glossary-uz.md). Add new terms to it in the same pull request.
4. Run `npm test`.

## Reporting problems

Use the issue templates. For security issues follow [SECURITY.md](SECURITY.md).
