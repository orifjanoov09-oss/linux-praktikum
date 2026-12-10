import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const DISTROS = [
  ['SUSE', '10.2', '12/07/2006'], ['Fedora', '10', '11/25/2008'], ['SUSE', '11.0', '06/19/2008'], ['Ubuntu', '8.04', '04/24/2008'],
  ['Fedora', '8', '11/08/2007'], ['SUSE', '10.3', '10/04/2007'], ['Ubuntu', '6.10', '10/26/2006'], ['Fedora', '7', '05/31/2007'],
  ['Ubuntu', '7.10', '10/18/2007'], ['Ubuntu', '7.04', '04/19/2007'], ['SUSE', '10.1', '05/11/2006'], ['Fedora', '6', '10/24/2006'],
  ['Fedora', '9', '05/13/2008'], ['Ubuntu', '6.06', '06/01/2006'], ['Ubuntu', '8.10', '10/30/2008'], ['Fedora', '5', '03/20/2006'],
].map(r => r.join('\t')).join('\n') + '\n'

const MENU = `#!/bin/bash
# while-menu: меню, которое повторяется до выбора «0»
DELAY=1 # пауза, чтобы успеть прочитать результат

while [[ "$REPLY" != 0 ]]; do
    echo "
Выберите:
1. Сведения о системе
2. Место на дисках
3. Место в домашнем каталоге
0. Выход
"
    read -p "Введите выбор [0-3] > "

    if [[ "$REPLY" =~ ^[0-3]$ ]]; then
        if [[ "$REPLY" == 1 ]]; then
            echo "Имя хоста: $HOSTNAME"
            uptime
            sleep "$DELAY"
        fi
        if [[ "$REPLY" == 2 ]]; then
            df -h
            sleep "$DELAY"
        fi
        if [[ "$REPLY" == 3 ]]; then
            du -sh "$HOME"
            sleep "$DELAY"
        fi
    else
        echo "Неверный ввод."
        sleep "$DELAY"
    fi
done
echo "Программа завершена."
`
const LX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/distros.txt': { c: DISTROS },
  '/home/learner/while-menu': { c: MENU, x: true },
}

export const ch29: Chapter = {
  id: 29, book: 'shotts', title: 'Циклы: while и until', ref: { url: BOOK },
  summary: 'Повторяем действия, пока выполняется условие: while и until, счётчики, break и continue, меню в цикле и построчное чтение файлов.',
  polygon: { files: LX },
  topics: [
    {
      id: 'while',
      title: 'Цикл while',
      lead: 'Нужно повторить действие пять раз, или пока файл не появится, или пока пользователь не выберет «выход». Для этого есть цикл while.',
      model: [
        '`while команды; do тело; done` — пока последняя команда условия возвращает **0**, выполняется тело, затем условие проверяется снова. Как if, только по кругу.',
        'Типичный счётчик: начальное значение до цикла, проверка в условии, изменение в теле: `count=1; while (( count <= 5 )); do …; (( count++ )); done`.',
        'Если тело не меняет ничего, от чего зависит условие, цикл станет **бесконечным**. Прервать его — Ctrl+C. Намеренный бесконечный цикл — `while true` (и выход через break).',
        'Арифметика в циклах: `(( i++ ))`, `(( sum += i ))`, `(( p *= 2 ))` — короче, чем `i=$((i + 1))`.',
        'Пауза между повторами — `sleep N`.',
      ],
      syntax: { synopsis: 'while команды; do команды; done', options: [['while (( i <= 5 ))', 'пока условие истинно', 'счётчики'], ['while [[ … ]]', 'проверки строк/файлов', 'ожидание'], ['while true', 'бесконечно', 'с break внутри'], ['(( i++ ))', 'увеличить на 1', 'счётчик'], ['(( s += i ))', 'прибавить', 'сумма'], ['sleep 1', 'пауза', 'опрос']] },
      examples: [
        { title: 'Счёт до пяти', cmd: 'count=1; while (( count <= 5 )); do echo $count; (( count++ )); done; echo Готово', out: 'Готово', note: 'Пять проходов тела.' },
      ],
      confuse: [{ a: ['(( i++ ))', 'увеличивает i'], b: ['echo $i++', 'печатает «1++»'], rule: 'Арифметика — только внутри (( )) или $(( )).' }],
      errors: [{ msg: 'вывод не останавливается', why: 'В теле не меняется переменная из условия — бесконечный цикл. Ctrl+C.' }],
      quiz: [{ q: 'Когда while завершается?', options: ['Через 10 повторов', 'Когда условие вернёт ненулевой код', 'Когда тело вернёт ошибку', 'Никогда'], answer: 1, why: 'Ненулевой код условия — конец цикла.' }],
      tasks: [
        term('s29-1-1', 'repeat', 'Выведите числа от 1 до 5 циклом while со счётчиком count.', { files: LX, checks: [{ cmd: '\\bwhile\\b' }, { last: '^1\\n2\\n3\\n4\\n5\\n?(?![\\s\\S])' }], hints: ['count=1; while (( count <= 5 )); do echo $count; (( count++ )); done'], solution: ['count=1; while (( count <= 5 )); do echo $count; (( count++ )); done'] }),
        term('s29-1-2', 'do', 'Обратный отсчёт: циклом выведите 3, 2, 1, а следующей командой — «Пуск!».', { files: LX, checks: [{ cmd: '\\bwhile\\b' }, { out: '^3\\n2\\n1\\n?(?![\\s\\S])' }, { last: '^Пуск!$' }], hints: ['n=3; while (( n > 0 )); do echo $n; (( n-- )); done', 'echo "Пуск!"'], solution: ['n=3; while (( n > 0 )); do echo $n; (( n-- )); done', 'echo "Пуск!"'] }),
        pick('s29-1-3', 'predict', 'n=0; while (( n < 3 )); do (( n++ )); done; echo $n — что выведется?', ['2', '3', '4', '0'], 1, 'Цикл остановится, когда n станет 3.'),
        term('s29-1-4', 'do', 'Посчитайте сумму чисел от 1 до 100 циклом while в переменной sum и выведите её.', { files: LX, checks: [{ cmd: '\\bwhile\\b' }, { var: 'sum', eq: '5050' }, { last: '^5050$' }], hints: ['sum=0; i=1', 'while (( i <= 100 )); do (( sum += i )); (( i++ )); done', 'echo $sum'], solution: ['sum=0; i=1', 'while (( i <= 100 )); do (( sum += i )); (( i++ )); done', 'echo $sum'] }),
        term('s29-1-5', 'fix', 'Цикл должен вывести 1, 2, 3, а выводит только 1 и 2. Исправьте условие.', { files: LX, broken: 'i=1; while (( i < 3 )); do echo $i; (( i++ )); done', checks: [{ cmd: '<=\\s*3' }, { last: '^1\\n2\\n3\\n?(?![\\s\\S])' }], hints: ['Нужно «меньше или равно».'], solution: ['i=1; while (( i <= 3 )); do echo $i; (( i++ )); done'] }),
        term('s29-1-6', 'do', 'Выведите степени двойки меньше 100 (1, 2, 4 … 64), умножая p на 2 в цикле.', { files: LX, checks: [{ cmd: '\\*=\\s*2|\\*\\s*2' }, { last: '^1\\n2\\n4\\n8\\n16\\n32\\n64\\n?(?![\\s\\S])' }], hints: ['p=1; while (( p < 100 )); do echo $p; (( p *= 2 )); done'], solution: ['p=1; while (( p < 100 )); do echo $p; (( p *= 2 )); done'] }),
        term('s29-1-7', 'do', 'Сделайте три «проверки» с паузой в 1 секунду: «Проверка 0», «Проверка 1», «Проверка 2».', { files: LX, checks: [{ cmd: 'sleep\\s+1' }, { last: '^Проверка 0\\nПроверка 1\\nПроверка 2$' }], hints: ['n=0; while (( n < 3 )); do echo "Проверка $n"; sleep 1; (( n++ )); done'], solution: ['n=0; while (( n < 3 )); do echo "Проверка $n"; sleep 1; (( n++ )); done'] }),
        pick('s29-1-8', 'choose', 'Как увеличить счётчик count на 1?', ['count++', '(( count++ ))', '$count++', 'count=+1'], 1, 'Арифметика — в (( )).'),
        term('s29-1-9', 'do', 'Создайте скрипт ~/bin/countdown: отсчёт от числа из $1 до 1 и затем «Пуск!». Сделайте исполняемым и запустите countdown 3.', { files: LX, checks: [{ file: '/home/learner/bin/countdown', has: '$1' }, { last: '^3\\n2\\n1\\nПуск!$' }], hints: ["cat > ~/bin/countdown <<'EOF'\n#!/bin/bash\nn=$1\nwhile (( n > 0 )); do\n    echo $n\n    (( n-- ))\ndone\necho \"Пуск!\"\nEOF", 'chmod +x ~/bin/countdown; countdown 3'], solution: ['mkdir -p ~/bin', "cat > ~/bin/countdown <<'EOF'\n#!/bin/bash\n# countdown — обратный отсчёт\nn=$1\nwhile (( n > 0 )); do\n    echo $n\n    (( n-- ))\ndone\necho \"Пуск!\"\nEOF", 'chmod +x ~/bin/countdown', 'countdown 3'] }),
      ],
    },
    {
      id: 'break-until',
      title: 'break, continue и until',
      lead: 'Иногда цикл нужно прервать посреди тела или пропустить один проход. А иногда удобнее думать «повторять, пока НЕ…» — для этого есть until.',
      model: [
        '`break` — немедленно выйти из цикла; выполнение продолжится после done. `continue` — пропустить остаток тела и перейти к следующей проверке условия.',
        'Классика: `while true; do …; [[ условие выхода ]] && break; done` — проверка выхода в середине тела.',
        '`until команды; do …; done` — зеркало while: тело выполняется, **пока условие ложно** (код не 0). `until (( n > 5 ))` = `while (( n <= 5 ))`.',
        'Меню в цикле: показать список, прочитать выбор, выполнить, и снова — пока не выберут 0. Так работает while-menu.',
      ],
      syntax: { synopsis: 'until команды; do команды; done   ·   break   ·   continue', options: [['break', 'выйти из цикла', 'нашли нужное'], ['continue', 'к следующему проходу', 'пропустить элемент'], ['until …', 'пока условие ложно', '«ждать, пока не…»'], ['while true … break', 'выход из середины', 'меню, опрос']] },
      examples: [
        { title: 'until', cmd: 'n=1; until (( n > 3 )); do echo $n; (( n++ )); done', out: '3', note: 'Пока n НЕ больше 3.' },
        { title: 'Меню в цикле', cmd: "grep -nE 'while|done|read' while-menu", out: 'while [[', note: 'Цикл крутится, пока REPLY не станет 0. Запустите ./while-menu сами.' },
      ],
      confuse: [
        { a: ['break', 'конец цикла'], b: ['continue', 'конец текущего прохода'], rule: 'continue не выходит из цикла.' },
        { a: ['while (( n <= 5 ))', 'пока истинно'], b: ['until (( n > 5 ))', 'пока ложно'], rule: 'Одно и то же, разная запись.' },
      ],
      errors: [{ msg: 'цикл «проскакивает» нужное значение', why: 'Условие until написано через < вместо == или <=.' }],
      quiz: [{ q: 'Что сделает continue внутри while?', options: ['Выйдет из цикла', 'Перейдёт к проверке условия, пропустив остаток тела', 'Завершит скрипт', 'Ничего'], answer: 1, why: 'Следующий проход.' }],
      tasks: [
        term('s29-2-1', 'repeat', 'Выведите 1–5 циклом until.', { files: LX, checks: [{ cmd: '\\buntil\\b' }, { last: '^1\\n2\\n3\\n4\\n5\\n?(?![\\s\\S])' }], hints: ['count=1; until (( count > 5 )); do echo $count; (( count++ )); done'], solution: ['count=1; until (( count > 5 )); do echo $count; (( count++ )); done'] }),
        term('s29-2-2', 'do', 'Бесконечным циклом while true выводите i = 1, 2, 3… и выйдите через break, напечатав 3.', { files: LX, checks: [{ cmd: 'while\\s+true' }, { cmd: '\\bbreak\\b' }, { last: '^1\\n2\\n3\\n?(?![\\s\\S])' }], hints: ['i=0; while true; do (( i++ )); echo $i; (( i == 3 )) && break; done'], solution: ['i=0; while true; do (( i++ )); echo $i; (( i == 3 )) && break; done'] }),
        term('s29-2-3', 'do', 'Выведите нечётные числа от 1 до 9: перебирайте все, чётные пропускайте через continue.', { files: LX, checks: [{ cmd: '\\bcontinue\\b' }, { last: '^1\\n3\\n5\\n7\\n9\\n?(?![\\s\\S])' }], hints: ['i=0; while (( i < 9 )); do (( i++ )); (( i % 2 == 0 )) && continue; echo $i; done'], solution: ['i=0; while (( i < 9 )); do (( i++ )); (( i % 2 == 0 )) && continue; echo $i; done'] }),
        pick('s29-2-4', 'predict', 'n=5; until (( n > 0 )); do echo x; done — сколько раз выведется x?', ['0', '1', '5', 'Бесконечно'], 0, 'Условие сразу истинно — until не выполняет тело.'),
        term('s29-2-5', 'do', 'Запустите while-menu: выберите 1 (сведения о системе), затем 0.', { files: LX, answers: ['1', '0'], checks: [{ out: '^Имя хоста: linux$' }, { last: 'Программа завершена\\.' }], hints: ['./while-menu'], solution: ['./while-menu'] }),
        term('s29-2-6', 'do', 'Запустите while-menu, введите неверный выбор 9, затем 3, затем 0.', { files: LX, answers: ['9', '3', '0'], checks: [{ out: '^Неверный ввод\\.$' }, { out: '/home/learner$' }, { last: 'Программа завершена\\.' }], hints: ['./while-menu'], solution: ['./while-menu'] }),
        term('s29-2-7', 'fix', 'Отсчёт должен закончиться на 1, но выводит и 0. Исправьте условие until.', { files: LX, broken: 'n=3; until (( n < 0 )); do echo $n; (( n-- )); done', checks: [{ cmd: 'until\\s+\\(\\(\\s*n\\s*(==|<=|<)\\s*[01]\\s*\\)\\)' }, { last: '^3\\n2\\n1\\n?(?![\\s\\S])' }], hints: ['Остановиться нужно, когда n станет 0.', 'until (( n == 0 ))'], solution: ['n=3; until (( n == 0 )); do echo $n; (( n-- )); done'] }),
        term('s29-2-8', 'do', 'Найдите первое число больше 1, которое делится и на 6, и на 8: перебирайте n с 2 и остановитесь break, выведя его.', { files: LX, checks: [{ cmd: '\\bbreak\\b' }, { last: '^24$' }], hints: ['n=1; while true; do (( n++ )); if (( n % 6 == 0 && n % 8 == 0 )); then echo $n; break; fi; done'], solution: ['n=1; while true; do (( n++ )); if (( n % 6 == 0 && n % 8 == 0 )); then echo $n; break; fi; done'] }),
        pick('s29-2-9', 'choose', 'Какой цикл выполняет тело, пока условие ЛОЖНО?', ['while', 'until', 'for', 'case'], 1, 'until — «пока не».'),
      ],
    },
    {
      id: 'read-loop',
      title: 'Чтение файлов в цикле',
      lead: 'Самый частый цикл в администрировании — пройти по файлу строка за строкой: список пользователей, журнал, таблица.',
      model: [
        '`while read a b c; do …; done < файл` — перенаправление стоит **после done** и относится ко всему циклу. read читает следующую строку при каждой проверке; на конце файла возвращает 1 — цикл завершается.',
        'Поля делятся по IFS: для CSV — `while IFS=, read …`, для /etc/passwd — `IFS=:`. Пишите `read -r`, чтобы \\ не пропадали.',
        'Можно подать цикл и из конвейера: `sort файл | while read …`. Но тогда цикл идёт в **подоболочке**: переменные, изменённые внутри (счётчики!), после done пропадут.',
        'Нужен счётчик — используйте `done < файл` или `done < <(команда)` (подстановка процесса).',
        'Пропустить заголовок или пустые строки — `continue` с проверкой в начале тела.',
      ],
      syntax: { synopsis: 'while read -r поля; do …; done < файл   ·   команда | while read …', options: [['done < файл', 'цикл по файлу', 'переменные сохраняются'], ['IFS=, read', 'CSV', 'таблицы'], ['IFS=: read', '/etc/passwd', 'системные файлы'], ['| while read', 'из конвейера', 'подоболочка!'], ['done < <(cmd)', 'вывод команды без подоболочки', 'счётчики']] },
      examples: [
        { title: 'По строкам', cmd: 'while read distro version release; do echo "$distro $version"; done < data/distros.txt | head -3', out: 'SUSE 10.2', note: 'Табуляции — тоже разделители.' },
        { title: 'Счётчик и конвейер', cmd: 'cnt=0; cat data/names.txt | while read x; do (( cnt++ )); done; echo $cnt', out: '0', note: 'Подоболочка потеряла cnt.' },
      ],
      confuse: [{ a: ['cat f | while read …', 'переменные теряются'], b: ['while read …; done < f', 'переменные остаются'], rule: 'Считаете — перенаправляйте.' }],
      errors: [{ msg: 'счётчик после цикла равен 0', why: 'Цикл был в конвейере, то есть в подоболочке.' }],
      quiz: [{ q: 'Где ставится перенаправление < файл для цикла while read?', options: ['После while', 'После read', 'После done', 'Перед while'], answer: 2, why: 'Оно относится ко всему циклу.' }],
      tasks: [
        term('s29-3-1', 'repeat', 'Пройдите циклом по data/distros.txt и выведите для каждой строки «дистрибутив версия».', { files: LX, checks: [{ cmd: 'done\\s*<\\s*data/distros\\.txt' }, { last: '^SUSE 10\\.2\\nFedora 10\\nSUSE 11\\.0' }], hints: ['while read distro version release; do echo "$distro $version"; done < data/distros.txt'], solution: ['while read distro version release; do echo "$distro $version"; done < data/distros.txt'] }),
        term('s29-3-2', 'do', 'Отсортируйте distros.txt по имени и версии (sort -k1,1 -k2n) и циклом выведите версии и даты только для Ubuntu.', { files: LX, checks: [{ cmd: 'sort.*\\|\\s*while' }, { last: '^6\\.06 06/01/2006\\n6\\.10 10/26/2006' }], hints: ['sort -k1,1 -k2n data/distros.txt | while read d v r; do [[ $d == Ubuntu ]] && echo "$v $r"; done'], solution: ['sort -k1,1 -k2n data/distros.txt | while read d v r; do [[ $d == Ubuntu ]] && echo "$v $r"; done'] }),
        pick('s29-3-3', 'predict', 'cnt=0; cat data/distros.txt | while read l; do (( cnt++ )); done; echo $cnt', ['16', '0', '15', 'Ошибка'], 1, 'Цикл в подоболочке конвейера.'),
        term('s29-3-4', 'fix', 'Счётчик строк показывает 0. Перепишите без конвейера, чтобы вывелось 16.', { files: LX, broken: 'cnt=0; cat data/distros.txt | while read d v r; do (( cnt++ )); done; echo $cnt', checks: [{ cmd: 'done\\s*<\\s*data/distros\\.txt' }, { last: '^16$' }], hints: ['cnt=0; while read d v r; do (( cnt++ )); done < data/distros.txt; echo $cnt'], solution: ['cnt=0; while read d v r; do (( cnt++ )); done < data/distros.txt; echo $cnt'] }),
        term('s29-3-5', 'do', 'Пройдите по data/people.csv (IFS=,), пропустите заголовок через continue и выведите «имя (город)».', { files: LX, checks: [{ cmd: 'IFS=,' }, { cmd: '\\bcontinue\\b' }, { last: '^Анна \\(Москва\\)\\nБорис \\(Казань\\)\\nВера \\(Омск\\)$' }], hints: ['while IFS=, read name city age; do [[ $name == имя ]] && continue; echo "$name ($city)"; done < data/people.csv'], solution: ['while IFS=, read name city age; do [[ $name == имя ]] && continue; echo "$name ($city)"; done < data/people.csv'] }),
        term('s29-3-6', 'do', 'Сложите возраст всех людей из people.csv в total (заголовок пропустите проверкой на число) и выведите сумму.', { files: LX, checks: [{ var: 'total', eq: '103' }, { last: '^103$' }], hints: ['total=0', 'while IFS=, read n c a; do [[ $a =~ ^[0-9]+$ ]] && (( total += a )); done < data/people.csv', 'echo $total'], solution: ['total=0', 'while IFS=, read n c a; do [[ $a =~ ^[0-9]+$ ]] && (( total += a )); done < data/people.csv', 'echo $total'] }),
        term('s29-3-7', 'do', 'Пронумеруйте строки Documents/todo.txt своим циклом: «1: …», «2: …».', { files: LX, checks: [{ cmd: 'while\\s+read' }, { last: '^1: сделать бэкап\\n2: обновить систему$' }], hints: ['n=0; while read -r line; do (( n++ )); echo "$n: $line"; done < Documents/todo.txt'], solution: ['n=0; while read -r line; do (( n++ )); echo "$n: $line"; done < Documents/todo.txt'] }),
        term('s29-3-8', 'do', 'Пройдите по /etc/passwd (IFS=:) и выведите имена пользователей с UID от 1000 и выше.', { files: LX, checks: [{ cmd: 'IFS=:' }, { last: '^learner\\nalice\\nbob$' }], hints: ['while IFS=: read user pw uid rest; do (( uid >= 1000 )) && echo "$user"; done < /etc/passwd'], solution: ['while IFS=: read user pw uid rest; do (( uid >= 1000 )) && echo "$user"; done < /etc/passwd'] }),
        pick('s29-3-9', 'choose', 'Зачем в while read пишут ключ -r?', ['Чтобы читать быстрее', 'Чтобы обратная косая черта в строках не пропадала', 'Чтобы читать с конца', 'Чтобы пропускать пустые строки'], 1, 'Без -r \\ обрабатывается как экранирование.'),
      ],
    },
  ],
  scenario: {
    title: 'Очередь заданий',
    intro: 'В файле ~/queue.txt — задания, по одному в строке. Комментарии (#) надо пропускать, а на строке STOP — остановиться. Обработанные задания записываются в журнал.',
    files: { ...SANDBOX, '/home/learner/queue.txt': { c: '# очередь на сегодня\nбэкап базы\nочистка /tmp\n# это пропустить\nотчёт за неделю\nSTOP\nобновление ядра\n' } },
    steps: [
      { goal: 'Создайте ~/bin/runqueue: цикл while read -r по ~/queue.txt; строки на # — continue; строка STOP — break; иначе дописать «выполнено: <задание>» в ~/done.log. В конце вывести «Обработано: N».', checks: [{ file: '/home/learner/bin/runqueue', has: 'continue' }, { file: '/home/learner/bin/runqueue', has: 'break' }], hint: "cat > ~/bin/runqueue <<'EOF' … EOF; chmod +x ~/bin/runqueue", solution: ['mkdir -p ~/bin', "cat > ~/bin/runqueue <<'EOF'\n#!/bin/bash\n# runqueue — обработка очереди заданий\ncount=0\nwhile read -r task; do\n    [[ $task == \\#* ]] && continue\n    [[ $task == STOP ]] && break\n    echo \"выполнено: $task\" >> ~/done.log\n    (( count++ ))\ndone < ~/queue.txt\necho \"Обработано: $count\"\nEOF", 'chmod +x ~/bin/runqueue'] },
      { goal: 'Запустите runqueue.', checks: [{ last: '^Обработано: 3$' }, { file: '/home/learner/done.log', eq: 'выполнено: бэкап базы\nвыполнено: очистка /tmp\nвыполнено: отчёт за неделю\n' }], hint: 'runqueue', solution: ['runqueue'] },
      { goal: 'Проверьте, что задание после STOP не выполнялось: поищите «ядра» в done.log и выведите код grep.', checks: [{ cmd: 'grep.*done\\.log' }, { last: '^1$' }], hint: 'grep -q ядра ~/done.log; echo $?', solution: ['grep -q ядра ~/done.log; echo $?'] },
    ],
  },
}
