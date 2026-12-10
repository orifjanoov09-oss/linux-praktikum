import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

/** Полигон + старые файлы и мусор для поиска. */
const MESS: FsSpec = {
  ...SANDBOX,
  '/home/learner/tmp/a.tmp': 'x\n',
  '/home/learner/tmp/b.tmp': '',
  '/home/learner/tmp/keep.txt': 'важное\n',
  '/home/learner/projects/web/old.bak': 'старое\n',
  '/home/learner/Documents/draft.bak': '',
}

export const ch17: Chapter = {
  id: 17, book: 'shotts', title: 'Поиск файлов', ref: { url: BOOK },
  summary: 'locate — мгновенный поиск по базе имён; find — поиск по любым признакам (имя, тип, размер, время, права) и действия над найденным (-delete, -exec, xargs).',
  topics: [
    {
      id: 'locate-find',
      title: 'locate и find: поиск по имени и типу',
      lead: '«Где-то был файл с отчётом…» — в Linux его находят одной командой, даже среди сотен тысяч файлов.',
      model: [
        '`locate часть_имени` ищет по заранее собранной **базе имён** — мгновенно, по всей системе. Минус: база обновляется раз в сутки (`sudo updatedb`), свежих файлов в ней может не быть.',
        '`find где условия` обходит каталоги **прямо сейчас** — медленнее, но точно и по любым признакам. Без условий печатает всё подряд: `find Documents`.',
        '`-name \'шаблон\'` — по имени с подстановками (`*.txt`). Шаблон **берут в кавычки**, иначе оболочка раскроет `*` раньше find. `-iname` — без учёта регистра.',
        '`-type f` — только обычные файлы, `-type d` — только каталоги, `-type l` — ссылки. Несколько условий подряд означают «И»: `find . -type f -name \'*.log\'`.',
      ],
      syntax: { synopsis: "locate имя   find [где] [-name 'шаблон'] [-iname …] [-type f|d|l]", options: [['locate notes', 'быстро по базе', 'где-то в системе'], ["find . -name '*.txt'", 'по шаблону имени', 'все текстовые'], ["-iname '*.jpg'", 'без учёта регистра', 'JPG и jpg'], ['-type d', 'только каталоги', 'структура'], ['-maxdepth 1', 'не глубже уровня', 'только верхний уровень']] },
      examples: [
        { title: 'Все .txt', cmd: "find . -name '*.txt'", out: './Documents/notes.txt', note: 'Путь показывается от точки старта.' },
        { title: 'Только каталоги', cmd: 'find . -type d', out: '.', note: 'Сам стартовый каталог тоже подходит.' },
        { title: 'По базе имён', cmd: 'locate notes.txt', out: '/home/learner/Documents/notes.txt', note: 'Мгновенно, но только то, что есть в базе.' },
      ],
      confuse: [
        { a: ['locate', 'база имён: быстро, может отставать'], b: ['find', 'живой обход: медленнее, точно'], rule: 'Свежий файл — только find.' },
        { a: ["find . -name '*.txt'", 'шаблон получает find'], b: ['find . -name *.txt', 'оболочка раскроет * заранее — ошибка или неверный результат'], rule: 'Шаблоны — в кавычках.' },
      ],
      errors: [{ msg: 'find: paths must precede expression', why: 'Шаблон без кавычек раскрылся в несколько имён. Возьмите его в кавычки.' }],
      quiz: [
        { q: 'Почему locate может не найти файл, созданный минуту назад?', options: ['Он ищет только в /usr', 'База имён ещё не обновлена', 'Нужен sudo', 'Он ищет только каталоги'], answer: 1, why: 'Обновление — sudo updatedb.' },
        { q: 'Как найти только каталоги?', options: ['-type f', '-type d', '-name d', '-dir'], answer: 1, why: 'd — directory.' },
      ],
      tasks: [
        term('s17-1-1', 'repeat', 'Найдите в домашнем каталоге все файлы с расширением .txt.', { files: MESS, checks: [{ cmd: "find\\s+\\S*\\s*-name\\s+['\"]\\*\\.txt['\"]" }, { out: 'Documents/notes\\.txt' }], hints: ["find . -name '*.txt'"], solution: ["find . -name '*.txt'"] }),
        term('s17-1-2', 'do', 'Найдите все изображения .jpg в Pictures независимо от регистра расширения.', { files: MESS, checks: [{ cmd: '-iname' }, { out: 'Img3\\.JPG' }], hints: ["find Pictures -iname '*.jpg'"], solution: ["find Pictures -iname '*.jpg'"] }),
        term('s17-1-3', 'do', 'Выведите все подкаталоги projects (включая сам projects).', { files: MESS, checks: [{ cmd: 'find\\s+projects\\s+-type\\s+d' }, { last: 'projects/web' }], hints: ['find projects -type d'], solution: ['find projects -type d'] }),
        term('s17-1-4', 'fix', 'Команда должна найти все .bak-файлы во всём домашнем каталоге, но шаблон раскрывается раньше времени. Исправьте.', { files: MESS, broken: 'find . -name *.bak', checks: [{ cmd: "-name\\s+['\"]\\*\\.bak['\"]|-name\\s+\\\\\\*\\.bak" }, { out: 'old\\.bak' }, { out: 'draft\\.bak' }], hints: ['Кавычки вокруг шаблона.'], solution: ["find . -name '*.bak'"] }),
        pick('s17-1-5', 'choose', 'Нужно быстро найти, где в системе лежит файл sshd_config. Что быстрее всего?', ['find / -name sshd_config', 'locate sshd_config', 'ls -R /', 'grep sshd_config'], 1, 'locate ищет по базе мгновенно.'),
        term('s17-1-6', 'do', 'Найдите через locate все файлы с notes в имени.', { files: MESS, checks: [{ cmd: 'locate\\s+notes' }, { out: '/home/learner/projects/notes\\.txt' }], hints: ['locate notes'], solution: ['locate notes'] }),
        pick('s17-1-7', 'predict', 'Что выведет команда (в каталоге с файлами a.txt и b.log)?', ['./a.txt', './a.txt и ./b.log', 'Ничего', 'Ошибку'], 0, 'Только файлы, имя которых подходит под *.txt.', "find . -type f -name '*.txt'"),
        term('s17-1-8', 'do', 'Посчитайте, сколько всего обычных файлов в каталоге projects (find + wc).', { files: MESS, checks: [{ cmd: 'find\\s+projects\\s+-type\\s+f\\s*\\|\\s*wc\\s+-l' }, { last: '^6$' }], hints: ['find projects -type f | wc -l'], solution: ['find projects -type f | wc -l'] }),
        term('s17-1-9', 'do', 'Выведите только файлы и каталоги верхнего уровня домашнего каталога (без вложенных), имена которых начинаются с заглавной буквы.', { files: MESS, checks: [{ cmd: '-maxdepth\\s+1' }, { out: '^\\./Documents$' }], hints: ["find . -maxdepth 1 -name '[A-Z]*'"], solution: ["find . -maxdepth 1 -name '[A-Z]*'"] }),
      ],
    },
    {
      id: 'find-tests',
      title: 'find: размер, время, права, пустота',
      lead: 'Сила find — в условиях: «файлы больше мегабайта», «изменённые за последние сутки», «исполняемые», «пустые». Так находят то, что по имени не найти.',
      model: [
        '`-size +1M` — больше мегабайта, `-size -10k` — меньше 10 КБ, `-size 0` — нулевого размера. Буквы: `c` байты, `k` КБ, `M` МБ, `G` ГБ. Знак `+` — больше, `-` — меньше, без знака — ровно.',
        '`-mtime -1` — изменён меньше суток назад, `-mtime +30` — больше 30 суток назад. `-mmin -10` — за последние 10 минут. Те же знаки + и -.',
        '`-empty` — пустые файлы и каталоги. `-user имя` — по владельцу. `-perm 644` — ровно такие права, `-perm -u+x` — исполняемые для владельца (как минимум эти биты).',
        'Условия объединяются: подряд — «И», `-o` — «ИЛИ», `!` или `-not` — «НЕ». Группы — в экранированных скобках: `\\( -name \'*.tmp\' -o -name \'*.bak\' \\)`.',
      ],
      syntax: { synopsis: 'find где [-size ±N] [-mtime ±N] [-empty] [-perm …] [-user u] [! …] [… -o …]', options: [['-size +1M', 'больше 1 МБ', 'что занимает место'], ['-mtime -1', 'изменён за сутки', 'что я сегодня правил'], ['-empty', 'пустые', 'мусор'], ['-perm -u+x', 'исполняемые владельцем', 'скрипты'], ['-o / !', 'ИЛИ / НЕ', 'сложные условия']] },
      examples: [
        { title: 'Пустые', cmd: 'find . -empty', out: './Music', note: 'Пустой каталог Music.' },
        { title: 'Исполняемые', cmd: 'find . -type f -perm -u+x', out: './projects/scripts/hello.sh', note: 'Скрипт с правом x.' },
      ],
      confuse: [
        { a: ['-mtime -7', 'моложе 7 дней'], b: ['-mtime +7', 'старше 7 дней'], rule: 'Минус — недавно, плюс — давно.' },
        { a: ["-name '*.tmp' -name '*.bak'", 'И — одновременно, такого не бывает'], b: ["-name '*.tmp' -o -name '*.bak'", 'ИЛИ — то, что нужно'], rule: 'Разные варианты — через -o.' },
      ],
      errors: [{ msg: "find: invalid argument '+1m' to '-size'", why: 'Мегабайты — большая M.' }],
      quiz: [{ q: 'Как найти файлы, изменённые за последние сутки?', options: ['-mtime +1', '-mtime -1', '-mtime 1', '-newer 1'], answer: 1, why: 'Минус — меньше суток назад.' }],
      tasks: [
        term('s17-2-1', 'repeat', 'Найдите все пустые файлы и каталоги в домашнем каталоге.', { files: MESS, checks: [{ cmd: '-empty' }, { out: '\\./tmp/b\\.tmp' }], hints: ['find . -empty'], solution: ['find . -empty'] }),
        term('s17-2-2', 'do', 'Найдите обычные файлы, исполняемые для владельца.', { files: MESS, checks: [{ cmd: '-perm\\s+(-u\\+x|-100|/u\\+x|-0100)|-executable' }, { last: 'hello\\.sh' }], hints: ['find . -type f -perm -u+x'], solution: ['find . -type f -perm -u+x'] }),
        term('s17-2-3', 'do', 'Создайте файл ancient.txt с датой 2020-01-01 (touch -d) и найдите в домашнем каталоге файлы старше 30 дней.', { files: MESS, checks: [{ cmd: 'touch\\s+-d' }, { cmd: '-mtime\\s+\\+30' }, { out: 'ancient\\.txt' }], hints: ["touch -d '2020-01-01' ancient.txt", 'find . -mtime +30'], solution: ["touch -d '2020-01-01' ancient.txt", 'find . -mtime +30'] }),
        pick('s17-2-4', 'predict', 'Что найдёт команда?', ['Файлы больше 1 КБ', 'Файлы меньше 1 КБ', 'Файлы ровно 1 КБ', 'Ошибка'], 0, '+ — больше.', 'find . -size +1k'),
        term('s17-2-5', 'do', 'Найдите все файлы .tmp ИЛИ .bak одной командой find.', { files: MESS, checks: [{ cmd: '-o' }, { out: 'a\\.tmp' }, { out: 'old\\.bak' }], hints: ["find . \\( -name '*.tmp' -o -name '*.bak' \\)"], solution: ["find . \\( -name '*.tmp' -o -name '*.bak' \\)"] }),
        term('s17-2-6', 'do', 'Найдите в logs файлы, которые НЕ заканчиваются на .log.', { files: { ...MESS, '/home/learner/logs/readme.md': '# журналы\n' }, checks: [{ cmd: "(!|-not)\\s+-name" }, { last: 'readme\\.md' }], hints: ["find logs -type f ! -name '*.log'"], solution: ["find logs -type f ! -name '*.log'"] }),
        pick('s17-2-7', 'choose', 'Почему find . -name \'*.tmp\' -name \'*.bak\' ничего не находит?', ['Нужен sudo', 'Два условия подряд — это И, имя не может заканчиваться на оба', 'Ошибка в кавычках', 'find не ищет .bak'], 1, 'Для ИЛИ нужен -o.'),
        term('s17-2-8', 'do', 'Найдите файлы с правами ровно 644 в каталоге projects/web.', { files: MESS, checks: [{ cmd: '-perm\\s+0?644' }, { out: 'style\\.css' }], hints: ['find projects/web -perm 644'], solution: ['find projects/web -perm 644'] }),
        term('s17-2-9', 'do', 'Найдите обычные файлы нулевого размера.', { files: MESS, checks: [{ cmd: '-size\\s+0|-empty' }, { cmd: '-type\\s+f' }, { out: 'draft\\.bak' }], hints: ['find . -type f -size 0'], solution: ['find . -type f -size 0'] }),
      ],
    },
    {
      id: 'find-actions',
      title: 'Действия над найденным: -delete, -exec, xargs',
      lead: 'Найти мало — обычно найденное нужно удалить, переименовать, сжать или посчитать. find умеет передавать результаты другим командам.',
      model: [
        'По умолчанию find печатает имена (действие `-print`). `-delete` удаляет найденное — **сначала всегда запускайте без -delete** и посмотрите список!',
        '`-exec команда {} \\;` выполняет команду для **каждого** найденного файла; `{}` заменяется именем, `\\;` — конец команды. `-exec команда {} +` — передаёт сразу **пачку** имён одной команде (быстрее). `-ok` вместо `-exec` спрашивает подтверждение.',
        'Альтернатива — конвейер в **xargs**: `find … | xargs команда`. xargs превращает строки входа в аргументы команды. Если в именах есть пробелы, используйте пару `find … -print0 | xargs -0 …`.',
        'Пример уборки: `find tmp -name \'*.tmp\' -delete`; подсчёт строк во всех текстах: `find . -name \'*.txt\' | xargs wc -l`.',
      ],
      syntax: { synopsis: "find … -delete   find … -exec cmd {} \\;   find … -exec cmd {} +   find … | xargs cmd", options: [['-delete', 'удалить найденное', 'уборка (сначала посмотрите!)'], ['-exec cmd {} \\;', 'по одному файлу', 'для каждого'], ['-exec cmd {} +', 'пачкой', 'быстрее'], ['-ok', 'с подтверждением', 'осторожно'], ['| xargs cmd', 'имена в аргументы', 'конвейер']] },
      examples: [
        { title: 'Подробности о найденном', cmd: "find . -name '*.sh' -exec ls -l {} \\;", out: 'hello.sh', note: 'ls -l выполнился для каждого найденного файла.', live: true },
        { title: 'Строки во всех текстах', cmd: "find . -name '*.txt' | xargs wc -l", out: '3 ./Documents/notes.txt', note: 'xargs передал все имена одной команде wc.' },
      ],
      confuse: [
        { a: ['-exec … \\;', 'команда запускается на каждый файл'], b: ['-exec … +', 'один запуск на много файлов'], rule: '+ быстрее, если команда принимает много имён.' },
        { a: ['find … | wc -l', 'считает найденные файлы'], b: ['find … | xargs wc -l', 'считает строки В найденных файлах'], rule: 'xargs передаёт имена как аргументы.' },
      ],
      errors: [{ msg: "find: missing argument to `-exec'", why: 'Забыли \\; или + в конце.' }],
      quiz: [{ q: 'Что сделать перед find … -delete?', options: ['Ничего', 'Запустить ту же команду без -delete и проверить список', 'sudo', 'chmod 777'], answer: 1, why: 'Удалённое не вернуть.' }],
      tasks: [
        term('s17-3-1', 'repeat', 'Удалите все файлы .tmp в каталоге tmp с помощью find.', { files: MESS, checks: [{ file: '/home/learner/tmp/a.tmp', exists: false }, { file: '/home/learner/tmp/b.tmp', exists: false }, { file: '/home/learner/tmp/keep.txt', exists: true }, { cmd: '-delete|-exec\\s+rm' }], hints: ["find tmp -name '*.tmp' -delete"], solution: ["find tmp -name '*.tmp' -delete"] }),
        term('s17-3-2', 'do', 'Выведите подробную информацию (ls -l) о каждом .bak-файле через -exec.', { files: MESS, checks: [{ cmd: '-exec\\s+ls\\s+-l' }, { out: '^-rw.*old\\.bak' }], hints: ["find . -name '*.bak' -exec ls -l {} \\;"], solution: ["find . -name '*.bak' -exec ls -l {} \\;"] }),
        term('s17-3-3', 'do', 'Посчитайте строки во всех .log-файлах каталога logs через find и xargs.', { files: MESS, checks: [{ cmd: 'find.*\\|\\s*xargs\\s+wc' }, { out: 'total' }], hints: ["find logs -name '*.log' | xargs wc -l"], solution: ["find logs -name '*.log' | xargs wc -l"] }),
        term('s17-3-4', 'fix', 'Команда должна выполнить ls -l для найденных файлов, но find ругается. Исправьте.', { files: MESS, broken: "find . -name '*.sh' -exec ls -l {}", checks: [{ cmd: "-exec\\s+ls\\s+-l\\s+\\{\\}\\s+(\\\\;|\\+)" }, { out: 'hello\\.sh' }], hints: ['В конце -exec нужен \\; или +.'], solution: ["find . -name '*.sh' -exec ls -l {} +"] }),
        pick('s17-3-5', 'predict', 'Что посчитает команда?', ['Количество строк во всех .txt', 'Количество найденных .txt-файлов', 'Размер файлов', 'Ошибка'], 1, 'wc -l считает строки вывода find — по одной на файл.', "find . -name '*.txt' | wc -l"),
        term('s17-3-5b', 'do', 'Сделайте копию каждого .css-файла в projects с добавлением .orig (через -exec cp {} {}.orig \\;).', { files: MESS, checks: [{ file: '/home/learner/projects/web/style.css.orig', exists: true }], hints: ["find projects -name '*.css' -exec cp {} {}.orig \\;"], solution: ["find projects -name '*.css' -exec cp {} {}.orig \\;"] }),
        pick('s17-3-6', 'choose', 'В именах файлов есть пробелы, и xargs ломает их на части. Что выбрать?', ['find … | xargs -n1', 'find … -print0 | xargs -0 …', 'find … | sort', 'Переименовать файлы вручную'], 1, 'Нулевой байт — надёжный разделитель.'),
        term('s17-3-7', 'do', 'Найдите все файлы .txt в Documents и упакуйте их в архив docs.tar.gz одной командой tar через -exec … +.', { files: MESS, checks: [{ file: '/home/learner/docs.tar.gz', exists: true }, { cmd: '-exec\\s+tar\\s+.*\\+' }], hints: ["find Documents -name '*.txt' -exec tar czf docs.tar.gz {} +"], solution: ["find Documents -name '*.txt' -exec tar czf docs.tar.gz {} +"] }),
        term('s17-3-8', 'do', 'Сделайте все .sh-файлы в projects исполняемыми для всех через find и xargs.', { files: { ...MESS, '/home/learner/projects/scripts/deploy.sh': '#!/bin/bash\necho deploy\n' }, checks: [{ file: '/home/learner/projects/scripts/deploy.sh', mode: '755' }, { cmd: 'xargs\\s+chmod|-exec\\s+chmod' }], hints: ["find projects -name '*.sh' | xargs chmod +x"], solution: ["find projects -name '*.sh' | xargs chmod +x"] }),
      ],
    },
  ],
  scenario: {
    title: 'Уборка домашнего каталога',
    intro: 'Диск забит мусором. Найдите и уберите лишнее, не задев важное.',
    files: MESS,
    steps: [
      { goal: 'Посмотрите список всех файлов .tmp и .bak (без удаления).', checks: [{ cmd: '-o' }, { out: 'old\\.bak' }, { out: 'a\\.tmp' }], hint: "find . \\( -name '*.tmp' -o -name '*.bak' \\)", solution: ["find . \\( -name '*.tmp' -o -name '*.bak' \\)"] },
      { goal: 'Теперь удалите их той же командой с -delete.', checks: [{ file: '/home/learner/projects/web/old.bak', exists: false }, { file: '/home/learner/tmp/a.tmp', exists: false }, { file: '/home/learner/tmp/keep.txt', exists: true }], hint: 'добавьте -delete в конец', solution: ["find . \\( -name '*.tmp' -o -name '*.bak' \\) -delete"] },
      { goal: 'Найдите и удалите пустые каталоги (кроме Music — его сохраните: сначала поместите туда файл playlist.txt).', checks: [{ file: '/home/learner/Music/playlist.txt', exists: true }, { cmd: '-type\\s+d\\s+-empty' }], hint: 'touch Music/playlist.txt; find . -type d -empty -delete', solution: ['touch Music/playlist.txt', 'find . -type d -empty -delete'] },
      { goal: 'Посчитайте, сколько обычных файлов осталось.', checks: [{ cmd: 'find\\s+.*-type\\s+f.*\\|\\s*wc\\s+-l' }, { last: '^\\d+$' }], hint: 'find . -type f | wc -l', solution: ['find . -type f | wc -l'] },
    ],
  },
}
