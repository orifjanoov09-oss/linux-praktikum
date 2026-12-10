import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HEAD = '#!/bin/bash\n# sys_info_page: страница со сведениями о системе\nTITLE="Сведения о системе $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Создано $CURRENT_TIME пользователем $USER"\n\n'
const UP = 'report_uptime () {\n\tcat <<- _EOF_\n\t\t<h2>Время работы системы</h2>\n\t\t<pre>$(uptime)</pre>\n\t\t_EOF_\n\treturn\n}\n\n'
const DISK = 'report_disk_space () {\n\tcat <<- _EOF_\n\t\t<h2>Место на дисках</h2>\n\t\t<pre>$(df -h)</pre>\n\t\t_EOF_\n\treturn\n}\n\n'
const HOME_OLD = 'report_home_space () {\n\tcat <<- _EOF_\n\t\t<h2>Место в домашнем каталоге</h2>\n\t\t<pre>$(du -sh $HOME)</pre>\n\t\t_EOF_\n\treturn\n}\n\n'
const HOME_NEW = 'report_home_space () {\n\tif [ "$(id -u)" -eq 0 ]; then\n\t\tcat <<- _EOF_\n\t\t\t<h2>Место в домашних каталогах</h2>\n\t\t\t<pre>$(du -sh /home/*)</pre>\n\t\t\t_EOF_\n\telse\n\t\tcat <<- _EOF_\n\t\t\t<h2>Место в домашнем каталоге</h2>\n\t\t\t<pre>$(du -sh $HOME)</pre>\n\t\t\t_EOF_\n\tfi\n\treturn\n}\n\n'
const PAGE = 'cat << _EOF_\n<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t\t$(report_uptime)\n\t\t$(report_disk_space)\n\t\t$(report_home_space)\n\t</body>\n</html>\n_EOF_\n'
const V6 = HEAD + UP + DISK + HOME_OLD + PAGE
const V7 = HEAD + UP + DISK + HOME_NEW + PAGE
const V7_BROKEN = V7.replace('\tfi\n', '')
const BIN = '/home/learner/bin/sys_info_page'
const PX = (v: string): FsSpec => ({ ...SANDBOX, [BIN]: { c: v, x: true } })

const IX: FsSpec = {
  ...SANDBOX,
  '/home/learner/backup': { dir: true },
  '/home/learner/logs/empty.log': { c: '' },
  '/home/learner/checklog.sh': { c: '#!/bin/bash\n# checklog: код 1, если в журнале есть ошибки\nif grep -q ERROR logs/app.log; then\n    exit 1\nfi\nexit 0\n', x: true },
}

export const ch27: Chapter = {
  id: 27, book: 'shotts', title: 'Ветвление: if', ref: { url: BOOK },
  summary: 'Скрипт начинает принимать решения: код завершения, if/elif/else, команда test и её выражения, современные [[ ]] и (( )), логические операторы. В проекте — разный отчёт для root и обычного пользователя.',
  polygon: { files: { ...IX, [BIN]: { c: V7, x: true } } },
  topics: [
    {
      id: 'if-status',
      title: 'if и код завершения',
      lead: 'if в bash проверяет не «выражение», а то, чем закончилась команда. Поймёте это — поймёте весь синтаксис ветвлений.',
      model: [
        'Каждая команда, завершаясь, сообщает системе **код завершения** (exit status) — число 0–255. **0 — успех**, всё остальное — какая-то неудача. Код последней команды хранится в `$?`.',
        '`true` всегда возвращает 0, `false` — 1. Например, `ls нет_такого` вернёт 2, а `grep` без совпадений — 1.',
        '`if команды; then …; elif команды; then …; else …; fi` — если **последняя** команда после if вернула 0, выполняется ветка then. Иначе проверяется elif, иначе — else.',
        'Поэтому после if можно ставить любую команду: `if grep -q ERROR app.log`, `if mkdir backup`, `if id alice`. Ключ `-q` у grep убирает вывод — нужен только код.',
        'Скрипт сам выбирает свой код командой `exit N`; функция — командой `return N`. Без них код — от последней выполненной команды.',
      ],
      syntax: { synopsis: 'if команды; then команды; [elif команды; then команды;] [else команды;] fi', options: [['$?', 'код последней команды', 'проверить результат'], ['true / false', 'всегда 0 / всегда 1', 'заглушки, циклы'], ['if cmd; then', 'ветка при коде 0', 'любые команды'], ['elif', 'ещё одно условие', 'цепочки'], ['exit N', 'код скрипта', 'сигнал вызвавшему']] },
      examples: [
        { title: 'Код завершения', cmd: 'ls data > /dev/null; echo $?; ls nope; echo $?', out: '0', note: 'Успех — 0, ошибка ls — 2.' },
        { title: 'if по команде', cmd: 'if grep -q ERROR logs/app.log; then echo "Есть ошибки"; fi', out: 'Есть ошибки', note: 'Проверяется код grep.' },
      ],
      confuse: [
        { a: ['0', 'успех / «истина» для if'], b: ['1, 2, …', 'неудача / «ложь»'], rule: 'Наоборот, чем в большинстве языков.' },
        { a: ['exit', 'выход из скрипта'], b: ['return', 'выход из функции'], rule: 'Оба задают код завершения.' },
      ],
      errors: [{ msg: "syntax error near unexpected token `fi'", why: 'Забыли then или ; перед then/fi.' }, { msg: "syntax error: unexpected end of file", why: 'Нет закрывающего fi.' }],
      quiz: [{ q: 'Что проверяет if в bash?', options: ['Значение выражения', 'Код завершения последней команды в условии', 'Вывод команды', 'Наличие переменной'], answer: 1, why: '0 — then, иначе — else.' }],
      tasks: [
        term('s27-1-1', 'repeat', 'Выполните ls data, затем ls nope, и после каждой выведите код завершения.', { files: IX, checks: [{ cmd: '^ls\\s+data' }, { out: '^0$' }, { last: '^2$' }], hints: ['ls data; echo $?', 'ls nope; echo $?'], solution: ['ls data; echo $?', 'ls nope; echo $?'] }),
        pick('s27-1-2', 'predict', 'false; echo $? — что выведется?', ['0', '1', 'false', 'Ничего'], 1, 'false всегда возвращает 1.'),
        term('s27-1-3', 'do', 'Если в logs/app.log есть строка с ERROR — выведите «Есть ошибки». Сами строки журнала печататься не должны.', { files: IX, checks: [{ cmd: '^if\\s+grep\\s+-q' }, { last: '^Есть ошибки$' }], hints: ['if grep -q ERROR logs/app.log; then echo "Есть ошибки"; fi'], solution: ['if grep -q ERROR logs/app.log; then echo "Есть ошибки"; fi'] }),
        term('s27-1-4', 'fix', 'Команда должна печатать только «Есть ошибки», а печатает ещё и строки журнала. Исправьте.', { files: IX, broken: 'if grep ERROR logs/app.log; then echo "Есть ошибки"; fi', checks: [{ cmd: 'grep\\s+-q' }, { last: '^Есть ошибки$' }], hints: ['Ключ -q (quiet) у grep.'], solution: ['if grep -q ERROR logs/app.log; then echo "Есть ошибки"; fi'] }),
        term('s27-1-5', 'do', 'Попробуйте создать каталог backup через if: при успехе выведите «Создан», при ошибке — «Уже есть».', { files: IX, checks: [{ cmd: '^if\\s+mkdir\\s+backup' }, { last: '^Уже есть$' }], hints: ['if mkdir backup; then echo "Создан"; else echo "Уже есть"; fi'], solution: ['if mkdir backup; then echo "Создан"; else echo "Уже есть"; fi'] }),
        term('s27-1-6', 'do', 'Проверьте через if id, существует ли пользователь bob: выведите «bob есть» или «bob нет». Вывод самой id спрячьте в /dev/null.', { files: IX, checks: [{ cmd: '^if\\s+id\\s+bob\\s*>\\s*/dev/null' }, { last: '^bob есть$' }], hints: ['if id bob > /dev/null 2>&1; then echo "bob есть"; else echo "bob нет"; fi'], solution: ['if id bob > /dev/null 2>&1; then echo "bob есть"; else echo "bob нет"; fi'] }),
        term('s27-1-7', 'do', 'Запустите checklog.sh и выведите его код завершения. Посмотрите в скрипте, почему он такой.', { files: IX, checks: [{ cmd: 'checklog' }, { last: '^1$' }], hints: ['./checklog.sh; echo $?', 'cat checklog.sh'], solution: ['./checklog.sh; echo $?'] }),
        term('s27-1-8', 'do', 'Используйте код checklog.sh в if: при успехе — «Журнал чист», иначе — «Нужен разбор».', { files: IX, checks: [{ cmd: '^if\\s+\\./checklog' }, { last: '^Нужен разбор$' }], hints: ['if ./checklog.sh; then echo "Журнал чист"; else echo "Нужен разбор"; fi'], solution: ['if ./checklog.sh; then echo "Журнал чист"; else echo "Нужен разбор"; fi'] }),
        pick('s27-1-9', 'choose', 'Скрипт должен сообщить вызвавшему, что не нашёл файл. Как правильно?', ['echo "ошибка"', 'exit 1', 'return "нет файла"', 'false в начале скрипта'], 1, 'Ненулевой код через exit.'),
      ],
    },
    {
      id: 'test-expr',
      title: 'Команда test и [ ]',
      lead: 'Для проверок «файл существует?», «строка пуста?», «число больше?» есть команда test. Её вторая форма — квадратные скобки, которые все и используют.',
      model: [
        '`test выражение` и `[ выражение ]` — одно и то же. `[` — это **команда**, а `]` — её последний аргумент. Поэтому пробелы обязательны: `[ -f x ]`, а не `[-f x]`.',
        'Файлы: `-e` существует, `-f` обычный файл, `-d` каталог, `-s` не пустой, `-r -w -x` можно читать/писать/запускать, `-L` ссылка, `a -nt b` новее.',
        'Строки: `-z s` пустая, `-n s` не пустая, `a = b` равны, `a != b` не равны. Числа: `-eq -ne -lt -le -gt -ge` (равно, не равно, меньше, ≤, больше, ≥).',
        '**Всегда берите переменные в кавычки**: `[ "$v" = yes ]`. Пустая `$v` без кавычек исчезнет, и test увидит `[ = yes ]` — «unary operator expected». Значение с пробелом даст «too many arguments».',
        '`>` и `<` внутри `[ ]` — это **перенаправление**! `[ 10 > 9 ]` создаст файл с именем 9. Для чисел — `-gt`, для строк — `\\>` или `[[ ]]`.',
        'Объединение: `!` — не, `-a` — и, `-o` — или (внутри одних скобок), или несколько `[ ]` через `&&` и `||`.',
      ],
      syntax: { synopsis: '[ -f файл ]   [ "$s" = текст ]   [ "$n" -gt 5 ]   [ ! -e файл ]', options: [['-e -f -d', 'есть / файл / каталог', 'проверка путей'], ['-s', 'файл не пустой', 'журналы'], ['-r -w -x', 'права', 'перед запуском'], ['-z -n', 'строка пустая / нет', 'переменные'], ['= !=', 'строки', 'сравнение текста'], ['-eq -lt -gt …', 'числа', 'сравнение чисел'], ['! -a -o', 'не / и / или', 'составные']] },
      examples: [
        { title: 'Проверка каталога', cmd: 'if [ -d projects ]; then echo "Каталог есть"; fi', out: 'Каталог есть', note: '[ — команда, нужны пробелы.' },
        { title: 'Без кавычек', cmd: 'e=; [ $e = x ]', out: 'unary operator expected', note: 'Пустая переменная пропала из команды.' },
      ],
      confuse: [
        { a: ['[ "$a" = "$b" ]', 'строки'], b: ['[ "$a" -eq "$b" ]', 'числа'], rule: '= для текста, -eq для чисел.' },
        { a: ['[ 10 > 9 ]', 'перенаправление в файл 9!'], b: ['[ 10 -gt 9 ]', 'сравнение чисел'], rule: 'Внутри [ ] не используйте > <.' },
      ],
      errors: [{ msg: 'bash: [: =: unary operator expected', why: 'Пустая переменная без кавычек.' }, { msg: 'bash: [: too many arguments', why: 'Значение с пробелами без кавычек.' }, { msg: "bash: [: missing `]'", why: 'Нет пробела перед ] или нет ] вовсе.' }, { msg: 'bash: [: abc: integer expression expected', why: '-gt/-eq с нечисловым значением.' }],
      quiz: [{ q: 'Почему [ "$v" = yes ] пишут с кавычками?', options: ['Для красоты', 'Чтобы пустое или многословное значение осталось одним аргументом', 'Так быстрее', 'Иначе не раскроется $v'], answer: 1, why: 'Без кавычек слово исчезает или делится.' }],
      tasks: [
        term('s27-2-1', 'repeat', 'Если projects — каталог, выведите «Каталог есть».', { files: IX, checks: [{ cmd: '\\[\\s+-d\\s+projects\\s+\\]' }, { last: '^Каталог есть$' }], hints: ['if [ -d projects ]; then echo "Каталог есть"; fi'], solution: ['if [ -d projects ]; then echo "Каталог есть"; fi'] }),
        term('s27-2-2', 'do', 'Проверьте, можете ли вы читать /etc/shadow: если нет — выведите «Нет доступа» (через [ ] и ||).', { files: IX, checks: [{ cmd: '\\[\\s+-r\\s+/etc/shadow\\s+\\]\\s*\\|\\|' }, { last: '^Нет доступа$' }], hints: ['[ -r /etc/shadow ] || echo "Нет доступа"'], solution: ['[ -r /etc/shadow ] || echo "Нет доступа"'] }),
        term('s27-2-3', 'do', 'Если журнал logs/empty.log пуст (не -s) — выведите «Пустой журнал».', { files: IX, checks: [{ cmd: '!\\s+-s|-s.*\\|\\|' }, { last: '^Пустой журнал$' }], hints: ['if [ ! -s logs/empty.log ]; then echo "Пустой журнал"; fi'], solution: ['if [ ! -s logs/empty.log ]; then echo "Пустой журнал"; fi'] }),
        term('s27-2-4', 'fix', 'Проверка ругается «too many arguments». Исправьте, чтобы вывелось «да».', { files: IX, broken: 'v="a b"; [ $v = "a b" ] && echo да', checks: [{ cmd: '\\[\\s+"\\$v"' }, { last: '^да$' }], hints: ['Возьмите $v в кавычки.'], solution: ['v="a b"; [ "$v" = "a b" ] && echo да'] }),
        term('s27-2-5', 'fix', 'Переменная answer пуста, и проверка падает с «unary operator expected». Исправьте, чтобы вывелось «нет».', { files: IX, broken: 'answer=; [ $answer = yes ] && echo да || echo нет', checks: [{ cmd: '"\\$answer"' }, { last: '^нет$' }], hints: ['[ "$answer" = yes ]'], solution: ['answer=; [ "$answer" = yes ] && echo да || echo нет'] }),
        term('s27-2-6', 'do', 'Сохраните число строк data/names.txt в n и выведите «Больше пяти», если n больше 5, иначе «Не больше пяти».', { files: IX, checks: [{ cmd: '-gt\\s+5' }, { last: '^Больше пяти$' }], hints: ['n=$(wc -l < data/names.txt)', 'if [ "$n" -gt 5 ]; then echo "Больше пяти"; else echo "Не больше пяти"; fi'], solution: ['n=$(wc -l < data/names.txt)', 'if [ "$n" -gt 5 ]; then echo "Больше пяти"; else echo "Не больше пяти"; fi'] }),
        pick('s27-2-7', 'predict', 'Что сделает команда [ 10 > 9 ]?', ['Вернёт 0, потому что 10 больше 9', 'Создаст файл «9» и вернёт 0', 'Ошибку синтаксиса', 'Вернёт 1'], 1, '> — перенаправление вывода [ в файл 9.'),
        term('s27-2-8', 'do', 'Выведите «Переменная не задана», если переменная BACKUP_DIR пуста (-z).', { files: IX, checks: [{ cmd: '-z\\s+"\\$BACKUP_DIR"' }, { last: '^Переменная не задана$' }], hints: ['[ -z "$BACKUP_DIR" ] && echo "Переменная не задана"'], solution: ['[ -z "$BACKUP_DIR" ] && echo "Переменная не задана"'] }),
        term('s27-2-9', 'do', 'Одной командой test (без [ ]) проверьте, что 3 меньше 10, и выведите «меньше».', { files: IX, checks: [{ cmd: '^test\\s+3\\s+-lt\\s+10' }, { last: '^меньше$' }], hints: ['test 3 -lt 10 && echo меньше'], solution: ['test 3 -lt 10 && echo меньше'] }),
      ],
    },
    {
      id: 'modern-tests',
      title: '[[ ]], (( )) и логика',
      lead: 'У bash есть две улучшенные формы проверок: [[ ]] для строк и файлов и (( )) для чисел. С ними меньше ловушек и больше возможностей.',
      model: [
        '`[[ выражение ]]` понимает всё, что test, плюс: `строка =~ регулярка` (совпадение с регулярным выражением; группы — в массиве `BASH_REMATCH`) и `строка == шаблон` (подстановочные знаки: `[[ $f == *.txt ]]`).',
        'Внутри `[[ ]]` переменные не разбиваются на слова — кавычки вокруг них не обязательны. `<` и `>` сравнивают строки, а не перенаправляют. `&&` и `||` пишутся прямо внутри.',
        '`(( выражение ))` — арифметическая проверка: код 0, если выражение **не равно нулю**. Внутри — обычная математика: `(( n > 5 ))`, `(( n % 2 == 0 ))`, `$` перед именами не нужен.',
        'Логика между командами: `cmd1 && cmd2` — cmd2 только при успехе cmd1; `cmd1 || cmd2` — только при неудаче; `!` — инвертирует код. Классика: `mkdir -p temp && cd temp`, `[ -d archive ] || mkdir archive`.',
        '[[ ]] и (( )) — особенности bash; в скриптах для /bin/sh используйте test.',
      ],
      syntax: { synopsis: '[[ $s =~ регулярка ]]   [[ $f == *.txt ]]   (( n > 5 ))   cmd1 && cmd2 || cmd3', options: [['=~', 'регулярное выражение', 'проверка формата'], ['== *.txt', 'шаблон', 'расширения файлов'], ['BASH_REMATCH', 'группы совпадения', 'извлечь части'], ['(( a > b ))', 'числа', 'арифметика'], ['&&', 'и / при успехе', 'цепочки'], ['||', 'или / при неудаче', 'запасной вариант'], ['!', 'не', 'инверсия']] },
      examples: [
        { title: 'Проверка формата', cmd: 'x=42; [[ $x =~ ^[0-9]+$ ]] && echo "Число"', out: 'Число', note: 'Регулярка без кавычек.' },
        { title: 'Чётность', cmd: 'n=7; if (( n % 2 == 0 )); then echo чётное; else echo нечётное; fi', out: 'нечётное', note: '$ внутри (( )) не нужен.' },
      ],
      confuse: [
        { a: ['[[ $s =~ ^a.c$ ]]', 'регулярное выражение'], b: ["[[ $s =~ '^a.c$' ]]", 'буквальный текст «^a.c$»'], rule: 'Регулярку не берут в кавычки.' },
        { a: ['(( n > 5 ))', 'числа'], b: ['[[ $n > 5 ]]', 'строки: "10" < "5"!'], rule: 'Числа — в (( )).' },
      ],
      errors: [{ msg: 'bash: [[: syntax error in conditional expression', why: 'Лишнее слово внутри [[ ]] — например, забытый оператор.' }],
      quiz: [{ q: 'Чем (( 0 )) отличается от (( 5 ))?', options: ['Ничем', '(( 0 )) возвращает код 1, (( 5 )) — код 0', 'Оба возвращают 0', 'Это ошибка'], answer: 1, why: 'Ненулевое значение — «истина» (код 0).' }],
      tasks: [
        term('s27-3-1', 'repeat', 'Задайте x=42 и через [[ =~ ]] проверьте, что x состоит только из цифр — выведите «Число».', { files: IX, checks: [{ cmd: '\\[\\[.*=~' }, { last: '^Число$' }], hints: ['x=42; [[ $x =~ ^[0-9]+$ ]] && echo "Число"'], solution: ['x=42; [[ $x =~ ^[0-9]+$ ]] && echo "Число"'] }),
        term('s27-3-2', 'do', 'f=report.txt. Через [[ == ]] с шаблоном проверьте, что это .txt-файл, и выведите «Текстовый».', { files: IX, checks: [{ cmd: '==\\s*\\*\\.txt' }, { last: '^Текстовый$' }], hints: ['f=report.txt; [[ $f == *.txt ]] && echo "Текстовый"'], solution: ['f=report.txt; [[ $f == *.txt ]] && echo "Текстовый"'] }),
        term('s27-3-3', 'do', 'n=7. Через (( )) выведите «чётное» или «нечётное».', { files: IX, checks: [{ cmd: '\\(\\(\\s*n\\s*%\\s*2' }, { last: '^нечётное$' }], hints: ['if (( n % 2 == 0 )); then echo чётное; else echo нечётное; fi'], solution: ['n=7', 'if (( n % 2 == 0 )); then echo чётное; else echo нечётное; fi'] }),
        term('s27-3-4', 'do', 'n=15. Одним (( )) с && проверьте, что n от 10 до 20 включительно, и выведите «В диапазоне».', { files: IX, checks: [{ cmd: '\\(\\(.*&&.*\\)\\)' }, { last: '^В диапазоне$' }], hints: ['n=15; (( n >= 10 && n <= 20 )) && echo "В диапазоне"'], solution: ['n=15; (( n >= 10 && n <= 20 )) && echo "В диапазоне"'] }),
        term('s27-3-5', 'do', 'Одной строкой: создайте каталог temp (-p) и, только если это удалось, перейдите в него.', { files: IX, checks: [{ cmd: 'mkdir\\s+-p\\s+temp\\s*&&\\s*cd\\s+temp' }, { cwd: '/home/learner/temp' }], hints: ['mkdir -p temp && cd temp'], solution: ['mkdir -p temp && cd temp'] }),
        term('s27-3-6', 'do', 'Создайте каталог archive, только если его ещё нет: проверка [ -d ] и ||.', { files: IX, checks: [{ cmd: '\\[\\s+-d\\s+archive\\s+\\]\\s*\\|\\|\\s*mkdir' }, { file: '/home/learner/archive', is: 'dir' }], hints: ['[ -d archive ] || mkdir archive'], solution: ['[ -d archive ] || mkdir archive'] }),
        term('s27-3-7', 'do', 'v="v2.15". Регуляркой с группами ([0-9]+)\\.([0-9]+) выделите номер версии и выведите вторую группу (15).', { files: IX, checks: [{ cmd: 'BASH_REMATCH\\[2\\]' }, { last: '^15$' }], hints: ['v="v2.15"; [[ $v =~ ([0-9]+)\\.([0-9]+) ]] && echo "${BASH_REMATCH[2]}"'], solution: ['v="v2.15"; [[ $v =~ ([0-9]+)\\.([0-9]+) ]] && echo "${BASH_REMATCH[2]}"'] }),
        pick('s27-3-8', 'predict', 'Что выведет: [[ 10 > 9 ]] && echo да || echo нет ?', ['да', 'нет', 'Ошибку', 'Создаст файл 9'], 1, 'В [[ ]] > сравнивает строки: «1» < «9».'),
        pick('s27-3-9', 'choose', 'Какая проверка правильно сравнивает числа в bash?', ['[[ $a > $b ]]', '(( a > b ))', '[ $a > $b ]', '[ "$a" > "$b" ]'], 1, 'Числа — (( )) или -gt.'),
      ],
    },
    {
      id: 'sys-info-root',
      title: 'Проект: отчёт для root',
      lead: 'Обычный пользователь видит только свой домашний каталог, а root может посмотреть все. Научим report_home_space выбирать.',
      model: [
        '`id -u` печатает числовой UID; у root он **0**. Проверка: `if [ "$(id -u)" -eq 0 ]; then …`.',
        'Для root функция выводит `du -sh /home/*` — все домашние каталоги, для остальных — `du -sh $HOME`.',
        'Подстановку `$(id -u)` берём в кавычки — на случай, если команда ничего не выведет: тогда test увидит пустую строку, а не пропавший аргумент.',
        'Проверить, что получилось, легко: запуск от себя и через `sudo`. Перед запуском большой правки полезно `bash -n` — проверить синтаксис без выполнения.',
      ],
      syntax: { synopsis: 'if [ "$(id -u)" -eq 0 ]; then … else … fi', options: [['id -u', 'UID пользователя', '0 у root'], ['du -sh /home/*', 'все домашние каталоги', 'для root'], ['sudo скрипт', 'запуск от root', 'проверка ветки'], ['bash -n', 'проверка синтаксиса', 'перед запуском']] },
      examples: [
        { title: 'Две ветки', cmd: 'sys_info_page | grep -A1 "<h2>Место в"', out: '<h2>Место в домашнем каталоге</h2>', note: 'Через sudo заголовок будет другим.' },
      ],
      confuse: [{ a: ['$USER = root', 'имя можно подменить'], b: ['$(id -u) -eq 0', 'надёжная проверка'], rule: 'Права определяет UID.' }],
      errors: [{ msg: "syntax error near unexpected token `}'", why: 'Не закрыт if: bash встретил } функции, ещё не дойдя до fi.' }],
      quiz: [{ q: 'Какой UID у root?', options: ['1', '0', '1000', '65534'], answer: 1, why: 'root — всегда UID 0.' }],
      tasks: [
        term('s27-4-1', 'repeat', 'Выведите свой UID, а затем UID через sudo.', { files: PX(V6), checks: [{ out: '^1000$' }, { cmd: '^sudo\\s+id\\s+-u' }, { last: '^0$' }], hints: ['id -u', 'sudo id -u'], solution: ['id -u', 'sudo id -u'] }),
        term('s27-4-2', 'do', 'Перепишите report_home_space: если UID 0 — раздел «Место в домашних каталогах» с du -sh /home/*, иначе прежний раздел с du -sh $HOME. Запустите.', { files: PX(V6), editResult: V7, checks: [{ file: BIN, has: 'if [ "$(id -u)" -eq 0 ]; then' }, { file: BIN, has: '$(du -sh /home/*)' }, { out: '<h2>Место в домашнем каталоге</h2>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s27-4-3', 'do', 'Запустите страницу от root и найдите в ней каталог alice.', { files: PX(V7), checks: [{ cmd: '^sudo\\s' }, { out: '/home/alice' }], hints: ['sudo ~/bin/sys_info_page | grep alice'], solution: ['sudo ~/bin/sys_info_page | grep alice'] }),
        pick('s27-4-4', 'predict', 'learner запускает новую версию без sudo. Сколько строк будет внутри <pre> раздела домашних каталогов?', ['Ни одной', 'Одна — его каталог', 'Три — все каталоги', 'Ошибка прав'], 1, 'Сработает ветка else.'),
        term('s27-4-5', 'do', 'После правки скрипт перестал работать. Проверьте его синтаксис без запуска.', { files: PX(V7_BROKEN), checks: [{ cmd: '^bash\\s+-n' }, { out: "syntax error near unexpected token `}'" }], hints: ['bash -n ~/bin/sys_info_page'], solution: ['bash -n ~/bin/sys_info_page'] }),
        term('s27-4-6', 'fix', 'В report_home_space не закрыт if. Откройте скрипт в редакторе, добавьте fi перед return и запустите.', { files: PX(V7_BROKEN), broken: 'sys_info_page', editResult: V7, checks: [{ file: BIN, has: '\tfi\n\treturn' }, { out: '<h2>Место в домашнем каталоге</h2>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s27-4-7', 'do', 'Сохраните «root-версию» страницы в ~/public_html/index.html (каталог создайте) и проверьте, что там есть bob.', { files: PX(V7), checks: [{ file: '/home/learner/public_html/index.html', has: '/home/bob' }, { last: '/home/bob' }], hints: ['mkdir -p ~/public_html', 'sudo ~/bin/sys_info_page > ~/public_html/index.html', 'grep bob ~/public_html/index.html'], solution: ['mkdir -p ~/public_html', 'sudo ~/bin/sys_info_page > ~/public_html/index.html', 'grep bob ~/public_html/index.html'] }),
        pick('s27-4-8', 'choose', 'Почему проверяем UID, а не [ "$USER" = root ]?', ['Так короче', 'Переменную USER легко подменить, а UID определяет реальные права', '$USER не существует', 'Нет разницы'], 1, 'Права зависят от UID.'),
      ],
    },
  ],
  scenario: {
    title: 'Сторож диска',
    intro: 'Напишите скрипт, который проверяет заполненность корневого раздела и сообщает уровень тревоги — и текстом, и кодом завершения.',
    files: SANDBOX,
    steps: [
      { goal: 'Создайте ~/bin/diskcheck: used — процент из df / (5-й столбец последней строки, без %); если used ≥ 90 — «КРИТИЧНО: N%» и exit 2; elif ≥ 70 — «Внимание: N%» и exit 1; иначе «Норма: N%» и exit 0.', checks: [{ file: '/home/learner/bin/diskcheck', has: 'elif' }, { file: '/home/learner/bin/diskcheck', re: 'exit 2' }], hint: "cat > ~/bin/diskcheck <<'EOF' … EOF", solution: ['mkdir -p ~/bin', "cat > ~/bin/diskcheck <<'EOF'\n#!/bin/bash\n# diskcheck — заполненность корневого раздела\nused=$(df / | tail -1 | awk '{print $5}' | tr -d %)\nif (( used >= 90 )); then\n    echo \"КРИТИЧНО: $used%\"\n    exit 2\nelif (( used >= 70 )); then\n    echo \"Внимание: $used%\"\n    exit 1\nelse\n    echo \"Норма: $used%\"\n    exit 0\nfi\nEOF"] },
      { goal: 'Сделайте скрипт исполняемым, запустите и выведите его код завершения.', checks: [{ out: '^Норма: 26%$' }, { last: '^0$' }], hint: 'chmod +x ~/bin/diskcheck; diskcheck; echo $?', solution: ['chmod +x ~/bin/diskcheck', 'diskcheck; echo $?'] },
      { goal: 'Используйте код: если всё в норме — выведите «Можно ставить обновления» (через &&, вывод diskcheck спрячьте).', checks: [{ cmd: 'diskcheck\\s*>\\s*/dev/null\\s*&&' }, { last: '^Можно ставить обновления$' }], hint: 'diskcheck > /dev/null && echo "Можно ставить обновления"', solution: ['diskcheck > /dev/null && echo "Можно ставить обновления"'] },
    ],
  },
}
