import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch18: Chapter = {
  id: 18, book: 'shotts', title: 'Архивирование и резервные копии', ref: { url: BOOK },
  summary: 'Сжатие (gzip, bzip2, zip), архивы tar (создать, посмотреть, распаковать, выборочно) и синхронизация копий rsync — локально и на сервер.',
  topics: [
    {
      id: 'compress',
      title: 'Сжатие: gzip, bzip2, zip',
      lead: 'Логи, выгрузки и бэкапы занимают много места, а сжимаются в разы. В Linux сжатие и упаковка в архив — две разные операции, и это важно понять сразу.',
      model: [
        '`gzip файл` сжимает файл и **заменяет** его на `файл.gz`. `gunzip файл.gz` (или `gzip -d`) возвращает исходный. `-k` (keep) оставляет оригинал. `gzip -l файл.gz` — степень сжатия.',
        '`zcat файл.gz` выводит содержимое без распаковки на диск — удобно для старых логов: `zcat app.log.gz | grep ERROR`. Есть и `zgrep`, `zless`.',
        '`bzip2` / `bunzip2` — то же, сжимает сильнее, но медленнее; расширение `.bz2`.',
        'gzip сжимает **один файл**. Чтобы сжать каталог, его сначала упаковывают в один файл — архив tar (следующая тема). Формат **zip** делает и то, и другое сразу и понятен Windows: `zip -r архив.zip каталог`, `unzip архив.zip`, `unzip -l` — список. Пакеты zip/unzip обычно ставят отдельно.',
      ],
      syntax: { synopsis: 'gzip [-k] файл   gunzip файл.gz   zcat файл.gz   bzip2 файл   zip -r a.zip dir   unzip [-l] [-d каталог] a.zip', options: [['gzip f', 'сжать (f → f.gz)', 'старый лог'], ['gzip -k f', 'сжать, оставив оригинал', 'нужны оба'], ['zcat f.gz', 'читать без распаковки', 'grep по старым логам'], ['zip -r a.zip dir', 'архив zip каталога', 'отправить пользователю Windows'], ['unzip -d dir a.zip', 'распаковать в каталог', 'не мусорить']] },
      examples: [
        { title: 'Сжать, оставив оригинал', cmd: 'gzip -k logs/app.log; ls logs', out: 'app.log app.log.gz old.log', note: 'Без -k исходный app.log исчез бы.' },
        { title: 'Читать сжатое', cmd: 'gzip logs/app.log; zcat logs/app.log.gz | head -2', out: 'INFO старт сервера', note: 'На диск ничего не распаковано.' },
      ],
      confuse: [
        { a: ['gzip', 'сжимает один файл'], b: ['tar', 'упаковывает много файлов в один (без сжатия)'], rule: 'tar + gzip = .tar.gz.' },
        { a: ['gzip f', 'f заменяется на f.gz'], b: ['gzip -k f', 'остаются оба'], rule: 'k — keep.' },
      ],
      errors: [{ msg: 'gzip: dir is a directory -- ignored', why: 'gzip не сжимает каталоги — используйте tar czf или zip -r.' }, { msg: 'unknown suffix -- ignored', why: 'gunzip ждёт файл с окончанием .gz.' }],
      quiz: [
        { q: 'Что останется после gzip report.txt?', options: ['report.txt и report.txt.gz', 'Только report.txt.gz', 'Только report.txt', 'report.zip'], answer: 1, why: 'gzip заменяет файл сжатым.' },
        { q: 'Как поискать ERROR в сжатом логе, не распаковывая его?', options: ['grep ERROR log.gz', 'zcat log.gz | grep ERROR', 'gunzip | grep', 'cat log.gz | grep'], answer: 1, why: 'zcat выводит распакованное содержимое.' },
      ],
      tasks: [
        term('s18-1-1', 'repeat', 'Сожмите logs/old.log утилитой gzip.', { checks: [{ file: '/home/learner/logs/old.log.gz', exists: true }, { file: '/home/learner/logs/old.log', exists: false }], hints: ['gzip logs/old.log'], solution: ['gzip logs/old.log'] }),
        term('s18-1-2', 'do', 'Сожмите logs/app.log, но сохраните и оригинал.', { checks: [{ file: '/home/learner/logs/app.log.gz', exists: true }, { file: '/home/learner/logs/app.log', exists: true }], hints: ['gzip -k logs/app.log'], solution: ['gzip -k logs/app.log'] }),
        term('s18-1-3', 'do', 'Лог уже сжат (logs/app.log.gz). Найдите в нём строки с ERROR, не распаковывая файл на диск.', { files: undefined, checks: [{ cmd: 'zcat|zgrep|gzip\\s+-dc|gunzip\\s+-c' }, { out: 'ERROR сбой соединения' }, { file: '/home/learner/logs/app.log.gz', exists: true }], hints: ['Сначала gzip logs/app.log, затем zcat logs/app.log.gz | grep ERROR.'], solution: ['gzip logs/app.log', 'zcat logs/app.log.gz | grep ERROR'] }),
        pick('s18-1-4', 'predict', 'Что ответит команда?', ['Сожмёт каталог', 'gzip: Documents is a directory -- ignored', 'Создаст Documents.tar.gz', 'Ничего'], 1, 'Каталоги gzip не сжимает.', 'gzip Documents'),
        term('s18-1-5', 'do', 'Распакуйте сжатый файл data/names.txt.gz обратно (сначала сожмите names.txt, чтобы было что распаковывать).', { checks: [{ cmd: 'gunzip|gzip\\s+-d' }, { file: '/home/learner/data/names.txt', exists: true }, { file: '/home/learner/data/names.txt.gz', exists: false }], hints: ['gzip data/names.txt; gunzip data/names.txt.gz'], solution: ['gzip data/names.txt', 'gunzip data/names.txt.gz'] }),
        term('s18-1-6', 'do', 'Установите zip и упакуйте каталог Pictures в pics.zip.', { checks: [{ pkg: 'zip' }, { file: '/home/learner/pics.zip', exists: true }, { cmd: 'zip\\s+-r' }], hints: ['sudo apt install zip', 'zip -r pics.zip Pictures'], solution: ['sudo apt install zip', 'zip -r pics.zip Pictures'] }),
        term('s18-1-7', 'do', 'Архив docs.zip уже есть. Посмотрите его содержимое, а затем распакуйте в каталог restore.', { files: undefined, pkgs: ['zip', 'unzip'], checks: [{ cmd: 'unzip\\s+-l' }, { file: '/home/learner/restore/Documents/notes.txt', exists: true }], hints: ['zip -r docs.zip Documents — создать архив', 'unzip -l docs.zip; unzip docs.zip -d restore'], solution: ['zip -r docs.zip Documents', 'unzip -l docs.zip', 'unzip docs.zip -d restore'] }),
        pick('s18-1-8', 'choose', 'Нужно отправить папку коллеге на Windows. Какой формат удобнее?', ['.tar', '.gz', '.zip', '.bz2'], 2, 'Windows открывает zip без дополнительных программ.'),
        term('s18-1-9', 'do', 'Сожмите data/people.csv сильнее, чем gzip — утилитой bzip2.', { checks: [{ file: '/home/learner/data/people.csv.bz2', exists: true }], hints: ['bzip2 data/people.csv'], solution: ['bzip2 data/people.csv'] }),
      ],
    },
    {
      id: 'tar',
      title: 'Архивы tar',
      lead: 'tar — главный формат архивов в Linux: им упаковывают исходники, бэкапы, выкладки на сервер. Достаточно запомнить три буквы действия и пару модификаторов.',
      model: [
        'Действие (одно): **c** — создать архив, **t** — показать список, **x** — извлечь. Модификаторы: **f** имя — файл архива (почти всегда нужен, ставят последним перед именем), **v** — подробно, **z** — со сжатием gzip (`.tar.gz`, `.tgz`), **j** — bzip2 (`.tar.bz2`).',
        'Создать: `tar czf proj.tar.gz projects`. Посмотреть: `tar tzf proj.tar.gz`. Извлечь: `tar xzf proj.tar.gz`. Дефис перед буквами необязателен: `tar -czf` = `tar czf`.',
        '`-C каталог` — распаковать (или упаковать) относительно другого каталога: `tar xzf proj.tar.gz -C /tmp`. Без -C файлы появятся в текущем каталоге — и могут перезаписать существующие!',
        'Можно извлечь только часть: `tar xf docs.tar Documents/notes.txt`. Пути пишутся так, как их показывает `tar tf`.',
      ],
      syntax: { synopsis: 'tar c|t|x [v][z|j]f архив [файлы…] [-C каталог]', options: [['tar czf a.tar.gz dir', 'создать сжатый архив', 'бэкап каталога'], ['tar tzf a.tar.gz', 'список файлов', 'что внутри'], ['tar xzf a.tar.gz', 'распаковать сюда', 'восстановить'], ['-C dir', 'в другой каталог', 'не мусорить'], ['tar xf a.tar путь', 'извлечь один файл', 'нужен только он']] },
      examples: [
        { title: 'Создать и посмотреть', cmd: 'tar czf proj.tar.gz projects; tar tzf proj.tar.gz', out: 'projects/', note: 'Каталоги в списке оканчиваются на /.' },
        { title: 'Подробно', cmd: 'tar cvf docs.tar Documents', out: 'Documents/notes.txt', note: 'v печатает каждый упакованный файл.' },
      ],
      confuse: [
        { a: ['tar czf a.tar.gz dir', 'c — создать'], b: ['tar xzf a.tar.gz', 'x — извлечь'], rule: 'c — create, x — extract, t — table.' },
        { a: ['tar cf a.tar dir', 'без сжатия'], b: ['tar czf a.tar.gz dir', 'со сжатием gzip'], rule: 'z — gzip.' },
        { a: ['tar czf dir a.tar.gz', 'архив назовётся dir! — ошибка'], b: ['tar czf a.tar.gz dir', 'после f — имя архива'], rule: 'f и сразу имя архива.' },
      ],
      errors: [{ msg: 'tar: Cowardly refusing to create an empty archive', why: 'Не указали, что упаковывать.' }, { msg: 'Not found in archive', why: 'Путь не совпадает с тем, что показывает tar tf.' }],
      quiz: [
        { q: 'Какая команда покажет содержимое a.tar.gz?', options: ['tar xzf a.tar.gz', 'tar tzf a.tar.gz', 'tar czf a.tar.gz', 'cat a.tar.gz'], answer: 1, why: 't — список.' },
        { q: 'Как распаковать архив в /tmp?', options: ['tar xzf a.tar.gz /tmp', 'tar xzf a.tar.gz -C /tmp', 'cd a.tar.gz /tmp', 'tar -C a.tar.gz'], answer: 1, why: '-C задаёт каталог.' },
      ],
      tasks: [
        term('s18-2-1', 'repeat', 'Упакуйте каталог projects в сжатый архив proj.tar.gz.', { checks: [{ file: '/home/learner/proj.tar.gz', re: '^GZ1' }, { cmd: 'tar\\s+-?c' }], hints: ['tar czf proj.tar.gz projects'], solution: ['tar czf proj.tar.gz projects'] }),
        term('s18-2-2', 'do', 'Создайте архив docs.tar.gz из Documents и выведите список файлов в нём.', { checks: [{ cmd: 'tar\\s+-?t' }, { out: '^Documents/todo\\.txt$' }], hints: ['tar czf docs.tar.gz Documents; tar tzf docs.tar.gz'], solution: ['tar czf docs.tar.gz Documents', 'tar tzf docs.tar.gz'] }),
        term('s18-2-3', 'do', 'Упакуйте projects в proj.tar.gz и распакуйте его в каталог restore (создайте его).', { checks: [{ file: '/home/learner/restore/projects/web/index.html', exists: true }, { cmd: '-C\\s+restore' }], hints: ['mkdir restore; tar xzf proj.tar.gz -C restore'], solution: ['tar czf proj.tar.gz projects', 'mkdir restore', 'tar xzf proj.tar.gz -C restore'] }),
        term('s18-2-4', 'fix', 'Команда должна создать архив site.tar.gz из projects/web, но аргументы перепутаны. Исправьте.', { broken: 'tar czf projects/web site.tar.gz', checks: [{ file: '/home/learner/site.tar.gz', re: '^GZ1' }], hints: ['После f — имя архива, потом что упаковывать.'], solution: ['tar czf site.tar.gz projects/web'] }),
        pick('s18-2-5', 'predict', 'Что сделает команда в каталоге, где уже есть изменённый projects/notes.txt?', ['Спросит подтверждение', 'Молча перезапишет его версией из архива', 'Пропустит', 'Ошибка'], 1, 'tar не спрашивает — поэтому распаковывают в пустой каталог через -C.', 'tar xzf proj.tar.gz'),
        term('s18-2-6', 'do', 'Из архива docs.tar (создайте его из Documents) извлеките в каталог /tmp только файл Documents/todo.txt.', { checks: [{ file: '/tmp/Documents/todo.txt', exists: true }, { file: '/tmp/Documents/notes.txt', exists: false }], hints: ['tar cf docs.tar Documents', 'tar xf docs.tar Documents/todo.txt -C /tmp'], solution: ['tar cf docs.tar Documents', 'tar xf docs.tar Documents/todo.txt -C /tmp'] }),
        term('s18-2-7', 'do', 'Сделайте архив logs.tar.bz2 каталога logs со сжатием bzip2.', { checks: [{ file: '/home/learner/logs.tar.bz2', re: '^BZ1' }], hints: ['tar cjf logs.tar.bz2 logs'], solution: ['tar cjf logs.tar.bz2 logs'] }),
        pick('s18-2-8', 'choose', 'Какая буква в tar отвечает за сжатие gzip?', ['g', 'z', 'j', 'c'], 1, 'z — gzip, j — bzip2.'),
        term('s18-2-9', 'do', 'Сделайте архив backup-ДАТА.tar.gz каталога Documents, где ДАТА — сегодняшняя дата вида ГГГГ-ММ-ДД (подстановка $(date +%F)).', { checks: [{ cmd: 'backup-\\$\\(date \\+%F\\)\\.tar\\.gz' }, { cmd: 'tar\\s+-?c' }], hints: ['tar czf backup-$(date +%F).tar.gz Documents'], solution: ['tar czf backup-$(date +%F).tar.gz Documents'] }),
      ],
    },
    {
      id: 'rsync',
      title: 'Резервные копии: rsync',
      lead: 'Копировать весь каталог заново при каждом бэкапе долго. rsync переносит только изменившееся — локально или на сервер — и умеет держать копию точным зеркалом.',
      model: [
        '`rsync -av источник приёмник`: **-a** (archive) — рекурсивно, с правами и временем изменения; **-v** — показывать, что копируется. При повторном запуске копируются только новые и изменённые файлы.',
        '**Слеш в конце источника важен**: `rsync -av Documents/ backup/` копирует **содержимое** Documents в backup; `rsync -av Documents backup/` создаст `backup/Documents`.',
        '`--delete` удаляет в приёмнике файлы, которых больше нет в источнике, — копия становится точным зеркалом. Это опасно, поэтому сначала запускают **пробный прогон** `-n` (dry run): rsync покажет, что сделал бы, ничего не меняя.',
        'Приёмник может быть на другой машине: `rsync -av Documents server:backup/` — rsync работает через ssh. Пакет rsync в учебной системе ставится отдельно.',
      ],
      syntax: { synopsis: 'rsync -av [-n] [--delete] источник[/] [польз@узел:]приёмник', options: [['-a', 'архивный режим (рекурсия, права, время)', 'всегда для бэкапа'], ['-v', 'подробно', 'видеть, что копируется'], ['-n', 'пробный прогон', 'перед --delete'], ['--delete', 'удалять лишнее в приёмнике', 'точное зеркало'], ['dir/ vs dir', 'содержимое или сам каталог', 'куда ляжет']] },
      examples: [{ title: 'Повторный запуск', cmd: 'sudo apt install rsync > /dev/null; rsync -av Documents/ backup/; rsync -av Documents/ backup/', out: 'sending incremental file list', note: 'Второй раз список пуст — всё уже скопировано.' }],
      confuse: [
        { a: ['rsync -av Documents/ backup/', 'содержимое → backup'], b: ['rsync -av Documents backup/', 'backup/Documents'], rule: 'Слеш = «внутренности».' },
        { a: ['cp -r', 'копирует всё каждый раз'], b: ['rsync -a', 'только изменения'], rule: 'Для регулярных копий — rsync.' },
      ],
      errors: [{ msg: 'Command \'rsync\' not found', why: 'sudo apt install rsync.' }],
      quiz: [{ q: 'Зачем запускать rsync -n перед --delete?', options: ['Так быстрее', 'Увидеть, что будет удалено, ничего не меняя', 'Без -n не работает', 'Для сжатия'], answer: 1, why: '-n — dry run.' }],
      tasks: [
        term('s18-3-1', 'repeat', 'Скопируйте содержимое Documents в каталог backup с помощью rsync -av.', { pkgs: ['rsync'], checks: [{ file: '/home/learner/backup/notes.txt', exists: true }, { cmd: 'rsync\\s+-a' }], hints: ['rsync -av Documents/ backup/'], solution: ['rsync -av Documents/ backup/'] }),
        pick('s18-3-2', 'predict', 'Где окажется notes.txt?', ['backup/notes.txt', 'backup/Documents/notes.txt', 'Documents/backup/notes.txt', 'Ошибка'], 1, 'Без слеша копируется сам каталог.', 'rsync -av Documents backup/'),
        term('s18-3-3', 'fix', 'Нужно, чтобы файлы Documents лежали прямо в backup, а команда кладёт их в backup/Documents. Исправьте.', { pkgs: ['rsync'], broken: 'rsync -av Documents backup/', checks: [{ file: '/home/learner/backup/notes.txt', exists: true }], hints: ['Слеш в конце источника.'], solution: ['rsync -av Documents/ backup/'] }),
        term('s18-3-4', 'do', 'Установите rsync и сделайте копию каталога projects в backup (чтобы появился backup/projects).', { checks: [{ pkg: 'rsync' }, { file: '/home/learner/backup/projects/web/app.js', exists: true }], hints: ['sudo apt install rsync; rsync -av projects backup/'], solution: ['sudo apt install rsync', 'rsync -av projects backup/'] }),
        term('s18-3-5', 'do', 'Сделайте копию Documents/ в backup/, удалите Documents/todo.txt и сначала пробным прогоном, а затем по-настоящему сделайте backup точным зеркалом.', { pkgs: ['rsync'], checks: [{ cmd: 'rsync\\s+-[a-z]*n[a-z]*\\s.*--delete|rsync\\s+.*--delete.*-n|rsync\\s+-n' }, { file: '/home/learner/backup/todo.txt', exists: false }, { file: '/home/learner/backup/notes.txt', exists: true }], hints: ['rsync -avn --delete Documents/ backup/', 'затем без n'], solution: ['rsync -av Documents/ backup/', 'rm Documents/todo.txt', 'rsync -avn --delete Documents/ backup/', 'rsync -av --delete Documents/ backup/'] }),
        pick('s18-3-6', 'choose', 'Вы запускаете rsync каждый вечер. Что он скопирует во второй раз, если ничего не менялось?', ['Всё заново', 'Ничего', 'Только каталоги', 'Только скрытые файлы'], 1, 'rsync переносит только отличия.'),
        term('s18-3-7', 'do', 'Скопируйте каталог Documents на учебный сервер в его каталог backup через rsync.', { pkgs: ['rsync'], checks: [{ remote: '/home/learner/backup/Documents/notes.txt', exists: true }, { cmd: 'rsync\\s+.*server:' }], hints: ['rsync -av Documents server:backup/'], solution: ['rsync -av Documents server:backup/'] }),
        pick('s18-3-8', 'choose', 'Чем опасен --delete?', ['Ничем', 'Удалит в приёмнике всё, чего нет в источнике, — в том числе если вы перепутали каталоги', 'Удаляет источник', 'Требует root'], 1, 'Поэтому сначала -n.'),
      ],
    },
  ],
  scenario: {
    title: 'Еженедельный бэкап',
    intro: 'Настройте понятную процедуру: архив на память и зеркало на сервере.',
    files: {},
    steps: [
      { goal: 'Упакуйте Documents и projects в один сжатый архив weekly.tar.gz.', checks: [{ file: '/home/learner/weekly.tar.gz', re: '^GZ1' }], hint: 'tar czf weekly.tar.gz Documents projects', solution: ['tar czf weekly.tar.gz Documents projects'] },
      { goal: 'Проверьте, что в архиве есть projects/web/index.html.', checks: [{ cmd: 'tar\\s+-?t' }, { out: '^projects/web/index\\.html$' }], hint: 'tar tzf weekly.tar.gz', solution: ['tar tzf weekly.tar.gz'] },
      { goal: 'Установите rsync и сделайте зеркало Documents/ на сервере в backup/docs/.', checks: [{ remote: '/home/learner/backup/docs/report.txt', exists: true }], hint: 'sudo apt install rsync; rsync -av Documents/ server:backup/docs/', solution: ['sudo apt install rsync', 'rsync -av Documents/ server:backup/docs/'] },
      { goal: 'Скопируйте сам архив weekly.tar.gz на сервер в backup/.', checks: [{ remote: '/home/learner/backup/weekly.tar.gz', exists: true }], hint: 'scp weekly.tar.gz server:backup/', solution: ['scp weekly.tar.gz server:backup/'] },
    ],
  },
}
