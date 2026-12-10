import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const CLEANUP = `#!/bin/bash
# cleanup-demo: временный файл убирается при любом выходе
tmp=$(mktemp)
trap 'rm -f "$tmp"; echo "убрано"' EXIT
echo "промежуточные данные" > "$tmp"
echo "работаю с $tmp"
exit 2
`
const WORKER = `#!/bin/bash
# worker: должен корректно реагировать и на INT, и на TERM
trap 'echo "сигнал получен, выхожу"; exit 1' INT
echo "старт"
kill -TERM $$
echo "этой строки быть не должно"
`
const PARENT = `#!/bin/bash
# async-parent: запуск фонового потомка и ожидание
echo "Родитель: запускаю потомка..."
async-child &
pid=$!
echo "Родитель: потомок (PID= $pid) запущен."
echo "Родитель: жду завершения потомка..."
wait "$pid"
echo "Родитель: потомок завершился с кодом $?."
`
const CHILD = `#!/bin/bash
# async-child
echo "Потомок: работаю..."
sleep 1
echo "Потомок: готово."
exit 5
`
const EX: FsSpec = {
  ...SANDBOX,
  '/home/learner/bin/cleanup-demo': { c: CLEANUP, x: true },
  '/home/learner/bin/worker': { c: WORKER, x: true },
  '/home/learner/bin/async-parent': { c: PARENT, x: true },
  '/home/learner/bin/async-child': { c: CHILD, x: true },
}

export const ch36: Chapter = {
  id: 36, book: 'shotts', title: 'Экзотика', ref: { url: BOOK },
  summary: 'Группы команд и подоболочки, подстановка процессов, ловушки сигналов trap, фоновое выполнение с wait и именованные каналы mkfifo.',
  polygon: { files: EX },
  topics: [
    {
      id: 'groups-subshells',
      title: 'Группы, подоболочки, подстановка процессов',
      lead: 'Как направить вывод нескольких команд в один файл одной стрелкой? Почему переменная, заданная в конвейере, «теряется»? Ответы — в группах команд и подоболочках.',
      model: [
        '**Группа** `{ cmd1; cmd2; }` выполняет команды в текущей оболочке; вывод всей группы можно перенаправить разом: `{ ls; date; } > отчёт`. Пробелы после `{` и `;` перед `}` обязательны.',
        '**Подоболочка** `( cmd1; cmd2 )` — копия оболочки: `cd`, переменные и другие изменения внутри не выходят наружу. Удобно для временного `cd`.',
        'Каждая часть конвейера тоже выполняется в подоболочке, поэтому `echo foo | read v` не задаёт v в текущей оболочке, а цикл `cat f | while read …` теряет свои счётчики.',
        '**Подстановка процессов** `<(команда)` превращает вывод команды в «файл» (вида /dev/fd/63). Отсюда `while read …; done < <(команда)` — цикл без подоболочки и `diff <(sort a) <(sort b)`.',
        '`$BASHPID` — номер текущего процесса оболочки; в подоболочке он другой, а `$$` всегда указывает на исходную оболочку.',
      ],
      syntax: { synopsis: '{ cmd; cmd; }   ( cmd; cmd )   cmd < <(cmd)   diff <(cmd) <(cmd)', options: [['{ …; }', 'группа в текущей оболочке', 'общее перенаправление'], ['( … )', 'подоболочка', 'изоляция cd и переменных'], ['<(cmd)', 'вывод как файл', 'diff, while read'], ['>(cmd)', 'ввод как файл', 'tee в несколько команд'], ['$BASHPID', 'PID текущей (под)оболочки', 'отладка']] },
      examples: [
        { title: 'Подоболочка', cmd: '(cd data; ls | wc -l); pwd', out: '/home/learner', note: 'cd не вышел наружу.' },
        { title: 'Подстановка процесса', cmd: 'diff <(sort data/names.txt) <(sort -u data/names.txt)', out: '< Анна', note: 'Две команды сравниваются без временных файлов.' },
      ],
      confuse: [
        { a: ['{ cd /tmp; }', 'cd действует дальше'], b: ['( cd /tmp )', 'cd только внутри'], rule: 'Скобки — изоляция.' },
        { a: ['cat f | while read', 'переменные теряются'], b: ['while read …; done < <(cat f)', 'переменные остаются'], rule: 'Конвейер = подоболочка.' },
      ],
      errors: [{ msg: "syntax error near unexpected token `}'", why: 'Нет ; перед } в группе: { echo a }.' }],
      quiz: [{ q: 'x=1; (x=2); echo $x — что выведется?', options: ['2', '1', 'пусто', 'Ошибка'], answer: 1, why: 'Присваивание осталось в подоболочке.' }],
      tasks: [
        term('s36-1-1', 'repeat', 'Одной стрелкой направьте в report.txt и строку «Отчёт», и список файлов data (группой команд).', { files: EX, checks: [{ cmd: '^\\{\\s' }, { file: '/home/learner/report.txt', has: 'Отчёт\nnames.txt' }], hints: ['{ echo "Отчёт"; ls data; } > report.txt'], solution: ['{ echo "Отчёт"; ls data; } > report.txt'] }),
        term('s36-1-2', 'do', 'В подоболочке перейдите в data и посчитайте файлы, а затем покажите, что текущий каталог не изменился.', { files: EX, checks: [{ cmd: '\\(\\s*cd\\s+data' }, { out: '^3$' }, { last: '^/home/learner$' }], hints: ['(cd data; ls | wc -l); pwd'], solution: ['(cd data; ls | wc -l); pwd'] }),
        pick('s36-1-3', 'predict', 'echo foo | read v; echo "[$v]" — что выведется?', ['[foo]', '[]', 'foo', 'Ошибка'], 1, 'read выполнился в подоболочке конвейера.'),
        term('s36-1-4', 'do', 'Прочитайте в переменную v вывод echo foo так, чтобы она сохранилась (через подстановку процесса), и выведите её.', { files: EX, checks: [{ cmd: '<\\s*<\\(' }, { var: 'v', eq: 'foo' }, { last: '^foo$' }], hints: ['read v < <(echo foo); echo $v'], solution: ['read v < <(echo foo); echo $v'] }),
        term('s36-1-5', 'fix', 'Счётчик строк всегда выводит 0: цикл в конвейере работает в подоболочке. Перепишите через < <(…), чтобы получилось 6.', { files: EX, broken: 'count=0; cat data/names.txt | while read -r l; do (( count++ )); done; echo $count', checks: [{ cmd: 'done\\s*<\\s*<\\(' }, { var: 'count', eq: '6' }, { last: '^6$' }], hints: ['count=0; while read -r l; do (( count++ )); done < <(cat data/names.txt); echo $count'], solution: ['count=0; while read -r l; do (( count++ )); done < <(cat data/names.txt); echo $count'] }),
        term('s36-1-6', 'do', 'Сравните отсортированный data/names.txt с его уникальной версией через diff и подстановку процессов и посчитайте строки-дубликаты (начинающиеся с <).', { files: EX, checks: [{ cmd: 'diff\\s+<\\(' }, { last: '^3$' }], hints: ["diff <(sort data/names.txt) <(sort -u data/names.txt) | grep -c '^<'"], solution: ["diff <(sort data/names.txt) <(sort -u data/names.txt) | grep -c '^<'"] }),
        term('s36-1-7', 'do', 'Отсортируйте вывод группы { echo б; echo а; } одной командой sort.', { files: EX, checks: [{ cmd: '\\}\\s*\\|\\s*sort' }, { last: '^а\\nб$' }], hints: ['{ echo б; echo а; } | sort'], solution: ['{ echo б; echo а; } | sort'] }),
        term('s36-1-8', 'do', 'Выведите $BASHPID в текущей оболочке и в подоболочке ( ) — числа будут разными.', { files: EX, checks: [{ cmd: '\\(\\s*echo\\s+\\$BASHPID' }, { last: '^\\d+$' }], hints: ['echo $BASHPID; (echo $BASHPID)'], solution: ['echo $BASHPID; (echo $BASHPID)'] }),
        pick('s36-1-9', 'choose', 'Какая запись группы команд верна?', ['{echo a; echo b}', '{ echo a; echo b; }', '{ echo a; echo b }', '{(echo a; echo b)}'], 1, 'Пробел после { и ; перед }.'),
      ],
    },
    {
      id: 'traps',
      title: 'Ловушки: trap',
      lead: 'Скрипт создал временный файл, а пользователь нажал Ctrl-C. Кто уберёт мусор? Команда trap назначает действия на сигналы и на выход из скрипта.',
      model: [
        '`trap \'команды\' СИГНАЛ…` — выполнить команды при получении сигнала. Частые: `INT` (Ctrl-C), `TERM` (вежливое завершение, по умолчанию у kill), `HUP` (закрыт терминал), и псевдосигнал `EXIT` — любой выход из скрипта.',
        'Обычный приём: `tmp=$(mktemp)` и сразу `trap \'rm -f "$tmp"\' EXIT` — файл удалится и при нормальном выходе, и при ошибке. Код возврата скрипта сохраняется.',
        'Команды ловушки — в **одинарных** кавычках, чтобы переменные раскрылись в момент срабатывания, а не при назначении.',
        'Обработчиком удобно делать функцию: `on_int () { echo "Прервано"; exit 130; }; trap on_int INT`. Без `exit` скрипт продолжит работу после обработчика.',
        '`trap "" INT` — игнорировать сигнал; `trap - INT` — вернуть поведение по умолчанию; `trap -p` — показать ловушки. SIGKILL (9) и SIGSTOP перехватить нельзя. `kill -l 15` → TERM.',
      ],
      syntax: { synopsis: "trap 'команды' INT TERM EXIT   trap '' INT   trap - INT   trap -p", options: [['INT', 'Ctrl-C', '2'], ['TERM', 'kill по умолчанию', '15'], ['HUP', 'закрыт терминал', '1'], ['EXIT', 'любой выход', 'уборка'], ["trap ''", 'игнорировать', ''], ['trap -', 'сбросить', ''], ['trap -p', 'показать', '']] },
      examples: [
        { title: 'Уборка при выходе', cmd: 'cleanup-demo; echo "код $?"', out: 'убрано', note: 'Ловушка сработала, код 2 сохранился.' },
        { title: 'Номер сигнала', cmd: 'kill -l 15; kill -l INT', out: 'TERM', note: 'Имя ↔ номер.' },
      ],
      confuse: [
        { a: ["trap 'rm \"$tmp\"' EXIT", '$tmp раскроется при выходе'], b: ['trap "rm $tmp" EXIT', 'раскроется сразу'], rule: 'Одинарные кавычки — значение на момент срабатывания.' },
        { a: ["trap '' INT", 'игнорировать'], b: ['trap - INT', 'как по умолчанию'], rule: 'Пусто — игнор, минус — сброс.' },
      ],
      errors: [{ msg: 'временные файлы копятся в /tmp', why: 'Нет trap … EXIT, а скрипт прерывается.' }],
      quiz: [{ q: 'Какой сигнал нельзя перехватить trap?', options: ['INT', 'TERM', 'KILL', 'HUP'], answer: 2, why: 'SIGKILL и SIGSTOP не перехватываются.' }],
      tasks: [
        term('s36-2-1', 'repeat', 'Назначьте ловушку на выход: echo Пока. Покажите её через trap -p EXIT.', { files: EX, checks: [{ cmd: 'trap\\s+.*EXIT' }, { last: "^trap -- 'echo Пока' EXIT$" }], hints: ["trap 'echo Пока' EXIT; trap -p EXIT"], solution: ["trap 'echo Пока' EXIT; trap -p EXIT"] }),
        term('s36-2-2', 'do', 'Запустите cleanup-demo и выведите его код завершения. Убедитесь, что временный файл удалён (каталог /tmp пуст).', { files: EX, checks: [{ out: '^убрано$' }, { out: '^2$' }, { last: '^0$' }], hints: ['cleanup-demo; echo $?', 'ls /tmp | wc -l'], solution: ['cleanup-demo; echo $?', 'ls /tmp | wc -l'] }),
        term('s36-2-3', 'fix', 'worker ловит только INT, а его завершают сигналом TERM — сообщение не печатается. Добавьте TERM в ловушку и запустите.', { files: EX, broken: 'worker', checks: [{ file: '/home/learner/bin/worker', has: 'INT TERM' }, { out: '^сигнал получен, выхожу$' }], hints: ["sed -i 's/ INT$/ INT TERM/' ~/bin/worker", 'worker'], solution: ["sed -i 's/ INT$/ INT TERM/' ~/bin/worker", 'worker'] }),
        term('s36-2-4', 'do', 'Поставьте в текущей оболочке ловушку на INT, печатающую «Ctrl-C не поможет», и пошлите себе сигнал kill -INT $$.', { files: EX, checks: [{ cmd: 'kill\\s+-(INT|2|SIGINT)\\s+\\$\\$' }, { out: '^Ctrl-C не поможет$' }], hints: ["trap 'echo \"Ctrl-C не поможет\"' INT", 'kill -INT $$'], solution: ["trap 'echo \"Ctrl-C не поможет\"' INT", 'kill -INT $$'] }),
        term('s36-2-5', 'do', 'Сделайте так, чтобы INT игнорировался, покажите ловушку, затем сбросьте её и выведите число оставшихся ловушек: «ловушек: 0».', { files: EX, checks: [{ cmd: 'trap\\s+(""|\'\')\\s+INT' }, { cmd: 'trap\\s+-\\s+INT' }, { last: '^ловушек: 0$' }], hints: ['trap "" INT; trap -p INT', 'trap - INT; echo "ловушек: $(trap -p | wc -l)"'], solution: ['trap "" INT; trap -p INT', 'trap - INT; echo "ловушек: $(trap -p | wc -l)"'] }),
        term('s36-2-6', 'do', 'Узнайте имя сигнала с номером 15 и номер сигнала HUP.', { files: EX, checks: [{ out: '^TERM$' }, { last: '^1$' }], hints: ['kill -l 15; kill -l HUP'], solution: ['kill -l 15; kill -l HUP'] }),
        pick('s36-2-7', 'predict', 'Скрипт: trap \'echo bye\' EXIT; exit 2. Что выведется и с каким кодом он завершится?', ['bye, код 0', 'bye, код 2', 'ничего, код 2', 'bye, код 1'], 1, 'Ловушка EXIT не меняет код возврата.'),
        pick('s36-2-8', 'choose', 'Почему trap "rm -f $tmp" EXIT, записанная ДО tmp=$(mktemp), не удалит файл?', ['Двойные кавычки раскрыли пустую $tmp при назначении', 'EXIT не срабатывает', 'rm -f не удаляет', 'Нужен sudo'], 0, 'Нужны одинарные кавычки.'),
        pick('s36-2-9', 'predict', 'Обработчик INT — функция без exit. Что будет после Ctrl-C?', ['Скрипт завершится', 'Обработчик выполнится, и скрипт продолжит работу', 'Ничего', 'Терминал закроется'], 1, 'Завершение — только явным exit.'),
      ],
    },
    {
      id: 'async-fifo',
      title: 'Фоновые задачи, wait и именованные каналы',
      lead: 'Скрипт может запустить долгую работу в фоне, заняться своим делом и дождаться её. А два процесса могут обмениваться данными через «трубу с именем» в файловой системе.',
      model: [
        '`cmd &` — запустить в фоне; `$!` — PID последнего фонового процесса (не путать с `$$` — PID самой оболочки).',
        '`wait` — дождаться всех фоновых заданий, `wait $pid` — конкретного; код возврата `wait $pid` — это код завершения того процесса.',
        'Типичный шаблон: `долгая_работа & pid=$!; …своё дело…; wait "$pid" || echo "сбой"`.',
        '**Именованный канал** создаёт `mkfifo pipe1`; в `ls -l` он помечен буквой `p`. Один процесс пишет `ls -l > pipe1`, другой читает `cat < pipe1`. Запись ждёт, пока появится читатель, и наоборот — поэтому писатель обычно запускают в фоне или в другом терминале.',
        'Данные из канала читаются **один раз**: прочитанное из него исчезает. `[[ -p f ]]` проверяет, что f — канал.',
      ],
      syntax: { synopsis: 'cmd & pid=$!; wait $pid   ·   mkfifo pipe; writer > pipe & reader < pipe', options: [['&', 'фон', ''], ['$!', 'PID фонового', ''], ['wait', 'ждать всех', ''], ['wait $pid', 'ждать одного, его код', ''], ['mkfifo', 'создать канал', 'тип p'], ['[[ -p f ]]', 'это канал?', '']] },
      examples: [
        { title: 'Код через wait', cmd: '(exit 3) & wait $!; echo $?', out: '3', note: 'wait вернул код фонового процесса.' },
        { title: 'Канал', cmd: 'mkfifo pipe1; ls -l pipe1', out: 'prw-r--r--', note: 'Тип p.' },
      ],
      confuse: [
        { a: ['$!', 'последний фоновый'], b: ['$$', 'сама оболочка'], rule: '! — «тот, кого отпустили».' },
        { a: ['|', 'безымянный канал, одна строка команды'], b: ['mkfifo', 'канал с именем, между любыми процессами'], rule: 'Именованный живёт в файловой системе.' },
      ],
      errors: [{ msg: 'bash: wait: pid 9999 is not a child of this shell', why: 'Ждать можно только своих фоновых потомков.' }],
      quiz: [{ q: 'Что вернёт wait $pid?', options: ['Всегда 0', 'Код завершения процесса pid', 'PID', 'Число заданий'], answer: 1, why: 'Так узнают, успешно ли прошла фоновая работа.' }],
      tasks: [
        term('s36-3-1', 'repeat', 'Запустите sleep 2 в фоне и выведите его PID.', { files: EX, checks: [{ cmd: 'sleep\\s+2\\s*&' }, { cmd: '\\$!' }, { last: '^\\d+$' }], hints: ['sleep 2 & echo $!'], solution: ['sleep 2 & echo $!'] }),
        term('s36-3-2', 'do', 'Запустите sleep 1 в фоне, дождитесь его через wait и выведите «готово».', { files: EX, checks: [{ cmd: '\\bwait\\b' }, { last: '^готово$' }], hints: ['sleep 1 & wait; echo готово'], solution: ['sleep 1 & wait; echo готово'] }),
        term('s36-3-3', 'do', 'Запустите в фоне подоболочку (exit 3), дождитесь её по PID и выведите код.', { files: EX, checks: [{ cmd: 'wait\\s+("?\\$!|"?\\$\\w+)' }, { last: '^3$' }], hints: ['(exit 3) & wait $!; echo $?'], solution: ['(exit 3) & wait $!; echo $?'] }),
        term('s36-3-4', 'do', 'Запустите async-parent: он стартует async-child в фоне и ждёт его. Какой код вернул потомок?', { files: EX, checks: [{ cmd: '^async-parent' }, { last: 'кодом 5\\.$' }], hints: ['async-parent'], solution: ['async-parent'] }),
        pick('s36-3-5', 'predict', 'В настоящей системе async-parent напечатает «Родитель: жду…» раньше, чем «Потомок: готово.». Почему?', ['Потомок работает параллельно и спит 1 с, а родитель продолжает сразу', 'Родитель важнее', 'wait печатает раньше', 'Случайно'], 0, 'Фон — значит параллельно.'),
        term('s36-3-6', 'do', 'Создайте именованный канал pipe1 и покажите его в ls -l.', { files: EX, checks: [{ cmd: 'mkfifo\\s+pipe1' }, { last: '^prw' }], hints: ['mkfifo pipe1; ls -l pipe1'], solution: ['mkfifo pipe1; ls -l pipe1'] }),
        term('s36-3-7', 'do', 'Через канал pipe1: в фоне запишите в него ls -l data, затем прочитайте cat < pipe1.', { files: EX, checks: [{ cmd: '>\\s*pipe1\\s*&' }, { last: 'people\\.csv' }], hints: ['mkfifo pipe1', 'ls -l data > pipe1 &', 'cat < pipe1'], solution: ['mkfifo pipe1', 'ls -l data > pipe1 &', 'cat < pipe1'] }),
        term('s36-3-8', 'do', 'Создайте pipe2 и проверьте [[ -p ]], что это канал: выведите «канал».', { files: EX, checks: [{ cmd: '-p\\s+pipe2' }, { last: '^канал$' }], hints: ['mkfifo pipe2; [[ -p pipe2 ]] && echo канал'], solution: ['mkfifo pipe2; [[ -p pipe2 ]] && echo канал'] }),
        pick('s36-3-9', 'predict', 'В одном терминале без & выполнили ls -l > pipe1. Что произойдёт?', ['Сразу вернётся приглашение', 'Команда «повиснет», пока кто-то не начнёт читать pipe1', 'Ошибка', 'Данные запишутся в файл'], 1, 'Запись в канал ждёт читателя.'),
      ],
    },
  ],
  scenario: {
    title: 'Ночной отчёт',
    intro: 'Соберите надёжный скрипт: временный файл убирается ловушкой, сортировка идёт в фоне, а итог печатается после wait.',
    files: { ...SANDBOX },
    steps: [
      { goal: 'Создайте ~/bin/nightly: tmp=$(mktemp) и trap на EXIT, удаляющая его; в фоне sort -u ~/data/names.txt > ~/sorted.txt (запомните pid); группой { } запишите в $tmp «== Ночной отчёт ==» и «Файлов в data: N»; дождитесь pid и допишите «Уникальных имён: N»; выведите $tmp.', checks: [{ file: '/home/learner/bin/nightly', has: 'trap' }, { file: '/home/learner/bin/nightly', has: 'mktemp' }, { file: '/home/learner/bin/nightly', has: 'wait' }], hint: "cat > ~/bin/nightly <<'EOF' … EOF; chmod +x ~/bin/nightly", solution: ['mkdir -p ~/bin', "cat > ~/bin/nightly <<'EOF'\n#!/bin/bash\n# nightly — отчёт с временным файлом и фоновой сортировкой\ntmp=$(mktemp)\ntrap 'rm -f \"$tmp\"' EXIT\nsort -u ~/data/names.txt > ~/sorted.txt &\npid=$!\n{\n    echo \"== Ночной отчёт ==\"\n    echo \"Файлов в data: $(ls ~/data | wc -l)\"\n} > \"$tmp\"\nwait \"$pid\"\necho \"Уникальных имён: $(wc -l < ~/sorted.txt)\" >> \"$tmp\"\ncat \"$tmp\"\nEOF", 'chmod +x ~/bin/nightly'] },
      { goal: 'Запустите nightly.', checks: [{ last: '^== Ночной отчёт ==\\nФайлов в data: 3\\nУникальных имён: 3$' }], hint: 'nightly', solution: ['nightly'] },
      { goal: 'Убедитесь, что временный файл убран: выведите число файлов в /tmp (должно быть 0).', checks: [{ cmd: 'ls\\s+/tmp' }, { last: '^0$' }], hint: 'ls /tmp | wc -l', solution: ['ls /tmp | wc -l'] },
    ],
  },
}
