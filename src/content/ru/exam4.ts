import type { Exam } from '../types'
import { SANDBOX } from './sandbox'

const REPORT = `#!/bin/bash
# report: сумма и среднее чисел из файла
file=$1
if [[ -z "$file" ]]; then
    echo "использование: \${0##*/} файл" >&2
    exit 1
fi
sum=0
n=0
while read -r x; do
    (( sum += x ))
    (( n++ ))
done < $file
echo "Сумма: $sum"
echo "Среднее: $(( sum / n ))"
`
const BACKUP = `#!/bin/bash
# backup — архив каталога в каталог назначения
if (( $# < 1 )); then
    echo "Использование: \${0##*/} КАТАЛОГ [КУДА]" >&2
    exit 1
fi
src=\${1%/}
dest=\${2:-$HOME/backup}
if [[ ! -d "$src" ]]; then
    echo "\${0##*/}: нет каталога $src" >&2
    exit 2
fi
mkdir -p "$dest"
tar czf "$dest/\${src##*/}.tar.gz" -C "\${src%/*}" "\${src##*/}"
echo "Готово: $dest/\${src##*/}.tar.gz"
`
const MENU = `#!/bin/bash
# menu — простое меню в цикле
while true; do
    echo "1) Файлов в data"
    echo "2) Имена без повторов"
    echo "q) Выход"
    read -p "Выбор > " ch
    case "$ch" in
        1) ls ~/data | wc -l ;;
        2) sort -u ~/data/names.txt | tr '\\n' ' '; echo ;;
        q|Q) echo "Пока"; break ;;
        *) echo "Неверный выбор: $ch" >&2 ;;
    esac
done
`
const BYDAY = `#!/bin/bash
# byday — сумма продаж по дням недели
declare -A total
while IFS=, read -r day sum; do
    (( total[$day] += sum ))
done < "\${1:-$HOME/sales.csv}"
for d in "\${!total[@]}"; do
    echo "$d \${total[$d]}"
done | sort -k2nr
`

/** Зачёт четвёртой части (главы 24–36): скрипты. */
export const exam4: Exam = {
  id: 'shotts-exam-4',
  title: 'Зачёт: скрипты (главы 24–36)',
  scenes: [
    {
      title: 'Скрипт резервного копирования',
      intro: 'Нужен скрипт backup: архивирует каталог в ~/backup (или в каталог из второго аргумента), подсказывает без аргументов и сообщает об ошибке, если каталога нет.',
      files: { ...SANDBOX },
      steps: [
        { goal: 'Создайте исполняемый ~/bin/backup: без аргументов — подсказка в stderr и exit 1; dest=${2:-$HOME/backup}; нет каталога — сообщение и exit 2; архив «$dest/имя.tar.gz» (имя каталога через ${src##*/}); в конце «Готово: путь».', checks: [{ file: '/home/learner/bin/backup', has: '${2:-' }, { file: '/home/learner/bin/backup', has: 'exit 2' }, { file: '/home/learner/bin/backup', has: '##*/' }], hint: "cat > ~/bin/backup <<'EOF' … EOF; chmod +x ~/bin/backup", solution: ['mkdir -p ~/bin', `cat > ~/bin/backup <<'EOF'\n${BACKUP}EOF`, 'chmod +x ~/bin/backup'] },
        { goal: 'Запустите backup без аргументов и выведите код завершения.', checks: [{ out: '^Использование: backup' }, { last: '^1$' }], hint: 'backup; echo $?', solution: ['backup; echo $?'] },
        { goal: 'Сделайте архив каталога ~/projects.', checks: [{ file: '/home/learner/backup/projects.tar.gz', has: 'projects/web/index.html' }, { last: '^Готово: /home/learner/backup/projects\\.tar\\.gz$' }], hint: 'backup ~/projects', solution: ['backup ~/projects'] },
        { goal: 'Проверьте обработку ошибки: backup ~/nope и код завершения.', checks: [{ out: 'нет каталога' }, { last: '^2$' }], hint: 'backup ~/nope; echo $?', solution: ['backup ~/nope; echo $?'] },
      ],
    },
    {
      title: 'Ремонт скрипта отчёта',
      intro: 'Скрипт ~/bin/report считает сумму и среднее чисел из файла. На файле с пробелом в имени он падает, а среднее теряет дробную часть.',
      files: { ...SANDBOX, '/home/learner/bin/report': { c: REPORT, x: true }, '/home/learner/data/my numbers.txt': { c: '10\n2\n33\n4\n' } },
      pkgs: ['bc'],
      steps: [
        { goal: 'Запустите report для «data/my numbers.txt», найдите причину ошибки и исправьте её в скрипте (sed), затем запустите снова.', checks: [{ file: '/home/learner/bin/report', has: 'done < "$file"' }, { last: '^Среднее: 12$' }], hint: "Ошибка ambiguous redirect — нужны кавычки: sed -i 's/< \\$file/< \"$file\"/' ~/bin/report", solution: ["sed -i 's/< \\$file/< \"$file\"/' ~/bin/report", 'report "data/my numbers.txt"'] },
        { goal: 'Допишите в конец скрипта строку, печатающую точное среднее через bc с двумя знаками: «Точно: 12.25». Запустите.', checks: [{ file: '/home/learner/bin/report', has: 'bc' }, { last: '^Точно: 12\\.25$' }], hint: `echo 'echo "Точно: $(echo "scale=2; $sum / $n" | bc)"' >> ~/bin/report`, solution: [`echo 'echo "Точно: $(echo "scale=2; $sum / $n" | bc)"' >> ~/bin/report`, 'report "data/my numbers.txt"'] },
        { goal: 'Запустите report с трассировкой (bash -x) на data/numbers.txt и убедитесь, что видны строки с «+».', checks: [{ cmd: 'bash\\s+-x' }, { out: '^\\+ ' }], hint: 'bash -x ~/bin/report data/numbers.txt', solution: ['bash -x ~/bin/report data/numbers.txt'] },
      ],
    },
    {
      title: 'Меню оператора',
      intro: 'Оператору нужно простое меню: пункты повторяются, пока не выбран выход, неверный выбор сообщается.',
      files: { ...SANDBOX },
      steps: [
        { goal: 'Создайте ~/bin/menu: цикл while true; read -p "Выбор > " ch; case: 1 — число файлов в ~/data, 2 — имена без повторов через пробел, q|Q — «Пока» и break, * — «Неверный выбор: …» в stderr.', checks: [{ file: '/home/learner/bin/menu', has: 'case' }, { file: '/home/learner/bin/menu', has: 'break' }, { file: '/home/learner/bin/menu', has: 'read' }], hint: "cat > ~/bin/menu <<'EOF' … EOF; chmod +x ~/bin/menu", solution: ['mkdir -p ~/bin', `cat > ~/bin/menu <<'EOF'\n${MENU}EOF`, 'chmod +x ~/bin/menu'] },
        { goal: 'Запустите menu и выберите по очереди: 1, 7, q.', answers: ['1', '7', 'q'], checks: [{ out: '^3$' }, { out: 'Неверный выбор: 7' }, { last: 'Пока$' }], hint: 'menu → 1, 7, q', solution: ['menu'] },
      ],
    },
    {
      title: 'Продажи по дням',
      intro: 'В ~/sales.csv — строки «день,сумма». Посчитайте итог по каждому дню ассоциативным массивом и найдите лучший день.',
      files: { ...SANDBOX, '/home/learner/sales.csv': { c: 'пн,120\nвт,300\nпн,80\nср,50\nвт,20\nпн,40\n' } },
      steps: [
        { goal: 'Создайте ~/bin/byday: declare -A total; while IFS=, read -r day sum — (( total[$day] += sum )); вывод «день сумма», отсортированный по сумме по убыванию. Файл — $1 или ~/sales.csv.', checks: [{ file: '/home/learner/bin/byday', has: 'declare -A' }, { file: '/home/learner/bin/byday', has: 'IFS=,' }], hint: "cat > ~/bin/byday <<'EOF' … EOF; chmod +x ~/bin/byday", solution: ['mkdir -p ~/bin', `cat > ~/bin/byday <<'EOF'\n${BYDAY}EOF`, 'chmod +x ~/bin/byday'] },
        { goal: 'Запустите byday.', checks: [{ last: '^вт 320\\nпн 240\\nср 50$' }], hint: 'byday', solution: ['byday'] },
        { goal: 'Выведите только название лучшего дня, сохранив его в переменную best через подстановку команды.', checks: [{ var: 'best', eq: 'вт' }, { last: '^вт$' }], hint: "best=$(byday | head -1 | cut -d' ' -f1); echo $best", solution: ["best=$(byday | head -1 | cut -d' ' -f1); echo $best"] },
      ],
    },
  ],
  quiz: [
    { q: 'Зачем первой строкой скрипта пишут #!/bin/bash?', options: ['Это комментарий', 'Указывает, какой программой выполнять скрипт', 'Включает отладку', 'Делает файл исполняемым'], answer: 1, why: 'Шебанг выбирает интерпретатор.' },
    { q: 'Чем отличаются "$@" и "$*"?', options: ['Ничем', '"$@" — каждый аргумент отдельным словом, "$*" — одной строкой', '"$*" надёжнее', '"$@" только для функций'], answer: 1, why: 'Для передачи аргументов дальше — "$@".' },
    { q: 'Что выведет: [[ "abc" == a* ]] && echo да', options: ['Ничего', 'да', 'Ошибка', 'a*'], answer: 1, why: 'Справа в [[ == ]] — шаблон.' },
    { q: 'Что делает local в функции?', options: ['Экспортирует переменную', 'Делает переменную видимой только внутри функции', 'Делает её константой', 'Удаляет её'], answer: 1, why: 'Иначе переменная глобальная.' },
    { q: 'Чем while отличается от until?', options: ['Ничем', 'while повторяет, пока условие истинно; until — пока ложно', 'until быстрее', 'while только для чисел'], answer: 1, why: 'Противоположные условия.' },
    { q: 'Что выведет echo $(( 7 / 2 ))?', options: ['3.5', '3', '4', 'Ошибка'], answer: 1, why: 'bash считает только целые.' },
    { q: 'f=photo.tar.gz. Что даст ${f%%.*}?', options: ['photo.tar', 'photo', 'gz', 'tar.gz'], answer: 1, why: '%% — длиннейшее совпадение с конца.' },
    { q: 'Как перебрать элементы массива, не разбивая элементы с пробелами?', options: ['for x in ${a[@]}', 'for x in "${a[@]}"', 'for x in $a', 'for x in "${a[*]}"'], answer: 1, why: 'Кавычки и @.' },
    { q: "Зачем trap 'rm -f \"$tmp\"' EXIT?", options: ['Чтобы скрипт не завершался', 'Чтобы временный файл удалялся при любом выходе', 'Чтобы игнорировать Ctrl-C', 'Для отладки'], answer: 1, why: 'Уборка при выходе.' },
    { q: 'Что делает set -x (или bash -x)?', options: ['Выход при ошибке', 'Печатает каждую команду перед выполнением', 'Ошибка на неопределённых переменных', 'Экспортирует все переменные'], answer: 1, why: 'Трассировка для отладки.' },
  ],
}
