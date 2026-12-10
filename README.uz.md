# Linux Praktikum

Linux buyruq qatorini oʻrganish uchun interaktiv kurs: darslar, avtomatik tekshiriladigan mashqlar va butunlay brauzerda ishlaydigan bash emulyatori.

[English](README.md) | **Oʻzbekcha** | [Русский](README.ru.md)

[![CI](https://github.com/orifjanoov09-oss/linux-praktikum/actions/workflows/ci.yml/badge.svg)](https://github.com/orifjanoov09-oss/linux-praktikum/actions/workflows/ci.yml)
[![Kod: MIT](https://img.shields.io/badge/kod-MIT-blue.svg)](LICENSE)
[![Kontent: CC BY-SA 4.0](https://img.shields.io/badge/kontent-CC%20BY--SA%204.0-lightgrey.svg)](LICENSE-CONTENT.md)

![Dars sahifasi](docs/screenshots/lesson.png)
![Terminalda amaliyot](docs/screenshots/practice.png)

**Jonli demo: https://orifjanoov09-oss.github.io/linux-praktikum/**

## Imkoniyatlar

- William Shotts​ning *The Linux Command Line* kitobi tuzilishiga amal qiluvchi 36 ta bob va 4 ta qism imtihoni.
- 1000 dan ortiq mashq (1073), har biri besh bosqichdan birida: natijani taxmin qilish, buyruqni tanlash, takrorlash, xatoni topish, mustaqil bajarish.
  Terminal topshiriqlari yozilgan matnni emas, yakuniy holatni (fayllar, katalog, chiqish) tekshiradi.
- Har bir bobning oxirida “real ish” stsenariysi.
- Oraliq takrorlash: yechilgan mashqlar 1, 3, 7 va 21 kundan keyin qaytadi.
- Qidiriladigan buyruqlar maʼlumotnomasi va erkin sandbox terminal.
- Hech narsa oʻrnatish shart emas, serverda hech narsa ishlamaydi: emulyator (virtual fayl tizimi, parser, interpretator,
  `vi`, `nano`, `less` ni oʻz ichiga olgan 230 dan ortiq buyruq nomi) `src/engine` papkasida.
- Interfeys va darslar oʻzbek (lotin) va rus tillarida. Ikkala tilda ham barcha boblar va imtihonlar mavjud.
- Ixtiyoriy hisob (e-pochta va parol, ixtiyoriy ravishda GitHub) progressni qurilmalar oʻrtasida sinxronlaydi. Hisobsiz progress brauzerda saqlanadi.

## Tez boshlash

Node.js 22 yoki undan yangisi kerak.

```bash
npm ci
npm run dev       # ishlab chiqish serveri: http://localhost:5173
npm test          # har bir namunaviy yechimni emulyatorda va har bir dars misolini tekshiradi
npm run build     # tur tekshiruvi va dist/ ga ishlab chiqarish yigʻmasi
```

Faqat tur tekshiruvi uchun: `npm run typecheck`.

## Sozlash

`.env.example` faylini `.env.local` deb nusxalang va toʻldiring:

| Oʻzgaruvchi | Maʼnosi |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase loyihangiz manzili |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Loyihaning ommaviy (publishable/anon) kaliti |
| `VITE_AUTH_GITHUB` | “GitHub bilan kirish” tugmasini koʻrsatish uchun `1` qiling |

Dastlabki ikkitasi boʻsh boʻlsa, ilova **mehmon rejimida** ishlaydi: kirish yoʻq, progress `localStorage` da.
Qiymatlar yigʻmaga kiradi, shuning uchun faqat ommaviy kalitdan foydalaning, hech qachon maxfiy yoki service-role kalitdan emas.

## Supabase sozlash

Faqat hisoblar va qurilmalararo progress kerak boʻlsa.

1. [supabase.com](https://supabase.com) da loyiha yarating.
2. Sxemani yarating: `supabase/migrations/` ichidagi fayllarni SQL muharririga qoʻying yoki loyihangizga ulangan
   [Supabase CLI](https://supabase.com/docs/guides/local-development) bilan `supabase db push` bajaring.
3. **Authentication → URL Configuration**: *Site URL* ga joylashtirilgan manzilni kiriting
   (masalan, `https://orifjanoov09-oss.github.io/linux-praktikum/`), uni va `http://localhost:5173/` ni *Redirect URLs* ga qoʻshing.
4. E-pochta tasdigʻi: Supabase ning ichki pochta xizmati xatlarni faqat loyiha jamoasi aʼzolariga yetkazadi va cheklangan.
   Ommaviy foydalanish uchun oʻz SMTP serveringizni ulang (**Authentication → SMTP**) yoki “Confirm email” ni oʻchiring.
5. GitHub orqali kirish (ixtiyoriy): GitHub OAuth ilovasini yarating, Supabase da GitHub provayderini uning client ID va secret
   bilan yoqing va `VITE_AUTH_GITHUB=1` qiling.

Qator darajasidagi xavfsizlik (RLS) har bir foydalanuvchini faqat oʻz progress yozuvi bilan cheklaydi.

## GitHub Pages ga joylashtirish

1. Repozitoriy **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables** boʻlimida `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
   va `VITE_AUTH_GITHUB` oʻzgaruvchilarini qoʻshing (mehmon rejimi uchun qoʻshmasangiz ham boʻladi).
3. `main` ga push qiling. `.github/workflows/deploy.yml` `BASE_PATH=/linux-praktikum/` bilan yigʻadi va `dist` ni eʼlon qiladi.
   Yigʻish `index.html` ni `404.html` ga ham nusxalaydi, shuning uchun chuqur havolalar Pages da ishlaydi.

Repozitoriy nomi boshqacha boʻlsa, workflow dagi `BASE_PATH` ni oʻzgartiring.

## Loyiha tuzilishi

| Yoʻl | Mazmuni |
| --- | --- |
| `src/engine/` | Bash emulyatori: virtual fayl tizimi, parser, interpretator, buyruqlar (`commands/`) |
| `src/content/` | Tillar boʻyicha kurs kontenti (`ru/`, `uz/`), turlar va topshiriq quruvchilari (`types.ts`, `kit.ts`) |
| `src/i18n/` | Interfeys matnlari (`ru.ts`, `uz.ts`) |
| `src/pages/`, `src/ui/` | Sahifalar va UI komponentlari, terminal va muharrir |
| `src/lib/` | Progress saqlash, oraliq takrorlash, buyruqlar maʼlumotnomasi, Supabase mijozi |
| `supabase/migrations/` | Progress sinxronlash uchun maʼlumotlar bazasi sxemasi |
| `.github/` | CI, joylashtirish, issue va PR shablonlari |

## Mashq qanday ishlaydi

Bob — mavzulardan iborat TypeScript obyekti (`src/content/ru/ch02.ts`); har bir mavzuda tushuntirish, misollar, viktorina va `tasks` bor.
Topshiriqlar `src/content/kit.ts` dagi ikkita yordamchi bilan yaratiladi:

```ts
pick('s2-1-1', 'predict', 'Buyruq nima chiqaradi?', ['/', '/home/learner', '~', 'learner'], 1, 'Nega bu toʻgʻri.')
term('s2-1-5', 'do', '/etc ga oʻting va pwd bilan tasdiqlang.', {
  checks: [{ cwd: '/etc' }, { last: '^/etc$' }],
  hints: ['cd, soʻng pwd dan foydalaning.'],
  solution: ['cd /etc', 'pwd'],
})
```

Terminal topshirigʻi emulyatorda virtual fayl tizimida bajariladi; har bir buyruqdan keyin barcha `checks` baholanadi va ularning hammasi
bajarilganda topshiriq tugaydi. `npm test` har bir `solution` ni xuddi shu tekshiruvchi orqali ishga tushiradi, shuning uchun yechib
boʻlmaydigan mashq repozitoriyga tushmaydi. Batafsil: [CONTRIBUTING.md](CONTRIBUTING.md).

## Tarjima qoʻshish

`src/content/<til>/` ichida bob fayllarini yarating: ularda id, checks va solution ruscha variantdagi bilan bir xil boʻlsin,
faqat oʻquvchiga moʻljallangan matn tarjima qilinadi. Shuningdek `src/i18n/<til>.ts` qoʻshing va
[docs/glossary-uz.md](docs/glossary-uz.md) lugʻatiga amal qiling. Qarang: [CONTRIBUTING.md](CONTRIBUTING.md#translations).

## Hissa qoʻshish

Issue va pull request lar xush kelibsiz. Avval [CONTRIBUTING.md](CONTRIBUTING.md) ni oʻqing; xulq-atvor
[Xulq-atvor kodeksi](CODE_OF_CONDUCT.md) bilan tartibga solinadi. Xavfsizlik haqidagi xabarlar: [SECURITY.md](SECURITY.md).

## Manbalar

Kurs William Shotts​ning *The Linux Command Line* kitobi tuzilishiga amal qiladi; kitob
[linuxcommand.org/tlcl.php](https://linuxcommand.org/tlcl.php) saytida bepul (CC BY-NC-ND). Bu yerdagi darslar va mashqlar asl matnlar
boʻlib, kitob tarjimasi emas.

## Litsenziya

Kod: [MIT](LICENSE). Dars matnlari, mashqlar va tarjimalar (`src/content`, `src/i18n`): [CC BY-SA 4.0](LICENSE-CONTENT.md).
