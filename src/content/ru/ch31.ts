import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const MENU = `#!/bin/bash
# case-menu: меню на основе case
echo "
Выберите:
1. Сведения о системе
2. Место на дисках
3. Место в домашнем каталоге
0. Выход
"
read -p "Введите выбор [0-3] > "

case "$REPLY" in
    0)  echo "Программа завершена."
        exit
        ;;
    1)  echo "Имя хоста: $HOSTNAME"
        uptime
        ;;
    2)  df -h
        ;;
    3)  if [[ "$(id -u)" -eq 0 ]]; then
            echo "Место в домашних каталогах (все пользователи)"
            du -sh /home/*
        else
            echo "Место в домашнем каталоге ($USER)"
            du -sh "$HOME"
        fi
        ;;
    *)  echo "Неверный ввод" >&2
        exit 1
        ;;
esac
`
const KIND = `#!/bin/bash
# kind: тип файла по расширению
f=$(basename "$1")
case "$f" in
    *.txt|*.md)          echo "$f: текст" ;;
    *.jpg|*.jpeg)        echo "$f: изображение" ;;
    *.tar.gz|*.tgz|*.zip) echo "$f: архив" ;;
    *.sh)                echo "$f: скрипт" ;;
    *)                   echo "$f: неизвестный тип" ;;
esac
`
const SVC = `#!/bin/bash
# svc: управление учебной «службой»
state=~/.svc_state

case "$1" in
    start)   echo running > "$state"
             echo "Служба запущена" ;;
    stop)    echo stopped > "$state"
             echo "Служба остановлена" ;;
    restart) "$0" stop
             "$0" start ;;
    status)  if [[ "$(cat "$state" 2>/dev/null)" == running ]]; then
                 echo "Служба работает"
             else
                 echo "Служба остановлена"
             fi ;;
    *)       echo "Использование: svc {start|stop|restart|status}" >&2
             exit 1 ;;
esac
`
const CX: FsSpec = {
  ...SANDBOX,
  '/home/learner/case-menu': { c: MENU, x: true },
  '/home/learner/bin/kind': { c: KIND, x: true },
  '/home/learner/bin/svc': { c: SVC, x: true },
  '/home/learner/inbox/notes.txt': { c: 'заметки\n' },
  '/home/learner/inbox/photo.png': { c: 'PNG\n' },
  '/home/learner/inbox/archive.tar.gz': { c: 'GZ1\n' },
  '/home/learner/inbox/run.sh': { c: '#!/bin/bash\n' },
}

export const ch31: Chapter = {
  id: 31, book: 'shotts', title: 'Ветвление: case', ref: { url: BOOK },
  summary: 'Когда вариантов много, цепочка elif становится громоздкой. case выбирает ветку по шаблону: меню, расширения файлов, команды start/stop.',
  polygon: { files: CX },
  topics: [
    {
      id: 'case-basics',
      title: 'Команда case',
      lead: 'Меню из прошлых глав — пять if подряд, каждый сравнивает REPLY с числом. case делает то же самое короче и нагляднее.',
      model: [
        '`case слово in шаблон) команды ;; … esac` — слово сравнивается с шаблонами **по порядку**; выполняется ветка **первого** совпавшего, остальные пропускаются.',
        'Каждая ветка заканчивается `;;`. Несколько шаблонов для одной ветки — через `|`: `y|Y|yes)`.',
        'Шаблон `*)` совпадает со всем — его ставят **последним** как ветку «иначе». Если ничего не совпало и `*)` нет, case ничего не делает (код 0).',
        'Слово раскрывается (переменные, подстановки команд), а вот шаблоны — **не в кавычках**, иначе `*` и `?` станут обычными символами.',
      ],
      syntax: { synopsis: 'case слово in шаблон1) команды ;; шаблон2|шаблон3) команды ;; *) команды ;; esac', options: [['шаблон)', 'начало ветки', 'значение'], [';;', 'конец ветки', 'обязателен'], ['a|b)', 'любой из шаблонов', 'синонимы'], ['*)', 'всё остальное', 'последняя ветка'], ['esac', 'конец case', 'case наоборот']] },
      examples: [
        { title: 'Простой case', cmd: 'x=2; case $x in 1) echo один ;; 2) echo два ;; *) echo много ;; esac', out: 'два', note: 'Сработала вторая ветка.' },
        { title: 'Синонимы', cmd: 'a=Y; case $a in y|Y|yes) echo Согласен ;; *) echo Нет ;; esac', out: 'Согласен', note: '| — «или».' },
      ],
      confuse: [{ a: ['case: первое совпадение', 'дальше не проверяет'], b: ['if/elif: первое истинное', 'так же'], rule: 'Порядок веток важен.' }],
      errors: [{ msg: "syntax error near unexpected token `)'", why: 'Пропущено ;; в конце предыдущей ветки.' }],
      quiz: [{ q: 'Слово совпало с двумя шаблонами. Какие ветки выполнятся?', options: ['Обе', 'Только первая по порядку', 'Только последняя', 'Ни одна'], answer: 1, why: 'case останавливается на первом совпадении (если не ;;&).' }],
      tasks: [
        term('s31-1-1', 'repeat', 'x=2. С помощью case выведите «один», «два» или «много».', { files: CX, checks: [{ cmd: '^\\s*x=2|case' }, { cmd: '\\besac\\b' }, { last: '^два$' }], hints: ['x=2; case $x in 1) echo один ;; 2) echo два ;; *) echo много ;; esac'], solution: ['x=2; case $x in 1) echo один ;; 2) echo два ;; *) echo много ;; esac'] }),
        term('s31-1-2', 'do', 'Спросите «Продолжить?» и через case выведите «Согласен» для y/Y/yes, «Отказ» для n/N/no и «Не понял» для всего остального.', { files: CX, answers: ['Y'], checks: [{ cmd: 'y\\|Y|Y\\|y' }, { last: '^(Согласен|Отказ|Не понял)$' }], hints: ['read -p "Продолжить? " answer', 'case $answer in y|Y|yes) echo Согласен ;; n|N|no) echo Отказ ;; *) echo "Не понял" ;; esac'], solution: ['read -p "Продолжить? " answer', 'case $answer in y|Y|yes) echo Согласен ;; n|N|no) echo Отказ ;; *) echo "Не понял" ;; esac'] }),
        pick('s31-1-3', 'predict', 'case abc in a*) echo 1 ;; ab*) echo 2 ;; esac — что выведется?', ['1', '2', '1 и 2', 'Ничего'], 0, 'Первое совпадение — a*.'),
        term('s31-1-4', 'do', 'Запустите case-menu и выберите 1.', { files: CX, answers: ['1'], checks: [{ cmd: 'case-menu' }, { out: '^Имя хоста: linux$' }], hints: ['./case-menu'], solution: ['./case-menu'] }),
        term('s31-1-5', 'do', 'Запустите case-menu, введите 5 и выведите код завершения.', { files: CX, answers: ['5'], checks: [{ out: '^Неверный ввод$' }, { last: '^1$' }], hints: ['./case-menu; echo $?'], solution: ['./case-menu; echo $?'] }),
        term('s31-1-6', 'fix', 'В case пропущено ;; — bash сообщает об ошибке. Исправьте, чтобы вывелось «один».', { files: CX, broken: 'x=1; case $x in 1) echo один 2) echo два ;; esac', checks: [{ cmd: 'один\\s*;;' }, { last: '^один$' }], hints: ['Ветка 1) должна заканчиваться ;;'], solution: ['x=1; case $x in 1) echo один ;; 2) echo два ;; esac'] }),
        term('s31-1-7', 'do', 'Номер дня недели (date +%u): 6 и 7 — «Выходной», остальное — «Рабочий день».', { files: CX, checks: [{ cmd: 'date\\s+\\+%u' }, { cmd: '6\\|7\\)' }, { last: '^(Выходной|Рабочий день)$' }], hints: ['case $(date +%u) in 6|7) echo Выходной ;; *) echo "Рабочий день" ;; esac'], solution: ['case $(date +%u) in 6|7) echo Выходной ;; *) echo "Рабочий день" ;; esac'] }),
        pick('s31-1-8', 'predict', 'case q in a) echo a ;; esac; echo $? — что выведется?', ['a', '1', '0', 'Ошибка'], 2, 'Ничего не совпало — case просто завершается с кодом 0.'),
        pick('s31-1-9', 'choose', 'Как задать одну ветку для нескольких значений?', ['a,b)', 'a|b)', 'a b)', 'a;b)'], 1, 'Шаблоны разделяются |.'),
      ],
    },
    {
      id: 'case-patterns',
      title: 'Шаблоны в case',
      lead: 'В case работают те же подстановочные знаки, что и для имён файлов: *, ?, [ ] и классы символов. С ними легко распознать число, слово или расширение.',
      model: [
        '`*` — любая строка, `?` — ровно один символ, `[abc]` — один из перечисленных, `[0-9]` — диапазон, `[!0-9]` — любой, кроме цифры.',
        'Классы: `[[:alpha:]]` — буква, `[[:digit:]]` — цифра, `[[:upper:]]`, `[[:lower:]]`, `[[:alnum:]]`, `[[:space:]]`. Каждый — **один** символ.',
        'Примеры: `???)` — ровно три символа, `*.txt)` — оканчивается на .txt, `[[:digit:]]*)` — начинается с цифры.',
        'Без учёта регистра: сравнивайте `${слово,,}` (всё строчными) — `case ${ans,,} in yes|y) …`.',
        '`;;&` вместо `;;` — проверить **и следующие** шаблоны (bash 4+): одно слово может пройти несколько веток.',
      ],
      syntax: { synopsis: 'case $x in [[:digit:]]) … ;; ???) … ;; *.txt) … ;;& *) … ;; esac', options: [['a)', 'точно «a»', 'значение'], ['[[:alpha:]])', 'одна буква', 'символ'], ['???)', 'три символа', 'длина'], ['*.txt)', 'расширение', 'файлы'], ['[0-9]*)', 'начинается с цифры', 'формат'], [';;&', 'проверять дальше', 'несколько веток'], ['${x,,}', 'строчными', 'без регистра']] },
      examples: [
        { title: 'Классы', cmd: 'c=7; case $c in [[:digit:]]) echo цифра ;; [[:alpha:]]) echo буква ;; *) echo другое ;; esac', out: 'цифра', note: 'Один символ — одна цифра.' },
        { title: ';;&', cmd: 'ch=a; case $ch in [[:lower:]]) echo строчная ;;& [[:alpha:]]) echo буква ;;& *) echo символ ;; esac', out: 'символ', note: 'Сработали все три ветки.' },
      ],
      confuse: [
        { a: ['*.txt)', 'шаблон'], b: ['"*.txt")', 'буквально «*.txt»'], rule: 'Шаблоны не берут в кавычки.' },
        { a: [';;', 'стоп после ветки'], b: [';;&', 'проверять дальше'], rule: ';;& — редкий, но полезный.' },
      ],
      errors: [{ msg: 'сработала ветка *) вместо *.txt)', why: 'Шаблон взят в кавычки.' }],
      quiz: [{ q: 'Совпадёт ли 10 с шаблоном [0-9]?', options: ['Да', 'Нет: [0-9] — ровно один символ', 'Только в bash 5', 'Да, если без кавычек'], answer: 1, why: 'Квадратные скобки — один символ.' }],
      tasks: [
        term('s31-2-1', 'repeat', 'c=7. Определите через case с классами: «цифра», «буква» или «другое».', { files: CX, checks: [{ cmd: '\\[\\[:digit:\\]\\]' }, { last: '^цифра$' }], hints: ['c=7; case $c in [[:digit:]]) echo цифра ;; [[:alpha:]]) echo буква ;; *) echo другое ;; esac'], solution: ['c=7; case $c in [[:digit:]]) echo цифра ;; [[:alpha:]]) echo буква ;; *) echo другое ;; esac'] }),
        term('s31-2-2', 'do', 'f=report.txt. По расширению выведите «текст» (*.txt), «картинка» (*.jpg или *.png) или «неизвестно».', { files: CX, checks: [{ cmd: '\\*\\.txt\\)' }, { cmd: '\\*\\.jpg\\|\\*\\.png|\\*\\.png\\|\\*\\.jpg' }, { last: '^текст$' }], hints: ['f=report.txt; case $f in *.txt) echo текст ;; *.jpg|*.png) echo картинка ;; *) echo неизвестно ;; esac'], solution: ['f=report.txt; case $f in *.txt) echo текст ;; *.jpg|*.png) echo картинка ;; *) echo неизвестно ;; esac'] }),
        term('s31-2-3', 'do', 'code=AB12. Проверьте шаблоном «две заглавные буквы и две цифры» и выведите «Код верный» или «Код неверный».', { files: CX, checks: [{ cmd: '\\[\\[:upper:\\]\\]\\[\\[:upper:\\]\\]' }, { last: '^Код верный$' }], hints: ['case $code in [[:upper:]][[:upper:]][0-9][0-9]) echo "Код верный" ;; *) echo "Код неверный" ;; esac'], solution: ['code=AB12', 'case $code in [[:upper:]][[:upper:]][0-9][0-9]) echo "Код верный" ;; *) echo "Код неверный" ;; esac'] }),
        term('s31-2-4', 'do', 'w=кот. Шаблоном из вопросительных знаков проверьте, что слово из трёх символов, и выведите «Три буквы».', { files: CX, checks: [{ cmd: '\\?\\?\\?\\)' }, { last: '^Три буквы$' }], hints: ['w=кот; case $w in ???) echo "Три буквы" ;; esac'], solution: ['w=кот; case $w in ???) echo "Три буквы" ;; esac'] }),
        term('s31-2-5', 'do', 'ch=a. С помощью ;;& выведите все подходящие описания: «строчная», «буква», «символ».', { files: CX, checks: [{ cmd: ';;&' }, { last: '^строчная\\nбуква\\nсимвол$' }], hints: ['ch=a; case $ch in [[:lower:]]) echo строчная ;;& [[:alpha:]]) echo буква ;;& *) echo символ ;; esac'], solution: ['ch=a; case $ch in [[:lower:]]) echo строчная ;;& [[:alpha:]]) echo буква ;;& *) echo символ ;; esac'] }),
        term('s31-2-6', 'do', 'ans=YES. Без учёта регистра (через ${ans,,}) выведите «да» для yes или y.', { files: CX, checks: [{ cmd: '\\$\\{ans,,\\}' }, { last: '^да$' }], hints: ['ans=YES; case ${ans,,} in yes|y) echo да ;; esac'], solution: ['ans=YES; case ${ans,,} in yes|y) echo да ;; esac'] }),
        pick('s31-2-7', 'predict', 'case 10 in [0-9]) echo цифра ;; *) echo другое ;; esac — что выведется?', ['цифра', 'другое', 'Ничего', 'Ошибка'], 1, '[0-9] — ровно один символ, а «10» — два.'),
        term('s31-2-8', 'fix', 'Для a.txt выводится «другое» вместо «текст». Найдите ошибку в шаблоне.', { files: CX, broken: 'f=a.txt; case $f in "*.txt") echo текст ;; *) echo другое ;; esac', checks: [{ cmd: 'in\\s+\\*\\.txt\\)' }, { last: '^текст$' }], hints: ['Уберите кавычки вокруг шаблона.'], solution: ['f=a.txt; case $f in *.txt) echo текст ;; *) echo другое ;; esac'] }),
        pick('s31-2-9', 'choose', 'Что делает ;;& в конце ветки?', ['Завершает case', 'Продолжает проверять следующие шаблоны', 'Повторяет ветку', 'Выходит из скрипта'], 1, 'Слово может пройти несколько веток.'),
      ],
    },
    {
      id: 'case-scripts',
      title: 'case в скриптах',
      lead: 'Два классических применения case: выбрать действие по типу файла и сделать скрипт с подкомандами вида svc start / stop / status.',
      model: [
        'Скрипт **kind** определяет тип файла по расширению: `case "$f" in *.txt|*.md) …`. Чтобы добавить тип, достаточно дописать шаблон.',
        'Скрипт **svc** получает команду первым аргументом `$1` (подробнее об аргументах — в следующей главе) и выбирает ветку: start, stop, restart, status.',
        'Ветка `*)` в таком скрипте печатает подсказку **Использование: …** в stderr и выходит с кодом 1 — так ведут себя настоящие системные утилиты.',
        '`"$0"` — путь к самому скрипту: restart вызывает сам скрипт с stop и start, чтобы не повторять код.',
      ],
      syntax: { synopsis: 'case "$1" in start) … ;; stop) … ;; *) echo "Использование: …" >&2; exit 1 ;; esac', options: [['case "$1"', 'выбор по аргументу', 'подкоманды'], ['*) … exit 1', 'неизвестная команда', 'подсказка'], ['"$0"', 'сам скрипт', 'вызвать себя'], ['basename "$1"', 'имя без каталога', 'тип файла']] },
      examples: [
        { title: 'Тип файла', cmd: 'kind inbox/notes.txt', out: 'notes.txt: текст', note: 'Скрипт в ~/bin.' },
        { title: 'Подкоманды', cmd: 'svc status', out: 'Служба остановлена', note: 'start, stop, restart, status.' },
      ],
      confuse: [{ a: ['exit 1 в *)', 'ошибка использования'], b: ['exit 0', 'успех'], rule: 'Неизвестная команда — ошибка.' }],
      errors: [{ msg: 'Использование: svc {start|stop|restart|status}', why: 'Скрипт вызван без аргумента или с неизвестным.' }],
      quiz: [{ q: 'Зачем в скрипте с подкомандами ветка *)?', options: ['Для красоты', 'Чтобы сообщить об ошибке при неизвестной или пустой команде', 'Она обязательна в bash', 'Чтобы выполнить все ветки'], answer: 1, why: 'Иначе скрипт молча ничего не сделает.' }],
      tasks: [
        term('s31-3-1', 'repeat', 'Определите тип файла inbox/notes.txt скриптом kind.', { files: CX, checks: [{ cmd: '^kind\\s' }, { last: '^notes\\.txt: текст$' }], hints: ['kind inbox/notes.txt'], solution: ['kind inbox/notes.txt'] }),
        term('s31-3-2', 'do', 'Определите тип inbox/archive.tar.gz и inbox/run.sh.', { files: CX, checks: [{ out: '^archive\\.tar\\.gz: архив$' }, { out: '^run\\.sh: скрипт$' }], hints: ['kind inbox/archive.tar.gz', 'kind inbox/run.sh'], solution: ['kind inbox/archive.tar.gz', 'kind inbox/run.sh'] }),
        term('s31-3-3', 'fix', 'kind не знает .png: photo.png — «неизвестный тип». Добавьте *.png к шаблону изображений и проверьте.', { files: CX, broken: 'kind inbox/photo.png', checks: [{ file: '/home/learner/bin/kind', has: '*.png' }, { last: '^photo\\.png: изображение$' }], hints: [`sed -i 's/\\*\\.jpg|\\*\\.jpeg)/*.jpg|*.jpeg|*.png)/' ~/bin/kind`, 'kind inbox/photo.png'], solution: [`sed -i 's/\\*\\.jpg|\\*\\.jpeg)/*.jpg|*.jpeg|*.png)/' ~/bin/kind`, 'kind inbox/photo.png'] }),
        term('s31-3-4', 'do', 'Узнайте состояние службы командой svc status.', { files: CX, checks: [{ cmd: '^svc\\s+status' }, { last: '^Служба остановлена$' }], hints: ['svc status'], solution: ['svc status'] }),
        term('s31-3-5', 'do', 'Запустите службу и проверьте её состояние.', { files: CX, checks: [{ cmd: '^svc\\s+start' }, { last: '^Служба работает$' }], hints: ['svc start', 'svc status'], solution: ['svc start', 'svc status'] }),
        term('s31-3-6', 'do', 'Вызовите svc без аргументов и выведите код завершения.', { files: CX, checks: [{ out: '^Использование: svc' }, { last: '^1$' }], hints: ['svc; echo $?'], solution: ['svc; echo $?'] }),
        term('s31-3-7', 'do', 'Перезапустите службу (restart) и посмотрите, как скрипт вызвал сам себя.', { files: CX, checks: [{ cmd: '^svc\\s+restart' }, { last: '^Служба остановлена\\nСлужба запущена$' }], hints: ['svc restart'], solution: ['svc restart'] }),
        pick('s31-3-8', 'predict', 'Что будет в $0 внутри svc, запущенного командой svc start?', ['svc', 'start', '/home/learner/bin/svc', 'bash'], 2, '$0 — путь к скрипту, найденному в PATH.'),
        term('s31-3-9', 'do', 'По номеру месяца (date +%m) выведите время года: 12, 01, 02 — «Зима», 03–05 — «Весна», 06–08 — «Лето», иначе «Осень».', { files: CX, checks: [{ cmd: 'date\\s+\\+%m' }, { cmd: '12\\|01\\|02' }, { last: '^(Зима|Весна|Лето|Осень)$' }], hints: ['case $(date +%m) in 12|01|02) echo Зима ;; 03|04|05) echo Весна ;; 06|07|08) echo Лето ;; *) echo Осень ;; esac'], solution: ['case $(date +%m) in 12|01|02) echo Зима ;; 03|04|05) echo Весна ;; 06|07|08) echo Лето ;; *) echo Осень ;; esac'] }),
      ],
    },
  ],
  scenario: {
    title: 'Разбор загрузок',
    intro: 'В ~/Downloads скопилось всё вперемешку. Напишите скрипт, который раскладывает файлы по типам: картинки — в Pictures, документы — в Documents, архивы — в Archives.',
    files: {
      ...SANDBOX,
      '/home/learner/Downloads/cat.jpg': { c: 'JPG\n' },
      '/home/learner/Downloads/scan.png': { c: 'PNG\n' },
      '/home/learner/Downloads/contract.pdf': { c: 'PDF\n' },
      '/home/learner/Downloads/readme.txt': { c: 'text\n' },
      '/home/learner/Downloads/photos.zip': { c: 'ZIP1\n' },
      '/home/learner/Downloads/setup.bin': { c: 'BIN\n' },
    },
    steps: [
      { goal: 'Создайте ~/bin/sortdl: создать ~/Archives, затем ls ~/Downloads | while read -r f и case: *.jpg|*.png — в ~/Pictures, *.pdf|*.txt — в ~/Documents, *.zip|*.tar.gz — в ~/Archives, иначе «Пропущен: имя».', checks: [{ file: '/home/learner/bin/sortdl', has: 'case' }, { file: '/home/learner/bin/sortdl', has: 'Пропущен' }], hint: "cat > ~/bin/sortdl <<'EOF' … EOF; chmod +x ~/bin/sortdl", solution: ['mkdir -p ~/bin', "cat > ~/bin/sortdl <<'EOF'\n#!/bin/bash\n# sortdl — разбор папки загрузок\nmkdir -p ~/Archives\nls ~/Downloads | while read -r f; do\n    case \"$f\" in\n        *.jpg|*.png)   mv ~/Downloads/\"$f\" ~/Pictures/ ;;\n        *.pdf|*.txt)   mv ~/Downloads/\"$f\" ~/Documents/ ;;\n        *.zip|*.tar.gz) mv ~/Downloads/\"$f\" ~/Archives/ ;;\n        *)             echo \"Пропущен: $f\" ;;\n    esac\ndone\nEOF", 'chmod +x ~/bin/sortdl'] },
      { goal: 'Запустите sortdl.', checks: [{ last: '^Пропущен: setup\\.bin$' }, { file: '/home/learner/Pictures/cat.jpg', exists: true }, { file: '/home/learner/Documents/contract.pdf', exists: true }, { file: '/home/learner/Archives/photos.zip', exists: true }], hint: 'sortdl', solution: ['sortdl'] },
      { goal: 'Убедитесь, что в Downloads остался только неизвестный файл.', checks: [{ cmd: '^ls\\s+(~|/home/learner)/Downloads' }, { last: '^setup\\.bin$' }], hint: 'ls ~/Downloads', solution: ['ls ~/Downloads'] },
    ],
  },
}
