import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HEAD = '#!/bin/bash\n# sys_info_page: страница со сведениями о системе\nTITLE="Сведения о системе $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Создано $CURRENT_TIME пользователем $USER"\n\n'
const stub = (f: string) => `${f} () {\n\techo "Функция ${f} выполнена."\n\treturn\n}\n\n`
const real = (f: string, h: string, cmd: string) => `${f} () {\n\tcat <<- _EOF_\n\t\t<h2>${h}</h2>\n\t\t<pre>${cmd}</pre>\n\t\t_EOF_\n\treturn\n}\n\n`
const UP = real('report_uptime', 'Время работы системы', '$(uptime)')
const DISK = real('report_disk_space', 'Место на дисках', '$(df -h)')
const HOME = real('report_home_space', 'Место в домашнем каталоге', '$(du -sh $HOME)')
const PAGE = 'cat << _EOF_\n<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t\t$(report_uptime)\n\t\t$(report_disk_space)\n\t\t$(report_home_space)\n\t</body>\n</html>\n_EOF_\n'
const V5 = HEAD + stub('report_uptime') + stub('report_disk_space') + stub('report_home_space') + PAGE
const V6a = HEAD + UP + stub('report_disk_space') + stub('report_home_space') + PAGE
const V6b = HEAD + UP + DISK + stub('report_home_space') + PAGE
const V6 = HEAD + UP + DISK + HOME + PAGE
const BIN = '/home/learner/bin/sys_info_page'
const PX = (v: string): FsSpec => ({ ...SANDBOX, [BIN]: { c: v, x: true } })

const LOCALS = '#!/bin/bash\n# local-vars: демонстрация локальных переменных\nfoo=0 # глобальная переменная foo\n\nfunct_1 () {\n    local foo # foo, локальная для funct_1\n    foo=1\n    echo "funct_1: foo = $foo"\n}\n\nfunct_2 () {\n    local foo # foo, локальная для funct_2\n    foo=2\n    echo "funct_2: foo = $foo"\n}\n\necho "global: foo = $foo"\nfunct_1\necho "global: foo = $foo"\nfunct_2\necho "global: foo = $foo"\n'
const RENAME = '#!/bin/bash\nname="отчёт"\n\nmake_title () {\n    name="$1"\n    echo "Заголовок: $name"\n}\n\nmake_title "Продажи"\necho "Файл: $name.txt"\n'
const ORDER = '#!/bin/bash\n# order: порядок определения функций\nreport\n\nreport () {\n    echo "Отчёт готов"\n}\n'
const ORDER_OK = '#!/bin/bash\n# order: порядок определения функций\nreport () {\n    echo "Отчёт готов"\n}\n\nreport\n'
const FX: FsSpec = {
  ...SANDBOX,
  '/home/learner/local_vars': { c: LOCALS, x: true },
  '/home/learner/rename.sh': { c: RENAME, x: true },
  '/home/learner/order.sh': { c: ORDER, x: true },
}

export const ch26: Chapter = {
  id: 26, book: 'shotts', title: 'Нисходящее проектирование', ref: { url: BOOK },
  summary: 'Большую задачу делим на шаги, шаги — на функции. Объявление и вызов функций, заглушки, локальные переменные; продолжаем проект sys_info_page.',
  polygon: { files: { ...FX, [BIN]: { c: V6, x: true } } },
  topics: [
    {
      id: 'functions',
      title: 'Функции',
      lead: 'Как сходить в магазин? Выйти, дойти, купить, вернуться. Каждый шаг можно расписать подробнее. Так же пишут скрипты: сверху — крупные шаги, а каждый шаг — отдельная функция.',
      model: [
        '**Нисходящее проектирование**: сначала перечисляем крупные шаги задачи, потом расписываем каждый. В скрипте шаг — это **функция**: именованный кусок кода, который вызывают по имени, как команду.',
        'Две равноценные формы: `имя () { команды; }` и `function имя { команды; }`. После `{` нужен пробел, перед `}` — точка с запятой или перевод строки.',
        'Функцию нужно **определить до вызова**: bash читает скрипт сверху вниз, и вызов раньше определения даст «command not found». Поэтому функции пишут в начале, а основной код — внизу.',
        'Внутри функции её аргументы — `$1`, `$2`…, как у скрипта. `return [N]` завершает функцию с кодом N (по умолчанию — кодом последней команды); результат-текст функция печатает, а вызывающий забирает его `$(функция)`.',
        '**Заглушка** (stub) — функция, которая пока только сообщает, что её вызвали. Скрипт с заглушками уже работает, и его можно наполнять по одной функции, проверяя после каждого шага.',
        '`declare -F` перечисляет функции оболочки, `declare -f имя` и `type имя` показывают определение.',
      ],
      syntax: { synopsis: 'имя () { команды; return [N]; }   ·   function имя { … }   ·   имя арг1 арг2', options: [['f () { …; }', 'определить', 'в начале скрипта'], ['f арг', 'вызвать', 'как команду'], ['$1 $# "$@"', 'аргументы функции', 'внутри'], ['return 1', 'выйти с кодом', 'сигнал ошибки'], ['x=$(f)', 'забрать вывод', 'результат функции'], ['declare -F', 'список функций', 'что определено']] },
      examples: [
        { title: 'Функция с аргументом', cmd: 'greet () { echo "Привет, $1!"; }; greet Анна', out: 'Привет, Анна!', note: '$1 — первый аргумент функции.' },
        { title: 'Определение функции', cmd: 'greet () { echo "Привет, $1!"; }; type greet', out: 'greet is a function', note: 'type покажет и тело.' },
      ],
      confuse: [
        { a: ['return N', 'код возврата (0–255)'], b: ['echo текст', 'результат-текст'], rule: 'Данные функция печатает, успех — сообщает кодом.' },
        { a: ['exit', 'завершает весь скрипт'], b: ['return', 'завершает функцию'], rule: 'В функции — return.' },
      ],
      errors: [{ msg: 'order.sh: line 3: report: command not found', why: 'Функция вызвана раньше, чем определена.' }, { msg: "syntax error near unexpected token `}'", why: 'Перед } нет ; — f () { echo hi }.' }],
      quiz: [{ q: 'Зачем писать заглушки функций?', options: ['Чтобы скрипт работал быстрее', 'Чтобы проверять скрипт по шагам, пока функции не готовы', 'Так требует bash', 'Для комментариев'], answer: 1, why: 'Каркас работает сразу, наполняем постепенно.' }],
      tasks: [
        term('s26-1-1', 'repeat', 'Определите функцию hello, которая печатает «Привет из функции», и вызовите её.', { files: FX, checks: [{ cmd: 'hello\\s*\\(\\)\\s*\\{|function\\s+hello' }, { last: '^Привет из функции$' }], hints: ['hello () { echo "Привет из функции"; }', 'hello'], solution: ['hello () { echo "Привет из функции"; }', 'hello'] }),
        term('s26-1-2', 'do', 'Объявите функцию today в форме с ключевым словом function: она печатает дату date +%F. Вызовите.', { files: FX, checks: [{ cmd: 'function\\s+today' }, { last: '^\\d{4}-\\d\\d-\\d\\d$' }], hints: ['function today { date +%F; }', 'today'], solution: ['function today { date +%F; }', 'today'] }),
        term('s26-1-3', 'do', 'Напишите функцию greet с аргументом: greet Анна печатает «Привет, Анна!». Вызовите для Бориса.', { files: FX, checks: [{ cmd: '\\$1' }, { last: '^Привет, Борис!$' }], hints: ['greet () { echo "Привет, $1!"; }', 'greet Борис'], solution: ['greet () { echo "Привет, $1!"; }', 'greet Борис'] }),
        term('s26-1-4', 'fix', 'order.sh падает с «command not found». Откройте его в редакторе и перенесите вызов report после определения функции.', { files: FX, broken: './order.sh', editResult: ORDER_OK, checks: [{ file: '/home/learner/order.sh', re: '\\}\\n\\nreport\\n$' }, { last: '^Отчёт готов$' }], hints: ['nano order.sh', './order.sh'], solution: ['nano order.sh', './order.sh'] }),
        pick('s26-1-5', 'predict', 'f () { echo a; return 3; echo b; }; f; echo $? — что выведется?', ['a b 0', 'a 3', 'a b 3', '3'], 1, 'return завершает функцию с кодом 3.'),
        term('s26-1-6', 'do', 'Функция isroot возвращает успех, только если $USER — root (через [ ]). Вызовите её и выведите код возврата.', { files: FX, checks: [{ cmd: 'isroot\\s*\\(\\)' }, { cmd: 'echo\\s+\\$\\?' }, { last: '^1$' }], hints: ['isroot () { [ "$USER" = root ]; }', 'isroot; echo $?'], solution: ['isroot () { [ "$USER" = root ]; }', 'isroot; echo $?'] }),
        term('s26-1-7', 'do', 'Определите функцию greet (любую) и выведите список всех функций оболочки, а затем определение greet.', { files: FX, checks: [{ cmd: 'declare\\s+-F' }, { out: '^declare -f greet$' }, { out: '^greet \\(\\) $' }], hints: ['greet () { echo hi; }', 'declare -F', 'declare -f greet (или type greet)'], solution: ['greet () { echo hi; }', 'declare -F', 'declare -f greet'] }),
        pick('s26-1-8', 'choose', 'Функция должна вернуть вызвавшему коду строку с отчётом. Как правильно?', ['return "отчёт"', 'echo "отчёт" — а вызвать как r=$(f)', 'exit "отчёт"', 'export отчёт'], 1, 'return принимает только число 0–255.'),
        term('s26-1-9', 'do', 'Напишите функцию square, печатающую квадрат аргумента (через $(( ))), и сохраните square 12 в переменную R. Выведите R.', { files: FX, checks: [{ cmd: 'R=\\$\\(square' }, { var: 'R', eq: '144' }, { last: '^144$' }], hints: ['square () { echo $(( $1 * $1 )); }', 'R=$(square 12); echo $R'], solution: ['square () { echo $(( $1 * $1 )); }', 'R=$(square 12)', 'echo $R'] }),
      ],
    },
    {
      id: 'local-vars',
      title: 'Локальные переменные',
      lead: 'Функция изменила переменную с тем же именем, что и в основном коде, — и где-то далеко всё сломалось. Чтобы функции не мешали друг другу, у них есть свои, локальные переменные.',
      model: [
        'Переменные скрипта — **глобальные**: функция видит их и может изменить. Это удобно для настроек, но опасно для временных значений.',
        '`local имя` (или `local имя=значение`) внутри функции создаёт **локальную** переменную: она существует только пока работает функция и **заслоняет** одноимённую глобальную. После выхода глобальная снова видна — нетронутой.',
        'Правило: всё, что нужно функции только для работы, объявляйте `local`. Тогда функцию можно спокойно переносить в другие скрипты.',
        '`local` вне функции — ошибка: «local: can only be used in a function».',
      ],
      syntax: { synopsis: 'f () { local x; local y=значение; … }', options: [['local x', 'объявить локальную', 'временные значения'], ['local x=5', 'объявить и присвоить', 'сразу'], ['x=5 (в функции)', 'изменить глобальную', 'осознанно!'], ['local вне функции', 'ошибка', '—']] },
      examples: [
        { title: 'Демонстрация', cmd: './local_vars', out: 'global: foo = 0', note: 'Функции меняли свои foo, глобальная осталась 0.' },
      ],
      confuse: [{ a: ['x=1 в функции', 'меняет глобальную x'], b: ['local x=1', 'своя x, глобальная не тронута'], rule: 'По умолчанию — local.' }],
      errors: [{ msg: 'bash: local: can only be used in a function', why: 'local работает только внутри функций.' }],
      quiz: [{ q: 'Глобальная x=0. Функция f () { x=5; }. После вызова f чему равна x?', options: ['0', '5', 'Пусто', 'Ошибка'], answer: 1, why: 'Без local функция изменила глобальную.' }],
      tasks: [
        term('s26-2-1', 'repeat', 'Запустите local_vars и посмотрите, меняется ли глобальная foo.', { files: FX, checks: [{ cmd: 'local_vars' }, { last: '^global: foo = 0\\nfunct_1: foo = 1\\nglobal: foo = 0\\nfunct_2: foo = 2\\nglobal: foo = 0$' }], hints: ['./local_vars'], solution: ['./local_vars'] }),
        pick('s26-2-2', 'predict', 'Если из funct_1 убрать строку local foo, что выведет вторая строка «global: foo = …»?', ['0', '1', '2', 'Пусто'], 1, 'funct_1 изменит глобальную foo на 1.'),
        term('s26-2-3', 'fix', 'rename.sh должен напечатать «Файл: отчёт.txt», но функция портит переменную name. Сделайте name внутри функции локальной и запустите.', { files: FX, broken: './rename.sh', checks: [{ file: '/home/learner/rename.sh', has: 'local name=' }, { last: '^Заголовок: Продажи\\nФайл: отчёт\\.txt$' }], hints: ["sed -i 's/^    name=/    local name=/' rename.sh", './rename.sh'], solution: ["sed -i 's/^    name=/    local name=/' rename.sh", './rename.sh'] }),
        term('s26-2-4', 'do', 'Сделайте счётчик: глобальная COUNT=0 и функция inc, увеличивающая её на 1 (без local). Вызовите inc дважды и выведите COUNT.', { files: FX, checks: [{ cmd: 'inc\\s*\\(\\)' }, { var: 'COUNT', eq: '2' }, { last: '^2$' }], hints: ['COUNT=0', 'inc () { COUNT=$((COUNT + 1)); }', 'inc; inc; echo $COUNT'], solution: ['COUNT=0', 'inc () { COUNT=$((COUNT + 1)); }', 'inc; inc; echo $COUNT'] }),
        term('s26-2-5', 'do', 'Функция sum складывает два аргумента в локальной переменной s и печатает её. Выведите sum 2 3, а затем убедитесь, что переменной s снаружи нет (echo "[$s]").', { files: FX, checks: [{ cmd: 'local\\s+s=' }, { out: '^5$' }, { last: '^\\[\\]$' }], hints: ['sum () { local s=$(( $1 + $2 )); echo $s; }', 'sum 2 3', 'echo "[$s]"'], solution: ['sum () { local s=$(( $1 + $2 )); echo $s; }', 'sum 2 3', 'echo "[$s]"'] }),
        pick('s26-2-6', 'predict', 'Что выведет команда local x=1, набранная прямо в терминале?', ['Ничего', 'bash: local: can only be used in a function', 'x=1', '1'], 1, 'local — только в функциях.'),
        pick('s26-2-7', 'choose', 'Функция использует временную переменную i для цикла. Как её объявить?', ['i=0', 'local i=0', 'export i=0', 'declare -r i=0'], 1, 'Временное — local.'),
        term('s26-2-8', 'do', 'Задайте глобальную msg=глобальная и функцию show, внутри которой local msg=локальная и echo $msg. Вызовите show, затем echo $msg.', { files: FX, checks: [{ cmd: 'local\\s+msg=' }, { out: '^локальная$' }, { last: '^глобальная$' }], hints: ['msg=глобальная', 'show () { local msg=локальная; echo $msg; }', 'show; echo $msg'], solution: ['msg=глобальная', 'show () { local msg=локальная; echo $msg; }', 'show; echo $msg'] }),
      ],
    },
    {
      id: 'sys-info-funcs',
      title: 'Проект: функции в sys_info_page',
      lead: 'Добавим в страницу три раздела: время работы системы, место на дисках и место в домашнем каталоге. Сначала заглушками, потом наполним.',
      model: [
        'Шаг 1: в тело страницы добавляем вызовы `$(report_uptime)`, `$(report_disk_space)`, `$(report_home_space)`, а над here-документом — три **заглушки**. Скрипт работает и показывает, что все функции вызываются.',
        'Шаг 2: наполняем по одной. Каждая функция печатает кусочек HTML своим here-документом `cat <<- _EOF_` — `<<-` позволяет сдвинуть текст табуляциями внутри функции.',
        'report_uptime — `$(uptime)`, report_disk_space — `$(df -h)`, report_home_space — `$(du -sh $HOME)`; вывод команд кладём в `<pre>`, чтобы сохранить выравнивание.',
        'После каждого шага — запуск. Ошибка в одной функции не потеряется среди десяти изменений.',
      ],
      syntax: { synopsis: 'f () { cat <<- _EOF_ … _EOF_; return; }   ·   $(f) внутри страницы', options: [['$(report_uptime)', 'вставить вывод функции', 'в шаблон'], ['<<- _EOF_', 'here-документ с табами', 'внутри функций'], ['<pre>$(cmd)</pre>', 'вывод команды как есть', 'таблицы df']] },
      examples: [
        { title: 'Готовая страница', cmd: 'sys_info_page | grep "<h2>"', out: '<h2>Время работы системы</h2>', note: 'Три раздела — три функции.' },
      ],
      confuse: [{ a: ['$(report_uptime)', 'подставить вывод'], b: ['report_uptime', 'просто вызвать (внутри here-документа — это текст!)'], rule: 'В тексте страницы — только $(…).' }],
      errors: [{ msg: 'line 39: report_uptim: command not found', why: 'Опечатка в имени функции при вызове.' }],
      quiz: [{ q: 'Почему вывод df -h кладут внутрь <pre>?', options: ['Так короче', 'Чтобы браузер сохранил пробелы и переводы строк', 'Иначе df не работает', 'Для цвета'], answer: 1, why: '<pre> — preformatted text.' }],
      tasks: [
        term('s26-3-1', 'repeat', 'Запустите sys_info_page с заглушками и убедитесь, что все три функции вызываются.', { files: PX(V5), checks: [{ out: 'Функция report_uptime выполнена\\.' }, { out: 'Функция report_home_space выполнена\\.' }], hints: ['sys_info_page'], solution: ['sys_info_page'] }),
        term('s26-3-2', 'do', 'Наполните report_uptime: here-документ <<- с <h2>Время работы системы</h2> и <pre>$(uptime)</pre>. Запустите.', { files: PX(V5), editResult: V6a, checks: [{ file: BIN, has: '<pre>$(uptime)</pre>' }, { out: '<h2>Время работы системы</h2>' }, { out: '<pre> \\d\\d:\\d\\d:\\d\\d up' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s26-3-3', 'do', 'Наполните report_disk_space: <h2>Место на дисках</h2> и <pre>$(df -h)</pre>. Запустите.', { files: PX(V6a), editResult: V6b, checks: [{ file: BIN, has: '$(df -h)' }, { out: '<pre>Filesystem' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s26-3-4', 'do', 'Наполните report_home_space: <h2>Место в домашнем каталоге</h2> и <pre>$(du -sh $HOME)</pre>. Запустите.', { files: PX(V6b), editResult: V6, checks: [{ file: BIN, has: '$(du -sh $HOME)' }, { out: '<pre>\\d+K\\s+/home/learner</pre>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        pick('s26-3-5', 'predict', 'В шаблоне страницы написали report_uptime без $( ). Что окажется на странице?', ['Время работы', 'Текст «report_uptime»', 'Ошибка', 'Пусто'], 1, 'Внутри here-документа это просто текст.'),
        term('s26-3-6', 'fix', 'Страница пишет «command not found» вместо раздела о дисках. Найдите опечатку в вызове и исправьте.', { files: PX(V6.replace('$(report_disk_space)', '$(report_disk_spase)')), broken: 'sys_info_page', checks: [{ file: BIN, has: '$(report_disk_space)' }, { out: '<h2>Место на дисках</h2>' }], hints: ['grep -n report_disk ~/bin/sys_info_page', "sed -i 's/report_disk_spase/report_disk_space/' ~/bin/sys_info_page"], solution: ["sed -i 's/report_disk_spase/report_disk_space/' ~/bin/sys_info_page", 'sys_info_page'] }),
        term('s26-3-7', 'do', 'Посчитайте, сколько функций определено в скрипте: найдите строки вида «имя () {» (grep -c).', { files: PX(V6), checks: [{ cmd: 'grep\\s+-c' }, { last: '^3$' }], hints: ["grep -c '() {' ~/bin/sys_info_page"], solution: ["grep -c '() {' ~/bin/sys_info_page"] }),
        term('s26-3-8', 'do', 'Сохраните готовую страницу в ~/public_html/index.html и посчитайте в ней разделы <h2>.', { files: PX(V6), checks: [{ file: '/home/learner/public_html/index.html', has: '<h2>Место в домашнем каталоге</h2>' }, { last: '^3$' }], hints: ['mkdir -p ~/public_html; sys_info_page > ~/public_html/index.html', 'grep -c "<h2>" ~/public_html/index.html'], solution: ['mkdir -p ~/public_html', 'sys_info_page > ~/public_html/index.html', 'grep -c "<h2>" ~/public_html/index.html'] }),
      ],
    },
  ],
  scenario: {
    title: 'Утренняя сводка',
    intro: 'Каждое утро администратор смотрит дату, заполненность диска и список дел. Сделайте это одним скриптом из функций.',
    files: SANDBOX,
    steps: [
      { goal: 'Создайте ~/bin/morning с тремя функциями: show_date (печатает «Сегодня: $(date +%F)»), show_disk (в local used — процент из df -h / | tail -1 | awk \'{print $5}\', печатает «Диск занят: $used»), show_tasks («Задач: $(wc -l < ~/Documents/todo.txt)»). Внизу — вызовы всех трёх.', checks: [{ file: '/home/learner/bin/morning', re: 'show_disk ?\\(\\) ?\\{' }, { file: '/home/learner/bin/morning', has: 'local used' }, { file: '/home/learner/bin/morning', re: '\\nshow_date\\nshow_disk\\nshow_tasks\\n' }], hint: "mkdir -p ~/bin; cat > ~/bin/morning <<'EOF' … EOF", solution: ["mkdir -p ~/bin", "cat > ~/bin/morning <<'EOF'\n#!/bin/bash\n# morning — утренняя сводка\nshow_date () {\n    echo \"Сегодня: $(date +%F)\"\n}\n\nshow_disk () {\n    local used\n    used=$(df -h / | tail -1 | awk '{print $5}')\n    echo \"Диск занят: $used\"\n}\n\nshow_tasks () {\n    echo \"Задач: $(wc -l < ~/Documents/todo.txt)\"\n}\n\nshow_date\nshow_disk\nshow_tasks\nEOF"] },
      { goal: 'Сделайте скрипт исполняемым и запустите по имени.', checks: [{ last: '^Сегодня: \\d{4}-\\d\\d-\\d\\d\\nДиск занят: 26%\\nЗадач: 2$' }], hint: 'chmod +x ~/bin/morning; morning', solution: ['chmod +x ~/bin/morning', 'morning'] },
      { goal: 'Убедитесь, что переменная used не «утекла» из функции: выполните скрипт через source и выведите "[$used]".', checks: [{ cmd: '^\\s*(source|\\.)\\s' }, { last: '^\\[\\]$' }], hint: 'source ~/bin/morning; echo "[$used]"', solution: ['source ~/bin/morning', 'echo "[$used]"'] },
    ],
  },
}
