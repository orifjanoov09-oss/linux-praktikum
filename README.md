# Linux Praktikum

An interactive course for learning the Linux command line: lessons, auto-checked exercises and a bash emulator that runs entirely in your browser.

**English** | [Oʻzbekcha](README.uz.md) | [Русский](README.ru.md)

[![CI](https://github.com/orifjanoov09-oss/linux-praktikum/actions/workflows/ci.yml/badge.svg)](https://github.com/orifjanoov09-oss/linux-praktikum/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY-SA 4.0](https://img.shields.io/badge/content-CC%20BY--SA%204.0-lightgrey.svg)](LICENSE-CONTENT.md)

![Lesson page](docs/screenshots/lesson.png)
![Practice in the terminal](docs/screenshots/practice.png)

**Live demo: https://orifjanoov09-oss.github.io/linux-praktikum/**

## Features

- 36 chapters that follow the structure of William Shotts' book *The Linux Command Line*, plus 4 part exams.
- More than 1000 exercises (1073), each in one of five stages: predict the output, choose the command, repeat, fix a broken command, do it yourself.
  Terminal tasks check the resulting state (files, directory, output), not the exact text you typed.
- A "real work" scenario at the end of every chapter.
- Spaced repetition: solved exercises come back after 1, 3, 7 and 21 days.
- A searchable command reference and a free sandbox terminal.
- Nothing to install and nothing runs on a server: the emulator (virtual filesystem, parser, interpreter, more than 230 command names
  including `vi`, `nano` and `less`) lives in `src/engine`.
- Interface and lessons in Uzbek (Latin) and Russian. Both languages cover all chapters and exams.
- Optional accounts (e-mail and password, GitHub optional) sync progress across devices. Without them progress is kept in the browser.

## Quick start

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev       # development server on http://localhost:5173
npm test          # runs every reference solution in the emulator and checks every lesson example
npm run build     # type check + production build into dist/
```

`npm run typecheck` runs the type check alone.

## Configuration

Copy `.env.example` to `.env.local` and fill in:

| Variable | Meaning |
| --- | --- |
| `VITE_SUPABASE_URL` | URL of your Supabase project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The project's publishable (anon) key |
| `VITE_AUTH_GITHUB` | Set to `1` to show "Continue with GitHub" |

If the first two are empty the app runs in **guest mode**: no sign-in, progress in `localStorage`.
The values are compiled into the bundle, so use only the publishable key, never a secret or service-role key.

## Supabase setup

Only needed if you want accounts and cross-device progress.

1. Create a project at [supabase.com](https://supabase.com).
2. Create the schema: paste the files in `supabase/migrations/` into the SQL editor, or run `supabase db push` with the
   [Supabase CLI](https://supabase.com/docs/guides/local-development) linked to your project.
3. **Authentication → URL Configuration**: set *Site URL* to your deployed address (for example `https://orifjanoov09-oss.github.io/linux-praktikum/`)
   and add it, plus `http://localhost:5173/`, to *Redirect URLs*.
4. E-mail confirmation: Supabase's built-in mailer only delivers to members of your project team and is rate limited.
   For public use configure a custom SMTP server (**Authentication → SMTP**) or disable "Confirm email".
5. Optional GitHub sign-in: create a GitHub OAuth app, enable the GitHub provider in Supabase with its client ID and secret,
   and set `VITE_AUTH_GITHUB=1`.

Row-level security limits each user to their own progress row.

## Deployment to GitHub Pages

1. Repository **Settings → Pages → Source: GitHub Actions**.
2. Under **Settings → Secrets and variables → Actions → Variables** add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
   and `VITE_AUTH_GITHUB` (or leave them out for guest mode).
3. Push to `main`. `.github/workflows/deploy.yml` builds with `BASE_PATH=/linux-praktikum/` and publishes `dist`.
   The build also copies `index.html` to `404.html`, so deep links work on Pages.

If your repository has a different name, change `BASE_PATH` in the workflow.

## Project structure

| Path | Contents |
| --- | --- |
| `src/engine/` | The bash emulator: virtual filesystem, parser, interpreter, commands (`commands/`) |
| `src/content/` | Course content per language (`ru/`, `uz/`), types and task builders (`types.ts`, `kit.ts`) |
| `src/i18n/` | Interface strings (`ru.ts`, `uz.ts`) |
| `src/pages/`, `src/ui/` | Screens and UI components, terminal and editor |
| `src/lib/` | Progress store, spaced repetition, command reference, Supabase client |
| `supabase/migrations/` | Database schema for progress sync |
| `.github/` | CI, deployment, issue and PR templates |

## How an exercise works

A chapter is a TypeScript object (`src/content/ru/ch02.ts`) holding topics; each topic has explanations, examples, a quiz and `tasks`.
Tasks are made with two helpers from `src/content/kit.ts`:

```ts
pick('s2-1-1', 'predict', 'What does the command print?', ['/', '/home/learner', '~', 'learner'], 1, 'Why this is right.')
term('s2-1-5', 'do', 'Go to /etc and confirm with pwd.', {
  checks: [{ cwd: '/etc' }, { last: '^/etc$' }],
  hints: ['Use cd, then pwd.'],
  solution: ['cd /etc', 'pwd'],
})
```

A terminal task runs in the emulator on a virtual filesystem; after every command all `checks` are evaluated, and the task is done when they all hold.
`npm test` plays each `solution` through the same checker, so an unsolvable exercise cannot be merged.
Details are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Adding a translation

Create `src/content/<lang>/` with chapter files that keep the same ids, checks and solutions as the Russian ones and translate only the
text, add `src/i18n/<lang>.ts`, and follow the glossary in [docs/glossary-uz.md](docs/glossary-uz.md). See [CONTRIBUTING.md](CONTRIBUTING.md#translations).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; behavior is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).
Security reports: [SECURITY.md](SECURITY.md).

## Credits

The course follows the structure of *The Linux Command Line* by William Shotts, freely available at
[linuxcommand.org/tlcl.php](https://linuxcommand.org/tlcl.php) (CC BY-NC-ND). The lessons and exercises here are original and
are not a translation of the book. If you want the full story, read the book.

## License

Code: [MIT](LICENSE). Lesson texts, exercises and translations (`src/content`, `src/i18n`): [CC BY-SA 4.0](LICENSE-CONTENT.md).
