import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const PX: FsSpec = { ...SANDBOX, '/home/learner/invoice.txt': 'Счёт №17\nЧай 120\nКофе 300\nИтого 420\n' }

export const ch22: Chapter = {
  id: 22, book: 'shotts', title: 'Печать', ref: { url: BOOK },
  summary: 'Как устроена печать в Linux (CUPS), отправка заданий (lpr, lp), просмотр очереди (lpq, lpstat) и отмена (cancel, lprm). В учебной системе два принтера: office (задания ждут в очереди) и pdf (печатает в ~/PDF).',
  topics: [
    {
      id: 'print-send',
      title: 'Отправить на печать: lpr и lp',
      lead: 'В Linux печатает не программа, а служба CUPS: команда лишь ставит задание в очередь принтера, а служба забирает его оттуда. Поэтому печать мгновенно «заканчивается», даже если принтер ещё молчит.',
      model: [
        'Путь документа: **команда → очередь (spool) → CUPS → драйвер → принтер**. У каждого принтера свое имя; один из них — принтер **по умолчанию**.',
        'Две равноправные команды из двух традиций: `lpr файл` (BSD) молча ставит задание; `lp файл` (System V) отвечает номером: «request id is office-3».',
        'Выбор принтера: `lpr -P pdf` или `lp -d pdf`. Число копий: `lpr -# 2` или `lp -n 2`. Заголовок задания: `lpr -T имя`.',
        'Без имени файла обе команды печатают **stdin** — поэтому печать удобно ставить в конец конвейера: `pr -l 40 отчёт.txt | lpr`.',
        'В учебной системе: принтер **office** (по умолчанию) держит задания в очереди, принтер **pdf** сразу «печатает» в каталог ~/PDF.',
      ],
      syntax: { synopsis: 'lpr [-P принтер] [-# копий] [-T заголовок] [файл…]   lp [-d принтер] [-n копий] [файл…]', options: [['lpr f', 'на принтер по умолчанию', 'обычная печать'], ['lpr -P pdf f', 'на конкретный принтер', 'печать в PDF'], ['lpr -# 3 f', 'три копии', 'раздаточный материал'], ['lp f', 'то же, с номером задания', 'чтобы потом отменить'], ['… | lpr', 'печать вывода команды', 'конвейеры']] },
      examples: [
        { title: 'Номер задания', cmd: 'lp Documents/notes.txt', out: 'request id is office-1 (1 file(s))', note: 'lp сообщает номер — пригодится для отмены.' },
        { title: 'Печать в PDF', cmd: 'lpr -P pdf Documents/todo.txt; ls PDF', out: 'todo-job1.pdf', note: 'Виртуальный принтер кладёт файл в ~/PDF.' },
      ],
      confuse: [
        { a: ['lpr', 'BSD, молчит'], b: ['lp', 'System V, печатает номер задания'], rule: 'Принтер: lpr -P, lp -d.' },
        { a: ['lpr -P pdf', 'выбор принтера'], b: ['lpr -p', 'другой ключ (форматирование)'], rule: 'Принтер — заглавная P.' },
      ],
      errors: [{ msg: 'lpr: Error - The printer or class does not exist.', why: 'Нет принтера с таким именем — посмотрите lpstat -p.' }, { msg: 'lpr: Error - unable to access "x" - No such file or directory', why: 'Опечатка в имени файла.' }],
      quiz: [{ q: 'Почему lpr завершается сразу, даже если принтер медленный?', options: ['Он ничего не печатает', 'Он только ставит задание в очередь CUPS', 'Принтер уже напечатал', 'lpr работает в фоне'], answer: 1, why: 'Дальше задание обрабатывает служба.' }],
      tasks: [
        term('s22-1-1', 'repeat', 'Отправьте invoice.txt на печать командой lp и запомните номер задания.', { files: PX, checks: [{ cmd: '^\\s*lp\\s+invoice\\.txt' }, { out: '^request id is office-1' }], hints: ['lp invoice.txt'], solution: ['lp invoice.txt'] }),
        term('s22-1-2', 'do', 'Напечатайте invoice.txt на виртуальный принтер pdf командой lpr.', { files: PX, checks: [{ cmd: 'lpr\\s+.*-P\\s*pdf' }, { file: '/home/learner/PDF/invoice-job1.pdf', has: 'Итого 420' }], hints: ['lpr -P pdf invoice.txt'], solution: ['lpr -P pdf invoice.txt'] }),
        term('s22-1-3', 'do', 'Напечатайте Documents/report.txt в PDF двумя копиями командой lp.', { files: PX, checks: [{ cmd: 'lp\\s+.*-d\\s*pdf' }, { cmd: '-n\\s*2' }, { file: '/home/learner/PDF/report-job1.pdf', has: 'copies: 2' }], hints: ['lp -d pdf -n 2 Documents/report.txt'], solution: ['lp -d pdf -n 2 Documents/report.txt'] }),
        pick('s22-1-4', 'predict', 'Что выведет lpr invoice.txt при успехе?', ['request id is office-1', 'Ничего', 'printing…', 'Содержимое файла'], 1, 'lpr молчит, номер сообщает lp.'),
        term('s22-1-5', 'do', 'Напечатайте в PDF список файлов домашнего каталога (вывод ls -l) — через конвейер, с заголовком задания listing.', { files: PX, checks: [{ cmd: 'ls\\s+-l.*\\|\\s*lpr' }, { cmd: '-T\\s*listing' }, { file: '/home/learner/PDF/listing-job1.pdf', has: 'invoice.txt' }], hints: ['ls -l | lpr -P pdf -T listing'], solution: ['ls -l | lpr -P pdf -T listing'] }),
        term('s22-1-6', 'fix', 'Команда должна печатать на принтер pdf, но ругается. Исправьте.', { files: PX, broken: 'lpr -P PDF invoice.txt', checks: [{ cmd: '-P\\s*pdf' }, { file: '/home/learner/PDF/invoice-job1.pdf', exists: true }], hints: ['Имена принтеров чувствительны к регистру.'], solution: ['lpr -P pdf invoice.txt'] }),
        pick('s22-1-7', 'choose', 'Как выбрать принтер в команде lp?', ['-P', '-d', '-p', '-n'], 1, 'lp -d (destination); у lpr — -P.'),
        term('s22-1-8', 'do', 'Подготовьте invoice.txt страницей pr с заголовком «Счёт» и отправьте результат в PDF одним конвейером.', { files: PX, checks: [{ cmd: 'pr\\s+.*-h.*\\|\\s*(lpr|lp)\\b' }, { file: '/home/learner/PDF/invoice-job1.pdf', has: 'Счёт' }], hints: ['pr -h Счёт invoice.txt | lpr -P pdf -T invoice'], solution: ['pr -h Счёт invoice.txt | lpr -P pdf -T invoice'] }),
      ],
    },
    {
      id: 'print-queue',
      title: 'Очередь: lpq, lpstat, cancel',
      lead: 'Принтер замял бумагу, а вы отправили 50 страниц не туда? Нужно уметь посмотреть очередь и убрать из неё лишнее.',
      model: [
        '`lpq` показывает очередь принтера по умолчанию: ранг (active — печатается сейчас), владельца, **номер задания**, имя файла и размер. `lpq -P pdf` — другого принтера, `lpq -a` — всех.',
        '`lpstat` — состояние системы печати: `-p` — принтеры и их статус, `-d` — принтер по умолчанию, `-o` — задания, `-t` — всё сразу.',
        '`cancel номер` (или `cancel office-3`) удаляет задание из очереди; `cancel -a` — все ваши задания. BSD-аналог: `lprm номер`, `lprm -` — все ваши.',
        'Чужие задания отменить нельзя — только root. Задание, которое уже ушло на принтер целиком, отменить тоже поздно.',
      ],
      syntax: { synopsis: 'lpq [-P принтер | -a]   lpstat [-p] [-d] [-o] [-t]   cancel [номер | -a]   lprm [номер | -]', options: [['lpq', 'очередь', 'что ждёт печати'], ['lpstat -p -d', 'принтеры и умолчание', 'куда печатать'], ['lpstat -o', 'все задания', 'номера для отмены'], ['cancel 3', 'отменить задание 3', 'ошибочная печать'], ['cancel -a', 'отменить все свои', 'очистить очередь']] },
      examples: [
        { title: 'Какие принтеры есть', cmd: 'lpstat -p -d', out: 'system default destination: office', note: 'Принтер по умолчанию и статус каждого.' },
        { title: 'Пустая очередь', cmd: 'lpq', out: 'office is ready', note: 'no entries — нечего печатать.' },
      ],
      confuse: [
        { a: ['cancel', 'System V'], b: ['lprm', 'BSD'], rule: 'Делают одно и то же.' },
        { a: ['lpq', 'очередь одного принтера'], b: ['lpstat -o', 'задания всех принтеров'], rule: 'Обзор — lpstat.' },
      ],
      errors: [{ msg: 'cancel: Job #9: does not exist.', why: 'Неверный номер — посмотрите lpq.' }, { msg: 'cancel: Forbidden', why: 'Задание чужое.' }],
      quiz: [{ q: 'Как узнать номер задания для отмены?', options: ['lpq', 'lpr', 'ps', 'jobs'], answer: 0, why: 'Столбец Job в lpq (или lpstat -o).' }],
      tasks: [
        term('s22-2-1', 'repeat', 'Посмотрите, какие принтеры есть в системе и какой из них по умолчанию.', { files: PX, checks: [{ cmd: 'lpstat' }, { out: 'system default destination: office' }, { out: '^printer pdf' }], hints: ['lpstat -p -d'], solution: ['lpstat -p -d'] }),
        term('s22-2-2', 'do', 'Отправьте invoice.txt на принтер office и убедитесь по очереди, что задание там.', { files: PX, checks: [{ cmd: 'lpr|lp\\b' }, { last: 'active\\s+learner\\s+1\\s+invoice\\.txt' }], hints: ['lpr invoice.txt; lpq'], solution: ['lpr invoice.txt', 'lpq'] }),
        term('s22-2-3', 'do', 'Отправьте на office два файла: Documents/notes.txt, затем invoice.txt. Отмените первый и покажите очередь.', { files: PX, checks: [{ cmd: 'cancel\\s+(office-)?1|lprm\\s+1' }, { last: 'invoice\\.txt' }, { last: '^(?![\\s\\S]*notes\\.txt)' }], hints: ['lpr Documents/notes.txt; lpr invoice.txt', 'cancel 1; lpq'], solution: ['lpr Documents/notes.txt', 'lpr invoice.txt', 'cancel 1', 'lpq'] }),
        pick('s22-2-4', 'predict', 'В очереди задания 4 и 5 (ваши). Что останется после cancel -a?', ['Задание 5', 'Задание 4', 'Ничего', 'Ошибка'], 2, '-a — все ваши задания.'),
        term('s22-2-5', 'do', 'Поставьте в очередь office три копии Documents/report.txt (по lpr), затем очистите очередь от всех своих заданий командой lprm и проверьте lpq.', { files: PX, checks: [{ cmd: 'lprm\\s+-' }, { last: 'no entries' }], hints: ['lpr -# 3 Documents/report.txt', 'lprm -; lpq'], solution: ['lpr -# 3 Documents/report.txt', 'lprm -', 'lpq'] }),
        term('s22-2-6', 'do', 'Отправьте invoice.txt на office и покажите список всех заданий во всех очередях через lpstat.', { files: PX, checks: [{ cmd: 'lpstat\\s+-o' }, { last: '^office-1\\s+learner' }], hints: ['lpr invoice.txt; lpstat -o'], solution: ['lpr invoice.txt', 'lpstat -o'] }),
        pick('s22-2-7', 'choose', 'Какая команда покажет всё о системе печати сразу?', ['lpq -a', 'lpstat -t', 'lpr -l', 'cancel -a'], 1, '-t — total.'),
        term('s22-2-8', 'fix', 'Нужно отменить задание office-2, но команда ошибается. Исправьте.', { files: PX, broken: 'lpr a; cancel 9', checks: [{ cmd: 'cancel\\s+(office-)?2' }], hints: ['Сначала создайте два задания: lpr Documents/notes.txt; lpr invoice.txt', 'Номер второго задания — 2.'], solution: ['lpr Documents/notes.txt', 'lpr invoice.txt', 'cancel office-2'] }),
      ],
    },
  ],
  scenario: {
    title: 'Пачка документов',
    intro: 'Нужно распечатать счёт и отчёт, но один документ отправлен по ошибке.',
    files: PX,
    steps: [
      { goal: 'Узнайте, какой принтер используется по умолчанию.', checks: [{ cmd: 'lpstat\\s+.*-d|lpstat\\s+-t' }], hint: 'lpstat -d', solution: ['lpstat -d'] },
      { goal: 'Отправьте на office invoice.txt и Documents/notes.txt (двумя командами lp).', checks: [{ cmd: 'lp\\s+.*notes\\.txt' }, { out: 'request id is office-2' }], hint: 'lp invoice.txt; lp Documents/notes.txt', solution: ['lp invoice.txt', 'lp Documents/notes.txt'] },
      { goal: 'notes.txt отправлен по ошибке — отмените это задание и покажите очередь.', checks: [{ cmd: 'cancel\\s+(office-)?2' }, { last: 'invoice\\.txt' }], hint: 'cancel 2; lpq', solution: ['cancel 2', 'lpq'] },
      { goal: 'Сохраните копию отчёта Documents/report.txt в PDF.', checks: [{ file: '/home/learner/PDF/report-job3.pdf', exists: true }], hint: 'lpr -P pdf Documents/report.txt', solution: ['lpr -P pdf Documents/report.txt'] },
    ],
  },
}
