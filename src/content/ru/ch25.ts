import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HEAD = '#!/bin/bash\n# sys_info_page: страница со сведениями о системе\n'
const V1 = HEAD + 'echo "<html>\n\t<head>\n\t\t<title>Сведения о системе</title>\n\t</head>\n\t<body>\n\t\t<h1>Сведения о системе</h1>\n\t</body>\n</html>"\n'
const V2 = HEAD + 'TITLE="Сведения о системе $HOSTNAME"\n\necho "<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t</body>\n</html>"\n'
const V3 = HEAD + 'TITLE="Сведения о системе $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Создано $CURRENT_TIME пользователем $USER"\n\necho "<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t</body>\n</html>"\n'
const V4 = HEAD + 'TITLE="Сведения о системе $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Создано $CURRENT_TIME пользователем $USER"\n\ncat << _EOF_\n<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t</body>\n</html>\n_EOF_\n'
const BIN = '/home/learner/bin/sys_info_page'
const PX = (v: string): FsSpec => ({ ...SANDBOX, [BIN]: { c: v, x: true } })
const STAMP = 'Создано \\d\\d/\\d\\d/\\d{4} \\d\\d:\\d\\d:\\d\\d [AP]M UTC пользователем learner'

const VX: FsSpec = {
  ...SANDBOX,
  '/home/learner/letter.sh': { c: '#!/bin/bash\nNAME="Анна"\ncat <<EOF\nЗдравствуйте, $NAME!\nВаш заказ готов.\nКОНЕЦ\n', x: true },
}

export const ch25: Chapter = {
  id: 25, book: 'shotts', title: 'Начало проекта', ref: { url: BOOK },
  summary: 'Пишем первый настоящий скрипт — генератор HTML-страницы со сведениями о системе. По дороге: переменные и константы, подстановка команд в переменные и here-документы.',
  polygon: { files: PX(V4) },
  topics: [
    {
      id: 'vars-consts',
      title: 'Переменные и константы',
      lead: 'Если одно и то же значение встречается в скрипте трижды, его стоит один раз положить в переменную. Изменить его потом можно будет в одном месте.',
      model: [
        'Присваивание: `имя=значение` — **без пробелов** вокруг `=`. `TITLE = x` оболочка поймёт как команду TITLE с аргументами «=» и «x».',
        'Переменная создаётся при первом присваивании, тип у неё один — строка. Обращение — `$имя`. Несуществующая переменная раскрывается в пустую строку, без ошибки: опечатка в имени молча даст пусто.',
        'Если сразу за именем идут буквы, отделите имя фигурными скобками: `${file}_old.txt`. Иначе `$file_old` — это другая, пустая переменная.',
        'Значение может быть результатом команды или арифметики: `NOW="$(date +%F)"`, `N=$((5 * 7))`. Значение с пробелами берите в кавычки.',
        '**Константы** — переменные, которые не меняются. По соглашению их имена пишут ЗАГЛАВНЫМИ буквами, обычные переменные — строчными. Настоящую защиту даёт `declare -r ИМЯ=…` (или `readonly`): попытка изменить вызовет ошибку «readonly variable».',
      ],
      syntax: { synopsis: 'имя=значение   $имя  ${имя}   declare -r ИМЯ=значение', options: [['a=5', 'присвоить', 'без пробелов!'], ['a="x y"', 'значение с пробелами', 'кавычки'], ['d=$(cmd)', 'вывод команды', 'дата, счётчики'], ['n=$((2+3))', 'арифметика', 'вычисления'], ['${a}_x', 'отделить имя', 'имя + текст'], ['declare -r A=1', 'константа', 'защита от изменения']] },
      examples: [
        { title: 'Подстановка команды', cmd: 'COUNT=$(ls data | wc -l); echo "Файлов в data: $COUNT"', out: 'Файлов в data: 3', note: 'В переменную попал вывод конвейера.' },
        { title: 'Фигурные скобки', cmd: 'file=report; echo "$file_old / ${file}_old"', out: ' / report_old', note: 'Без скобок — переменная file_old, которой нет.' },
        { title: 'Константа', cmd: 'declare -r MAX=10; MAX=20', out: 'bash: MAX: readonly variable', note: 'Значение не изменилось.' },
      ],
      confuse: [
        { a: ['a=5', 'присваивание'], b: ['a = 5', 'команда «a» с аргументами'], rule: 'Пробелов вокруг = нет никогда.' },
        { a: ['$file_old', 'переменная file_old'], b: ['${file}_old', 'file + «_old»'], rule: 'Сомневаетесь — ставьте скобки.' },
      ],
      errors: [{ msg: 'bash: TITLE: command not found', why: 'Пробелы вокруг =: TITLE = "…".' }, { msg: 'bash: MAX: readonly variable', why: 'Константу менять нельзя.' }],
      quiz: [{ q: 'Что выведет echo $nosuchvar?', options: ['Ошибку', 'Пустую строку', 'nosuchvar', '$nosuchvar'], answer: 1, why: 'Неизвестная переменная раскрывается в пустоту.' }],
      tasks: [
        term('s25-1-1', 'repeat', 'Присвойте переменной TITLE строку «Сведения о системе $HOSTNAME» (подставив имя хоста) и выведите её.', { files: VX, checks: [{ var: 'TITLE', eq: 'Сведения о системе linux' }, { last: '^Сведения о системе linux$' }], hints: ['TITLE="Сведения о системе $HOSTNAME"', 'echo $TITLE'], solution: ['TITLE="Сведения о системе $HOSTNAME"', 'echo $TITLE'] }),
        pick('s25-1-2', 'predict', 'Что выведет строка name = Анна?', ['Ничего, присвоит', 'bash: name: command not found', 'Анна', '='], 1, 'С пробелами это запуск команды name.'),
        term('s25-1-3', 'fix', 'Команда должна сохранить приветствие в переменной greeting. Исправьте её.', { files: VX, broken: 'greeting = "привет"', checks: [{ var: 'greeting', eq: 'привет' }], hints: ['Уберите пробелы вокруг =.'], solution: ['greeting="привет"'] }),
        term('s25-1-4', 'do', 'Задайте file=report и создайте файл report_old.txt командой touch, используя переменную (не набирая «report» в touch).', { files: VX, checks: [{ cmd: 'touch\\s+"?\\$\\{file\\}_old\\.txt' }, { file: '/home/learner/report_old.txt', exists: true }], hints: ['file=report; touch ${file}_old.txt'], solution: ['file=report', 'touch ${file}_old.txt'] }),
        pick('s25-1-5', 'predict', "file=data; echo $file_name — что выведется?", ['data_name', 'Пустая строка', 'data', 'Ошибка'], 1, 'Ищется переменная file_name.'),
        term('s25-1-6', 'do', 'Сохраните в CURRENT_TIME текущие дату и время в формате date +"%x %r %Z" и выведите «Создано …».', { files: VX, checks: [{ cmd: 'CURRENT_TIME="?\\$\\(date' }, { last: '^Создано \\d\\d/\\d\\d/\\d{4} \\d\\d:\\d\\d:\\d\\d [AP]M UTC$' }], hints: ['CURRENT_TIME="$(date +"%x %r %Z")"', 'echo "Создано $CURRENT_TIME"'], solution: ['CURRENT_TIME="$(date +"%x %r %Z")"', 'echo "Создано $CURRENT_TIME"'] }),
        term('s25-1-7', 'do', 'Объявите константу MAX_USERS=10 через declare -r и убедитесь, что поменять её на 20 нельзя.', { files: VX, checks: [{ cmd: 'declare\\s+-r\\s+MAX_USERS=10' }, { out: 'MAX_USERS: readonly variable' }, { var: 'MAX_USERS', eq: '10' }], hints: ['declare -r MAX_USERS=10', 'MAX_USERS=20'], solution: ['declare -r MAX_USERS=10', 'MAX_USERS=20'] }),
        term('s25-1-8', 'do', 'Посчитайте строки logs/app.log в переменную LINES_N и выведите «Строк: N».', { files: VX, checks: [{ cmd: 'LINES_N=\\$\\(' }, { last: '^Строк: 6$' }], hints: ['LINES_N=$(wc -l < logs/app.log)', 'echo "Строк: $LINES_N"'], solution: ['LINES_N=$(wc -l < logs/app.log)', 'echo "Строк: $LINES_N"'] }),
        pick('s25-1-9', 'choose', 'Как по соглашению называют константы в скриптах?', ['строчными', 'ЗАГЛАВНЫМИ', 'с $ в начале', 'с подчёркиванием в начале'], 1, 'ЗАГЛАВНЫЕ — константы и переменные окружения.'),
      ],
    },
    {
      id: 'heredoc',
      title: 'Here-документы',
      lead: 'Как вывести двадцать строк текста? Двадцать echo — громоздко, одна строка в кавычках — неудобно. Для этого есть here-документ: текст прямо внутри скрипта.',
      model: [
        '`команда << МАРКЕР` — всё, что идёт до строки, состоящей только из МАРКЕРА, подаётся команде **на стандартный ввод**. Маркер — любое слово; часто EOF или _EOF_.',
        'Внутри работают подстановки: `$TITLE`, `$(date)`. А кавычки — обычные символы, их не надо экранировать. Удобно для HTML, писем, конфигов.',
        'Если маркер взять в кавычки — `<< \'EOF\'` — подстановки **отключаются**, текст выводится буквально.',
        '`<<-` (с минусом) убирает **табуляции** в начале строк — можно делать отступы в скрипте. Пробелы не убираются!',
        'Закрывающий маркер — строго одно слово на всей строке, без пробелов. Если bash его не нашёл, он предупредит: «here-document … delimited by end-of-file (wanted `EOF\')» и прочитает текст до конца файла.',
      ],
      syntax: { synopsis: 'команда << МАРКЕР … МАРКЕР   ·   << \'М\' (без подстановок)   ·   <<- М (без табов)', options: [['cat << EOF', 'вывести текст', 'страницы, письма'], ["cat << 'EOF'", 'буквально', 'текст с $ и `'], ['<<- EOF', 'срезать табуляции', 'отступы в скрипте'], ['cat > f << EOF', 'текст в файл', 'создать конфиг'], ['sort << EOF', 'на вход любой команде', 'данные в скрипте']] },
      examples: [
        { title: 'С подстановкой', cmd: 'cat << EOF\nПользователь: $USER\nКаталог: $HOME\nEOF', out: 'Пользователь: learner', note: 'Переменные раскрылись.' },
        { title: 'Буквально', cmd: "cat << 'EOF'\nЦена: $5\nEOF", out: 'Цена: $5', note: 'Маркер в кавычках — без подстановок.' },
      ],
      confuse: [
        { a: ['<< EOF', 'подстановки работают'], b: ["<< 'EOF'", 'текст как есть'], rule: 'Кавычки на маркере выключают раскрытие.' },
        { a: ['<<- EOF', 'срезает табуляции'], b: ['<< EOF', 'оставляет всё'], rule: 'Только табуляции, не пробелы.' },
      ],
      errors: [{ msg: "warning: here-document at line 3 delimited by end-of-file (wanted `EOF')", why: 'Не найден закрывающий маркер: опечатка, пробел перед ним или после.' }],
      quiz: [{ q: "Чем cat << 'EOF' отличается от cat << EOF?", options: ['Ничем', 'Отключает подстановку переменных и команд', 'Убирает табуляции', 'Пишет в файл EOF'], answer: 1, why: 'Кавычки у маркера — буквальный текст.' }],
      tasks: [
        term('s25-2-1', 'repeat', 'Выведите here-документом две строки: «Пользователь: <ваше имя>» и «Каталог: <домашний каталог>» (через $USER и $HOME).', { files: VX, checks: [{ cmd: '<<' }, { last: '^Пользователь: learner\\nКаталог: /home/learner$' }], hints: ['cat << EOF\nПользователь: $USER\nКаталог: $HOME\nEOF'], solution: ['cat << EOF\nПользователь: $USER\nКаталог: $HOME\nEOF'] }),
        term('s25-2-2', 'do', 'Создайте here-документом файл price.txt со строкой «Итого: $100» — знак доллара должен попасть в файл буквально.', { files: VX, checks: [{ file: '/home/learner/price.txt', eq: 'Итого: $100\n' }], hints: ["cat > price.txt << 'EOF'\nИтого: $100\nEOF"], solution: ["cat > price.txt << 'EOF'\nИтого: $100\nEOF"] }),
        term('s25-2-3', 'fix', 'letter.sh печатает лишнюю строку «КОНЕЦ» и ругается на here-документ. Исправьте закрывающий маркер и запустите скрипт.', { files: VX, broken: './letter.sh', checks: [{ file: '/home/learner/letter.sh', re: '\\nEOF\\n?$' }, { last: '^Здравствуйте, Анна!\\nВаш заказ готов\\.$' }], hints: ['Маркер открыт как EOF, а закрыт как КОНЕЦ.', "sed -i 's/^КОНЕЦ$/EOF/' letter.sh"], solution: ["sed -i 's/^КОНЕЦ$/EOF/' letter.sh", './letter.sh'] }),
        pick('s25-2-4', 'predict', "Что выведет: cat << 'X' / $HOME / X ?", ['/home/learner', '$HOME', 'Ничего', 'Ошибку'], 1, 'Маркер в кавычках — без подстановок.'),
        term('s25-2-5', 'do', 'Отсортируйте here-документом три слова (вишня, арбуз, банан), подав их на вход sort.', { files: VX, checks: [{ cmd: 'sort\\s*<<' }, { last: '^арбуз\\nбанан\\nвишня$' }], hints: ['sort << EOF\nвишня\nарбуз\nбанан\nEOF'], solution: ['sort << EOF\nвишня\nарбуз\nбанан\nEOF'] }),
        term('s25-2-6', 'do', 'Создайте here-документом файл app.conf из двух строк: host=$HOSTNAME (раскрытое) и created=<дата date +%F>.', { files: VX, checks: [{ file: '/home/learner/app.conf', re: '^host=linux\\ncreated=\\d{4}-\\d\\d-\\d\\d\\n$' }], hints: ['cat > app.conf << EOF\nhost=$HOSTNAME\ncreated=$(date +%F)\nEOF'], solution: ['cat > app.conf << EOF\nhost=$HOSTNAME\ncreated=$(date +%F)\nEOF'] }),
        pick('s25-2-7', 'choose', 'В скрипте here-документ с отступом табуляцией. Как убрать эти отступы из вывода?', ['<<- EOF', "<< 'EOF'", '<<< EOF', 'cat -T'], 0, '<<- срезает ведущие табуляции.'),
        pick('s25-2-8', 'predict', 'Закрывающий маркер записан как «  EOF» (с пробелами). Что будет?', ['Всё сработает', 'bash не найдёт маркер и прочитает текст до конца файла', 'Ошибка синтаксиса сразу', 'Пробелы срежутся'], 1, 'Маркер должен стоять один на строке.'),
      ],
    },
    {
      id: 'sys-info-page',
      title: 'Проект: страница о системе',
      lead: 'Соберём всё вместе. Скрипт sys_info_page выводит HTML-страницу; шаг за шагом сделаем его гибким, как в книге Шоттса.',
      model: [
        'Версия 1 печатает HTML одним echo с многострочной строкой в кавычках. Заголовок «Сведения о системе» повторяется дважды — если захотим его поменять, придётся править два места.',
        'Версия 2: заголовок в переменной **TITLE** (и с именем хоста). Версия 3: добавляем **CURRENT_TIME** и **TIMESTAMP** — время создания и автора; значения вычисляются при каждом запуске.',
        'Версия 4: вместо echo — **here-документ** `cat << _EOF_`. Внутри не надо думать о кавычках, текст выглядит как настоящий HTML.',
        'Результат перенаправляют в файл: `sys_info_page > ~/public_html/index.html` — и страницу можно открыть браузером.',
        'Правило проекта: сначала сделать, чтобы работало; потом улучшать маленькими шагами, запуская скрипт после каждого.',
      ],
      syntax: { synopsis: 'sys_info_page > страница.html', options: [['TITLE=…', 'заголовок', 'в одном месте'], ['CURRENT_TIME=$(date …)', 'время запуска', 'свежая страница'], ['cat << _EOF_', 'шаблон HTML', 'без возни с кавычками'], ['> файл.html', 'сохранить страницу', 'открыть в браузере']] },
      examples: [
        { title: 'Запуск', cmd: 'sys_info_page | head -3', out: '<html>', note: 'Скрипт уже лежит в ~/bin и исполняемый.' },
      ],
      confuse: [{ a: ['echo "многострочный…"', 'кавычки внутри надо экранировать'], b: ['cat << _EOF_', 'кавычки внутри — просто символы'], rule: 'Большой текст — here-документ.' }],
      errors: [{ msg: '<title></title> — пусто', why: 'Опечатка в имени переменной: $TITEL раскрылся в пустоту.' }],
      quiz: [{ q: 'Зачем выносить заголовок в переменную TITLE?', options: ['Так быстрее работает', 'Менять в одном месте, а не во всех', 'Без переменной HTML не работает', 'Требование bash'], answer: 1, why: 'Одно значение — одно место.' }],
      tasks: [
        term('s25-3-1', 'repeat', 'Запустите sys_info_page и сохраните страницу в ~/report.html.', { files: PX(V1), checks: [{ file: '/home/learner/report.html', has: '<h1>Сведения о системе</h1>' }], hints: ['sys_info_page > ~/report.html'], solution: ['sys_info_page > ~/report.html'] }),
        term('s25-3-2', 'do', 'Откройте ~/bin/sys_info_page в редакторе. После комментария добавьте TITLE="Сведения о системе $HOSTNAME", а оба вхождения заголовка в HTML замените на $TITLE. Сохраните и запустите.', { files: PX(V1), editResult: V2, checks: [{ file: BIN, re: '\\nTITLE="Сведения о системе \\$HOSTNAME"\\n' }, { file: BIN, has: '<h1>$TITLE</h1>' }, { out: '<h1>Сведения о системе linux</h1>' }], hints: ['nano ~/bin/sys_info_page', 'После правки: sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s25-3-3', 'do', 'Добавьте в скрипт CURRENT_TIME="$(date +"%x %r %Z")" и TIMESTAMP="Создано $CURRENT_TIME пользователем $USER", а в <body> — строку <p>$TIMESTAMP</p>. Запустите.', { files: PX(V2), editResult: V3, checks: [{ file: BIN, has: 'TIMESTAMP="Создано $CURRENT_TIME пользователем $USER"' }, { out: '<p>' + STAMP + '</p>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s25-3-4', 'do', 'Замените echo "…" на here-документ cat << _EOF_ … _EOF_ (HTML тот же). Запустите и убедитесь, что вывод не изменился.', { files: PX(V3), editResult: V4, checks: [{ file: BIN, has: 'cat << _EOF_' }, { file: BIN, re: '\\n_EOF_\\n?$' }, { out: '<h1>Сведения о системе linux</h1>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        pick('s25-3-5', 'predict', 'В версии 4 маркер заменили на << \'_EOF_\'. Что окажется в <h1>?', ['Сведения о системе linux', '$TITLE', 'Пусто', 'Ошибка'], 1, 'Кавычки у маркера выключают подстановки.'),
        term('s25-3-6', 'do', 'Создайте каталог ~/public_html и сохраните туда страницу как index.html.', { files: PX(V4), checks: [{ file: '/home/learner/public_html/index.html', re: '<p>' + STAMP + '</p>' }], hints: ['mkdir -p ~/public_html', 'sys_info_page > ~/public_html/index.html'], solution: ['mkdir -p ~/public_html', 'sys_info_page > ~/public_html/index.html'] }),
        term('s25-3-7', 'fix', 'После правки страница пишет «command not found» и пустой заголовок. Найдите ошибку в скрипте и исправьте.', { files: PX(V4.replace('TITLE="', 'TITLE = "')), broken: 'sys_info_page', checks: [{ file: BIN, has: 'TITLE="Сведения' }, { last: '<h1>Сведения о системе linux</h1>' }], hints: ['Посмотрите строку с TITLE: grep TITLE ~/bin/sys_info_page', "sed -i 's/TITLE = /TITLE=/' ~/bin/sys_info_page"], solution: ["sed -i 's/TITLE = /TITLE=/' ~/bin/sys_info_page", 'sys_info_page'] }),
        term('s25-3-8', 'do', 'Проверьте синтаксис скрипта без запуска, а затем посмотрите трассировку: в какое значение раскрылся TIMESTAMP.', { files: PX(V4), checks: [{ cmd: 'bash\\s+-n' }, { cmd: 'bash\\s+-x' }, { out: '^\\+ TIMESTAMP=' }], hints: ['bash -n ~/bin/sys_info_page', 'bash -x ~/bin/sys_info_page'], solution: ['bash -n ~/bin/sys_info_page', 'bash -x ~/bin/sys_info_page'] }),
      ],
    },
  ],
  scenario: {
    title: 'Табличка на двери сервера',
    intro: 'Сделайте скрипт banner, который печатает приветствие для входящих на сервер: имя хоста, роль, ядро и дату.',
    files: SANDBOX,
    steps: [
      { goal: 'Создайте ~/bin/banner: шебанг, константа ROLE="учебный" (declare -r), и here-документ с тремя строками: «Сервер: $HOSTNAME ($ROLE)», «Ядро: $(uname -r)», «Дата: $(date +%F)».', checks: [{ file: '/home/learner/bin/banner', has: 'declare -r ROLE=' }, { file: '/home/learner/bin/banner', re: 'cat <<-? ?[\'"]?(\\w+)' }], hint: "mkdir -p ~/bin; cat > ~/bin/banner <<'END' … END — внутри свой here-документ с другим маркером", solution: ["mkdir -p ~/bin", "cat > ~/bin/banner <<'END'\n#!/bin/bash\n# banner — табличка сервера\ndeclare -r ROLE=\"учебный\"\ncat << EOF\nСервер: $HOSTNAME ($ROLE)\nЯдро: $(uname -r)\nДата: $(date +%F)\nEOF\nEND"] },
      { goal: 'Сделайте его исполняемым и запустите по имени.', checks: [{ last: '^Сервер: linux \\(учебный\\)\\nЯдро: 6\\.8\\.0-45-generic\\nДата: \\d{4}-\\d\\d-\\d\\d$' }], hint: 'chmod +x ~/bin/banner; banner', solution: ['chmod +x ~/bin/banner', 'banner'] },
      { goal: 'Сохраните табличку в ~/motd.txt.', checks: [{ file: '/home/learner/motd.txt', has: 'Сервер: linux (учебный)' }], hint: 'banner > ~/motd.txt', solution: ['banner > ~/motd.txt'] },
    ],
  },
}
