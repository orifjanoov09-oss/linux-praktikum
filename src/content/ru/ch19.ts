import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

/** Полигон + данные для регулярных выражений. */
const RX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/contacts.txt': 'Анна anna@mail.ru +7 900 123-45-67\nБорис boris@example.com 8-900-765-43-21\nВера нет почты 89001112233\nГлеб gleb@work.org +7 901 555-00-11\nДина dina@mail.ru\n',
  '/home/learner/data/words.txt': 'color\ncolour\ncolumn\ncool\ncolor2\nbar\nbaar\nbaaar\nkot\nkotleta\n',
  '/home/learner/data/ids.txt': 'AB-1234\nab-1234\nAB-12\nXY-9876\nAB1234\nZZ-0000\n',
}

export const ch19: Chapter = {
  id: 19, book: 'shotts', title: 'Регулярные выражения', ref: { url: BOOK },
  summary: 'Язык шаблонов для поиска в тексте: якоря ^ $, точка, классы [ ], повторители * + ? {n,m}, альтернатива | и группы ( ). Базовый (BRE) и расширенный (ERE, grep -E) синтаксис.',
  topics: [
    {
      id: 'rx-basics',
      title: 'Литералы, точка и якоря',
      lead: 'Регулярное выражение — шаблон, описывающий «какие строки подходят». grep, sed, awk, less, vi понимают один и тот же язык — выучив его один раз, вы пользуетесь им везде.',
      model: [
        'Большинство символов означают сами себя: шаблон `ERROR` найдёт строки, где есть ERROR. Особые символы (**метасимволы**): `^ $ . [ ] * \\` (и в расширенном синтаксисе ещё `+ ? { } | ( )`).',
        '`.` — **любой один символ**. `c.t` подходит к cat, cut, c9t. Чтобы искать саму точку, её экранируют: `\\.`.',
        '**Якоря** привязывают шаблон к позиции: `^` — начало строки, `$` — конец. `^ERROR` — строки, которые начинаются с ERROR; `html$` — заканчиваются на html; `^$` — пустые строки.',
        'Шаблон для grep всегда берите в **одинарные кавычки** — иначе оболочка сама обработает `*`, `$` и `\\`.',
      ],
      syntax: { synopsis: "grep 'шаблон' файл", options: [['abc', 'текст как есть', 'обычный поиск'], ['.', 'любой символ', 'одна неизвестная буква'], ['\\.', 'настоящая точка', 'расширения, IP-адреса'], ['^…', 'начало строки', 'уровень лога в начале'], ['…$', 'конец строки', 'расширение в конце'], ['^$', 'пустая строка', 'найти/убрать пустые']] },
      examples: [
        { title: 'Начало строки', cmd: "grep '^ERROR' logs/app.log", out: 'ERROR не найден файл config.yml', note: 'Только строки, которые начинаются с ERROR.' },
        { title: 'Конец строки', cmd: "grep 'html$' logs/app.log", out: 'INFO запрос /index.html', note: 'Строки, оканчивающиеся на html.' },
      ],
      confuse: [
        { a: ['. в шаблоне', 'любой символ'], b: ['\\.', 'именно точка'], rule: "'a.b' найдёт и a.b, и axb." },
        { a: ['^ERROR', 'ERROR в начале'], b: ['ERROR', 'ERROR где угодно'], rule: 'Якоря сужают поиск.' },
      ],
      errors: [{ msg: 'Шаблон с $ ничего не находит', why: 'В двойных кавычках оболочка подставила переменную. Используйте одинарные.' }],
      quiz: [
        { q: "Какие строки найдёт grep '^$'?", options: ['Со знаком $', 'Пустые', 'Все', 'Никакие'], answer: 1, why: 'Начало сразу переходит в конец.' },
        { q: "Подходит ли строка «c9t» под шаблон 'c.t'?", options: ['Да', 'Нет'], answer: 0, why: 'Точка — любой символ.' },
      ],
      tasks: [
        term('s19-1-1', 'repeat', 'Найдите в logs/app.log строки, которые начинаются с INFO.', { files: RX, checks: [{ cmd: "grep\\s+['\"]\\^INFO" }, { last: '^INFO старт сервера' }], hints: ["grep '^INFO' logs/app.log"], solution: ["grep '^INFO' logs/app.log"] }),
        term('s19-1-2', 'do', 'Найдите строки app.log, которые заканчиваются на «s» (единица измерения — секунды).', { files: RX, checks: [{ cmd: "s\\$['\"]" }, { last: '^WARN медленный ответ 2\\.1s$' }], hints: ["grep 's$' logs/app.log"], solution: ["grep 's$' logs/app.log"] }),
        pick('s19-1-3', 'predict', "Какие слова из списка cat, cut, ct, coat подойдут под 'c.t'?", ['cat, cut', 'cat, cut, ct', 'cat, cut, coat', 'все'], 0, 'Ровно один любой символ между c и t.'),
        term('s19-1-4', 'do', 'В data/contacts.txt найдите строки с адресами на домене .ru (точка — именно точка, домен в конце строки).', { files: RX, checks: [{ cmd: "\\\\\\.ru\\$" }, { out: 'dina@mail\\.ru$' }], hints: ["grep '\\.ru$' data/contacts.txt"], solution: ["grep '\\.ru$' data/contacts.txt"] }),
        term('s19-1-5', 'fix', 'Нужно посчитать пустые строки файла с пробелами между абзацами, но команда считает строки, содержащие «$». Исправьте.', { files: { ...RX, '/home/learner/text.txt': 'абзац один\n\nабзац два\n\n\nконец\n' }, broken: 'grep -c "^$$" text.txt', checks: [{ cmd: "grep\\s+-c\\s+'\\^\\$'" }, { last: '^3$' }], hints: ["grep -c '^$' text.txt"], solution: ["grep -c '^$' text.txt"] }),
        pick('s19-1-6', 'choose', 'Как найти строки, где есть «1.5» именно с точкой?', ["grep '1.5'", "grep '1\\.5'", "grep 1,5", "grep '^1.5$'"], 1, 'Неэкранированная точка найдёт и 125.'),
        term('s19-1-7', 'do', 'Выведите строки app.log, которые НЕ начинаются с INFO, с номерами строк.', { files: RX, checks: [{ cmd: '-v' }, { cmd: '-n|-vn|-nv' }, { out: '^2:ERROR' }], hints: ["grep -vn '^INFO' logs/app.log"], solution: ["grep -vn '^INFO' logs/app.log"] }),
        term('s19-1-8', 'do', 'Найдите в data/words.txt слова ровно из пяти символов.', { files: RX, checks: [{ cmd: "\\^\\.\\.\\.\\.\\.\\$|\\^\\.\\{5\\}\\$|\\^\\.\\\\\\{5\\\\\\}\\$" }, { last: '^color$' }], hints: ["grep '^.....$' data/words.txt"], solution: ["grep '^.....$' data/words.txt"] }),
      ],
    },
    {
      id: 'rx-classes',
      title: 'Классы символов: [ ], [^ ], [[:digit:]]',
      lead: 'Точка ловит что угодно — слишком широко. Классы позволяют сказать точнее: «одна цифра», «одна гласная», «что угодно, кроме пробела».',
      model: [
        '`[abc]` — **один** символ из перечисленных. `[0-9]` — диапазон: одна цифра; `[a-z]` — строчная латинская буква; `[A-Za-z]` — любая латинская.',
        '`[^abc]` — один символ, **кроме** перечисленных (крышка внутри скобок — отрицание, а не начало строки!).',
        'Именованные классы POSIX — внутри скобок: `[[:digit:]]` цифра, `[[:alpha:]]` буква, `[[:upper:]]` заглавная, `[[:lower:]]` строчная, `[[:space:]]` пробельный символ, `[[:alnum:]]` буква или цифра. Они понимают и кириллицу, в отличие от `[a-z]`.',
        'Внутри скобок большинство метасимволов теряет силу: `[.]` — просто точка. Дефис ставят первым или последним, если он нужен как символ: `[-+]`.',
      ],
      syntax: { synopsis: '[…]  [^…]  [a-z]  [[:класс:]]', options: [['[0-9]', 'одна цифра', 'номера'], ['[aeiou]', 'одна гласная', 'набор вариантов'], ['[^0-9]', 'не цифра', 'исключить'], ['[[:upper:]]', 'заглавная (и кириллица)', 'аббревиатуры'], ['[[:space:]]', 'пробел или таб', 'разделители']] },
      examples: [
        { title: 'Строки с цифрами', cmd: "grep '[0-9]' Documents/todo.txt Documents/notes.txt", out: '', note: 'Нет совпадений: в заметках нет цифр.', live: true },
        { title: 'Заглавные', cmd: "grep -o '[[:upper:]]*' logs/app.log | head -2", out: 'INFO', note: '-o печатает только совпавшие куски.', live: true },
      ],
      confuse: [
        { a: ['^[0-9]', 'строка начинается с цифры'], b: ['[^0-9]', 'символ — не цифра'], rule: 'Крышка снаружи — якорь, внутри — «кроме».' },
        { a: ['[a-z]', 'только латиница'], b: ['[[:lower:]]', 'строчные, и русские тоже'], rule: 'Для русского текста — классы POSIX.' },
      ],
      errors: [{ msg: 'grep: Unmatched [', why: 'Не закрыта квадратная скобка.' }],
      quiz: [{ q: "Что найдёт '[^a-z]'?", options: ['Строки, начинающиеся с буквы', 'Любой символ, не являющийся строчной латинской буквой', 'Только пустые строки', 'Ничего'], answer: 1, why: 'Отрицание внутри скобок.' }],
      tasks: [
        term('s19-2-1', 'repeat', 'Найдите в data/ids.txt идентификаторы, которые начинаются с заглавной буквы A.', { files: RX, checks: [{ cmd: "\\^A|\\^\\[A\\]" }, { out: '^AB-1234$' }], hints: ["grep '^A' data/ids.txt"], solution: ["grep '^A' data/ids.txt"] }),
        term('s19-2-2', 'do', 'Найдите идентификаторы вида ДВЕ_ЗАГЛАВНЫЕ-ЧЕТЫРЕ_ЦИФРЫ (AB-1234, XY-9876…) — от начала до конца строки.', { files: RX, checks: [{ cmd: 'grep' }, { out: '^XY-9876$' }, { out: '^ZZ-0000$' }], hints: ["Класс [A-Z] дважды, дефис, [0-9] четыре раза, якоря ^ и $."], solution: ["grep '^[A-Z][A-Z]-[0-9][0-9][0-9][0-9]$' data/ids.txt"] }),
        pick('s19-2-3', 'predict', 'Что найдёт команда в файле со строками a1, b2, 33, cc?', ['a1, b2', 'a1, b2, cc', '33', 'cc'], 0, 'Буква, затем цифра.', "grep '^[a-z][0-9]$' file"),
        term('s19-2-4', 'do', 'Выведите строки contacts.txt, в которых нет ни одной цифры.', { files: RX, checks: [{ cmd: "-v\\s+['\"]\\[0-9\\]|-v\\s+['\"]\\[\\[:digit:\\]\\]" }, { last: '^Дина dina@mail\\.ru$' }], hints: ["grep -v '[0-9]' data/contacts.txt"], solution: ["grep -v '[0-9]' data/contacts.txt"] }),
        term('s19-2-5', 'do', 'Найдите в contacts.txt строки, начинающиеся с заглавной русской буквы от А до В (используйте класс в скобках).', { files: RX, checks: [{ cmd: "\\^\\[А-В\\]|\\^\\[АБВ\\]" }, { out: '^Вера' }], hints: ["grep '^[А-В]' data/contacts.txt"], solution: ["grep '^[А-В]' data/contacts.txt"] }),
        pick('s19-2-6', 'choose', 'Нужно найти строки, где после слова «код» идёт пробел или таб. Какой шаблон?', ["'код '", "'код[[:space:]]'", "'код.'", "'код[^ ]'"], 1, '[[:space:]] — любой пробельный символ.'),
        term('s19-2-7', 'fix', 'Команда должна найти строки, начинающиеся с цифры, а находит строки, где есть хоть один символ не-цифра. Исправьте.', { files: { ...RX, '/home/learner/mix.txt': '1 первый\nвторой 2\n3 третий\n' }, broken: "grep '[^0-9]' mix.txt", checks: [{ cmd: "grep\\s+'\\^\\[0-9\\]'|grep\\s+'\\^\\[\\[:digit:\\]\\]'" }, { out: '^3 третий$' }], hints: ['Крышку — перед скобкой.'], solution: ["grep '^[0-9]' mix.txt"] }),
        term('s19-2-8', 'do', 'Посчитайте строки app.log, в которых есть хотя бы одна цифра (класс POSIX).', { files: RX, checks: [{ cmd: '\\[\\[:digit:\\]\\]' }, { last: '^1$' }], hints: ["grep -c '[[:digit:]]' logs/app.log"], solution: ["grep -c '[[:digit:]]' logs/app.log"] }),
      ],
    },
    {
      id: 'rx-quant',
      title: 'Повторители и расширенный синтаксис: * + ? {n,m} | ( )',
      lead: 'Писать [0-9] четыре раза подряд утомительно. Повторители говорят «сколько раз», а альтернатива и группы — «то или это».',
      model: [
        '`*` — предыдущий элемент **0 и более раз**: `ba*r` подходит к br, bar, baar. `.*` — «что угодно любой длины».',
        'В **расширенном** синтаксисе (`grep -E`, а также egrep, awk) есть ещё: `+` — 1 и более, `?` — 0 или 1 (необязательный), `{n}` — ровно n, `{n,m}` — от n до m, `{n,}` — n и больше. `colou?r` → color и colour; `[0-9]{4}` → четыре цифры.',
        '`|` — **альтернатива**: `ERROR|WARN`. Скобки `( )` — **группа**: `(ab)+` повторяет пару ab; `^(INFO|WARN) ` — строка начинается с INFO или WARN.',
        'В базовом синтаксисе (обычный grep) те же возможности пишутся с обратным слешем: `\\+ \\? \\{4\\} \\| \\( \\)`. Проще сразу писать `grep -E`.',
      ],
      syntax: { synopsis: "grep -E 'шаблон'   (* + ? {n,m} | ( ))", options: [['a*', '0+ раз', 'необязательный повтор'], ['a+', '1+ раз (ERE)', 'хотя бы один'], ['a?', '0 или 1 (ERE)', 'необязательная буква'], ['[0-9]{3}', 'ровно 3 раза (ERE)', 'форматы номеров'], ['a|b', 'a или b (ERE)', 'несколько вариантов'], ['(…)', 'группа (ERE)', 'повтор или выбор части']] },
      examples: [
        { title: 'Необязательная буква', cmd: "grep -E '^colou?r$' data/words.txt", out: 'color', note: 'И color, и colour.', live: true },
        { title: 'Два уровня сразу', cmd: "grep -E 'ERROR|WARN' logs/app.log", out: 'ERROR не найден файл config.yml', note: 'Альтернатива.' },
        { title: 'Номера телефонов', cmd: "grep -oE '[0-9]{3}-[0-9]{2}-[0-9]{2}' Documents/report.txt", out: '', note: 'В отчёте номеров нет — попробуйте на своём файле.', live: true },
      ],
      confuse: [
        { a: ['a*', 'ноль и больше — подходит даже пустое'], b: ['a+', 'хотя бы одна a'], rule: '* часто находит «слишком много».' },
        { a: ["grep 'a|b'", 'ищет буквально «a|b»'], b: ["grep -E 'a|b'", 'a или b'], rule: 'Для | + ? {} () — -E.' },
      ],
      errors: [{ msg: "Шаблон 'ERROR|WARN' ничего не нашёл", why: 'Без -E вертикальная черта — обычный символ.' }],
      quiz: [
        { q: "Что подходит под -E 'ba+r'?", options: ['br', 'bar и baar', 'только bar', 'b+r'], answer: 1, why: '+ — один и более.' },
        { q: 'Как записать «ровно 4 цифры» в ERE?', options: ['[0-9]*4', '[0-9]{4}', '[0-9]+4', '(0-9){4}'], answer: 1, why: '{4} — ровно четыре.' },
      ],
      tasks: [
        term('s19-3-1', 'repeat', 'Найдите в app.log строки с ERROR или WARN одной командой grep -E.', { files: RX, checks: [{ cmd: "grep\\s+-E\\s+['\"](ERROR\\|WARN|WARN\\|ERROR)" }, { out: '^WARN' }, { out: '^ERROR' }], hints: ["grep -E 'ERROR|WARN' logs/app.log"], solution: ["grep -E 'ERROR|WARN' logs/app.log"] }),
        term('s19-3-2', 'do', 'Найдите в words.txt слова color и colour (и только их) одним шаблоном с необязательной буквой.', { files: RX, checks: [{ cmd: 'u\\?' }, { out: '^colour$' }, { last: '^color\\ncolour$' }], hints: ["grep -E '^colou?r$' data/words.txt"], solution: ["grep -E '^colou?r$' data/words.txt"] }),
        term('s19-3-3', 'do', 'Найдите в words.txt слова: b, затем одна или больше a, затем r.', { files: RX, checks: [{ cmd: 'a\\+|a\\\\\\+|aa\\*' }, { last: '^bar\\nbaar\\nbaaar$' }], hints: ["grep -E '^ba+r$' data/words.txt"], solution: ["grep -E '^ba+r$' data/words.txt"] }),
        term('s19-3-4', 'do', 'Выведите из contacts.txt только телефоны в формате ддд-дд-дд (только совпадения).', { files: RX, checks: [{ cmd: '-o' }, { cmd: '\\{3\\}|\\{2\\}' }, { out: '^123-45-67$' }, { out: '^555-00-11$' }], hints: ["grep -oE '[0-9]{3}-[0-9]{2}-[0-9]{2}' data/contacts.txt"], solution: ["grep -oE '[0-9]{3}-[0-9]{2}-[0-9]{2}' data/contacts.txt"] }),
        term('s19-3-5', 'fix', 'Команда должна найти строки, начинающиеся с INFO или WARN, но не находит ничего. Исправьте.', { files: RX, broken: "grep '^(INFO|WARN)' logs/app.log", checks: [{ cmd: "grep\\s+-E|egrep|\\\\\\(INFO\\\\\\|WARN\\\\\\)" }, { out: '^WARN медленный' }], hints: ['Группы и | — расширенный синтаксис.'], solution: ["grep -E '^(INFO|WARN)' logs/app.log"] }),
        pick('s19-3-6', 'predict', "Что выведет echo xababy | grep -oE '(ab)+'?", ['ab', 'abab', 'xababy', 'a b'], 1, 'Группа повторяется целиком, жадно.'),
        term('s19-3-7', 'do', 'Извлеките из contacts.txt все адреса почты (только сами адреса).', { files: RX, checks: [{ cmd: '-o' }, { cmd: '@' }, { out: '^anna@mail\\.ru$' }, { out: '^gleb@work\\.org$' }], hints: ["grep -oE '[a-z]+@[a-z]+\\.[a-z]+' data/contacts.txt"], solution: ["grep -oE '[a-z]+@[a-z]+\\.[a-z]+' data/contacts.txt"] }),
        pick('s19-3-8', 'choose', "Почему grep 'a|b' file не находит строки с буквой a?", ['Нужен sudo', 'В базовом синтаксисе | — обычный символ; нужен -E или \\|', 'Нужны двойные кавычки', 'grep не умеет'], 1, 'BRE против ERE.'),
        term('s19-3-8b', 'do', 'Посчитайте в contacts.txt строки с телефонами, которые начинаются с +7 (плюс — экранируйте или возьмите в класс).', { files: RX, checks: [{ cmd: "\\\\\\+7|\\[\\+\\]7" }, { last: '^2$' }], hints: ["grep -c '+7' data/contacts.txt — в BRE + обычный символ; в ERE: grep -cE '\\+7'"], solution: ["grep -cE '\\+7' data/contacts.txt"] }),
        term('s19-3-9', 'do', 'Найдите все файлы в projects, имена которых оканчиваются на .html или .css, через find -regex (расширенный синтаксис: -regextype posix-extended не нужен, используйте \\( \\| \\) или .*).', { files: RX, checks: [{ cmd: 'find\\s+.*-regex' }, { out: 'index\\.html' }, { out: 'style\\.css' }], hints: ["find projects -regex '.*\\.\\(html\\|css\\)'"], solution: ["find projects -regex '.*\\.\\(html\\|css\\)'"] }),
      ],
    },
  ],
  scenario: {
    title: 'Разбор журнала доступа',
    intro: 'Из журнала веб-сервера нужно быстро вытащить ответы на вопросы руководителя.',
    files: {
      ...SANDBOX,
      '/home/learner/access.log': '192.168.1.5 - - "GET /index.html" 200\n10.0.0.7 - - "GET /admin" 403\n192.168.1.5 - - "POST /login" 200\n172.16.0.9 - - "GET /missing.png" 404\n10.0.0.7 - - "GET /admin" 403\n192.168.1.8 - - "GET /about.html" 200\n',
    },
    steps: [
      { goal: 'Сколько запросов завершились ошибкой 4xx (код в конце строки)?', checks: [{ cmd: '-c' }, { last: '^3$' }], hint: "grep -cE ' 4[0-9]{2}$' access.log", solution: ["grep -cE ' 4[0-9]{2}$' access.log"] },
      { goal: 'Выведите только IP-адреса (без повторов), с которых были запросы.', checks: [{ cmd: '-o' }, { cmd: 'sort' }, { out: '^172\\.16\\.0\\.9$' }], hint: "grep -oE '^[0-9.]+' access.log | sort -u", solution: ["grep -oE '^[0-9.]+' access.log | sort -u"] },
      { goal: 'Найдите строки с запросами к страницам .html.', checks: [{ out: 'about\\.html' }, { cmd: '\\\\\\.html' }], hint: "grep '\\.html' access.log", solution: ["grep '\\.html' access.log"] },
      { goal: 'Найдите запросы с методом POST или к /admin одной командой.', checks: [{ cmd: '-E' }, { out: 'POST /login' }, { out: 'GET /admin' }], hint: "grep -E 'POST|/admin' access.log", solution: ["grep -E 'POST|/admin' access.log"] },
    ],
  },
}
