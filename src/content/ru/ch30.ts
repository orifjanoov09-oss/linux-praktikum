import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const T_HEAD = '#!/bin/bash\n# trouble: скрипт с ошибками\n'
const T1 = T_HEAD + 'number=1\nif [ $number = 1 ]; then\n    echo "Число равно 1.\nelse\n    echo "Число не равно 1."\nfi\n'
const T2 = T_HEAD + 'number=1\nif [ $number = 1 ] then\n    echo "Число равно 1."\nelse\n    echo "Число не равно 1."\nfi\n'
const T3 = T_HEAD + 'number=\nif [ $number = 1 ]; then\n    echo "Число равно 1."\nelse\n    echo "Число не равно 1."\nfi\n'
const AVG = '#!/bin/bash\n# average: среднее арифметическое чисел из файла\nfile=$1\nsum=0\nwhile read -r n; do\n    (( sum += n ))\ndone < "$file"\ncount=$(( $(wc -l < "$file") + 1 ))\necho "Среднее: $(( sum / count ))"\n'
const AVG_OK = AVG.replace('count=$(( $(wc -l < "$file") + 1 ))', 'count=$(wc -l < "$file")')
const AVG_DBG = AVG.replace('echo "Среднее:', 'echo "sum=$sum count=$count" >&2\necho "Среднее:')
const CLEAN = '#!/bin/bash\n# cleanup: убрать временные файлы и старые журналы\nls *.tmp\nrm -f *.tmp\necho "Готово"\n'

const DX: FsSpec = {
  ...SANDBOX,
  '/home/learner/trouble1.sh': { c: T1, x: true },
  '/home/learner/trouble2.sh': { c: T2, x: true },
  '/home/learner/trouble3.sh': { c: T3, x: true },
  '/home/learner/keep.tmp': { c: 'важное\n' },
  '/home/learner/draft.tmp': { c: 'черновик\n' },
  '/home/learner/cleanup.sh': { c: CLEAN, x: true },
  '/home/learner/work/old.tmp': { c: 'x\n' },
  '/home/learner/bin/average': { c: AVG, x: true },
}

export const ch30: Chapter = {
  id: 30, book: 'shotts', title: 'Поиск и устранение ошибок', ref: { url: BOOK },
  summary: 'Скрипты ломаются. Учимся читать сообщения об ошибках, писать защищённый код и находить логические ошибки трассировкой bash -x и отладочным выводом.',
  polygon: { files: DX },
  topics: [
    {
      id: 'syntax-errors',
      title: 'Синтаксические ошибки',
      lead: 'Пропущенная кавычка или точка с запятой — и bash отказывается выполнять скрипт. Сообщение об ошибке подскажет, где искать, но не всегда там, где ошибка на самом деле.',
      model: [
        'Сообщение имеет вид `файл: line N: что не так`. **N — строка, где bash понял, что что-то не так**, а сама ошибка часто выше.',
        '**Незакрытая кавычка**: bash считает строкой всё до следующей кавычки, «съедая» несколько строк, и сообщает `unexpected EOF while looking for matching \`"\'` — с номером строки, где открылась последняя непарная кавычка.',
        '**Пропущенный или лишний токен**: `if [ … ] then` без `;` — для bash `then` просто ещё один аргумент `[`. Ошибку он увидит только на `else` или `fi`: `syntax error near unexpected token \`else\'`.',
        '**Неожиданное раскрытие**: `[ $number = 1 ]` с пустой number превращается в `[ = 1 ]` — «unary operator expected». Лечение — кавычки: `[ "$number" = 1 ]`.',
        'Не хватает `fi`, `done` или `}` — «syntax error: unexpected end of file». Проверить синтаксис без запуска — `bash -n скрипт`.',
      ],
      syntax: { synopsis: 'bash -n скрипт   ·   файл: line N: сообщение', options: [['unexpected EOF … matching `"\'', 'нет парной кавычки', 'смотрите выше строки N'], ["unexpected token `else'", 'нет ; или then', 'строка if выше'], ['unexpected end of file', 'нет fi/done/}', 'конец блока'], ['unary operator expected', 'пустая переменная', 'кавычки'], ['bash -n', 'проверка синтаксиса', 'без запуска']] },
      examples: [
        { title: 'Пропущенная кавычка', cmd: './trouble1.sh', out: 'unexpected EOF while looking for matching', note: 'Ошибка в строке 5, а сообщение — про 7.' },
        { title: 'Пропущенная ;', cmd: './trouble2.sh', out: "unexpected token `else'", note: 'then стал аргументом команды [.' },
      ],
      confuse: [{ a: ['номер строки в сообщении', 'где bash заметил'], b: ['настоящая ошибка', 'часто выше'], rule: 'Ищите от строки N вверх.' }],
      errors: [{ msg: "line 7: unexpected EOF while looking for matching `\"'", why: 'Непарная кавычка где-то выше.' }, { msg: "syntax error near unexpected token `else'", why: 'Нет ; перед then.' }],
      quiz: [{ q: 'bash сообщает об ошибке в строке 7. Где искать?', options: ['Только в строке 7', 'В строке 7 и выше', 'Только ниже', 'В первой строке'], answer: 1, why: 'Номер — где bash заметил проблему.' }],
      tasks: [
        term('s30-1-1', 'repeat', 'Запустите trouble1.sh и прочитайте сообщения об ошибке.', { files: DX, checks: [{ cmd: 'trouble1' }, { out: "line 7: unexpected EOF while looking for matching `\"'" }], hints: ['./trouble1.sh'], solution: ['./trouble1.sh'] }),
        pick('s30-1-2', 'predict', 'В trouble1.sh кавычка пропущена в строке 5, а bash пишет «line 7». Почему?', ['Ошибка bash', 'Строка 5 закрылась кавычкой из строки 7, а вторая кавычка строки 7 осталась непарной', 'Номера считаются с нуля', 'Строки 5 и 6 пустые'], 1, 'Кавычки «сдвинулись» на одну.'),
        term('s30-1-3', 'fix', 'Закройте кавычку в строке 5 trouble1.sh и запустите скрипт.', { files: DX, broken: './trouble1.sh', checks: [{ file: '/home/learner/trouble1.sh', has: 'echo "Число равно 1."' }, { last: '^Число равно 1\\.$' }], hints: ['nano trouble1.sh или sed', `sed -i '5s/1\\.$/1."/' trouble1.sh`], solution: [`sed -i '5s/1\\.$/1."/' trouble1.sh`, './trouble1.sh'] }),
        term('s30-1-4', 'do', 'Проверьте синтаксис trouble2.sh, не запуская его.', { files: DX, checks: [{ cmd: '^bash\\s+-n\\s+(\\./)?trouble2' }, { out: "line 6: syntax error near unexpected token `else'" }], hints: ['bash -n trouble2.sh'], solution: ['bash -n trouble2.sh'] }),
        term('s30-1-5', 'fix', 'Добавьте в trouble2.sh недостающую ; перед then и запустите.', { files: DX, broken: './trouble2.sh', checks: [{ file: '/home/learner/trouble2.sh', has: '[ $number = 1 ]; then' }, { last: '^Число равно 1\\.$' }], hints: [`sed -i 's/ \\] then/ ]; then/' trouble2.sh`], solution: [`sed -i 's/ \\] then/ ]; then/' trouble2.sh`, './trouble2.sh'] }),
        term('s30-1-6', 'fix', 'trouble3.sh печатает ошибку «unary operator expected». Возьмите переменную в проверке в кавычки и запустите.', { files: DX, broken: './trouble3.sh', checks: [{ file: '/home/learner/trouble3.sh', has: '[ "$number" = 1 ]' }, { last: '^Число не равно 1\\.$' }], hints: [`sed -i 's/\\[ \\$number/[ "$number"/' trouble3.sh`], solution: [`sed -i 's/\\[ \\$number/[ "$number"/' trouble3.sh`, './trouble3.sh'] }),
        term('s30-1-7', 'do', 'Создайте скрипт noend.sh с циклом while без done (две строки: while true; do и echo hi) и проверьте его bash -n.', { files: DX, checks: [{ cmd: 'bash\\s+-n\\s+noend' }, { out: 'syntax error: unexpected end of file' }], hints: ["printf 'while true; do\\n  echo hi\\n' > noend.sh", 'bash -n noend.sh'], solution: ["printf 'while true; do\\n  echo hi\\n' > noend.sh", 'bash -n noend.sh'] }),
        pick('s30-1-8', 'choose', 'Какое сообщение означает, что не хватает fi или done?', ["unexpected token `else'", 'syntax error: unexpected end of file', 'unary operator expected', 'command not found'], 1, 'bash дошёл до конца файла, не закрыв блок.'),
        pick('s30-1-9', 'predict', 'number= ; [ $number = 1 ] — что скажет bash?', ['Ничего, код 1', '[: =: unary operator expected', 'number: unbound variable', 'syntax error'], 1, 'Получилось [ = 1 ].'),
      ],
    },
    {
      id: 'defensive',
      title: 'Логические ошибки и защита',
      lead: 'Скрипт без синтаксических ошибок всё равно может сделать не то: удалить не те файлы или посчитать неправильно. Защитное программирование предполагает, что «невозможное» случится.',
      model: [
        '**Логические ошибки**: неверное условие, «ошибка на единицу» (< вместо <=), непредусмотренные ситуации — пустой ввод, имя файла с пробелом, отсутствующий каталог.',
        'Знаменитая ловушка: `cd $dir; rm *`. Если каталога нет, cd не сработает, и rm удалит файлы **в текущем каталоге**. Безопасно: `cd "$dir" && rm *` — rm выполнится, только если cd удался.',
        'Берите переменные с именами файлов в кавычки: `touch "$f"`. Без них «отчёт за май.txt» станет тремя файлами.',
        '`${var:?сообщение}` — остановиться с ошибкой, если переменная пуста. `set -u` (или `bash -u`) — считать ошибкой любую незаданную переменную: опечатка в имени больше не пройдёт молча.',
        'Перед опасной командой сделайте «сухой прогон»: `echo rm *.tmp` покажет, что будет удалено, ничего не удаляя.',
      ],
      syntax: { synopsis: 'cd "$dir" && rm *   ·   ${dir:?не задан}   ·   set -u   ·   echo rm …', options: [['cd "$d" && …', 'продолжить, только если cd удался', 'удаление'], ['"$f"', 'имя как одно слово', 'пробелы в именах'], ['${v:?текст}', 'ошибка, если пусто', 'обязательные параметры'], ['set -u', 'незаданная переменная — ошибка', 'опечатки'], ['echo rm …', 'сухой прогон', 'перед удалением']] },
      examples: [
        { title: 'Сухой прогон', cmd: 'echo rm *.tmp', out: 'rm draft.tmp keep.tmp', note: 'Видно, что будет удалено.' },
        { title: 'Обязательная переменная', cmd: 'echo "Чищу ${target:?не задан target}"', out: 'target: не задан target', note: 'Команда не выполнилась.' },
      ],
      confuse: [{ a: ['cd "$d"; rm *', 'rm выполнится всегда'], b: ['cd "$d" && rm *', 'только после успешного cd'], rule: 'Опасное — через &&.' }],
      errors: [{ msg: 'bash: nmae: unbound variable', why: 'set -u поймал опечатку в имени переменной.' }],
      quiz: [{ q: 'dir=nosuch; cd $dir; rm * — что произойдёт?', options: ['Ничего', 'Ошибка cd, и rm удалит файлы в текущем каталоге', 'rm не выполнится', 'Создастся каталог nosuch'], answer: 1, why: '; не смотрит на результат cd.' }],
      tasks: [
        term('s30-2-1', 'repeat', 'Сухой прогон: посмотрите, какую команду rm выполнил бы скрипт для *.tmp, ничего не удаляя.', { files: DX, checks: [{ cmd: '^echo\\s+rm' }, { last: '^rm draft\\.tmp keep\\.tmp$' }, { file: '/home/learner/keep.tmp', exists: true }], hints: ['echo rm *.tmp'], solution: ['echo rm *.tmp'] }),
        term('s30-2-2', 'fix', 'Команда должна удалить .tmp в каталоге archive_old, но каталога нет — и она удаляет файлы в домашнем. Сделайте так, чтобы rm выполнялся только после успешного cd.', { files: DX, broken: 'dir=archive_old; cd $dir; rm -f *.tmp', checks: [{ cmd: 'cd\\s+"\\$dir"\\s*&&\\s*rm' }, { file: '/home/learner/keep.tmp', exists: true }], hints: ['dir=archive_old; cd "$dir" && rm -f *.tmp'], solution: ['dir=archive_old; cd "$dir" && rm -f *.tmp'] }),
        term('s30-2-3', 'do', 'Безопасно очистите каталог work от .tmp: перейдите и удаляйте через &&.', { files: DX, checks: [{ cmd: 'cd\\s+"?(\\$dir|work)"?\\s*&&\\s*rm' }, { file: '/home/learner/work/old.tmp', exists: false }, { file: '/home/learner/keep.tmp', exists: true }], hints: ['dir=work; cd "$dir" && rm -f *.tmp'], solution: ['dir=work; cd "$dir" && rm -f *.tmp'] }),
        term('s30-2-4', 'fix', 'Нужно создать один файл «отчёт за май.txt», а создаются три. Исправьте.', { files: DX, broken: 'f="отчёт за май.txt"; touch $f', checks: [{ file: '/home/learner/отчёт за май.txt', exists: true }, { file: '/home/learner/май.txt', exists: false }], hints: ['touch "$f"'], solution: ['f="отчёт за май.txt"; touch "$f"'] }),
        term('s30-2-5', 'do', 'Выведите «Чищу <target>», но с проверкой ${target:?…}: если target не задан — сообщение «не задан target».', { files: DX, checks: [{ cmd: '\\$\\{target:\\?' }, { out: 'target: не задан target' }], hints: ['echo "Чищу ${target:?не задан target}"'], solution: ['echo "Чищу ${target:?не задан target}"'] }),
        term('s30-2-6', 'do', 'Запустите через bash -u -c команду name=Анна; echo "Привет, $nmae" (с опечаткой) и посмотрите, как set -u ловит ошибку.', { files: DX, checks: [{ cmd: 'bash\\s+-u' }, { out: 'nmae: unbound variable' }], hints: [`bash -u -c 'name=Анна; echo "Привет, $nmae"'`], solution: [`bash -u -c 'name=Анна; echo "Привет, $nmae"'`] }),
        pick('s30-2-7', 'choose', 'Какой вариант безопасен, если каталога $dir может не быть?', ['cd $dir; rm *', 'cd "$dir" && rm *', 'rm $dir/*', 'cd $dir || rm *'], 1, 'rm — только после успешного cd.'),
        pick('s30-2-8', 'predict', 'f="a b.txt"; touch $f; ls — какие файлы появятся?', ['a b.txt', 'a и b.txt', 'Ошибка', 'a_b.txt'], 1, 'Без кавычек — два слова.'),
        term('s30-2-9', 'do', 'Проверьте, что каталог archive_old существует, прежде чем работать с ним: выведите «Нет каталога archive_old» в stderr, если его нет.', { files: DX, checks: [{ cmd: '\\[\\[?\\s+-d' }, { cmd: '>&2' }, { out: '^Нет каталога archive_old$' }], hints: ['[[ -d archive_old ]] || echo "Нет каталога archive_old" >&2'], solution: ['[[ -d archive_old ]] || echo "Нет каталога archive_old" >&2'] }),
      ],
    },
    {
      id: 'debugging',
      title: 'Отладка: трассировка и вывод значений',
      lead: 'Скрипт работает, но результат неверный. Где ошибка? Посмотрим, что скрипт делает на самом деле, шаг за шагом.',
      model: [
        '**Трассировка**: `bash -x скрипт` печатает каждую команду **после раскрытий** перед выполнением, со знаком `+`. Видно реальные значения переменных.',
        'Трассировать часть скрипта: `set -x` перед подозрительным местом, `set +x` после.',
        'Префикс трассировки задаёт переменная **PS4**. `export PS4=\'$LINENO + \'` добавит номер строки — сразу видно, где выполняется команда.',
        '**Отладочный вывод**: временно вставить `echo "sum=$sum count=$count" >&2` — значения в stderr не смешаются с результатом.',
        '**Закомментировать** подозрительную или опасную строку (`#` в начале) — простой способ проверить остальное, не выполняя её.',
        'Хорошая привычка — тестовые случаи: пустой файл, один элемент, обычный случай. Проверяйте скрипт на всех.',
      ],
      syntax: { synopsis: 'bash -x скрипт   ·   set -x … set +x   ·   PS4=\'$LINENO + \'', options: [['bash -x', 'трассировка всего скрипта', 'что происходит'], ['set -x / +x', 'трассировка фрагмента', 'подозрительное место'], ["PS4='$LINENO + '", 'номер строки в трассировке', 'большие скрипты'], ['echo … >&2', 'отладочный вывод', 'значения переменных'], ['# команда', 'закомментировать', 'отключить строку']] },
      examples: [
        { title: 'Трассировка', cmd: 'bash -x ~/bin/average data/numbers.txt', out: '+ count=5', note: 'Чисел 4, а count — 5. Вот и ошибка.' },
      ],
      confuse: [{ a: ['bash -n', 'только синтаксис, без запуска'], b: ['bash -x', 'запуск с трассировкой'], rule: '-n — «не выполнять», -x — «показать».' }],
      errors: [{ msg: 'Среднее: 9 (а должно быть 12)', why: 'Логическая ошибка: неверный count. Ищите трассировкой.' }],
      quiz: [{ q: 'Что показывает bash -x?', options: ['Синтаксические ошибки', 'Каждую команду после раскрытия переменных', 'Только ошибки', 'Время выполнения'], answer: 1, why: 'Трассировка выполнения.' }],
      tasks: [
        term('s30-3-1', 'repeat', 'Запустите ~/bin/average для data/numbers.txt (числа 10, 2, 33, 4 — среднее 12). Результат неверный — запустите с трассировкой.', { files: DX, checks: [{ out: '^Среднее: 9$' }, { cmd: 'bash\\s+-x' }, { out: '^\\+ count=5$' }], hints: ['average data/numbers.txt', 'bash -x ~/bin/average data/numbers.txt'], solution: ['average data/numbers.txt', 'bash -x ~/bin/average data/numbers.txt'] }),
        term('s30-3-2', 'do', 'Добавьте в трассировку номера строк через PS4 и запустите average с bash -x снова.', { files: DX, checks: [{ cmd: "PS4=.*\\$LINENO" }, { out: '^\\d+ \\+ count=5$' }], hints: ["export PS4='$LINENO + '", 'bash -x ~/bin/average data/numbers.txt'], solution: ["export PS4='$LINENO + '", 'bash -x ~/bin/average data/numbers.txt'] }),
        term('s30-3-3', 'fix', 'В average count на единицу больше числа строк. Исправьте строку с count и запустите (должно быть «Среднее: 12»).', { files: DX, broken: 'average data/numbers.txt', checks: [{ file: '/home/learner/bin/average', has: 'count=$(wc -l < "$file")\n' }, { last: '^Среднее: 12$' }], hints: [`sed -i 's/^count=.*/count=$(wc -l < "$file")/' ~/bin/average`], solution: [`sed -i 's/^count=.*/count=$(wc -l < "$file")/' ~/bin/average`, 'average data/numbers.txt'] }),
        term('s30-3-4', 'do', 'Вставьте в average отладочную строку echo "sum=$sum count=$count" >&2 перед выводом среднего и запустите.', { files: DX, editResult: AVG_DBG, checks: [{ file: '/home/learner/bin/average', has: 'echo "sum=$sum count=$count" >&2' }, { out: '^sum=49 count=5$' }], hints: ['nano ~/bin/average', 'average data/numbers.txt'], solution: ['nano ~/bin/average', 'average data/numbers.txt'] }),
        term('s30-3-5', 'do', 'Включите трассировку прямо в терминале, выполните n=5; (( n++ )) и выключите её.', { files: DX, checks: [{ cmd: 'set\\s+-x' }, { out: '\\+ \\(\\( n\\+\\+ \\)\\)' }, { cmd: 'set\\s+\\+x' }], hints: ['set -x', 'n=5; (( n++ ))', 'set +x'], solution: ['set -x', 'n=5; (( n++ ))', 'set +x'] }),
        term('s30-3-6', 'do', 'cleanup.sh удалит все .tmp, а среди них важный keep.tmp. Закомментируйте строку с rm и запустите скрипт, чтобы посмотреть список без удаления.', { files: DX, checks: [{ file: '/home/learner/cleanup.sh', has: '#rm -f *.tmp' }, { out: 'keep\\.tmp' }, { file: '/home/learner/keep.tmp', exists: true }], hints: [`sed -i 's/^rm/#rm/' cleanup.sh`, './cleanup.sh'], solution: [`sed -i 's/^rm/#rm/' cleanup.sh`, './cleanup.sh'] }),
        pick('s30-3-7', 'choose', 'Нужно проверить синтаксис большого скрипта, ничего не выполняя. Что выбрать?', ['bash -x', 'bash -n', 'set -x', 'bash -u'], 1, '-n — без выполнения.'),
        pick('s30-3-8', 'predict', "Что напечатает трассировка строки 9 count=5 при PS4='$LINENO + '?", ['+ count=5', '9 + count=5', 'count=5', '$LINENO + count=5'], 1, 'PS4 раскрывается для каждой строки.'),
        term('s30-3-9', 'do', 'Проверьте average тестовым случаем «одно число»: создайте one.txt с числом 7 и запустите для него исправленный скрипт.', { files: { ...DX, '/home/learner/bin/average': { c: AVG_OK, x: true } }, checks: [{ file: '/home/learner/one.txt', eq: '7\n' }, { last: '^Среднее: 7$' }], hints: ['echo 7 > one.txt', 'average one.txt'], solution: ['echo 7 > one.txt', 'average one.txt'] }),
      ],
    },
  ],
  scenario: {
    title: 'Ремонт чужого скрипта',
    intro: 'Коллега оставил скрипт ~/bin/backup_docs, который должен копировать документы в ~/backup. Он не работает. Найдите и исправьте обе ошибки.',
    files: { ...SANDBOX, '/home/learner/bin/backup_docs': { c: '#!/bin/bash\n# backup_docs: копия документов в ~/backup\nsrc=~/Documents\ndest=~/backup\nmkdir -p "$dest"\ncount=$(ls "$src" | wc -l)\nif [ "$count" -gt 0 ] then\n    cp "$src"/* "$dset"/\n    echo "Скопировано файлов: $count"\nfi\n', x: true } },
    steps: [
      { goal: 'Проверьте синтаксис скрипта, не запуская его.', checks: [{ cmd: 'bash\\s+-n' }, { out: 'syntax error near unexpected token' }], hint: 'bash -n ~/bin/backup_docs', solution: ['bash -n ~/bin/backup_docs'] },
      { goal: 'Исправьте синтаксическую ошибку (нет ; перед then).', checks: [{ file: '/home/learner/bin/backup_docs', has: '-gt 0 ]; then' }], hint: "sed -i 's/ \\] then/ ]; then/' ~/bin/backup_docs", solution: ["sed -i 's/ \\] then/ ]; then/' ~/bin/backup_docs"] },
      { goal: 'Запустите скрипт с трассировкой и найдите, куда на самом деле копирует cp.', checks: [{ cmd: 'bash\\s+-x' }, { out: '^\\+ cp .* /$' }], hint: 'bash -x ~/bin/backup_docs', solution: ['bash -x ~/bin/backup_docs'] },
      { goal: 'Исправьте опечатку в имени переменной и запустите скрипт.', checks: [{ file: '/home/learner/bin/backup_docs', has: '"$dest"/' }, { last: '^Скопировано файлов: 3$' }, { file: '/home/learner/backup/todo.txt', exists: true }], hint: "sed -i 's/dset/dest/' ~/bin/backup_docs; backup_docs", solution: ["sed -i 's/dset/dest/' ~/bin/backup_docs", 'backup_docs'] },
    ],
  },
}
