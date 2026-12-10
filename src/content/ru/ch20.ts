import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const TX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/sales.csv': 'дата,товар,сумма\n2026-01-03,чай,120\n2026-01-03,кофе,300\n2026-01-04,чай,90\n2026-01-05,сахар,45\n2026-01-05,кофе,300\n',
  '/home/learner/data/ids.txt': '3 Анна\n1 Борис\n2 Вера\n',
  '/home/learner/data/cities.txt': '1 Казань\n2 Омск\n3 Москва\n',
  '/home/learner/data/team-a.txt': 'Анна\nБорис\nВера\n',
  '/home/learner/data/team-b.txt': 'Борис\nВера\nГлеб\n',
  '/home/learner/config.old': 'port=80\nhost=localhost\ndebug=false\n',
  '/home/learner/config.new': 'port=8080\nhost=localhost\ndebug=false\nlog=on\n',
  '/home/learner/dos.txt': 'строка1\r\nстрока2\r\n',
}

export const ch20: Chapter = {
  id: 20, book: 'shotts', title: 'Обработка текста', ref: { url: BOOK },
  summary: 'Сортировка и подсчёт (sort, uniq), столбцы (cut, paste, join), сравнение файлов (comm, diff, patch), замена символов и текста (tr, sed).',
  topics: [
    {
      id: 'sort-uniq',
      title: 'sort и uniq: упорядочить и посчитать',
      lead: 'Вопрос «чего больше всего?» в Linux решается конвейером sort | uniq -c | sort -nr. Стоит понять, почему именно так.',
      model: [
        '`sort` упорядочивает строки по алфавиту. `-n` — как числа (иначе 10 окажется раньше 2), `-r` — в обратном порядке, `-u` — убрать повторы, `-h` — с суффиксами K, M, G.',
        'Сортировка по столбцу: `-t` задаёт разделитель, `-k N` — номер поля. `sort -t, -k3 -n sales.csv` — по третьему полю CSV как по числу.',
        '`uniq` убирает **соседние** повторы — поэтому перед ним почти всегда стоит sort. `uniq -c` — с количеством, `uniq -d` — только повторяющиеся, `uniq -u` — только уникальные.',
        'Частотный анализ: `cut … | sort | uniq -c | sort -nr | head` — самые частые значения сверху.',
      ],
      syntax: { synopsis: 'sort [-nruh] [-t разд -k поле] файл   uniq [-cdu]', options: [['sort -n', 'как числа', 'цены, размеры'], ['sort -r', 'по убыванию', 'большие сверху'], ['sort -t, -k3', 'по 3-му полю CSV', 'таблицы'], ['uniq -c', 'посчитать повторы', 'частоты'], ['sort | uniq -c | sort -nr', 'рейтинг', 'чего больше всего']] },
      examples: [
        { title: 'Числа', cmd: 'sort -n data/numbers.txt', out: '2', note: 'Без -n порядок был бы 10, 2, 33, 4.' },
        { title: 'Сколько раз каждое имя', cmd: 'sort data/names.txt | uniq -c', out: '3 Анна', note: 'uniq -c ставит число перед строкой.' },
      ],
      confuse: [
        { a: ['uniq файл', 'только соседние повторы'], b: ['sort файл | uniq', 'все повторы'], rule: 'Сначала sort.' },
        { a: ['sort', '10 раньше 2 (как текст)'], b: ['sort -n', '2 раньше 10'], rule: 'Числа — -n.' },
      ],
      errors: [{ msg: 'uniq не убрал повторы', why: 'Одинаковые строки стояли не рядом. Добавьте sort перед uniq.' }],
      quiz: [{ q: 'Почему перед uniq ставят sort?', options: ['Так быстрее', 'uniq убирает только соседние повторы', 'uniq не работает без sort', 'Для красоты'], answer: 1, why: 'sort собирает одинаковые строки вместе.' }],
      tasks: [
        term('s20-1-1', 'repeat', 'Отсортируйте data/numbers.txt по убыванию как числа.', { files: TX, checks: [{ cmd: 'sort\\s+-(nr|rn)|sort\\s+-n\\s+-r|sort\\s+-r\\s+-n' }, { last: '^33\\n10\\n4\\n2$' }], hints: ['sort -nr data/numbers.txt'], solution: ['sort -nr data/numbers.txt'] }),
        term('s20-1-2', 'do', 'Выведите список имён из data/names.txt без повторов.', { files: TX, checks: [{ cmd: 'sort' }, { last: '^Анна\\nБорис\\nВера$' }], hints: ['sort -u data/names.txt'], solution: ['sort -u data/names.txt'] }),
        term('s20-1-3', 'do', 'Постройте рейтинг имён data/names.txt: сколько раз встречается каждое, самые частые сверху.', { files: TX, checks: [{ cmd: 'uniq\\s+-c' }, { cmd: 'sort\\s+-(nr|rn)' }, { last: '^\\s*3 Анна' }], hints: ['sort data/names.txt | uniq -c | sort -nr'], solution: ['sort data/names.txt | uniq -c | sort -nr'] }),
        pick('s20-1-4', 'predict', 'Файл: Анна, Борис, Анна. Что выведет uniq без sort?', ['Анна, Борис', 'Анна, Борис, Анна', 'Анна', 'Ошибка'], 1, 'Повторы не соседние.', 'uniq file'),
        term('s20-1-5', 'do', 'Отсортируйте data/sales.csv по сумме (3-е поле, числа), пропустив строку заголовка (tail -n +2).', { files: TX, checks: [{ cmd: 'tail\\s+-n\\s*\\+2' }, { cmd: '-t\\s*,|-t,' }, { last: '^2026-01-05,сахар,45' }], hints: ['tail -n +2 data/sales.csv | sort -t, -k3 -n'], solution: ['tail -n +2 data/sales.csv | sort -t, -k3 -n'] }),
        term('s20-1-6', 'do', 'Выведите только имена из data/names.txt, которые встречаются больше одного раза.', { files: TX, checks: [{ cmd: 'uniq\\s+-d' }, { last: '^Анна\\nБорис$' }], hints: ['sort data/names.txt | uniq -d'], solution: ['sort data/names.txt | uniq -d'] }),
        pick('s20-1-7', 'choose', 'Нужно отсортировать вывод du -sh. Какой ключ sort?', ['-n', '-h', '-r', '-u'], 1, '-h понимает K, M, G.'),
        term('s20-1-8', 'do', 'Посчитайте, сколько строк каждого уровня (INFO, ERROR, WARN) в logs/app.log.', { files: TX, checks: [{ cmd: 'cut|awk' }, { cmd: 'uniq\\s+-c' }, { out: '3 INFO' }], hints: ["cut -d' ' -f1 logs/app.log | sort | uniq -c"], solution: ["cut -d' ' -f1 logs/app.log | sort | uniq -c"] }),
      ],
    },
    {
      id: 'cut-paste',
      title: 'Столбцы: cut, paste, join',
      lead: 'Многие данные — таблицы: CSV, журналы с полями через пробел, /etc/passwd через двоеточие. Три утилиты режут и склеивают такие таблицы по столбцам.',
      model: [
        '`cut -d разделитель -f поля` вырезает поля: `cut -d, -f2 sales.csv` — второй столбец; `-f1,3` — первый и третий; `-f2-` — со второго до конца. `cut -c1-5` — символы с 1-го по 5-й.',
        '`paste файл1 файл2` склеивает файлы **построчно** через табуляцию: первая строка с первой, вторая со второй. `-d,` — свой разделитель.',
        '`join файл1 файл2` объединяет строки с **одинаковым ключом** в первом поле — как JOIN в базах данных. Оба файла должны быть **отсортированы по ключу**.',
        'Для /etc/passwd разделитель — двоеточие: `cut -d: -f1 /etc/passwd` — список пользователей.',
      ],
      syntax: { synopsis: 'cut -d X -f N[,M]  |  cut -c A-B   paste [-d X] f1 f2   join f1 f2', options: [['cut -d, -f2', '2-й столбец CSV', 'один столбец'], ['cut -d: -f1,7', 'поля 1 и 7', 'имя и оболочка'], ['cut -c1-4', 'символы 1–4', 'фиксированная ширина'], ['paste a b', 'склеить построчно', 'два списка рядом'], ['join a b', 'по общему ключу', 'связать таблицы']] },
      examples: [
        { title: 'Первый столбец', cmd: 'cut -d, -f1 data/people.csv', out: 'имя', note: 'Разделитель — запятая.' },
        { title: 'Пользователи системы', cmd: 'cut -d: -f1 /etc/passwd | head -3', out: 'root', note: 'В passwd поля разделены двоеточием.' },
      ],
      confuse: [
        { a: ['paste', 'склеивает по номеру строки'], b: ['join', 'склеивает по совпадающему ключу'], rule: 'join требует сортировки по ключу.' },
        { a: ['cut -f', 'поля по разделителю'], b: ['cut -c', 'позиции символов'], rule: 'Таблица — -f, ширина — -c.' },
      ],
      errors: [{ msg: 'cut выводит строку целиком', why: 'Разделитель не найден — по умолчанию cut ждёт табуляцию. Укажите -d.' }, { msg: 'join: file 1 is not in sorted order', why: 'Отсортируйте оба файла по первому полю.' }],
      quiz: [{ q: 'Что выведет cut -d: -f1 /etc/passwd?', options: ['Пароли', 'Имена пользователей', 'Домашние каталоги', 'Оболочки'], answer: 1, why: 'Первое поле — имя.' }],
      tasks: [
        term('s20-2-1', 'repeat', 'Выведите только столбец «товар» (второй) из data/sales.csv.', { files: TX, checks: [{ cmd: 'cut\\s+-d\\s*,\\s*-f\\s*2|cut\\s+-f\\s*2\\s+-d\\s*,' }, { last: '^товар\\nчай' }], hints: ['cut -d, -f2 data/sales.csv'], solution: ['cut -d, -f2 data/sales.csv'] }),
        term('s20-2-2', 'do', 'Выведите список уникальных товаров (без заголовка) — по одному разу каждый.', { files: TX, checks: [{ cmd: 'cut' }, { cmd: 'sort' }, { last: '^кофе\\nсахар\\nчай$' }], hints: ['tail -n +2 data/sales.csv | cut -d, -f2 | sort -u'], solution: ['tail -n +2 data/sales.csv | cut -d, -f2 | sort -u'] }),
        term('s20-2-3', 'do', 'Выведите имя пользователя и его оболочку (поля 1 и 7) из /etc/passwd для пользователя learner.', { files: TX, checks: [{ cmd: 'cut\\s+-d\\s*:\\s*-f\\s*1,7|cut\\s+-d:\\s*-f1,7' }, { out: '^learner:/bin/bash$' }], hints: ['grep learner /etc/passwd | cut -d: -f1,7'], solution: ['grep learner /etc/passwd | cut -d: -f1,7'] }),
        term('s20-2-4', 'do', 'Склейте построчно data/team-a.txt и data/team-b.txt через запятую.', { files: TX, checks: [{ cmd: 'paste\\s+-d\\s*,' }, { last: '^Анна,Борис' }], hints: ['paste -d, data/team-a.txt data/team-b.txt'], solution: ['paste -d, data/team-a.txt data/team-b.txt'] }),
        term('s20-2-5', 'do', 'Объедините data/ids.txt (номер имя) и data/cities.txt (номер город) по номеру. Не забудьте отсортировать ids.txt.', { files: TX, checks: [{ cmd: 'join' }, { out: '^1 Борис Казань$' }, { out: '^3 Анна Москва$' }], hints: ['sort data/ids.txt > ids.sorted; join ids.sorted data/cities.txt', 'или join <(sort data/ids.txt) data/cities.txt'], solution: ['join <(sort data/ids.txt) data/cities.txt'] }),
        pick('s20-2-6', 'predict', "Что выведет echo 'a:b:c:d' | cut -d: -f2-?", ['b', 'b:c:d', 'a:b', 'c:d'], 1, '2- — со второго до конца.'),
        term('s20-2-7', 'fix', 'Команда должна вывести города из people.csv, но печатает строки целиком. Исправьте.', { files: TX, broken: 'cut -f2 data/people.csv', checks: [{ cmd: '-d\\s*,' }, { last: '^город\\nМосква\\nКазань\\nОмск$' }], hints: ['По умолчанию cut делит по табуляции.'], solution: ['cut -d, -f2 data/people.csv'] }),
        term('s20-2-8', 'do', 'Выведите первые 10 символов каждой строки logs/app.log.', { files: TX, checks: [{ cmd: 'cut\\s+-c\\s*1-10' }, { out: '^ERROR не н$' }], hints: ['cut -c1-10 logs/app.log'], solution: ['cut -c1-10 logs/app.log'] }),
      ],
    },
    {
      id: 'diff',
      title: 'Сравнение: comm, diff, patch',
      lead: '«Что изменилось?» — один из самых частых вопросов администратора и программиста. diff отвечает на него, а patch умеет применить ответ к другому файлу.',
      model: [
        '`comm файл1 файл2` сравнивает **отсортированные** списки и выводит три столбца: только в первом, только во втором, в обоих. `-12` скрывает столбцы 1 и 2 — остаются общие строки; `-23` — только то, что есть лишь в первом.',
        '`diff старый новый` показывает, что поменять в старом, чтобы получить новый: `<` — строка старого, `>` — нового, коды вроде `1c1` (изменить), `3a4` (добавить), `5d4` (удалить).',
        '`diff -u` — **единый формат**: строки с `-` удалены, с `+` добавлены, с пробелом — контекст. Именно так изменения показывают git и обзоры кода. `diff -r` сравнивает каталоги.',
        '`diff -u old new > fix.diff` сохраняет изменения в **патч**. `patch файл < fix.diff` применяет его к другой копии старого файла, `patch -R` — откатывает.',
      ],
      syntax: { synopsis: 'comm [-123] a b   diff [-u] [-r] старый новый   patch [-R] файл < патч', options: [['comm -12 a b', 'общие строки', 'пересечение списков'], ['comm -23 a b', 'только в a', 'кого не хватает'], ['diff a b', 'отличия', 'что изменилось'], ['diff -u a b > p.diff', 'патч', 'передать изменения'], ['patch f < p.diff', 'применить', 'обновить копию']] },
      examples: [
        { title: 'Единый формат', cmd: 'diff -u Documents/notes.txt projects/notes.txt', out: '--- Documents/notes.txt', note: '- удалено, + добавлено.' },
        { title: 'Общее в двух списках', cmd: 'comm -12 <(sort -u data/names.txt) <(printf "Анна\\nГлеб\\n")', out: 'Анна', note: 'Подстановка <(…) даёт отсортированный ввод прямо на месте.' },
      ],
      confuse: [
        { a: ['diff a b', 'что поменять в a, чтобы стал b'], b: ['diff b a', 'наоборот'], rule: 'Сначала старый, потом новый.' },
        { a: ['comm', 'списки (отсортированные)'], b: ['diff', 'файлы построчно, с порядком'], rule: 'Множества — comm, версии — diff.' },
      ],
      errors: [{ msg: 'comm: file 1 is not in sorted order', why: 'comm требует отсортированный ввод.' }, { msg: 'Reversed (or previously applied) patch detected!', why: 'Патч уже применён. Откат — patch -R.' }],
      quiz: [{ q: 'Что означает строка «+log=on» в diff -u?', options: ['Удалена', 'Добавлена в новом файле', 'Не изменилась', 'Ошибка'], answer: 1, why: '+ — добавлено.' }],
      tasks: [
        term('s20-3-1', 'repeat', 'Сравните config.old и config.new обычным diff.', { files: TX, checks: [{ cmd: 'diff\\s+config\\.old\\s+config\\.new' }, { out: '^> port=8080$' }], hints: ['diff config.old config.new'], solution: ['diff config.old config.new'] }),
        term('s20-3-2', 'do', 'Покажите отличия config.old и config.new в едином формате.', { files: TX, checks: [{ cmd: 'diff\\s+-u' }, { out: '^\\+log=on$' }, { out: '^-port=80$' }], hints: ['diff -u config.old config.new'], solution: ['diff -u config.old config.new'] }),
        term('s20-3-3', 'do', 'Выведите участников, которые есть в обеих командах (data/team-a.txt и team-b.txt — уже отсортированы).', { files: TX, checks: [{ cmd: 'comm\\s+-12' }, { last: '^Борис\\nВера$' }], hints: ['comm -12 data/team-a.txt data/team-b.txt'], solution: ['comm -12 data/team-a.txt data/team-b.txt'] }),
        term('s20-3-4', 'do', 'Выведите, кто есть только в команде A.', { files: TX, checks: [{ cmd: 'comm\\s+-23' }, { last: '^Анна$' }], hints: ['comm -23 data/team-a.txt data/team-b.txt'], solution: ['comm -23 data/team-a.txt data/team-b.txt'] }),
        term('s20-3-5', 'do', 'Сохраните изменения между config.old и config.new в патч conf.diff, затем примените его к копии server.conf (сделайте её из config.old).', { files: TX, checks: [{ file: '/home/learner/conf.diff', has: '+log=on' }, { file: '/home/learner/server.conf', eq: 'port=8080\nhost=localhost\ndebug=false\nlog=on\n' }], hints: ['diff -u config.old config.new > conf.diff', 'cp config.old server.conf; patch server.conf < conf.diff'], solution: ['diff -u config.old config.new > conf.diff', 'cp config.old server.conf', 'patch server.conf < conf.diff'] }),
        pick('s20-3-6', 'predict', 'Что покажет diff, если файлы одинаковы?', ['Оба файла', 'Ничего', 'Ошибку', '0'], 1, 'Нет отличий — нет вывода (код возврата 0).'),
        term('s20-3-7', 'do', 'Патч уже применён к server.conf. Откатите его, вернув файл к старой версии.', { files: { ...TX, '/home/learner/server.conf': 'port=8080\nhost=localhost\ndebug=false\nlog=on\n', '/home/learner/conf.diff': '--- config.old\n+++ config.new\n@@ -1,3 +1,4 @@\n-port=80\n+port=8080\n host=localhost\n debug=false\n+log=on\n' }, checks: [{ cmd: 'patch\\s+-R' }, { file: '/home/learner/server.conf', eq: 'port=80\nhost=localhost\ndebug=false\n' }], hints: ['patch -R server.conf < conf.diff'], solution: ['patch -R server.conf < conf.diff'] }),
        pick('s20-3-8', 'choose', 'Два неотсортированных списка e-mail. Как найти общие адреса одной строкой?', ['comm -12 a b', 'comm -12 <(sort a) <(sort b)', 'diff a b', 'join a b'], 1, 'comm нужен отсортированный ввод — подстановка процессов даёт его без временных файлов.'),
      ],
    },
    {
      id: 'tr-sed',
      title: 'Замена: tr и sed',
      lead: 'Поменять во всём файле одно слово на другое, убрать мусорные символы, привести регистр — это работа для tr и sed, потокового редактора.',
      model: [
        '`tr набор1 набор2` заменяет **символы**: `tr a-z A-Z` — в заглавные. `tr -d \'\\r\'` — удалить символы (например, окончания строк Windows). `tr -s \' \'` — сжать повторы. tr читает только stdin: `tr … < файл`. Внимание: GNU tr работает с **байтами**, а русская буква в UTF-8 — это два байта, поэтому `tr а-я А-Я` портит текст. Для кириллицы есть sed: `sed \'s/.*/\\U&/\'` — всё в заглавные (`\\L` — в строчные).',
        '`sed \'s/старое/новое/\'` заменяет **текст по шаблону** (регулярные выражения!) в каждой строке: первое вхождение; с флагом `g` — все. Результат идёт на экран, файл не меняется.',
        '`sed -i` правит файл **на месте** (без копии — осторожно!). `sed -n \'2,4p\'` — напечатать строки 2–4. `sed \'/^#/d\'` — удалить строки по шаблону. `sed -E` — расширенные регулярные выражения.',
        'Группы и обратные ссылки: `sed -E \'s/(.*)=(.*)/\\2=\\1/\'` меняет местами части. `&` в замене — весь найденный текст. Разделитель можно сменить, если в тексте много слешей: `s|/usr|/opt|`.',
      ],
      syntax: { synopsis: "tr [-ds] н1 [н2] < f   sed [-n] [-i] [-E] 's/шаблон/замена/[g]' f", options: [['tr a-z A-Z', 'в заглавные', 'регистр'], ["tr -d '\\r'", 'удалить символы', 'файлы из Windows'], ["sed 's/a/b/g'", 'заменить все a на b', 'правка текста'], ["sed -n '2,4p'", 'строки 2–4', 'кусок файла'], ["sed '/x/d'", 'удалить строки с x', 'фильтр'], ['sed -i', 'править файл', 'постоянные изменения']] },
      examples: [
        { title: 'Регистр', cmd: 'echo hello | tr a-z A-Z', out: 'HELLO', note: 'Каждая буква первого набора → соответствующая второго.' },
        { title: 'Замена', cmd: "sed 's/INFO/info/' logs/app.log | head -2", out: 'info старт сервера', note: 'Файл не изменился — вывод на экран.' },
        { title: 'Кусок файла', cmd: "sed -n '2,3p' logs/app.log", out: 'ERROR не найден файл config.yml', note: '-n отключает печать всех строк, p печатает выбранные.' },
      ],
      confuse: [
        { a: ['tr', 'посимвольно, без шаблонов'], b: ['sed', 'по регулярным выражениям, целые слова'], rule: "tr 'кот' 'пёс' меняет буквы к→п, о→ё, т→с!" },
        { a: ["sed 's/a/b/'", 'первое вхождение в строке'], b: ["sed 's/a/b/g'", 'все вхождения'], rule: 'g — global.' },
        { a: ['sed …', 'на экран'], b: ['sed -i …', 'в сам файл'], rule: 'Проверьте без -i, потом добавьте.' },
      ],
      errors: [{ msg: "sed: -e expression #1: unterminated `s' command", why: 'Не хватает косой черты: s/a/b/.' }],
      quiz: [
        { q: "Что сделает sed 's/кот/пёс/g' file?", options: ['Изменит файл', 'Выведет текст с заменой, файл не изменится', 'Удалит строки', 'Ошибка'], answer: 1, why: 'Без -i файл не меняется.' },
        { q: 'Как удалить символы \\r из файла dos.txt?', options: ["tr -d '\\r' < dos.txt", "sed 's/r//'", "cut -d'\\r'", "rm '\\r'"], answer: 0, why: 'tr -d удаляет символы.' },
      ],
      tasks: [
        term('s20-4-1', 'repeat', 'Выведите logs/app.log, заменив все ERROR на ОШИБКА (файл не менять).', { files: TX, checks: [{ cmd: "sed\\s+['\"]s/ERROR/ОШИБКА/g?['\"]" }, { out: '^ОШИБКА не найден' }, { file: '/home/learner/logs/app.log', has: 'ERROR' }], hints: ["sed 's/ERROR/ОШИБКА/' logs/app.log"], solution: ["sed 's/ERROR/ОШИБКА/' logs/app.log"] }),
        term('s20-4-2', 'do', 'Замените в config.new port=8080 на port=9090 прямо в файле.', { files: TX, checks: [{ cmd: 'sed\\s+-i' }, { file: '/home/learner/config.new', has: 'port=9090' }], hints: ["sed -i 's/8080/9090/' config.new"], solution: ["sed -i 's/8080/9090/' config.new"] }),
        term('s20-4-3', 'do', 'Выведите Documents/todo.txt заглавными буквами. tr работает побайтно и портит русские буквы в UTF-8, поэтому используйте sed с \\U.', { files: TX, checks: [{ cmd: 'sed' }, { cmd: '\\\\U' }, { out: '^СДЕЛАТЬ БЭКАП$' }], hints: ["sed 's/.*/\\U&/' Documents/todo.txt"], solution: ["sed 's/.*/\\U&/' Documents/todo.txt"] }),
        term('s20-4-4', 'do', 'Файл dos.txt пришёл из Windows (окончания строк \\r\\n). Сохраните исправленную копию unix.txt без символов \\r.', { files: TX, checks: [{ cmd: 'tr\\s+-d' }, { file: '/home/learner/unix.txt', eq: 'строка1\nстрока2\n' }], hints: ["tr -d '\\r' < dos.txt > unix.txt"], solution: ["tr -d '\\r' < dos.txt > unix.txt"] }),
        term('s20-4-5', 'do', 'Выведите app.log без строк INFO, используя sed.', { files: TX, checks: [{ cmd: "sed\\s+['\"]/INFO/d" }, { last: '^ERROR не найден' }], hints: ["sed '/INFO/d' logs/app.log"], solution: ["sed '/INFO/d' logs/app.log"] }),
        pick('s20-4-6', 'predict', "Что выведет echo 'кот и кот' | sed 's/кот/пёс/'?", ['пёс и пёс', 'пёс и кот', 'кот и пёс', 'Ошибку'], 1, 'Без g — только первое вхождение.'),
        term('s20-4-7', 'fix', 'Команда должна заменить слово «кот» на «пёс», но портит другие слова. Исправьте.', { files: { ...TX, '/home/learner/pets.txt': 'кот и котлета\n' }, broken: 'tr кот пёс < pets.txt', checks: [{ cmd: 'sed' }, { last: '^пёс и котлета$' }], hints: ['tr меняет символы. Нужен sed с границами слова: \\bкот\\b.'], solution: ["sed 's/\\bкот\\b/пёс/g' pets.txt"] }),
        term('s20-4-8', 'do', 'Поменяйте местами ключ и значение в строках config.old (port=80 → 80=port), выведите на экран.', { files: TX, checks: [{ cmd: 'sed\\s+-E|\\\\\\(' }, { out: '^80=port$' }], hints: ["sed -E 's/(.*)=(.*)/\\2=\\1/' config.old"], solution: ["sed -E 's/(.*)=(.*)/\\2=\\1/' config.old"] }),
        term('s20-4-9', 'do', 'Выведите только 2-ю и 3-ю строки data/sales.csv с помощью sed.', { files: TX, checks: [{ cmd: "sed\\s+-n\\s+['\"]2,3p" }, { last: '^2026-01-03,чай,120\\n2026-01-03,кофе,300$' }], hints: ["sed -n '2,3p' data/sales.csv"], solution: ["sed -n '2,3p' data/sales.csv"] }),
      ],
    },
  ],
  scenario: {
    title: 'Отчёт о продажах',
    intro: 'Бухгалтерия прислала выгрузку из Windows. Подготовьте из неё короткие ответы.',
    files: { ...TX, '/home/learner/export.csv': 'дата,товар,сумма\r\n2026-01-03,чай,120\r\n2026-01-03,кофе,300\r\n2026-01-04,чай,90\r\n2026-01-05,кофе,300\r\n' },
    steps: [
      { goal: 'Уберите \\r из export.csv, сохранив результат в sales.csv.', checks: [{ file: '/home/learner/sales.csv', eq: 'дата,товар,сумма\n2026-01-03,чай,120\n2026-01-03,кофе,300\n2026-01-04,чай,90\n2026-01-05,кофе,300\n' }], hint: "tr -d '\\r' < export.csv > sales.csv", solution: ["tr -d '\\r' < export.csv > sales.csv"] },
      { goal: 'Сколько раз продавали каждый товар? Самый частый — сверху.', checks: [{ cmd: 'uniq\\s+-c' }, { out: '^\\s*2 чай|^\\s*2 кофе' }], hint: 'tail -n +2 sales.csv | cut -d, -f2 | sort | uniq -c | sort -nr', solution: ['tail -n +2 sales.csv | cut -d, -f2 | sort | uniq -c | sort -nr'] },
      { goal: 'Покажите самую крупную продажу (строку с наибольшей суммой).', checks: [{ cmd: 'sort' }, { last: ',300$' }], hint: 'tail -n +2 sales.csv | sort -t, -k3 -nr | head -1', solution: ['tail -n +2 sales.csv | sort -t, -k3 -nr | head -1'] },
      { goal: 'Замените в sales.csv даты формата 2026-01-03 на 03.01.2026 (на месте, sed -E с группами).', checks: [{ file: '/home/learner/sales.csv', has: '03.01.2026,чай,120' }], hint: "sed -E -i 's/([0-9]{4})-([0-9]{2})-([0-9]{2})/\\3.\\2.\\1/' sales.csv", solution: ["sed -E -i 's/([0-9]{4})-([0-9]{2})-([0-9]{2})/\\3.\\2.\\1/' sales.csv"] },
    ],
  },
}
