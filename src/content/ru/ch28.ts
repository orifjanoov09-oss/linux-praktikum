import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const VALIDATE = `#!/bin/bash
# read-validate: проверка ввода
invalid_input () {
    echo "Неверный ввод: '$REPLY'" >&2
    exit 1
}

read -p "Введите одно значение > "
[[ -z "$REPLY" ]] && invalid_input
[[ "$REPLY" == *" "* ]] && invalid_input

if [[ "$REPLY" =~ ^-?[[:digit:]]+$ ]]; then
    echo "'$REPLY' — целое число."
else
    echo "'$REPLY' — не целое число."
fi
`
const MENU = `#!/bin/bash
# read-menu: программа вывода системной информации, управляемая меню
echo "
Выберите:
1. Сведения о системе
2. Место на дисках
3. Место в домашнем каталоге
0. Выход
"
read -p "Введите выбор [0-3] > "

if [[ "$REPLY" =~ ^[0-3]$ ]]; then
    if [[ "$REPLY" == 0 ]]; then
        echo "Программа завершена."
        exit
    fi
    if [[ "$REPLY" == 1 ]]; then
        echo "Имя хоста: $HOSTNAME"
        uptime
        exit
    fi
    if [[ "$REPLY" == 2 ]]; then
        df -h
        exit
    fi
    if [[ "$REPLY" == 3 ]]; then
        if [[ "$(id -u)" -eq 0 ]]; then
            echo "Место в домашних каталогах (все пользователи)"
            du -sh /home/*
        else
            echo "Место в домашнем каталоге ($USER)"
            du -sh "$HOME"
        fi
        exit
    fi
else
    echo "Неверный ввод." >&2
    exit 1
fi
`
const RX: FsSpec = {
  ...SANDBOX,
  '/home/learner/read-validate': { c: VALIDATE, x: true },
  '/home/learner/read-menu': { c: MENU, x: true },
  '/home/learner/data/cities.csv': { c: 'Ташкент,2900000\nСамарканд,550000\nБухара,280000\n' },
}

export const ch28: Chapter = {
  id: 28, book: 'shotts', title: 'Ввод с клавиатуры', ref: { url: BOOK },
  summary: 'Скрипт спрашивает пользователя: команда read и её ключи, разделитель IFS и here-строки, проверка ввода и меню.',
  polygon: { files: RX },
  topics: [
    {
      id: 'read-basics',
      title: 'Команда read',
      lead: 'До сих пор скрипты всё знали заранее. read позволяет спросить пользователя — имя, ответ «да/нет», пароль — и продолжить с его ответом.',
      model: [
        '`read имя` читает **одну строку** со стандартного ввода и кладёт её в переменную. Скрипт ждёт, пока пользователь нажмёт Enter.',
        'Несколько имён: `read a b c` — строка делится на слова; в a — первое, в b — второе, а **всё оставшееся** — в последнюю переменную. Если слов меньше — лишние переменные пусты.',
        'Без имени ответ попадает в переменную **REPLY**.',
        'Ключи: `-p "текст"` — подсказка; `-s` — не показывать ввод (пароли); `-n N` — прочитать ровно N символов, не дожидаясь Enter; `-t сек` — ждать не дольше, иначе код > 128; `-a массив` — слова в массив; `-r` — обратная косая черта как обычный символ.',
        'Без `-r` read «съедает» обратные косые черты: `C:\\new` превратится в `C:new`. Поэтому `read -r` — хорошая привычка.',
      ],
      syntax: { synopsis: 'read [-p подсказка] [-r] [-s] [-n N] [-t сек] [-a массив] [имя…]', options: [['read x', 'строка в x', 'один ответ'], ['read a b', 'по словам', 'остаток — в b'], ['-p "…"', 'подсказка', 'вопрос'], ['-s', 'скрытый ввод', 'пароли'], ['-n 1', 'один символ', 'y/n без Enter'], ['-t 10', 'тайм-аут', 'не ждать вечно'], ['-a arr', 'в массив', 'список слов'], ['-r', 'без обработки \\', 'пути, регулярки']] },
      examples: [
        { title: 'Вопрос', cmd: 'read -p "Как вас зовут? " name; echo "Привет, $name!"', out: 'Привет, ', note: 'Введите имя и нажмите Enter.' },
        { title: 'По словам', cmd: "read a b <<< 'один два три'; echo \"[$a] [$b]\"", out: '[один] [два три]', note: 'Остаток — в последнюю переменную.' },
      ],
      confuse: [
        { a: ['read -s', 'скрыть ввод'], b: ['read -n 1', 'один символ'], rule: 'Пароль — -s, «нажмите любую клавишу» — -n 1.' },
        { a: ['read', 'ответ в $REPLY'], b: ['read x', 'ответ в $x'], rule: 'Без имени — REPLY.' },
      ],
      errors: [{ msg: 'C:\\new → C:new', why: 'read без -r обработал обратную косую черту.' }],
      quiz: [{ q: 'read a b получила «раз два три». Что в b?', options: ['два', 'два три', 'три', 'Пусто'], answer: 1, why: 'Последняя переменная забирает остаток.' }],
      tasks: [
        term('s28-1-1', 'repeat', 'Спросите имя (read -p) и поприветствуйте: «Привет, <имя>!».', { files: RX, answers: ['Анна'], checks: [{ cmd: 'read\\s+-p' }, { last: '^Привет, .+!$' }], hints: ['read -p "Как вас зовут? " name', 'echo "Привет, $name!"'], solution: ['read -p "Как вас зовут? " name', 'echo "Привет, $name!"'] }),
        term('s28-1-2', 'do', 'Одним read спросите имя и возраст (через пробел) в переменные name и age и выведите «<имя> — <возраст> лет».', { files: RX, answers: ['Борис 30'], checks: [{ cmd: 'read\\s.*name\\s+age' }, { last: '^\\S+ — \\S+ лет$' }], hints: ['read -p "Имя и возраст: " name age', 'echo "$name — $age лет"'], solution: ['read -p "Имя и возраст: " name age', 'echo "$name — $age лет"'] }),
        pick('s28-1-3', 'predict', 'read a b c; пользователь ввёл «x y». Что в c?', ['y', 'x y', 'Пустая строка', 'Ошибка'], 2, 'Слов меньше, чем переменных — лишние пусты.'),
        term('s28-1-4', 'do', 'Спросите что-нибудь через read без имени переменной и выведите «Вы ввели: …» из REPLY.', { files: RX, answers: ['да'], checks: [{ cmd: '\\$REPLY' }, { last: '^Вы ввели: .+$' }], hints: ['read -p "Ответ: "', 'echo "Вы ввели: $REPLY"'], solution: ['read -p "Ответ: "', 'echo "Вы ввели: $REPLY"'] }),
        term('s28-1-5', 'do', 'Спросите пароль скрытым вводом в pw, затем выведите пустую строку и «Длина: N».', { files: RX, answers: ['secret'], checks: [{ cmd: 'read\\s+(-\\w*s|.*\\s-s)' }, { last: '^Длина: \\d+$' }], hints: ['read -s -p "Пароль: " pw', 'echo; echo "Длина: ${#pw}"'], solution: ['read -s -p "Пароль: " pw', 'echo; echo "Длина: ${#pw}"'] }),
        term('s28-1-6', 'do', 'Спросите «Продолжить (y/n)? », прочитав ровно один символ в ans, и выведите «Ответ: <символ>».', { files: RX, answers: ['y'], checks: [{ cmd: 'read\\s.*-n\\s*1' }, { last: '^Ответ: .$' }], hints: ['read -n 1 -p "Продолжить (y/n)? " ans', 'echo; echo "Ответ: $ans"'], solution: ['read -n 1 -p "Продолжить (y/n)? " ans', 'echo; echo "Ответ: $ans"'] }),
        term('s28-1-7', 'do', 'Прочитайте список любимых цветов в массив colors (-a) и выведите «Цветов: N».', { files: RX, answers: ['красный зелёный синий'], checks: [{ cmd: 'read\\s.*-a\\s+colors' }, { last: '^Цветов: \\d+$' }], hints: ['read -p "Цвета: " -a colors', 'echo "Цветов: ${#colors[@]}"'], solution: ['read -p "Цвета: " -a colors', 'echo "Цветов: ${#colors[@]}"'] }),
        term('s28-1-8', 'fix', 'Нужно сохранить путь C:\\new, но обратная косая черта пропадает. Исправьте read и введите C:\\new.', { files: RX, broken: 'read -p "Путь: " path; echo "$path"', answers: ['C:\\new'], checks: [{ cmd: 'read\\s+(-\\w*r|.*\\s-r)' }, { last: '^C:\\\\new$' }], hints: ['Ключ -r.', 'read -r -p "Путь: " path; echo "$path"'], solution: ['read -r -p "Путь: " path; echo "$path"'] }),
        term('s28-1-9', 'do', 'Спросите ответ с тайм-аутом 10 секунд; если время вышло — выведите «Время вышло», иначе — «Ответ: …».', { files: RX, answers: ['42'], checks: [{ cmd: 'read\\s.*-t\\s*10' }, { last: '^(Время вышло|Ответ: .*)$' }], hints: ['if read -t 10 -p "Ответ за 10 секунд: " a; then echo "Ответ: $a"; else echo "Время вышло"; fi'], solution: ['if read -t 10 -p "Ответ за 10 секунд: " a; then echo "Ответ: $a"; else echo "Время вышло"; fi'] }),
      ],
    },
    {
      id: 'ifs',
      title: 'IFS и here-строки',
      lead: 'Как read делит строку на слова? По символам из переменной IFS. Поменяйте её — и read разберёт строку /etc/passwd или CSV по двоеточиям или запятым.',
      model: [
        '**IFS** (Internal Field Separator) — символы-разделители полей. По умолчанию — пробел, табуляция и перевод строки.',
        '`IFS=: read a b c` — присваивание **перед командой** действует только на эту команду; глобальная IFS не меняется.',
        '**Here-строка** `команда <<< "текст"` подаёт одну строку на стандартный ввод. Удобно: `read a b <<< "$line"`.',
        '**read нельзя кормить через конвейер**: `echo "x" | read v` — read выполняется в отдельной **подоболочке**, переменная v исчезает вместе с ней. Используйте `<<<`, перенаправление `< файл` или подстановку процесса.',
        'read с перенаправлением из файла читает **первую строку**: `read first < файл`. Несколько строк подряд — `{ read a; read b; } < файл`.',
      ],
      syntax: { synopsis: 'IFS=разделители read a b c <<< "строка"   ·   read x < файл', options: [['IFS=:', 'делить по :', '/etc/passwd'], ['IFS=,', 'делить по запятой', 'CSV'], ['<<< "текст"', 'here-строка', 'одна строка на вход'], ['< файл', 'первая строка файла', 'конфиги'], ['{ read; read; } < f', 'несколько строк', 'по порядку']] },
      examples: [
        { title: 'Строка passwd', cmd: 'IFS=: read user pw uid rest <<< "$(grep ^alice /etc/passwd)"; echo "$user: $uid"', out: 'alice: 1001', note: 'Поля разделены двоеточием.' },
        { title: 'Конвейер не работает', cmd: 'echo "Анна" | read name; echo "[$name]"', out: '[]', note: 'read был в подоболочке.' },
      ],
      confuse: [
        { a: ['echo x | read v', 'v теряется (подоболочка)'], b: ['read v <<< x', 'v сохраняется'], rule: 'read — без конвейера.' },
        { a: ['IFS=: read …', 'только для этой команды'], b: ['IFS=:', 'для всего сеанса!'], rule: 'Меняйте IFS перед командой.' },
      ],
      errors: [{ msg: 'переменная пуста после … | read', why: 'read выполнился в подоболочке.' }],
      quiz: [{ q: 'IFS=: read a b <<< "x:y:z". Что в b?', options: ['y', 'y:z', 'z', 'x'], answer: 1, why: 'Остаток с разделителями — в последнюю переменную.' }],
      tasks: [
        term('s28-2-1', 'repeat', 'Разберите строку alice из /etc/passwd по двоеточиям и выведите «alice: 1001» (имя и UID).', { files: RX, checks: [{ cmd: 'IFS=:' }, { last: '^alice: 1001$' }], hints: ['IFS=: read user pw uid rest <<< "$(grep ^alice /etc/passwd)"', 'echo "$user: $uid"'], solution: ['IFS=: read user pw uid rest <<< "$(grep ^alice /etc/passwd)"', 'echo "$user: $uid"'] }),
        term('s28-2-2', 'do', 'Here-строкой подайте read строку «один два три» в переменные first и rest и выведите rest.', { files: RX, checks: [{ cmd: '<<<' }, { last: '^два три$' }], hints: ['read first rest <<< "один два три"', 'echo "$rest"'], solution: ['read first rest <<< "один два три"', 'echo "$rest"'] }),
        pick('s28-2-3', 'predict', 'echo "Анна" | read name; echo "[$name]" — что выведется?', ['[Анна]', '[]', 'Ошибка', '[name]'], 1, 'read работал в подоболочке конвейера.'),
        term('s28-2-4', 'fix', 'Переменная name оказывается пустой. Перепишите без конвейера, чтобы вывелось «Анна».', { files: RX, broken: 'echo "Анна 25" | read name age; echo "$name"', checks: [{ cmd: '<<<' }, { last: '^Анна$' }], hints: ['read name age <<< "Анна 25"; echo "$name"'], solution: ['read name age <<< "Анна 25"; echo "$name"'] }),
        term('s28-2-5', 'do', 'Разберите CSV-строку «Ташкент,2900000» (IFS=,) на city и pop и выведите «Ташкент: 2900000».', { files: RX, checks: [{ cmd: 'IFS=,' }, { last: '^Ташкент: 2900000$' }], hints: ['IFS=, read city pop <<< "Ташкент,2900000"', 'echo "$city: $pop"'], solution: ['IFS=, read city pop <<< "Ташкент,2900000"', 'echo "$city: $pop"'] }),
        term('s28-2-6', 'do', 'Прочитайте первую строку data/cities.csv перенаправлением, разделите по запятой и выведите только город.', { files: RX, checks: [{ cmd: '<\\s*data/cities\\.csv' }, { last: '^Ташкент$' }], hints: ['IFS=, read city pop < data/cities.csv', 'echo "$city"'], solution: ['IFS=, read city pop < data/cities.csv', 'echo "$city"'] }),
        term('s28-2-7', 'do', 'Прочитайте две первые строки data/names.txt в l1 и l2 одной группой команд { } и выведите l2.', { files: RX, checks: [{ cmd: '\\{\\s*read.*;\\s*read.*\\}\\s*<' }, { last: '^Анна$' }], hints: ['{ read l1; read l2; } < data/names.txt', 'echo "$l2"'], solution: ['{ read l1; read l2; } < data/names.txt', 'echo "$l2"'] }),
        pick('s28-2-8', 'choose', 'Нужно разделить строку только для одной команды read. Как?', ['IFS=: ; read a b', 'IFS=: read a b', 'export IFS=:', 'read -IFS : a b'], 1, 'Присваивание перед командой — только для неё.'),
        term('s28-2-9', 'do', 'Проверьте, что IFS=: перед read не изменило глобальную IFS: выполните IFS=: read a b <<< "x:y", а затем выведите длину IFS (${#IFS}).', { files: RX, checks: [{ cmd: 'IFS=:\\s+read' }, { last: '^3$' }], hints: ['IFS=: read a b <<< "x:y"', 'echo ${#IFS}'], solution: ['IFS=: read a b <<< "x:y"', 'echo ${#IFS}'] }),
      ],
    },
    {
      id: 'validate-menu',
      title: 'Проверка ввода и меню',
      lead: 'Пользователь может ввести что угодно — пусто, буквы вместо числа, лишние слова. Хороший скрипт проверяет ввод, а для выбора действий предлагает меню.',
      model: [
        'Главное правило: **не доверяйте вводу**. Проверьте, что он не пуст (`[[ -z $REPLY ]]`), имеет нужный формат (`[[ $REPLY =~ ^[0-9]+$ ]]`), файл существует (`[[ -e $f ]]`)… и только потом используйте.',
        'При ошибке — сообщение в **stderr** (`>&2`) и ненулевой код: `exit 1`. Удобно вынести это в функцию `invalid_input`.',
        'Сначала проверьте формат, потом сравнивайте как числа: `(( REPLY > 5 ))` с текстом «abc» даст ошибку или неожиданный результат.',
        '**Меню**: вывести пронумерованный список, `read -p "Введите выбор [0-3] > "`, проверить, что ответ в диапазоне, и выполнить нужную ветку. Пункт 0 — выход.',
      ],
      syntax: { synopsis: '[[ -z $REPLY ]] && invalid_input   ·   [[ $REPLY =~ ^[0-3]$ ]]', options: [['[[ -z $x ]]', 'пустой ввод', 'обязательное поле'], ['=~ ^-?[0-9]+$', 'целое число', 'возраст, номер'], ['[[ -e $f ]]', 'файл существует', 'путь от пользователя'], ['echo … >&2', 'сообщение об ошибке', 'в stderr'], ['exit 1', 'код ошибки', 'для вызвавшего']] },
      examples: [
        { title: 'Проверка числа', cmd: 'x=abc; [[ $x =~ ^[0-9]+$ ]] && echo Число || echo "Не число"', out: 'Не число', note: 'Регулярка: только цифры от начала до конца.' },
        { title: 'Меню', cmd: './read-menu', out: 'Выберите:', note: 'Введите цифру 0–3.' },
      ],
      confuse: [{ a: ['echo "ошибка"', 'в stdout'], b: ['echo "ошибка" >&2', 'в stderr'], rule: 'Ошибки — в stderr, чтобы не попасть в данные.' }],
      errors: [{ msg: 'bash: ((: abc: …', why: 'Арифметика с непроверенным текстом.' }],
      quiz: [{ q: 'Зачем проверять [[ $REPLY =~ ^[0-3]$ ]] до сравнения с числами?', options: ['Так быстрее', 'Чтобы текст или пустой ввод не сломали арифметику и не прошли мимо всех веток', 'Требование read', 'Незачем'], answer: 1, why: 'Сначала формат, потом смысл.' }],
      tasks: [
        term('s28-3-1', 'repeat', 'Запустите read-validate и введите 42.', { files: RX, answers: ['42'], checks: [{ cmd: 'read-validate' }, { last: "^'.*' — (не )?целое число\\.$" }], hints: ['./read-validate'], solution: ['./read-validate'] }),
        term('s28-3-2', 'do', 'Запустите read-validate с пустым вводом (просто Enter) и выведите код завершения.', { files: RX, answers: [''], checks: [{ out: "Неверный ввод: ''" }, { last: '^1$' }], hints: ['./read-validate; echo $?', 'На запрос просто нажмите Enter.'], solution: ['./read-validate; echo $?'] }),
        pick('s28-3-3', 'predict', 'В read-validate ввели «1 2». Что произойдёт?', ["'1 2' — целое число.", "Неверный ввод: '1 2' и код 1", "'1 2' — не целое число.", 'Ошибка bash'], 1, 'Проверка на пробел вызывает invalid_input.'),
        term('s28-3-4', 'do', 'Спросите возраст в age и выведите «Принято», если это целое число, иначе «Нужно число».', { files: RX, answers: ['abc'], checks: [{ cmd: '=~' }, { last: '^(Принято|Нужно число)$' }], hints: ['read -p "Возраст: " age', '[[ $age =~ ^[0-9]+$ ]] && echo "Принято" || echo "Нужно число"'], solution: ['read -p "Возраст: " age', '[[ $age =~ ^[0-9]+$ ]] && echo "Принято" || echo "Нужно число"'] }),
        term('s28-3-5', 'do', 'Запустите read-menu и выберите пункт 1 — сведения о системе.', { files: RX, answers: ['1'], checks: [{ cmd: 'read-menu' }, { out: '^Имя хоста: linux$' }], hints: ['./read-menu, затем 1'], solution: ['./read-menu'] }),
        term('s28-3-6', 'do', 'Запустите read-menu, введите неверный выбор (например, 7) и выведите код завершения.', { files: RX, answers: ['7'], checks: [{ out: '^Неверный ввод\\.$' }, { last: '^1$' }], hints: ['./read-menu; echo $?'], solution: ['./read-menu; echo $?'] }),
        term('s28-3-7', 'fix', 'В read-menu пункт 3 считается неверным вводом: проверка диапазона написана как ^[0-2]$. Исправьте её на ^[0-3]$ и выберите 3.', { files: { ...RX, '/home/learner/read-menu': { c: MENU.replace('^[0-3]$', '^[0-2]$'), x: true } }, broken: './read-menu', answers: ['3'], checks: [{ file: '/home/learner/read-menu', has: '=~ ^[0-3]$' }, { out: '^Место в домашнем каталоге \\(learner\\)$' }], hints: ["sed -i 's/\\^\\[0-2\\]/^[0-3]/' read-menu", './read-menu'], solution: ["sed -i 's/\\^\\[0-2\\]/^[0-3]/' read-menu", './read-menu'] }),
        term('s28-3-8', 'do', 'Спросите имя файла в f и выведите «Найден» или «Нет такого файла».', { files: RX, answers: ['data/names.txt'], checks: [{ cmd: '-e\\s+"?\\$f' }, { last: '^(Найден|Нет такого файла)$' }], hints: ['read -p "Файл: " f', '[[ -e $f ]] && echo "Найден" || echo "Нет такого файла"'], solution: ['read -p "Файл: " f', '[[ -e $f ]] && echo "Найден" || echo "Нет такого файла"'] }),
        pick('s28-3-9', 'choose', 'Куда выводить сообщение «Неверный ввод»?', ['В stdout', 'В stderr: echo … >&2', 'В файл ошибок', 'Никуда, достаточно exit 1'], 1, 'Ошибки — в stderr, плюс ненулевой код.'),
      ],
    },
  ],
  scenario: {
    title: 'Анкета сотрудника',
    intro: 'Отдел кадров просит скрипт, который спрашивает данные нового сотрудника, проверяет их и дописывает строку в таблицу.',
    files: SANDBOX,
    steps: [
      { goal: 'Создайте ~/bin/hire: read -p имя (пустое — «Имя обязательно» в stderr и exit 1), возраст (не число — «Возраст — число» в stderr и exit 1) и отдел; затем допишите строку «имя,возраст,отдел» в ~/staff.csv и выведите «Записано: имя».', checks: [{ file: '/home/learner/bin/hire', has: 'read -p' }, { file: '/home/learner/bin/hire', has: '>> ~/staff.csv' }], hint: "cat > ~/bin/hire <<'EOF' … EOF", solution: ['mkdir -p ~/bin', "cat > ~/bin/hire <<'EOF'\n#!/bin/bash\n# hire — анкета нового сотрудника\nread -p \"Имя: \" name\nif [[ -z $name ]]; then\n    echo \"Имя обязательно\" >&2\n    exit 1\nfi\nread -p \"Возраст: \" age\nif [[ ! $age =~ ^[0-9]+$ ]]; then\n    echo \"Возраст — число\" >&2\n    exit 1\nfi\nread -p \"Отдел: \" dept\necho \"$name,$age,$dept\" >> ~/staff.csv\necho \"Записано: $name\"\nEOF", 'chmod +x ~/bin/hire'] },
      { goal: 'Запустите hire и введите: Дилноза, 27, бухгалтерия.', answers: ['Дилноза', '27', 'бухгалтерия'], checks: [{ last: '^Записано: Дилноза$' }, { file: '/home/learner/staff.csv', eq: 'Дилноза,27,бухгалтерия\n' }], hint: 'hire', solution: ['hire'] },
      { goal: 'Проверьте защиту: запустите hire, введите имя Тимур и возраст «тридцать», затем выведите код завершения.', answers: ['Тимур', 'тридцать'], checks: [{ out: '^Возраст — число$' }, { last: '^1$' }], hint: 'hire; echo $?', solution: ['hire; echo $?'] },
    ],
  },
}
