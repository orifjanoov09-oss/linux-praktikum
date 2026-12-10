import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HOURS = `#!/bin/bash
# hours: подсчёт файлов по часу изменения
usage () {
    echo "использование: \${0##*/} каталог" >&2
}

if [[ ! -d "$1" ]]; then
    usage
    exit 1
fi

# обнулить счётчики для каждого часа
for i in {0..23}; do hours[i]=0; done

# собрать данные: час изменения каждого файла
for i in $(stat -c %y "$1"/* | cut -c 12-13); do
    j="\${i#0}"
    (( ++hours[j] ))
    (( ++count ))
done

# вывести таблицу
echo -e "Час\\tФайлы\\tЧас\\tФайлы"
echo -e "----\\t-----\\t----\\t-----"
for i in {0..11}; do
    j=$(( i + 12 ))
    printf "%02d\\t%d\\t%02d\\t%d\\n" "$i" "\${hours[i]}" "$j" "\${hours[j]}"
done
printf "\\nВсего файлов = %d\\n" $count
`
const at = (h: number, m: number) => Date.UTC(2026, 10, 20, h, m) / 1000
const AX: FsSpec = {
  ...SANDBOX,
  '/home/learner/bin/hours': { c: HOURS, x: true },
  '/home/learner/camera/DSC_01.jpg': { c: '1\n', mt: at(8, 5) },
  '/home/learner/camera/DSC_02.jpg': { c: '2\n', mt: at(8, 40) },
  '/home/learner/camera/DSC_03.jpg': { c: '3\n', mt: at(9, 12) },
  '/home/learner/camera/DSC_04.jpg': { c: '4\n', mt: at(13, 1) },
  '/home/learner/camera/DSC_05.jpg': { c: '5\n', mt: at(13, 30) },
  '/home/learner/camera/DSC_06.jpg': { c: '6\n', mt: at(13, 55) },
  '/home/learner/camera/DSC_07.jpg': { c: '7\n', mt: at(22, 10) },
  '/home/learner/data/words.txt': { c: 'кот пёс кот рыба пёс кот\n' },
}

export const ch35: Chapter = {
  id: 35, book: 'shotts', title: 'Массивы', ref: { url: BOOK },
  summary: 'Переменная, хранящая много значений: индексные массивы, их перебор и сортировка, mapfile, ассоциативные массивы со строковыми ключами и подсчёт частот.',
  polygon: { files: AX },
  topics: [
    {
      id: 'arrays-basics',
      title: 'Создание и доступ',
      lead: 'Дни недели, список серверов, счётчики по часам — хранить такие данные в отдельных переменных day1, day2… неудобно. Массив держит их под одним именем.',
      model: [
        'Массив создаётся присваиванием элемента `a[1]=foo` или списком `days=(Пн Вт Ср Чт Пт)`. Индексы начинаются с **0**. Можно задать явно: `a=([0]=x [5]=y)` — пропуски допустимы.',
        'Элемент — **только в фигурных скобках**: `${days[2]}`. Без скобок `$days[2]` даст первый элемент и текст «[2]». `$days` — то же, что `${days[0]}`.',
        '`${a[@]}` — все элементы, `${#a[@]}` — их количество, `${!a[@]}` — список индексов, `${a[-1]}` — последний, `${a[@]:1:2}` — срез.',
        'Добавить в конец: `a+=(Сб Вс)`. Удалить элемент: `unset "a[1]"` (индексы остальных не сдвигаются!), весь массив — `unset a`.',
        '`declare -a a` явно объявляет массив; `declare -p a` показывает его содержимое.',
      ],
      syntax: { synopsis: 'a=(x y z)   ${a[i]}   ${a[@]}   ${#a[@]}   ${!a[@]}   a+=(…)   unset "a[i]"', options: [['a=(x y z)', 'создать', 'список'], ['${a[1]}', 'элемент', 'с нуля'], ['${a[@]}', 'все элементы', 'перебор'], ['${#a[@]}', 'количество', 'размер'], ['${!a[@]}', 'индексы', 'с пропусками'], ['a+=(…)', 'добавить', 'в конец'], ['unset "a[i]"', 'удалить', 'элемент']] },
      examples: [
        { title: 'Дни недели', cmd: 'days=(Пн Вт Ср Чт Пт); echo ${days[2]} ${#days[@]}', out: 'Ср 5', note: 'Индекс 2 — третий элемент.' },
        { title: 'Добавить', cmd: 'days=(Пн Вт Ср Чт Пт); days+=(Сб Вс); echo ${days[-1]} ${#days[@]}', out: 'Вс 7', note: '-1 — последний.' },
      ],
      confuse: [
        { a: ['${a[2]}', 'третий элемент'], b: ['$a[2]', 'первый элемент + «[2]»'], rule: 'Элементы — только в ${}.' },
        { a: ['${#a[@]}', 'число элементов'], b: ['${#a}', 'длина первого элемента'], rule: '@ — значит «весь массив».' },
      ],
      errors: [{ msg: 'индексы после unset: 0 2', why: 'unset не сдвигает элементы — смотрите ${!a[@]}.' }],
      quiz: [{ q: 'a=(x y z); unset "a[1]"; echo ${#a[@]} ${!a[@]}', options: ['3 0 1 2', '2 0 2', '2 0 1', '3 0 2'], answer: 1, why: 'Два элемента, индексы 0 и 2.' }],
      tasks: [
        term('s35-1-1', 'repeat', 'Создайте массив days из Пн Вт Ср Чт Пт и выведите третий день.', { files: AX, checks: [{ cmd: 'days=\\(' }, { last: '^Ср$' }], hints: ['days=(Пн Вт Ср Чт Пт); echo ${days[2]}'], solution: ['days=(Пн Вт Ср Чт Пт); echo ${days[2]}'] }),
        term('s35-1-2', 'do', 'Выведите количество элементов days и список их индексов.', { files: AX, checks: [{ cmd: '\\$\\{#days\\[@\\]\\}' }, { cmd: '\\$\\{!days\\[@\\]\\}' }, { last: '^5 0 1 2 3 4$' }], hints: ['echo ${#days[@]} ${!days[@]}'], solution: ['days=(Пн Вт Ср Чт Пт)', 'echo ${#days[@]} ${!days[@]}'] }),
        term('s35-1-3', 'do', 'Добавьте в days выходные Сб и Вс и выведите последний элемент и размер.', { files: AX, checks: [{ cmd: 'days\\+=\\(' }, { last: '^Вс 7$' }], hints: ['days+=(Сб Вс); echo ${days[-1]} ${#days[@]}'], solution: ['days=(Пн Вт Ср Чт Пт)', 'days+=(Сб Вс); echo ${days[-1]} ${#days[@]}'] }),
        pick('s35-1-4', 'predict', 'days=(Пн Вт Ср); echo $days[1] — что выведется?', ['Вт', 'Пн[1]', 'Пн', 'Ошибка'], 1, '$days — первый элемент, дальше просто текст.'),
        term('s35-1-5', 'fix', 'Нужно вывести второй цвет (green), а выводится «red[1]». Исправьте.', { files: AX, broken: 'colors=(red green blue); echo $colors[1]', checks: [{ cmd: '\\$\\{colors\\[1\\]\\}' }, { last: '^green$' }], hints: ['echo ${colors[1]}'], solution: ['colors=(red green blue); echo ${colors[1]}'] }),
        term('s35-1-6', 'do', 'Создайте n=(10 20 30 40), удалите элемент с индексом 1 и выведите оставшиеся значения, затем индексы.', { files: AX, checks: [{ cmd: 'unset\\s+"?n\\[1\\]' }, { out: '^10 30 40$' }, { last: '^0 2 3$' }], hints: ['n=(10 20 30 40); unset "n[1]"', 'echo ${n[@]}', 'echo ${!n[@]}'], solution: ['n=(10 20 30 40); unset "n[1]"', 'echo ${n[@]}', 'echo ${!n[@]}'] }),
        term('s35-1-7', 'do', 'Из days=(Пн Вт Ср Чт Пт) выведите срез из двух элементов, начиная с индекса 1.', { files: AX, checks: [{ cmd: '\\$\\{days\\[@\\]:1:2\\}' }, { last: '^Вт Ср$' }], hints: ['echo ${days[@]:1:2}'], solution: ['days=(Пн Вт Ср Чт Пт)', 'echo ${days[@]:1:2}'] }),
        term('s35-1-8', 'do', 'Создайте массив с пропуском: a[0]=x и a[5]=y. Покажите его содержимое через declare -p.', { files: AX, checks: [{ cmd: 'declare\\s+-p\\s+a' }, { last: '^declare -a a=\\(\\[0\\]="x" \\[5\\]="y"\\)$' }], hints: ['a[0]=x; a[5]=y; declare -p a'], solution: ['a[0]=x; a[5]=y; declare -p a'] }),
        pick('s35-1-9', 'choose', 'Как узнать число элементов массива files?', ['${#files}', '${#files[@]}', '$#files', '${files[#]}'], 1, '${#a[@]}.'),
      ],
    },
    {
      id: 'arrays-ops',
      title: 'Перебор, сортировка, mapfile',
      lead: 'Массив полезен тем, что его можно обойти циклом, отсортировать, заполнить из файла или вывода команды и передать дальше без потерь.',
      model: [
        'Перебор — `for x in "${a[@]}"`: в кавычках каждый элемент остаётся целым, даже с пробелами. `"${a[*]}"` склеивает всё в **одну** строку, а без кавычек элементы делятся на слова.',
        'Перебор по индексам: `for i in "${!a[@]}"; do echo "$i: ${a[i]}"; done`.',
        'bash не умеет сортировать массивы сам. Приём: вывести элементы по строке, отсортировать sort и собрать новый массив — `sorted=($(printf "%s\\n" "${a[@]}" | sort))`.',
        '`mapfile -t arr < файл` (синоним `readarray`) читает **строки** файла в массив; `-t` убирает переводы строк. `read -a arr` читает **слова** одной строки.',
        'Арифметика с элементами: `(( a[i]++ ))`, `(( total += a[i] ))` — индекс внутри (( )) считается как выражение.',
      ],
      syntax: { synopsis: 'for x in "${a[@]}"   ·   mapfile -t a < файл   ·   s=($(printf "%s\\n" "${a[@]}" | sort))', options: [['"${a[@]}"', 'каждый элемент отдельно', 'перебор'], ['"${a[*]}"', 'одной строкой', 'вывод'], ['"${!a[@]}"', 'по индексам', 'номер и значение'], ['mapfile -t a < f', 'строки файла', 'списки'], ['read -a a', 'слова строки', 'ввод'], ['| sort', 'сортировка', 'через конвейер']] },
      examples: [
        { title: 'Целые элементы', cmd: 'a=("a b" c); for x in "${a[@]}"; do echo "[$x]"; done', out: '[a b]', note: 'Элемент с пробелом не разбился.' },
        { title: 'mapfile', cmd: 'mapfile -t L < data/names.txt; echo ${#L[@]} ${L[1]}', out: '6 Анна', note: 'По элементу на строку.' },
      ],
      confuse: [{ a: ['"${a[@]}"', 'N слов'], b: ['"${a[*]}"', '1 слово'], rule: 'Как "$@" и "$*".' }],
      errors: [{ msg: 'элемент «a b» разбит на два', why: 'Перебор ${a[@]} без кавычек.' }],
      quiz: [{ q: 'a=("a b" c). Сколько раз выполнится тело for x in ${a[@]}?', options: ['2', '3', '1', '0'], answer: 1, why: 'Без кавычек — разбиение на слова: a, b, c.' }],
      tasks: [
        term('s35-2-1', 'repeat', 'a=("a b" c). Переберите элементы так, чтобы «a b» осталось целым, печатая каждый в [скобках].', { files: AX, checks: [{ cmd: 'in\\s+"\\$\\{a\\[@\\]\\}"' }, { last: '^\\[a b\\]\\n\\[c\\]$' }], hints: ['a=("a b" c); for x in "${a[@]}"; do echo "[$x]"; done'], solution: ['a=("a b" c); for x in "${a[@]}"; do echo "[$x]"; done'] }),
        term('s35-2-2', 'do', 'Для days=(Пн Вт Ср) выведите строки «0: Пн», «1: Вт», «2: Ср», перебирая индексы.', { files: AX, checks: [{ cmd: '\\$\\{!days\\[@\\]\\}' }, { last: '^0: Пн\\n1: Вт\\n2: Ср$' }], hints: ['for i in "${!days[@]}"; do echo "$i: ${days[i]}"; done'], solution: ['days=(Пн Вт Ср)', 'for i in "${!days[@]}"; do echo "$i: ${days[i]}"; done'] }),
        term('s35-2-3', 'do', 'a=(груша яблоко айва). Соберите отсортированный массив s и выведите его.', { files: AX, checks: [{ cmd: '\\|\\s*sort' }, { last: '^айва груша яблоко$' }], hints: ['s=($(printf "%s\\n" "${a[@]}" | sort)); echo ${s[@]}'], solution: ['a=(груша яблоко айва)', 's=($(printf "%s\\n" "${a[@]}" | sort)); echo ${s[@]}'] }),
        term('s35-2-4', 'do', 'Прочитайте строки data/names.txt в массив L через mapfile и выведите количество и второй элемент.', { files: AX, checks: [{ cmd: '(mapfile|readarray)\\s+-t' }, { last: '^6 Анна$' }], hints: ['mapfile -t L < data/names.txt; echo ${#L[@]} ${L[1]}'], solution: ['mapfile -t L < data/names.txt; echo ${#L[@]} ${L[1]}'] }),
        term('s35-2-5', 'do', 'Прочитайте числа из data/numbers.txt в массив и сложите их в цикле в total (через (( total += … ))).', { files: AX, checks: [{ cmd: '\\+=' }, { var: 'total', eq: '49' }, { last: '^49$' }], hints: ['mapfile -t nums < data/numbers.txt', 'total=0; for n in "${nums[@]}"; do (( total += n )); done; echo $total'], solution: ['mapfile -t nums < data/numbers.txt', 'total=0; for n in "${nums[@]}"; do (( total += n )); done; echo $total'] }),
        pick('s35-2-6', 'predict', 'a=("a b" c); for x in "${a[*]}"; do echo "<$x>"; done — сколько строк?', ['1', '2', '3', '0'], 0, '"${a[*]}" — одна строка.'),
        term('s35-2-7', 'fix', 'Цикл должен вывести два элемента, а выводит три строки. Исправьте перебор.', { files: AX, broken: 'files=("my notes.txt" plan.txt); for f in ${files[@]}; do echo "$f"; done', checks: [{ cmd: 'in\\s+"\\$\\{files\\[@\\]\\}"' }, { last: '^my notes\\.txt\\nplan\\.txt$' }], hints: ['Кавычки вокруг ${files[@]}.'], solution: ['files=("my notes.txt" plan.txt); for f in "${files[@]}"; do echo "$f"; done'] }),
        term('s35-2-8', 'do', 'Сохраните список .txt-файлов из data в массив txt (шаблоном) и выведите их количество.', { files: AX, checks: [{ cmd: 'txt=\\(data/\\*\\.txt\\)' }, { last: '^3$' }], hints: ['txt=(data/*.txt); echo ${#txt[@]}'], solution: ['txt=(data/*.txt); echo ${#txt[@]}'] }),
        pick('s35-2-9', 'choose', 'Чем mapfile отличается от read -a?', ['Ничем', 'mapfile — строки файла в элементы, read -a — слова одной строки', 'read -a быстрее', 'mapfile работает только с числами'], 1, 'Строки против слов.'),
      ],
    },
    {
      id: 'assoc-arrays',
      title: 'Ассоциативные массивы',
      lead: 'Иногда индекс удобнее назвать словом: цвет → код, пользователь → оболочка, слово → сколько раз встретилось. Для этого есть ассоциативные массивы.',
      model: [
        'Объявляются **обязательно**: `declare -A colors`. Затем `colors[red]="#f00"`; ключ — любая строка, в т. ч. с пробелами (тогда в кавычках: `colors["dark blue"]`).',
        'Доступ как обычно: `${colors[red]}`; ключи — `${!colors[@]}`, значения — `${colors[@]}`, количество — `${#colors[@]}`. Порядок ключей не гарантирован — сортируйте вывод.',
        'Классическая задача — **подсчёт частот**: `(( count[$w]++ ))` для каждого слова. Без `declare -A` bash примет слово за число 0, и всё сложится в один элемент.',
        'Индексный массив тоже бывает «счётчиком»: в скрипте **hours** `hours[час]` хранит число файлов, изменённых в этот час.',
      ],
      syntax: { synopsis: 'declare -A m; m[ключ]=значение; ${m[ключ]}; ${!m[@]}', options: [['declare -A m', 'объявить', 'обязательно'], ['m[key]=v', 'присвоить', 'по строке'], ['${m[key]}', 'прочитать', 'поиск'], ['${!m[@]}', 'все ключи', 'перебор'], ['(( m[$w]++ ))', 'счётчик', 'частоты']] },
      examples: [
        { title: 'Цвета', cmd: 'declare -A c; c[red]="#f00"; c[green]="#0f0"; echo ${c[green]} ${#c[@]}', out: '#0f0 2', note: 'Ключ — слово.' },
        { title: 'Часы', cmd: 'hours camera | tail -3', out: 'Всего файлов = 7', note: 'Скрипт из книги.' },
      ],
      confuse: [{ a: ['declare -A m', 'строковые ключи'], b: ['без declare -A', 'ключи считаются числами → 0'], rule: 'Ассоциативный — только с declare -A.' }],
      errors: [{ msg: 'все слова посчитались в одном элементе', why: 'Забыли declare -A.' }],
      quiz: [{ q: 'Что вернёт ${!m[@]} для ассоциативного массива?', options: ['Значения', 'Ключи', 'Количество', 'Последний элемент'], answer: 1, why: '! — ключи (индексы).' }],
      tasks: [
        term('s35-3-1', 'repeat', 'Создайте ассоциативный массив c с ключами red и green (#f00, #0f0) и выведите значение green.', { files: AX, checks: [{ cmd: 'declare\\s+-A\\s+c' }, { last: '^#0f0$' }], hints: ['declare -A c; c[red]="#f00"; c[green]="#0f0"; echo ${c[green]}'], solution: ['declare -A c; c[red]="#f00"; c[green]="#0f0"; echo ${c[green]}'] }),
        term('s35-3-2', 'do', 'Постройте массив sh_of «пользователь → оболочка» из /etc/passwd (IFS=: read) и выведите оболочку alice.', { files: AX, checks: [{ cmd: 'declare\\s+-A' }, { last: '^/bin/bash$' }], hints: ['declare -A sh_of', 'while IFS=: read u x uid gid g home shell; do sh_of[$u]=$shell; done < /etc/passwd', 'echo ${sh_of[alice]}'], solution: ['declare -A sh_of', 'while IFS=: read u x uid gid g home shell; do sh_of[$u]=$shell; done < /etc/passwd', 'echo ${sh_of[alice]}'] }),
        term('s35-3-3', 'do', 'Посчитайте, сколько раз встречается каждое имя в data/names.txt, и выведите «имя число», отсортировав.', { files: AX, checks: [{ cmd: '\\+\\+' }, { last: '^Анна 3\\nБорис 2\\nВера 1$' }], hints: ['declare -A cnt', 'while read -r n; do (( cnt[$n]++ )); done < data/names.txt', 'for k in "${!cnt[@]}"; do echo "$k ${cnt[$k]}"; done | sort'], solution: ['declare -A cnt', 'while read -r n; do (( cnt[$n]++ )); done < data/names.txt', 'for k in "${!cnt[@]}"; do echo "$k ${cnt[$k]}"; done | sort'] }),
        term('s35-3-4', 'do', 'Частоты слов в data/words.txt: выведите слово, встречающееся чаще всего, и число («кот 3»).', { files: AX, checks: [{ cmd: 'declare\\s+-A' }, { last: '^кот 3$' }], hints: ['declare -A f; for w in $(cat data/words.txt); do (( f[$w]++ )); done', 'for k in "${!f[@]}"; do echo "$k ${f[$k]}"; done | sort -k2nr | head -1'], solution: ['declare -A f; for w in $(cat data/words.txt); do (( f[$w]++ )); done', 'for k in "${!f[@]}"; do echo "$k ${f[$k]}"; done | sort -k2nr | head -1'] }),
        term('s35-3-5', 'fix', 'Подсчёт выдаёт ерунду: без объявления ключи-слова превращаются в 0. Исправьте, чтобы для кот вывелось 3.', { files: AX, broken: 'for w in $(cat data/words.txt); do (( g[$w]++ )); done; echo ${g[кот]}', checks: [{ cmd: 'declare\\s+-A\\s+g' }, { last: '^3$' }], hints: ['declare -A g перед циклом'], solution: ['declare -A g; for w in $(cat data/words.txt); do (( g[$w]++ )); done; echo ${g[кот]}'] }),
        term('s35-3-6', 'do', 'Запустите hours для каталога camera и посмотрите распределение снимков по часам.', { files: AX, checks: [{ cmd: '^hours\\s+camera' }, { out: '^01\\t0\\t13\\t3$' }, { last: 'Всего файлов = 7' }], hints: ['hours camera'], solution: ['hours camera'] }),
        term('s35-3-7', 'do', 'Запустите hours без аргумента и выведите код завершения.', { files: AX, checks: [{ out: '^использование: hours каталог$' }, { last: '^1$' }], hints: ['hours; echo $?'], solution: ['hours; echo $?'] }),
        pick('s35-3-8', 'predict', 'В hours для файла, изменённого в 08:40, cut даёт «08». Зачем j="${i#0}"?', ['Убрать пробел', 'Убрать ведущий ноль, иначе 08 — ошибочное восьмеричное число', 'Перевести в часы', 'Незачем'], 1, '08 и 09 — недопустимые восьмеричные числа.'),
        pick('s35-3-9', 'choose', 'Как вывести все ключи ассоциативного массива users?', ['${users[@]}', '${!users[@]}', '${#users[@]}', '${users[*]}'], 1, '! — ключи.'),
      ],
    },
  ],
  scenario: {
    title: 'Журнал посещений',
    intro: 'В ~/access.log — строки «IP страница». Посчитайте посещения по IP ассоциативным массивом и сохраните отчёт, отсортированный по убыванию.',
    files: { ...SANDBOX, '/home/learner/access.log': { c: '10.0.0.5 /\n10.0.0.7 /about\n10.0.0.5 /news\n10.0.0.9 /\n10.0.0.5 /about\n10.0.0.7 /\n' } },
    steps: [
      { goal: 'Создайте ~/bin/visits: declare -A hits; while read -r ip page — (( hits[$ip]++ )); затем для каждого ключа печать «ip число», отсортированная по числу по убыванию.', checks: [{ file: '/home/learner/bin/visits', has: 'declare -A' }, { file: '/home/learner/bin/visits', has: '${!hits[@]}' }], hint: "cat > ~/bin/visits <<'EOF' … EOF; chmod +x ~/bin/visits", solution: ['mkdir -p ~/bin', "cat > ~/bin/visits <<'EOF'\n#!/bin/bash\n# visits — посещения по IP\ndeclare -A hits\nwhile read -r ip page; do\n    (( hits[$ip]++ ))\ndone < \"${1:-$HOME/access.log}\"\nfor ip in \"${!hits[@]}\"; do\n    echo \"$ip ${hits[$ip]}\"\ndone | sort -k2nr\nEOF", 'chmod +x ~/bin/visits'] },
      { goal: 'Запустите visits.', checks: [{ last: '^10\\.0\\.0\\.5 3\\n10\\.0\\.0\\.7 2\\n10\\.0\\.0\\.9 1$' }], hint: 'visits', solution: ['visits'] },
      { goal: 'Сохраните отчёт в ~/visits.txt и выведите самый активный IP (первую строку, только адрес).', checks: [{ file: '/home/learner/visits.txt', has: '10.0.0.5 3' }, { last: '^10\\.0\\.0\\.5$' }], hint: 'visits > ~/visits.txt; head -1 ~/visits.txt | cut -d" " -f1', solution: ['visits > ~/visits.txt', 'head -1 ~/visits.txt | cut -d" " -f1'] },
    ],
  },
}
