import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const LONGEST = `#!/bin/bash
# longest-word: самое длинное слово в каждом файле
for i; do
    if [[ -r "$i" ]]; then
        max_word=
        max_len=0
        for j in $(cat "$i"); do
            len=\${#j}
            if (( len > max_len )); then
                max_len=$len
                max_word=$j
            fi
        done
        echo "$i: '$max_word' ($max_len символов)"
    fi
done
`
const HOMESPACE = `#!/bin/bash
# homespace: место в домашних каталогах
format="%10s%8s%8s\\n"

if [[ "$(id -u)" -eq 0 ]]; then
    dir_list=/home/*
    user_name="все пользователи"
else
    dir_list="$HOME"
    user_name="$USER"
fi

echo "<h2>Место в домашних каталогах ($user_name)</h2>"
for i in $dir_list; do
    total_files="$(find "$i" -type f | wc -l)"
    total_dirs="$(find "$i" -type d | wc -l)"
    total_size="$(du -sh "$i" | cut -f 1)"
    echo "<h3>$i</h3>"
    echo "<pre>"
    printf "$format" "Каталоги" "Файлы" "Размер"
    printf "$format" "$total_dirs" "$total_files" "$total_size"
    echo "</pre>"
done
`
const FX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/story.txt': { c: 'Командная строка открывает возможности для автоматизации повседневных задач\n' },
  '/home/learner/inbox/my notes.txt': { c: 'заметки\n' },
  '/home/learner/inbox/plan.txt': { c: 'план\n' },
  '/home/learner/inbox/list.txt': { c: 'список\n' },
  '/home/learner/bin/longest-word': { c: LONGEST, x: true },
  '/home/learner/bin/homespace': { c: HOMESPACE, x: true },
}

export const ch33: Chapter = {
  id: 33, book: 'shotts', title: 'Циклы: for', ref: { url: BOOK },
  summary: 'for перебирает готовый список — слова, файлы по шаблону, вывод команды — или считает в стиле языка C. Пакетная обработка файлов и отчёт по домашним каталогам.',
  polygon: { files: FX },
  topics: [
    {
      id: 'for-list',
      title: 'for по списку',
      lead: 'while крутится, пока условие истинно. А если нужно просто пройти по списку — файлам, пользователям, числам — удобнее for: он сам берёт следующий элемент.',
      model: [
        '`for переменная in слова; do команды; done` — переменная по очереди принимает каждое слово списка, и тело выполняется для каждого.',
        'Список можно получить любым раскрытием: `{1..5}` или `{A..D}` — последовательности; `*.txt` — файлы по шаблону; `$(команда)` — слова из вывода команды.',
        'Шаблон, который ничего не нашёл, остаётся **как есть**: `for f in *.zzz` выполнится один раз с f="*.zzz". Перед работой стоит проверить `[[ -e $f ]]`.',
        '`for f in $(ls)` ломается на именах с пробелами — вывод делится на слова. Перебирайте файлы шаблоном: `for f in каталог/*` — каждое имя останется целым. Переменную в теле — в кавычки: `"$f"`.',
        'Без `in …` (`for a; do`) цикл перебирает позиционные параметры — то же, что `for a in "$@"`.',
      ],
      syntax: { synopsis: 'for имя [in слова]; do команды; done', options: [['in A B C', 'явный список', 'несколько значений'], ['in {1..10}', 'последовательность', 'нумерация'], ['in *.txt', 'файлы по шаблону', 'пакетная обработка'], ['in $(cmd)', 'слова из вывода', 'пользователи, хосты'], ['for a; do', 'аргументы "$@"', 'скрипты и функции']] },
      examples: [
        { title: 'Список', cmd: 'for i in A B C D; do echo $i; done', out: 'D', note: '4 прохода.' },
        { title: 'Файлы', cmd: 'for f in data/*.txt; do echo "$f: $(wc -l < "$f")"; done', out: 'data/names.txt: 6', note: 'Каждый файл по шаблону.' },
      ],
      confuse: [{ a: ['for f in $(ls)', 'имена с пробелами ломаются'], b: ['for f in *', 'каждое имя целиком'], rule: 'Файлы — шаблоном, не через ls.' }],
      errors: [{ msg: 'cp: cannot stat \'*.zzz\'', why: 'Шаблон ничего не нашёл и остался в переменной как есть.' }],
      quiz: [{ q: 'Сколько раз выполнится тело for i in {1..3} {a..b}?', options: ['3', '5', '2', '6'], answer: 1, why: '1 2 3 a b — пять слов.' }],
      tasks: [
        term('s33-1-1', 'repeat', 'Выведите буквы A, B, C, D циклом for по явному списку.', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+A\\s+B' }, { last: '^A\\nB\\nC\\nD$' }], hints: ['for i in A B C D; do echo $i; done'], solution: ['for i in A B C D; do echo $i; done'] }),
        term('s33-1-2', 'do', 'Выведите «Шаг 1» … «Шаг 5», получив список фигурными скобками.', { files: FX, checks: [{ cmd: '\\{1\\.\\.5\\}' }, { last: '^Шаг 1\\nШаг 2\\nШаг 3\\nШаг 4\\nШаг 5$' }], hints: ['for i in {1..5}; do echo "Шаг $i"; done'], solution: ['for i in {1..5}; do echo "Шаг $i"; done'] }),
        term('s33-1-3', 'do', 'Для каждого .txt в data выведите «имя: число строк».', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+data/\\*\\.txt' }, { last: '^data/names\\.txt: 6\\ndata/numbers\\.txt: 4\\ndata/story\\.txt: 1$' }], hints: ['for f in data/*.txt; do echo "$f: $(wc -l < "$f")"; done'], solution: ['for f in data/*.txt; do echo "$f: $(wc -l < "$f")"; done'] }),
        term('s33-1-4', 'do', 'Переберите имена пользователей из /etc/passwd (cut -d: -f1) и выведите «Пользователь: имя».', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+\\$\\(cut' }, { out: '^Пользователь: bob$' }, { out: '^Пользователь: root$' }], hints: ['for u in $(cut -d: -f1 /etc/passwd); do echo "Пользователь: $u"; done'], solution: ['for u in $(cut -d: -f1 /etc/passwd); do echo "Пользователь: $u"; done'] }),
        pick('s33-1-5', 'predict', 'for f in *.zzz; do echo "[$f]"; done — файлов .zzz нет. Что выведется?', ['Ничего', '[*.zzz]', '[]', 'Ошибка'], 1, 'Несработавший шаблон остаётся как есть.'),
        term('s33-1-6', 'fix', 'Цикл должен вывести каждый файл inbox в скобках, но «my notes.txt» разваливается на два слова. Перепишите через шаблон.', { files: FX, broken: 'for f in $(ls inbox); do echo "[$f]"; done', checks: [{ cmd: 'for\\s+f\\s+in\\s+inbox/\\*' }, { out: '^\\[inbox/my notes\\.txt\\]$' }], hints: ['for f in inbox/*; do echo "[$f]"; done'], solution: ['for f in inbox/*; do echo "[$f]"; done'] }),
        term('s33-1-7', 'do', 'Функция show перебирает свои аргументы циклом for без in и печатает каждый в <угловых скобках>. Вызовите show x "y z".', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s*;\\s*do' }, { last: '^<x>\\n<y z>$' }], hints: ['show () { for a; do echo "<$a>"; done; }', 'show x "y z"'], solution: ['show () { for a; do echo "<$a>"; done; }', 'show x "y z"'] }),
        term('s33-1-8', 'do', 'Сделайте резервную копию каждого .txt в Documents: файл.txt → файл.txt.bak.', { files: FX, checks: [{ cmd: '\\bfor\\b' }, { file: '/home/learner/Documents/notes.txt.bak', exists: true }, { file: '/home/learner/Documents/todo.txt.bak', exists: true }], hints: ['for f in Documents/*.txt; do cp "$f" "$f.bak"; done'], solution: ['for f in Documents/*.txt; do cp "$f" "$f.bak"; done'] }),
        pick('s33-1-9', 'choose', 'Как перебрать файлы с пробелами в именах правильно?', ['for f in $(ls dir)', 'for f in dir/*', 'for f in "$(ls dir)"', 'for f in $(find dir)'], 1, 'Шаблон не делит имена на слова.'),
      ],
    },
    {
      id: 'for-c',
      title: 'for в стиле C',
      lead: 'Когда нужно просто посчитать — от 0 до 9, с шагом 2, в обратную сторону — удобна вторая форма for, пришедшая из языка C.',
      model: [
        '`for (( начало; условие; шаг )); do …; done`. Начало выполняется один раз, условие проверяется перед каждым проходом, шаг — после него. Внутри — арифметика, `$` не нужен.',
        '`for (( i=0; i<5; i++ ))` — 0, 1, 2, 3, 4. Шаг любой: `i+=2`, `i--`, `i-=3`.',
        'Альтернатива для чисел — команда `seq`: `seq 5`, `seq 2 2 10`, `seq 5 -1 1`; `for i in $(seq …)`.',
        'Циклы вкладываются: внешний цикл по строкам, внутренний — по столбцам. `break` и `continue` работают в for так же, как в while.',
      ],
      syntax: { synopsis: 'for (( i=0; i<N; i++ )); do команды; done', options: [['i=0', 'начальное значение', 'один раз'], ['i<N', 'условие продолжения', 'перед проходом'], ['i++ / i+=2', 'шаг', 'после прохода'], ['seq A B', 'числа от A до B', 'как список'], ['seq A шаг B', 'с шагом', 'в т. ч. отрицательным']] },
      examples: [
        { title: 'Счёт', cmd: 'for (( i=0; i<5; i++ )); do echo -n "$i "; done; echo', out: '0 1 2 3 4', note: 'Пять проходов.' },
        { title: 'seq', cmd: 'for i in $(seq 5 -1 1); do echo -n "$i "; done; echo', out: '5 4 3 2 1', note: 'Отрицательный шаг.' },
      ],
      confuse: [{ a: ['for i in {1..5}', 'список заранее'], b: ['for (( i=1; i<=5; i++ ))', 'счётчик'], rule: 'Границы в переменных — только (( )) или seq.' }],
      errors: [{ msg: '{1..$n} не раскрывается', why: 'Фигурные скобки раскрываются раньше переменных. Используйте for (( )) или seq.' }],
      quiz: [{ q: 'Сколько раз выполнится for (( i=10; i>0; i-=3 ))?', options: ['3', '4', '10', '0'], answer: 1, why: '10, 7, 4, 1.' }],
      tasks: [
        term('s33-2-1', 'repeat', 'Выведите числа 0–4 циклом for в стиле C.', { files: FX, checks: [{ cmd: 'for\\s*\\(\\(' }, { last: '^0\\n1\\n2\\n3\\n4$' }], hints: ['for (( i=0; i<5; i++ )); do echo $i; done'], solution: ['for (( i=0; i<5; i++ )); do echo $i; done'] }),
        term('s33-2-2', 'do', 'Выведите чётные числа от 0 до 10 шагом i+=2.', { files: FX, checks: [{ cmd: 'i\\s*\\+=\\s*2' }, { last: '^0\\n2\\n4\\n6\\n8\\n10$' }], hints: ['for (( i=0; i<=10; i+=2 )); do echo $i; done'], solution: ['for (( i=0; i<=10; i+=2 )); do echo $i; done'] }),
        term('s33-2-3', 'do', 'Сделайте обратный отсчёт 5…1 циклом for по выводу seq.', { files: FX, checks: [{ cmd: 'seq\\s+5\\s+-1\\s+1' }, { last: '^5\\n4\\n3\\n2\\n1$' }], hints: ['for i in $(seq 5 -1 1); do echo $i; done'], solution: ['for i in $(seq 5 -1 1); do echo $i; done'] }),
        term('s33-2-4', 'do', 'Выведите таблицу умножения на 7 от 1 до 5: «7 x 1 = 7» …', { files: FX, checks: [{ cmd: 'for' }, { last: '^7 x 1 = 7\\n7 x 2 = 14\\n7 x 3 = 21\\n7 x 4 = 28\\n7 x 5 = 35$' }], hints: ['for (( i=1; i<=5; i++ )); do echo "7 x $i = $(( 7 * i ))"; done'], solution: ['for (( i=1; i<=5; i++ )); do echo "7 x $i = $(( 7 * i ))"; done'] }),
        term('s33-2-5', 'do', 'Вложенными циклами выведите все сочетания 1 2 и a b: 1a, 1b, 2a, 2b.', { files: FX, checks: [{ cmd: 'for.*for' }, { last: '^1a\\n1b\\n2a\\n2b$' }], hints: ['for i in 1 2; do for j in a b; do echo "$i$j"; done; done'], solution: ['for i in 1 2; do for j in a b; do echo "$i$j"; done; done'] }),
        term('s33-2-6', 'fix', 'Цикл должен вывести 1–5, а выводит 1–4. Исправьте условие.', { files: FX, broken: 'for (( i=1; i<5; i++ )); do echo $i; done', checks: [{ cmd: 'i\\s*<=\\s*5' }, { last: '^1\\n2\\n3\\n4\\n5$' }], hints: ['i<=5'], solution: ['for (( i=1; i<=5; i++ )); do echo $i; done'] }),
        pick('s33-2-7', 'predict', 'n=3; for i in {1..$n}; do echo $i; done — что выведется?', ['1 2 3 по строкам', '{1..3}', '{1..3} — строкой как есть', 'Ошибка'], 2, 'Скобки раскрываются до подстановки $n.'),
        term('s33-2-8', 'do', 'Переберите числа 4 8 15 16 23 42 и остановитесь на первом нечётном: «Первое нечётное: N».', { files: FX, checks: [{ cmd: '\\bbreak\\b' }, { last: '^Первое нечётное: 15$' }], hints: ['for n in 4 8 15 16 23 42; do if (( n % 2 )); then echo "Первое нечётное: $n"; break; fi; done'], solution: ['for n in 4 8 15 16 23 42; do if (( n % 2 )); then echo "Первое нечётное: $n"; break; fi; done'] }),
        pick('s33-2-9', 'choose', 'Какая запись равносильна for i in {1..5}?', ['for (( i=1; i<5; i++ ))', 'for (( i=1; i<=5; i++ ))', 'for (( i=0; i<=5; i++ ))', 'for i in (1..5)'], 1, 'От 1 до 5 включительно.'),
      ],
    },
    {
      id: 'for-scripts',
      title: 'for в скриптах',
      lead: 'Настоящая сила for — пакетная обработка: тот же набор действий для каждого файла, каждого пользователя, каждого аргумента.',
      model: [
        '**longest-word** перебирает файлы-аргументы (`for i`), а внутри — слова файла (`for j in $(cat "$i")`) и запоминает самое длинное. Здесь деление на слова — именно то, что нужно.',
        '**Пакетное переименование**: `for f in *.txt; do mv "$f" "$(basename "$f" .txt).md"; done`. `basename имя суффикс` отрезает расширение.',
        '**homespace** — отчёт по домашним каталогам: root видит все `/home/*`, обычный пользователь — свой. Переменная `dir_list=/home/*` раскрывается в список, только если в цикле она **без кавычек**.',
        'Перед массовой операцией — сухой прогон: `echo mv …` вместо `mv …`.',
      ],
      syntax: { synopsis: 'for f in *.txt; do команда "$f"; done', options: [['for i; do', 'по аргументам', 'утилиты'], ['for j in $(cat f)', 'по словам файла', 'анализ текста'], ['basename f .txt', 'имя без расширения', 'переименование'], ['for d in /home/*', 'по каталогам', 'отчёты'], ['echo mv …', 'сухой прогон', 'перед изменениями']] },
      examples: [
        { title: 'Самое длинное слово', cmd: 'longest-word data/story.txt', out: "data/story.txt: 'автоматизации' (13 символов)", note: 'Перебор слов файла.' },
        { title: 'Отчёт', cmd: 'homespace', out: '<h3>/home/learner</h3>', note: 'Через sudo — все каталоги.' },
      ],
      confuse: [{ a: ['for i in $dir_list', 'шаблон раскроется'], b: ['for i in "$dir_list"', 'одно слово «/home/*»'], rule: 'Список из шаблона — без кавычек.' }],
      errors: [{ msg: "find: '/home/*': No such file or directory", why: 'Переменная со шаблоном взята в кавычки в for.' }],
      quiz: [{ q: 'Что делает basename report.txt .txt?', options: ['Печатает txt', 'Печатает report', 'Удаляет файл', 'Печатает report.txt'], answer: 1, why: 'Отрезает каталог и указанный суффикс.' }],
      tasks: [
        term('s33-3-1', 'repeat', 'Найдите самое длинное слово в data/story.txt скриптом longest-word.', { files: FX, checks: [{ cmd: '^longest-word\\s' }, { last: "^data/story\\.txt: 'автоматизации' \\(13 символов\\)$" }], hints: ['longest-word data/story.txt'], solution: ['longest-word data/story.txt'] }),
        term('s33-3-2', 'do', 'Запустите longest-word сразу для data/story.txt и Documents/todo.txt.', { files: FX, checks: [{ out: "^Documents/todo\\.txt: 'обновить' \\(8 символов\\)$" }, { out: '^data/story\\.txt' }], hints: ['longest-word data/story.txt Documents/todo.txt'], solution: ['longest-word data/story.txt Documents/todo.txt'] }),
        term('s33-3-3', 'do', 'Переименуйте все .txt в inbox в .md (через basename).', { files: FX, checks: [{ cmd: 'basename' }, { file: '/home/learner/inbox/plan.md', exists: true }, { file: '/home/learner/inbox/my notes.md', exists: true }, { file: '/home/learner/inbox/plan.txt', exists: false }], hints: ['for f in inbox/*.txt; do mv "$f" "inbox/$(basename "$f" .txt).md"; done'], solution: ['for f in inbox/*.txt; do mv "$f" "inbox/$(basename "$f" .txt).md"; done'] }),
        term('s33-3-4', 'do', 'Сделайте сухой прогон того же переименования: напечатайте команды mv вместо выполнения.', { files: FX, checks: [{ cmd: 'echo\\s+mv' }, { out: '^mv inbox/plan\\.txt inbox/plan\\.md$' }, { file: '/home/learner/inbox/plan.txt', exists: true }], hints: ['for f in inbox/*.txt; do echo mv "$f" "inbox/$(basename "$f" .txt).md"; done'], solution: ['for f in inbox/*.txt; do echo mv "$f" "inbox/$(basename "$f" .txt).md"; done'] }),
        term('s33-3-5', 'do', 'Запустите homespace от себя, а затем через sudo.', { files: FX, checks: [{ out: '^<h2>Место в домашних каталогах \\(learner\\)</h2>$' }, { cmd: '^sudo\\s' }, { out: '^<h3>/home/alice</h3>$' }], hints: ['homespace', 'sudo ~/bin/homespace'], solution: ['homespace', 'sudo ~/bin/homespace'] }),
        term('s33-3-6', 'fix', 'В этой версии homespace root видит ошибку find. В цикле переменная со шаблоном взята в кавычки — исправьте и запустите через sudo.', { files: { ...FX, '/home/learner/bin/homespace': { c: HOMESPACE.replace('for i in $dir_list', 'for i in "$dir_list"'), x: true } }, broken: 'sudo ~/bin/homespace', checks: [{ file: '/home/learner/bin/homespace', has: 'for i in $dir_list; do' }, { out: '^<h3>/home/bob</h3>$' }], hints: [`sed -i 's/"\\$dir_list"/$dir_list/' ~/bin/homespace`, 'sudo ~/bin/homespace'], solution: [`sed -i 's/"\\$dir_list"/$dir_list/' ~/bin/homespace`, 'sudo ~/bin/homespace'] }),
        term('s33-3-7', 'do', 'Создайте каталоги project/part1, project/part2, project/part3 циклом.', { files: FX, checks: [{ cmd: '\\bfor\\b' }, { file: '/home/learner/project/part3', is: 'dir' }, { file: '/home/learner/project/part1', is: 'dir' }], hints: ['for i in {1..3}; do mkdir -p "project/part$i"; done'], solution: ['for i in {1..3}; do mkdir -p "project/part$i"; done'] }),
        pick('s33-3-8', 'predict', 'Почему в longest-word цикл for j in $(cat "$i") перебирает слова, а не строки?', ['Так устроен cat', 'Вывод $(…) без кавычек делится по IFS — пробелам и переводам строк', 'for всегда делит на буквы', 'Из-за -r'], 1, 'Разбиение на слова по IFS.'),
        term('s33-3-9', 'do', 'Для каждого каталога в домашнем (шаблон */) выведите «имя/ количество_элементов».', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+\\*/' }, { out: '^data/ 4$' }, { out: '^inbox/ 3$' }], hints: ['for d in */; do echo "$d $(ls "$d" | wc -l)"; done'], solution: ['for d in */; do echo "$d $(ls "$d" | wc -l)"; done'] }),
      ],
    },
  ],
  scenario: {
    title: 'Пакетная обработка фото',
    intro: 'Фотоаппарат сохранил снимки как IMG_001.JPG и т. д. Приведите имена к нижнему регистру расширения, составьте опись и сделайте резервную копию.',
    files: {
      ...SANDBOX,
      '/home/learner/photos/IMG_001.JPG': { c: 'JPG1\n' },
      '/home/learner/photos/IMG_002.JPG': { c: 'JPG2\n' },
      '/home/learner/photos/IMG_003.JPG': { c: 'JPG3\n' },
      '/home/learner/photos/IMG_004.JPG': { c: 'JPG4\n' },
    },
    steps: [
      { goal: 'Циклом for переименуйте все ~/photos/*.JPG в *.jpg (через basename).', checks: [{ cmd: '\\bfor\\b' }, { file: '/home/learner/photos/IMG_001.jpg', exists: true }, { file: '/home/learner/photos/IMG_004.JPG', exists: false }], hint: 'for f in ~/photos/*.JPG; do mv "$f" ~/photos/"$(basename "$f" .JPG)".jpg; done', solution: ['for f in ~/photos/*.JPG; do mv "$f" ~/photos/"$(basename "$f" .JPG)".jpg; done'] },
      { goal: 'Составьте опись ~/photos/index.txt: строки «1. IMG_001.jpg» … со счётчиком в цикле.', checks: [{ file: '/home/learner/photos/index.txt', eq: '1. IMG_001.jpg\n2. IMG_002.jpg\n3. IMG_003.jpg\n4. IMG_004.jpg\n' }], hint: 'n=0; for f in ~/photos/*.jpg; do (( n++ )); echo "$n. $(basename "$f")"; done > ~/photos/index.txt', solution: ['n=0; for f in ~/photos/*.jpg; do (( n++ )); echo "$n. $(basename "$f")"; done > ~/photos/index.txt'] },
      { goal: 'Скопируйте каждую фотографию в ~/backup/photos и посчитайте копии.', checks: [{ file: '/home/learner/backup/photos/IMG_003.jpg', exists: true }, { last: '^4$' }], hint: 'mkdir -p ~/backup/photos; for f in ~/photos/*.jpg; do cp "$f" ~/backup/photos/; done; ls ~/backup/photos | wc -l', solution: ['mkdir -p ~/backup/photos', 'for f in ~/photos/*.jpg; do cp "$f" ~/backup/photos/; done', 'ls ~/backup/photos | wc -l'] },
    ],
  },
}
