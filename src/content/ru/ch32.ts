import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const POSIT = '#!/bin/bash\n# posit-param: вывод позиционных параметров\necho "\nКоличество аргументов: $#\n\\$0 = $0\n\\$1 = $1\n\\$2 = $2\n\\$3 = $3\n"\n'
const FILE_INFO = `#!/bin/bash
# file_info: краткие сведения о файле
PROGNAME="$(basename "$0")"

if [[ -e "$1" ]]; then
    echo -e "\\nТип файла:"
    file "$1"
    echo -e "\\nСостояние файла:"
    stat "$1"
else
    echo "$PROGNAME: использование: $PROGNAME файл" >&2
    exit 1
fi
`
const LISTARGS = '#!/bin/bash\n# listargs: перебор аргументов через shift\ncount=1\nwhile [[ $# -gt 0 ]]; do\n    echo "Аргумент $count = $1"\n    count=$((count + 1))\n    shift\ndone\n'
const GREETOPT = `#!/bin/bash
# greetopt: разбор ключей командой getopts
name="мир"
upper=
while getopts "n:uh" opt; do
    case $opt in
        n) name=$OPTARG ;;
        u) upper=1 ;;
        h) echo "Использование: greetopt [-n имя] [-u]"; exit 0 ;;
        *) exit 1 ;;
    esac
done
msg="Привет, $name!"
[[ -n $upper ]] && msg=\${msg^^}
echo "$msg"
`

const PAGE = `#!/bin/bash
# sys_info_page: страница со сведениями о системе
PROGNAME="$(basename "$0")"
TITLE="Сведения о системе $HOSTNAME"
CURRENT_TIME="$(date +"%x %r %Z")"
TIMESTAMP="Создано $CURRENT_TIME пользователем $USER"

report_uptime () {
\tcat <<- _EOF_
\t\t<h2>Время работы системы</h2>
\t\t<pre>$(uptime)</pre>
\t\t_EOF_
\treturn
}

report_disk_space () {
\tcat <<- _EOF_
\t\t<h2>Место на дисках</h2>
\t\t<pre>$(df -h)</pre>
\t\t_EOF_
\treturn
}

report_home_space () {
\tcat <<- _EOF_
\t\t<h2>Место в домашнем каталоге</h2>
\t\t<pre>$(du -sh "$HOME")</pre>
\t\t_EOF_
\treturn
}

usage () {
\techo "$PROGNAME: использование: $PROGNAME [-f файл | -i]"
\treturn
}

write_html_page () {
\tcat <<- _EOF_
\t<html>
\t\t<head>
\t\t\t<title>$TITLE</title>
\t\t</head>
\t\t<body>
\t\t\t<h1>$TITLE</h1>
\t\t\t<p>$TIMESTAMP</p>
\t\t\t$(report_uptime)
\t\t\t$(report_disk_space)
\t\t\t$(report_home_space)
\t\t</body>
\t</html>
\t_EOF_
\treturn
}

# обработка параметров командной строки
interactive=
filename=

while [[ -n "$1" ]]; do
\tcase "$1" in
\t\t-f | --file)        shift
\t\t                    filename="$1"
\t\t                    ;;
\t\t-i | --interactive) interactive=1
\t\t                    ;;
\t\t-h | --help)        usage
\t\t                    exit
\t\t                    ;;
\t\t*)                  usage >&2
\t\t                    exit 1
\t\t                    ;;
\tesac
\tshift
done

# интерактивный режим
if [[ -n "$interactive" ]]; then
\tread -p "Введите имя выходного файла: " filename
fi

# вывод страницы
if [[ -n "$filename" ]]; then
\tif touch "$filename" && [[ -f "$filename" ]]; then
\t\twrite_html_page > "$filename"
\telse
\t\techo "$PROGNAME: не удаётся записать файл '$filename'" >&2
\t\texit 1
\tfi
else
\twrite_html_page
fi
`
const PAGE_BROKEN = PAGE.replace('-f | --file)        shift\n\t\t                    filename="$1"', '-f | --file)        filename="$1"')
const BIN = '/home/learner/bin/'
const PX: FsSpec = {
  ...SANDBOX,
  [BIN + 'posit-param']: { c: POSIT, x: true },
  [BIN + 'file_info']: { c: FILE_INFO, x: true },
  [BIN + 'listargs']: { c: LISTARGS, x: true },
  [BIN + 'tenth']: { c: '#!/bin/bash\n# tenth: десятый аргумент\necho "$10"\n', x: true },
  [BIN + 'mk']: { c: '#!/bin/bash\n# mk: создать файлы из аргументов\ntouch $*\n', x: true },
  [BIN + 'greetopt']: { c: GREETOPT, x: true },
  [BIN + 'sys_info_page']: { c: PAGE, x: true },
}

export const ch32: Chapter = {
  id: 32, book: 'shotts', title: 'Позиционные параметры', ref: { url: BOOK },
  summary: 'Скрипт получает аргументы командной строки: $1…$9 и ${10}, $#, shift, разница "$@" и "$*", разбор ключей вида -f файл и getopts. sys_info_page получает ключи -f, -i, -h.',
  polygon: { files: PX },
  topics: [
    {
      id: 'params',
      title: 'Доступ к аргументам',
      lead: 'ls -l /etc, cp a b — команды получают аргументы. Наши скрипты тоже могут: всё, что написано после имени скрипта, попадает в позиционные параметры.',
      model: [
        '`$1`, `$2` … `$9` — аргументы по порядку. Начиная с десятого — только в фигурных скобках: `${10}`, `${11}`. (`$10` — это `$1` и буква «0».)',
        '`$0` — имя, по которому запущен скрипт (обычно полный путь). `$(basename "$0")` даёт чистое имя — удобно для сообщений: «file_info: использование: …».',
        '`$#` — **количество** аргументов. Проверка в начале скрипта: если аргументов не столько, сколько нужно, — подсказка в stderr и `exit 1`.',
        'Аргумент с пробелами передают в кавычках: `posit-param "a b" c` — это два аргумента.',
        'У функции свои позиционные параметры: внутри неё `$1` — первый аргумент **функции**, а не скрипта. `$0` остаётся именем скрипта.',
      ],
      syntax: { synopsis: '$0  $1 … $9  ${10}  $#', options: [['$1 $2 …', 'аргументы', 'по порядку'], ['${10}', 'десятый и дальше', 'только в скобках'], ['$0', 'имя скрипта', 'сообщения'], ['$#', 'количество', 'проверка'], ['basename "$0"', 'имя без пути', 'PROGNAME']] },
      examples: [
        { title: 'Позиционные параметры', cmd: 'posit-param a b c', out: 'Количество аргументов: 3', note: '$0 — путь к скрипту.' },
        { title: 'Проверка аргумента', cmd: 'file_info', out: 'file_info: использование: file_info файл', note: 'Без аргумента — подсказка.' },
      ],
      confuse: [{ a: ['$10', '$1 и символ 0'], b: ['${10}', 'десятый аргумент'], rule: 'Больше 9 — фигурные скобки.' }],
      errors: [{ msg: 'file_info: использование: file_info файл', why: 'Скрипт ждёт аргумент — имя файла.' }],
      quiz: [{ q: 'Что в $# при запуске posit-param "a b" c?', options: ['3', '2', '1', '0'], answer: 1, why: 'Кавычки делают «a b» одним аргументом.' }],
      tasks: [
        term('s32-1-1', 'repeat', 'Запустите posit-param с тремя аргументами a b c.', { files: PX, checks: [{ out: '^Количество аргументов: 3$' }, { out: '^\\$2 = b$' }], hints: ['posit-param a b c'], solution: ['posit-param a b c'] }),
        term('s32-1-2', 'do', 'Запустите posit-param без аргументов и посмотрите, что в $1.', { files: PX, checks: [{ cmd: '^posit-param\\s*$' }, { out: '^Количество аргументов: 0$' }], hints: ['posit-param'], solution: ['posit-param'] }),
        pick('s32-1-3', 'predict', 'posit-param "a b" c — что будет в $1?', ['a', 'a b', '"a b"', 'c'], 1, 'Кавычки объединяют слова в один аргумент.'),
        term('s32-1-4', 'do', 'Получите сведения о файле data/names.txt скриптом file_info.', { files: PX, checks: [{ cmd: '^file_info\\s' }, { out: '^Тип файла:$' }, { out: 'Size: 32' }], hints: ['file_info data/names.txt'], solution: ['file_info data/names.txt'] }),
        term('s32-1-5', 'do', 'Запустите file_info без аргумента и выведите код завершения.', { files: PX, checks: [{ out: '^file_info: использование: file_info файл$' }, { last: '^1$' }], hints: ['file_info; echo $?'], solution: ['file_info; echo $?'] }),
        term('s32-1-6', 'do', 'Создайте скрипт ~/bin/hello2: «Привет, $1! Тебе $2 лет.» Запустите для Анны 25 лет.', { files: PX, checks: [{ file: BIN + 'hello2', has: '$2' }, { last: '^Привет, Анна! Тебе 25 лет\\.$' }], hints: ["cat > ~/bin/hello2 <<'EOF'\n#!/bin/bash\necho \"Привет, $1! Тебе $2 лет.\"\nEOF", 'chmod +x ~/bin/hello2; hello2 Анна 25'], solution: ["cat > ~/bin/hello2 <<'EOF'\n#!/bin/bash\n# hello2 — приветствие по имени и возрасту\necho \"Привет, $1! Тебе $2 лет.\"\nEOF", 'chmod +x ~/bin/hello2', 'hello2 Анна 25'] }),
        term('s32-1-7', 'fix', 'tenth должен печатать десятый аргумент, а печатает «a0». Исправьте скрипт и запустите с аргументами a b c d e f g h i j.', { files: PX, broken: 'tenth a b c d e f g h i j', checks: [{ file: BIN + 'tenth', has: '${10}' }, { last: '^j$' }], hints: [`sed -i 's/\\$10/\${10}/' ~/bin/tenth`], solution: [`sed -i 's/\\$10/\${10}/' ~/bin/tenth`, 'tenth a b c d e f g h i j'] }),
        pick('s32-1-8', 'choose', 'Как в сообщении об ошибке получить имя скрипта без пути?', ['$0', '$(basename "$0")', '$1', '$PROGNAME'], 1, 'basename убирает каталоги.'),
        term('s32-1-9', 'do', 'Функция need2 печатает «ok», если ей дали ровно 2 аргумента, иначе — «Нужно 2 аргумента» в stderr и код 1. Вызовите её с одним аргументом.', { files: PX, checks: [{ cmd: '\\$#' }, { out: '^Нужно 2 аргумента$' }], hints: ['need2 () { if (( $# != 2 )); then echo "Нужно 2 аргумента" >&2; return 1; fi; echo ok; }', 'need2 x'], solution: ['need2 () { if (( $# != 2 )); then echo "Нужно 2 аргумента" >&2; return 1; fi; echo ok; }', 'need2 x'] }),
      ],
    },
    {
      id: 'shift-all',
      title: 'shift, "$@" и "$*"',
      lead: 'Сколько аргументов передадут — заранее неизвестно. Их перебирают по одному командой shift или передают дальше все сразу через "$@".',
      model: [
        '`shift` сдвигает параметры: $2 становится $1, $3 — $2 и т. д.; $# уменьшается на 1. `shift N` — сразу на N. Цикл `while [[ $# -gt 0 ]]; do …; shift; done` перебирает все аргументы.',
        '`$*` и `$@` — все аргументы сразу. Различаются **в кавычках**: `"$*"` — одна строка из всех аргументов через пробел, `"$@"` — каждый аргумент отдельным словом, как был передан.',
        'Без кавычек оба разбиваются на слова — «words with spaces» превратится в три аргумента. Поэтому передавать аргументы дальше надо как `"$@"` — это почти всегда правильный выбор.',
        '`set -- a b c` задаёт позиционные параметры текущей оболочки — удобно для экспериментов в терминале.',
      ],
      syntax: { synopsis: 'shift [N]   ·   "$@"   ·   "$*"   ·   set -- аргументы', options: [['shift', 'сдвинуть на 1', 'перебор'], ['shift 2', 'отбросить два', 'пропустить ключи'], ['"$@"', 'все, каждый отдельно', 'передать дальше'], ['"$*"', 'все одной строкой', 'сообщения'], ['set -- …', 'задать параметры', 'эксперименты']] },
      examples: [
        { title: 'Перебор', cmd: 'listargs один два три', out: 'Аргумент 3 = три', note: 'shift в цикле.' },
        { title: 'set --', cmd: 'set -- x y z; echo $#; shift; echo $1', out: 'y', note: 'После shift первым стал y.' },
      ],
      confuse: [
        { a: ['"$@"', 'аргументы как были'], b: ['"$*"', 'одна строка'], rule: 'Передаёте — "$@", печатаете — "$*".' },
        { a: ['$@ без кавычек', 'разбиение на слова'], b: ['"$@"', 'без разбиения'], rule: 'Всегда в кавычках.' },
      ],
      errors: [{ msg: 'создалось три файла вместо «my file.txt»', why: 'Аргументы переданы как $* без кавычек.' }],
      quiz: [{ q: 'Скрипту передали "a b" и c. Сколько слов даст "$*"?', options: ['1', '2', '3', '0'], answer: 0, why: '"$*" — одна строка «a b c».' }],
      tasks: [
        term('s32-2-1', 'repeat', 'Переберите аргументы скриптом listargs: один два три.', { files: PX, checks: [{ cmd: '^listargs\\s' }, { last: '^Аргумент 1 = один\\nАргумент 2 = два\\nАргумент 3 = три$' }], hints: ['listargs один два три'], solution: ['listargs один два три'] }),
        term('s32-2-2', 'do', 'Задайте параметры set -- x y z, выведите их количество, затем сдвиньте на 1 и выведите $1.', { files: PX, checks: [{ cmd: 'set\\s+--' }, { out: '^3$' }, { last: '^y$' }], hints: ['set -- x y z', 'echo $#', 'shift; echo $1'], solution: ['set -- x y z', 'echo $#', 'shift; echo $1'] }),
        pick('s32-2-3', 'predict', 'set -- "word" "words with spaces"; f () { echo $#; }; f $* — что выведется?', ['1', '2', '4', '0'], 2, 'Без кавычек — разбиение на 4 слова.'),
        term('s32-2-4', 'do', 'set -- "word" "words with spaces". Функция cnt печатает $#. Вызовите её с "$@" так, чтобы получилось 2.', { files: PX, checks: [{ cmd: 'cnt\\s+"\\$@"' }, { last: '^2$' }], hints: ['set -- "word" "words with spaces"', 'cnt () { echo $#; }', 'cnt "$@"'], solution: ['set -- "word" "words with spaces"', 'cnt () { echo $#; }', 'cnt "$@"'] }),
        term('s32-2-5', 'fix', 'mk "my file.txt" создаёт два файла: my и file.txt. Исправьте скрипт mk и создайте файл заново.', { files: PX, broken: 'mk "my file.txt"', checks: [{ file: BIN + 'mk', has: 'touch "$@"' }, { file: '/home/learner/my file.txt', exists: true }], hints: [`sed -i 's/touch \\$\\*/touch "$@"/' ~/bin/mk`, 'mk "my file.txt"'], solution: [`sed -i 's/touch \\$\\*/touch "$@"/' ~/bin/mk`, 'mk "my file.txt"'] }),
        term('s32-2-6', 'do', 'set -- -v -q data.txt. Отбросьте два ключа одной командой shift и выведите оставшийся аргумент.', { files: PX, checks: [{ cmd: 'shift\\s+2' }, { last: '^data\\.txt$' }], hints: ['set -- -v -q data.txt', 'shift 2; echo $1'], solution: ['set -- -v -q data.txt', 'shift 2; echo $1'] }),
        term('s32-2-7', 'do', 'Создайте скрипт ~/bin/sumall, складывающий все аргументы (цикл с shift), и выполните sumall 5 10 15.', { files: PX, checks: [{ file: BIN + 'sumall', has: 'shift' }, { last: '^30$' }], hints: ["cat > ~/bin/sumall <<'EOF'\n#!/bin/bash\ntotal=0\nwhile (( $# > 0 )); do\n    (( total += $1 ))\n    shift\ndone\necho $total\nEOF", 'chmod +x ~/bin/sumall; sumall 5 10 15'], solution: ["cat > ~/bin/sumall <<'EOF'\n#!/bin/bash\n# sumall — сумма аргументов\ntotal=0\nwhile (( $# > 0 )); do\n    (( total += $1 ))\n    shift\ndone\necho $total\nEOF", 'chmod +x ~/bin/sumall', 'sumall 5 10 15'] }),
        term('s32-2-8', 'do', 'Сделайте позиционными параметрами слова из Documents/todo.txt (set -- $(cat …)) и выведите их количество.', { files: PX, checks: [{ cmd: 'set\\s+--\\s+\\$\\(' }, { last: '^4$' }], hints: ['set -- $(cat Documents/todo.txt)', 'echo $#'], solution: ['set -- $(cat Documents/todo.txt)', 'echo $#'] }),
        pick('s32-2-9', 'choose', 'Скрипт-обёртка должна передать все свои аргументы команде cp без изменений. Как?', ['cp $*', 'cp "$*"', 'cp "$@"', 'cp $@'], 2, '"$@" сохраняет каждый аргумент.'),
      ],
    },
    {
      id: 'options',
      title: 'Ключи: -f, -i, -h',
      lead: 'Настоящие утилиты понимают ключи: -h для справки, -f файл для вывода. Научим этому sys_info_page — разбор ключей строится из while, case и shift.',
      model: [
        'Цикл `while [[ -n "$1" ]]; do case "$1" in … esac; shift; done` смотрит на первый аргумент, обрабатывает его и сдвигает.',
        'Ключ с **значением** (`-f файл`) делает внутри ветки ещё один `shift`, чтобы взять следующее слово: `-f | --file) shift; filename="$1" ;;`.',
        'Неизвестный ключ — ветка `*)`: подсказка `usage >&2` и `exit 1`. `-h` — подсказка в stdout и `exit` (успех).',
        'После разбора — обычная логика: интерактивный режим спрашивает имя файла, затем страница пишется в файл или на экран. Перед записью проверяем, что файл можно создать.',
        'Стандартный помощник — встроенная **getopts** `"n:uh"`: двоеточие после буквы — у ключа есть значение (в `$OPTARG`). Она умеет склеенные ключи вроде `-un Анна`.',
      ],
      syntax: { synopsis: 'while [[ -n "$1" ]]; do case "$1" in -f) shift; f="$1" ;; … esac; shift; done', options: [['-f | --file)', 'короткий и длинный ключ', 'синонимы'], ['shift внутри ветки', 'взять значение ключа', '-f файл'], ['usage >&2; exit 1', 'неизвестный ключ', 'ошибка'], ['getopts "n:u" opt', 'встроенный разбор', '$OPTARG']] },
      examples: [
        { title: 'Справка', cmd: 'sys_info_page -h', out: 'sys_info_page: использование: sys_info_page [-f файл | -i]', note: 'Ключ -h.' },
        { title: 'getopts', cmd: 'greetopt -u -n Анна', out: 'ПРИВЕТ, АННА!', note: 'n: — ключ со значением.' },
      ],
      confuse: [{ a: ['-h → exit (0)', 'запросили справку — успех'], b: ['неизвестный ключ → exit 1', 'ошибка'], rule: 'Справка — не ошибка.' }],
      errors: [{ msg: 'sys_info_page: не удаётся записать файл', why: 'Нет прав на каталог или путь не существует.' }],
      quiz: [{ q: 'Зачем shift внутри ветки -f | --file)?', options: ['Чтобы пропустить ключ', 'Чтобы перейти к значению ключа — имени файла', 'Для выхода из цикла', 'Незачем'], answer: 1, why: 'Значение — следующее слово.' }],
      tasks: [
        term('s32-3-1', 'repeat', 'Посмотрите справку sys_info_page.', { files: PX, checks: [{ cmd: 'sys_info_page\\s+(-h|--help)' }, { last: '^sys_info_page: использование: sys_info_page \\[-f файл \\| -i\\]$' }], hints: ['sys_info_page -h'], solution: ['sys_info_page -h'] }),
        term('s32-3-2', 'do', 'Запишите страницу в ~/page.html ключом -f.', { files: PX, checks: [{ cmd: 'sys_info_page\\s+(-f|--file)' }, { file: '/home/learner/page.html', has: '<h1>Сведения о системе linux</h1>' }], hints: ['sys_info_page -f ~/page.html'], solution: ['sys_info_page -f ~/page.html'] }),
        term('s32-3-3', 'do', 'Запустите sys_info_page с неизвестным ключом -x и выведите код завершения.', { files: PX, checks: [{ out: 'использование: sys_info_page' }, { last: '^1$' }], hints: ['sys_info_page -x; echo $?'], solution: ['sys_info_page -x; echo $?'] }),
        term('s32-3-4', 'do', 'Запустите в интерактивном режиме (-i) и введите имя файла inter.html.', { files: PX, answers: ['inter.html'], checks: [{ cmd: 'sys_info_page\\s+(-i|--interactive)' }, { file: '/home/learner/inter.html', has: '<html>' }], hints: ['sys_info_page -i, затем inter.html'], solution: ['sys_info_page -i'] }),
        term('s32-3-5', 'do', 'Попробуйте записать страницу в /etc/page.html и посмотрите на защиту от ошибки.', { files: PX, checks: [{ out: "не удаётся записать файл '/etc/page\\.html'" }], hints: ['sys_info_page -f /etc/page.html'], solution: ['sys_info_page -f /etc/page.html'] }),
        term('s32-3-6', 'fix', 'В этой версии sys_info_page ключ -f не работает: «-f out.html» даёт подсказку об использовании. В ветке -f не хватает shift перед filename="$1". Исправьте в редакторе и запишите страницу в out.html.', { files: { ...PX, [BIN + 'sys_info_page']: { c: PAGE_BROKEN, x: true } }, broken: 'sys_info_page -f out.html', editResult: PAGE, checks: [{ file: BIN + 'sys_info_page', has: '--file)        shift' }, { file: '/home/learner/out.html', has: '<html>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page -f out.html'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page -f out.html'] }),
        term('s32-3-7', 'do', 'Запустите greetopt с ключами -u и -n Анна.', { files: PX, checks: [{ cmd: 'greetopt' }, { last: '^ПРИВЕТ, АННА!$' }], hints: ['greetopt -u -n Анна'], solution: ['greetopt -u -n Анна'] }),
        pick('s32-3-8', 'choose', 'Что означает двоеточие в getopts "n:uh"?', ['Ключ n обязателен', 'У ключа n есть значение ($OPTARG)', 'Ключи n и u взаимоисключающие', 'Разделитель'], 1, 'Буква с : ждёт аргумент.'),
        pick('s32-3-9', 'predict', 'sys_info_page -h; echo $? — какой код?', ['0', '1', '2', '127'], 0, '-h — exit без числа, код usage — 0.'),
      ],
    },
  ],
  scenario: {
    title: 'Упаковщик с ключами',
    intro: 'Сделайте утилиту pack: pack [-o архив] каталог… упаковывает каталоги в .tar.gz. Без каталогов или с неизвестным ключом — подсказка и код 1.',
    files: SANDBOX,
    steps: [
      { goal: 'Создайте ~/bin/pack: PROGNAME, функция usage (в stderr), архив по умолчанию backup.tar.gz; цикл while [[ $1 == -* ]] с case для -o (значение) и -h; если после ключей $# = 0 — usage и exit 1; затем tar czf "$out" "$@" и «Упаковано в $out: $#».', checks: [{ file: '/home/learner/bin/pack', has: '"$@"' }, { file: '/home/learner/bin/pack', has: 'usage' }], hint: "cat > ~/bin/pack <<'EOF' … EOF; chmod +x ~/bin/pack", solution: ['mkdir -p ~/bin', "cat > ~/bin/pack <<'EOF'\n#!/bin/bash\n# pack — упаковать каталоги в архив\nPROGNAME=$(basename \"$0\")\nusage () {\n    echo \"$PROGNAME: использование: $PROGNAME [-o архив] каталог...\" >&2\n}\nout=backup.tar.gz\nwhile [[ $1 == -* ]]; do\n    case $1 in\n        -o) shift; out=$1 ;;\n        -h) usage; exit 0 ;;\n        *)  usage; exit 1 ;;\n    esac\n    shift\ndone\nif (( $# == 0 )); then\n    usage\n    exit 1\nfi\ntar czf \"$out\" \"$@\" && echo \"Упаковано в $out: $#\"\nEOF", 'chmod +x ~/bin/pack'] },
      { goal: 'Упакуйте Documents и data в docs.tar.gz.', checks: [{ last: '^Упаковано в docs\\.tar\\.gz: 2$' }, { file: '/home/learner/docs.tar.gz', exists: true }], hint: 'pack -o docs.tar.gz Documents data', solution: ['pack -o docs.tar.gz Documents data'] },
      { goal: 'Проверьте защиту: запустите pack без каталогов и выведите код завершения.', checks: [{ out: 'pack: использование: pack' }, { last: '^1$' }], hint: 'pack; echo $?', solution: ['pack; echo $?'] },
    ],
  },
}
