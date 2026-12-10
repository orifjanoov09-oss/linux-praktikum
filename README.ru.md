# Linux Praktikum

Интерактивный курс по командной строке Linux: уроки, автоматически проверяемые упражнения и эмулятор bash, который целиком работает в браузере.

[English](README.md) | [Oʻzbekcha](README.uz.md) | **Русский**

[![CI](https://github.com/orifjanoov09-oss/linux-praktikum/actions/workflows/ci.yml/badge.svg)](https://github.com/orifjanoov09-oss/linux-praktikum/actions/workflows/ci.yml)
[![Код: MIT](https://img.shields.io/badge/код-MIT-blue.svg)](LICENSE)
[![Контент: CC BY-SA 4.0](https://img.shields.io/badge/контент-CC%20BY--SA%204.0-lightgrey.svg)](LICENSE-CONTENT.md)

![Страница урока](docs/screenshots/lesson.png)
![Практика в терминале](docs/screenshots/practice.png)

**Демо: https://orifjanoov09-oss.github.io/linux-praktikum/**

## Возможности

- 36 глав по структуре книги Уильяма Шоттса «Командная строка Linux» и 4 экзамена по частям.
- Более 1000 упражнений (1073), каждое на одной из пяти ступеней: предскажи вывод, выбери команду, повтори, найди ошибку, сделай сам.
  Терминальные задания проверяют итоговое состояние (файлы, каталог, вывод), а не набранный текст.
- Сценарий «как на работе» в конце каждой главы.
- Интервальное повторение: решённые упражнения возвращаются через 1, 3, 7 и 21 день.
- Справочник команд с поиском и свободная песочница.
- Ничего не нужно устанавливать, на сервере ничего не выполняется: эмулятор (виртуальная файловая система, парсер, интерпретатор,
  более 230 имён команд, включая `vi`, `nano` и `less`) находится в `src/engine`.
- Интерфейс и уроки на узбекском (латиница) и русском. Обе версии содержат все главы и экзамены.
- Необязательные аккаунты (e-mail и пароль, при желании GitHub) синхронизируют прогресс между устройствами. Без них прогресс хранится в браузере.

## Быстрый старт

Нужен Node.js 22 или новее.

```bash
npm ci
npm run dev       # сервер разработки: http://localhost:5173
npm test          # прогоняет каждое эталонное решение в эмуляторе и проверяет каждый пример урока
npm run build     # проверка типов и production-сборка в dist/
```

Только проверка типов: `npm run typecheck`.

## Настройка

Скопируйте `.env.example` в `.env.local` и заполните:

| Переменная | Значение |
| --- | --- |
| `VITE_SUPABASE_URL` | Адрес вашего проекта Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Публичный (publishable/anon) ключ проекта |
| `VITE_AUTH_GITHUB` | `1` — показать кнопку «Войти через GitHub» |

Если первые две пусты, приложение работает в **гостевом режиме**: без входа, прогресс в `localStorage`.
Значения попадают в сборку, поэтому используйте только публичный ключ, никогда не секретный и не service-role.

## Настройка Supabase

Нужна только для аккаунтов и синхронизации прогресса.

1. Создайте проект на [supabase.com](https://supabase.com).
2. Создайте схему: вставьте файлы из `supabase/migrations/` в SQL editor или выполните `supabase db push`
   с [Supabase CLI](https://supabase.com/docs/guides/local-development), привязанным к проекту.
3. **Authentication → URL Configuration**: в *Site URL* укажите адрес опубликованного сайта
   (например, `https://orifjanoov09-oss.github.io/linux-praktikum/`), его же и `http://localhost:5173/` добавьте в *Redirect URLs*.
4. Подтверждение e-mail: встроенная почта Supabase доставляет письма только участникам команды проекта и ограничена по числу писем.
   Для публичного использования подключите свой SMTP (**Authentication → SMTP**) или отключите «Confirm email».
5. Вход через GitHub (по желанию): создайте GitHub OAuth App, включите провайдер GitHub в Supabase с его client ID и secret
   и задайте `VITE_AUTH_GITHUB=1`.

Row-level security ограничивает каждого пользователя его собственной записью прогресса.

## Публикация на GitHub Pages

1. В репозитории **Settings → Pages → Source: GitHub Actions**.
2. В **Settings → Secrets and variables → Actions → Variables** добавьте `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
   и `VITE_AUTH_GITHUB` (для гостевого режима можно не добавлять).
3. Сделайте push в `main`. `.github/workflows/deploy.yml` соберёт сайт с `BASE_PATH=/linux-praktikum/` и опубликует `dist`.
   Сборка также копирует `index.html` в `404.html`, поэтому прямые ссылки на страницы работают на Pages.

Если репозиторий называется иначе, измените `BASE_PATH` в workflow.

## Структура проекта

| Путь | Содержимое |
| --- | --- |
| `src/engine/` | Эмулятор bash: виртуальная ФС, парсер, интерпретатор, команды (`commands/`) |
| `src/content/` | Содержание курса по языкам (`ru/`, `uz/`), типы и конструкторы заданий (`types.ts`, `kit.ts`) |
| `src/i18n/` | Строки интерфейса (`ru.ts`, `uz.ts`) |
| `src/pages/`, `src/ui/` | Экраны и компоненты интерфейса, терминал и редактор |
| `src/lib/` | Хранение прогресса, интервальное повторение, справочник команд, клиент Supabase |
| `supabase/migrations/` | Схема базы данных для синхронизации прогресса |
| `.github/` | CI, публикация, шаблоны issue и PR |

## Как устроено упражнение

Глава — это TypeScript-объект с темами (`src/content/ru/ch02.ts`); в теме есть объяснение, примеры, мини-тест и `tasks`.
Задания создаются двумя помощниками из `src/content/kit.ts`:

```ts
pick('s2-1-1', 'predict', 'Что выведет команда?', ['/', '/home/learner', '~', 'learner'], 1, 'Почему это верно.')
term('s2-1-5', 'do', 'Перейдите в /etc и убедитесь командой pwd.', {
  checks: [{ cwd: '/etc' }, { last: '^/etc$' }],
  hints: ['Сначала cd, затем pwd.'],
  solution: ['cd /etc', 'pwd'],
})
```

Терминальное задание выполняется в эмуляторе на виртуальной файловой системе; после каждой команды вычисляются все `checks`,
и задание засчитывается, когда выполнены все. `npm test` пропускает каждое `solution` через тот же проверяющий код, поэтому
нерешаемое упражнение в репозиторий не попадёт. Подробности: [CONTRIBUTING.md](CONTRIBUTING.md).

## Добавление перевода

Создайте `src/content/<язык>/` с файлами глав: id, checks и solution те же, что в русских, переводится только текст для читателя.
Добавьте `src/i18n/<язык>.ts` и следуйте глоссарию [docs/glossary-uz.md](docs/glossary-uz.md). См. [CONTRIBUTING.md](CONTRIBUTING.md#translations).

## Участие в проекте

Issue и pull request приветствуются. Сначала прочитайте [CONTRIBUTING.md](CONTRIBUTING.md); правила общения — в
[Кодексе поведения](CODE_OF_CONDUCT.md). Сообщения об уязвимостях: [SECURITY.md](SECURITY.md).

## Источники

Курс следует структуре книги Уильяма Шоттса *The Linux Command Line*, которая бесплатно доступна на
[linuxcommand.org/tlcl.php](https://linuxcommand.org/tlcl.php) (CC BY-NC-ND). Уроки и упражнения здесь написаны заново и не являются переводом книги.

## Лицензия

Код: [MIT](LICENSE). Тексты уроков, упражнения и переводы (`src/content`, `src/i18n`): [CC BY-SA 4.0](LICENSE-CONTENT.md).
