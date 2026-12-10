import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const GREET = '#!/bin/bash\n# greet — приветствие\necho "Привет, $USER! Сегодня $(date +%A)."\n'
const SX: FsSpec = {
  ...SANDBOX,
  '/home/learner/greet': GREET,
  '/home/learner/scripts/backup': { c: '#!/bin/bash\necho "Резервная копия готова"\n', x: true },
  '/home/learner/setvar.sh': '#!/bin/bash\nGREETING=привет\n',
  '/home/learner/broken.sh': '#!/bin/bash\necho "Начинаю работу\necho "Готово"\n',
}
const NEW = '#!/bin/bash\n# Мой первый скрипт\necho \'Hello World!\'\n'
const HEREDOC = "cat > hello_world <<'EOF'\n" + NEW + 'EOF'

export const ch24: Chapter = {
  id: 24, book: 'shotts', title: 'Первый скрипт', ref: { url: BOOK },
  summary: 'Скрипт — файл с командами. Как его написать (шебанг, комментарии), сделать исполняемым, положить туда, где оболочка его найдёт, и как проверять синтаксис и трассировать выполнение.',
  polygon: { files: SX },
  topics: [
    {
      id: 'script-basics',
      title: 'Скрипт: файл с командами',
      lead: 'Всё, что вы набирали в терминале, можно записать в файл и запускать одной командой. Это и есть скрипт оболочки — с него начинается автоматизация.',
      model: [
        '**Скрипт** — обычный текстовый файл с командами. Оболочка читает его строку за строкой и выполняет так же, как если бы вы набирали их сами.',
        'Три шага: **1)** написать файл (в nano, vi или через `cat > файл <<\'EOF\'`), **2)** дать право на выполнение (`chmod 755 файл` или `chmod +x`), **3)** запустить: `./файл`.',
        'Первая строка `#!/bin/bash` — **шебанг** (shebang): говорит ядру, какой программой выполнять файл. Без неё скрипт запустит текущая оболочка, но лучше писать всегда.',
        'Строки, начинающиеся с `#`, — **комментарии**: оболочка их пропускает. Комментарий можно поставить и в конце строки: `echo hi  # приветствие`. Пишите в начале, что делает скрипт.',
        'Без права x запуск `./файл` даёт «Permission denied». Но скрипт можно выполнить и так: `bash файл` — тогда bash просто читает файл как текст.',
      ],
      syntax: { synopsis: "#!/bin/bash  ·  chmod 755 скрипт  ·  ./скрипт [аргументы]", options: [['#!/bin/bash', 'шебанг', 'первая строка каждого скрипта'], ['# текст', 'комментарий', 'пояснения'], ['chmod 755 f', 'rwxr-xr-x', 'запускать могут все'], ['chmod 700 f', 'rwx------', 'только вы'], ['./f', 'запуск из текущего каталога', 'после chmod'], ['bash f', 'запуск без права x', 'быстрая проверка']] },
      examples: [
        { title: 'Готовый скрипт', cmd: 'cat greet', out: '#!/bin/bash', note: 'Шебанг, комментарий и одна команда.' },
        { title: 'Без права на выполнение', cmd: './greet', out: 'bash: ./greet: Permission denied', note: 'Файл пока просто текст.' },
        { title: 'Через bash', cmd: 'bash greet', out: 'Привет, learner!', note: 'bash читает файл сам, право x не нужно.', live: true },
      ],
      confuse: [
        { a: ['#!/bin/bash', 'первая строка: чем запускать'], b: ['# комментарий', 'любая другая строка с #'], rule: 'Шебанг — только самая первая строка.' },
        { a: ['./script', 'нужно право x'], b: ['bash script', 'право x не нужно'], rule: 'Для постоянного использования — chmod +x.' },
      ],
      errors: [{ msg: 'bash: ./hello: Permission denied', why: 'Нет права на выполнение: chmod +x hello.' }, { msg: 'bash: ./hello: No such file or directory', why: 'Опечатка в имени или вы не в том каталоге.' }],
      quiz: [{ q: 'Зачем первая строка #!/bin/bash?', options: ['Это комментарий для людей', 'Указывает, какой программой выполнять файл', 'Делает файл исполняемым', 'Ничего'], answer: 1, why: 'Ядро читает шебанг при запуске файла.' }],
      tasks: [
        term('s24-1-1', 'repeat', 'Создайте скрипт hello_world: шебанг, комментарий и команда echo \'Hello World!\'. Дайте права 755 и запустите.', { files: SX, checks: [{ file: '/home/learner/hello_world', re: '^#!/bin/bash\\n' }, { file: '/home/learner/hello_world', mode: '755' }, { last: '^Hello World!$' }], hints: ['Через редактор: nano hello_world — или одной командой с heredoc:', HEREDOC, 'chmod 755 hello_world; ./hello_world'], solution: [HEREDOC, 'chmod 755 hello_world', './hello_world'] }),
        pick('s24-1-2', 'predict', 'Файл script создан, но chmod не делали. Что выведет ./script?', ['Выполнит скрипт', 'bash: ./script: Permission denied', 'command not found', 'Ничего'], 1, 'Нет права x.'),
        term('s24-1-3', 'fix', 'Скрипт greet не запускается. Исправьте и запустите его как ./greet.', { files: SX, broken: './greet', checks: [{ cmd: 'chmod' }, { last: '^Привет, learner!' }], hints: ['chmod +x greet'], solution: ['chmod +x greet', './greet'] }),
        term('s24-1-4', 'do', 'Добавьте в greet второй строкой комментарий «# Автор: learner» (после шебанга).', { files: SX, checks: [{ file: '/home/learner/greet', re: '^#!/bin/bash\\n# Автор: learner\\n' }], hints: ["sed -i '1a # Автор: learner' greet", 'или nano greet'], solution: ["sed -i '1a # Автор: learner' greet"] }),
        pick('s24-1-5', 'predict', 'Что выведет скрипт из двух строк: «#!/bin/bash» и «# echo привет»?', ['привет', 'Ничего', '# echo привет', 'Ошибку'], 1, 'Вторая строка — комментарий.'),
        term('s24-1-6', 'do', 'Напишите скрипт today: шебанг, команда date +%F и команда whoami. Сделайте исполняемым и запустите.', { files: SX, checks: [{ file: '/home/learner/today', has: 'date +%F' }, { file: '/home/learner/today', has: 'whoami' }, { last: '^\\d{4}-\\d\\d-\\d\\d\\nlearner$' }], hints: ["cat > today <<'EOF'\n#!/bin/bash\ndate +%F\nwhoami\nEOF", 'chmod +x today; ./today'], solution: ["cat > today <<'EOF'\n#!/bin/bash\ndate +%F\nwhoami\nEOF", 'chmod +x today', './today'] }),
        term('s24-1-7', 'do', 'Запустите greet, не меняя его прав.', { files: SX, checks: [{ cmd: '^\\s*(bash|sh)\\s+(\\./)?greet' }, { last: '^Привет, learner!' }, { file: '/home/learner/greet', mode: '644' }], hints: ['bash greet'], solution: ['bash greet'] }),
        pick('s24-1-8', 'choose', 'Какие права дать личному скрипту, чтобы его не мог даже прочитать никто, кроме вас?', ['755', '644', '700', '777'], 2, 'rwx------.'),
      ],
    },
    {
      id: 'script-path',
      title: 'Где хранить скрипты',
      lead: 'Писать ./ и полный путь каждый раз неудобно. Положите скрипт туда, где оболочка ищет команды, — и он станет командой, как ls.',
      model: [
        'Набранное имя без косой черты оболочка ищет в каталогах из **PATH** по очереди. Текущего каталога там нет (это защита), поэтому свой скрипт рядом приходится звать как `./script`.',
        'Для личных скриптов есть **~/bin**: в Ubuntu он попадает в PATH, если существует (это делает ~/.profile при входе). Создайте его, переложите туда скрипт — и запускайте по имени.',
        'Скрипты для всех пользователей кладут в **/usr/local/bin** (нужен sudo). Не кладите свои файлы в /usr/bin — это территория пакетного менеджера.',
        'Свой каталог можно добавить в PATH: `export PATH="$PATH:$HOME/scripts"` — на текущую сессию; навсегда — строкой в ~/.bashrc.',
        '`./script` запускает **новую** оболочку: переменные, заданные в скрипте, исчезают вместе с ней. `source script` (или `. script`) выполняет файл в **текущей** оболочке — так читают ~/.bashrc.',
      ],
      syntax: { synopsis: 'mkdir ~/bin; mv script ~/bin   ·   export PATH="$PATH:каталог"   ·   source файл', options: [['~/bin', 'личные скрипты', 'в PATH в Ubuntu'], ['/usr/local/bin', 'для всех', 'sudo cp'], ['which имя', 'где найдена команда', 'проверить'], ['export PATH=…', 'добавить каталог', 'на сессию'], ['source f', 'выполнить в текущей оболочке', 'переменные останутся']] },
      examples: [
        { title: 'Где ищет оболочка', cmd: 'echo $PATH', out: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games', note: '~/bin стоит первым.' },
      ],
      confuse: [
        { a: ['./script', 'отдельная оболочка, её переменные пропадут'], b: ['source script', 'текущая оболочка'], rule: 'Настройки окружения — через source.' },
        { a: ['~/bin', 'только для вас'], b: ['/usr/local/bin', 'для всех, через sudo'], rule: '/usr/bin не трогайте.' },
      ],
      errors: [{ msg: 'bash: greet: command not found', why: 'Каталога со скриптом нет в PATH — запускайте ./greet или переложите в ~/bin.' }],
      quiz: [{ q: 'Почему скрипт в текущем каталоге запускают через ./?', options: ['Так быстрее', 'Текущего каталога нет в PATH', 'Иначе нет прав', 'Это требование bash для скриптов'], answer: 1, why: './ — явный путь.' }],
      tasks: [
        term('s24-2-1', 'repeat', 'Создайте ~/bin, переложите туда greet (сначала сделайте его исполняемым) и запустите просто по имени.', { files: SX, checks: [{ file: '/home/learner/bin/greet', exists: true }, { cmd: '^\\s*greet\\s*$' }, { last: '^Привет, learner!' }], hints: ['chmod +x greet; mkdir ~/bin; mv greet ~/bin', 'greet'], solution: ['chmod +x greet', 'mkdir ~/bin', 'mv greet ~/bin', 'greet'] }),
        term('s24-2-2', 'do', 'Скрипт backup уже исполняемый и лежит в ~/scripts. Узнайте, где оболочка ищет команды, и убедитесь, что backup по имени не находится.', { files: SX, checks: [{ cmd: 'echo\\s+\\$PATH' }, { out: 'backup: command not found' }], hints: ['echo $PATH', 'backup'], solution: ['echo $PATH', 'backup'] }),
        term('s24-2-3', 'do', 'Добавьте ~/scripts в конец PATH на текущую сессию и запустите backup по имени.', { files: SX, checks: [{ var: 'PATH', eq: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games:/home/learner/scripts' }, { last: '^Резервная копия готова$' }], hints: ['export PATH="$PATH:$HOME/scripts"', 'backup'], solution: ['export PATH="$PATH:$HOME/scripts"', 'backup'] }),
        pick('s24-2-4', 'predict', 'В текущем каталоге лежит исполняемый hello, каталога нет в PATH. Что выведет hello?', ['Выполнит скрипт', 'bash: hello: command not found', 'Permission denied', 'Спросит пароль'], 1, 'Без ./ оболочка ищет только в PATH.'),
        term('s24-2-5', 'do', 'Сделайте backup доступным всем пользователям системы: скопируйте его в /usr/local/bin. Проверьте которой командой он теперь находится.', { files: SX, checks: [{ file: '/usr/local/bin/backup', exists: true }, { cmd: 'which\\s+backup|type\\s+backup' }, { out: '/usr/local/bin/backup' }], hints: ['sudo cp scripts/backup /usr/local/bin/', 'which backup'], solution: ['sudo cp scripts/backup /usr/local/bin/', 'which backup'] }),
        term('s24-2-6', 'do', 'Скрипт setvar.sh задаёт переменную GREETING. Выполните его так, чтобы переменная осталась в вашей оболочке, и выведите её.', { files: SX, checks: [{ cmd: '^\\s*(source|\\.)\\s+(\\./)?setvar\\.sh' }, { var: 'GREETING', eq: 'привет' }, { last: '^привет$' }], hints: ['source setvar.sh; echo $GREETING'], solution: ['source setvar.sh', 'echo $GREETING'] }),
        pick('s24-2-7', 'predict', 'Выполнили bash setvar.sh, затем echo $GREETING. Что выведется?', ['привет', 'Пустая строка', 'GREETING', 'Ошибка'], 1, 'Скрипт работал в отдельной оболочке.'),
        pick('s24-2-8', 'choose', 'Куда положить скрипт, нужный только вам?', ['/usr/bin', '/etc', '~/bin', '/tmp'], 2, '~/bin — личный каталог в PATH.'),
      ],
    },
    {
      id: 'script-style',
      title: 'Хороший стиль и проверка',
      lead: 'Скрипт читают чаще, чем пишут: через месяц его будете читать вы сами. Пара привычек сделает скрипты понятными, а bash сам поможет найти ошибку.',
      model: [
        '**Длинные ключи** понятнее коротких: `ls --all --directory` вместо `ls -ad`. В терминале экономьте нажатия, в скриптах — время читателя.',
        '**Продолжение строки**: обратная косая черта `\\` в самом конце строки склеивает её со следующей. Длинную команду удобно разбить, по ключу на строку.',
        '**Отступы** показывают структуру (тела циклов и условий) — их поймём в следующих главах.',
        '`bash -n скрипт` проверяет синтаксис, **ничего не выполняя**: «unexpected EOF while looking for matching `"\'» — не закрыта кавычка, и указан номер строки.',
        '`bash -x скрипт` (или `set -x` внутри) **трассирует**: перед каждой командой печатает её со знаком `+` — уже после подстановок, с реальными значениями.',
      ],
      syntax: { synopsis: 'bash -n скрипт   bash -x скрипт   команда \\↵ продолжение', options: [['bash -n f', 'только проверка синтаксиса', 'перед запуском'], ['bash -x f', 'трассировка', 'понять, что происходит'], ['set -x / set +x', 'включить/выключить трассировку в скрипте', 'кусок кода'], ['\\ в конце строки', 'продолжение', 'длинные команды'], ['--long-option', 'длинный ключ', 'читаемость']] },
      examples: [
        { title: 'Проверка синтаксиса', cmd: 'bash -n broken.sh', out: 'broken.sh: line 3: unexpected EOF while looking for matching `"\'', note: 'Ошибка на 2-й строке, а bash указывает на 3-ю: открытая там кавычка «съела» перевод строки и закрылась на 3-й, а следующая осталась без пары. Ищите выше указанной строки.' },
        { title: 'Трассировка', cmd: 'bash -x projects/scripts/hello.sh мир', out: "+ echo 'Привет, мир'", note: 'Видно, во что раскрылось $1.' },
      ],
      confuse: [
        { a: ['bash -n', 'не выполняет, только читает'], b: ['bash -x', 'выполняет и показывает'], rule: 'Сначала -n, если непонятно — -x.' },
        { a: ['\\ + Enter', 'продолжение строки'], b: ['\\ + пробел + Enter', 'экранированный пробел, строка закончилась'], rule: 'После \\ — сразу перевод строки.' },
      ],
      errors: [{ msg: 'line 3: syntax error: unexpected end of file', why: 'Не закрыта кавычка, if без fi или цикл без done — ищите выше.' }],
      quiz: [{ q: 'Что делает bash -n script?', options: ['Запускает без вывода', 'Проверяет синтаксис, не выполняя', 'Нумерует строки', 'Создаёт новый скрипт'], answer: 1, why: '-n — noexec.' }],
      tasks: [
        term('s24-3-1', 'repeat', 'Проверьте синтаксис broken.sh, не запуская его.', { files: SX, checks: [{ cmd: 'bash\\s+-n\\s+(\\./)?broken\\.sh' }, { out: 'unexpected EOF while looking for matching' }], hints: ['bash -n broken.sh'], solution: ['bash -n broken.sh'] }),
        term('s24-3-2', 'fix', 'В broken.sh не закрыта кавычка во второй строке. Исправьте файл и запустите скрипт через bash.', { files: SX, broken: 'bash broken.sh', checks: [{ file: '/home/learner/broken.sh', has: 'echo "Начинаю работу"' }, { last: '^Начинаю работу\\nГотово$' }], hints: ["sed -i 's/Начинаю работу$/Начинаю работу\"/' broken.sh", 'bash broken.sh'], solution: ["sed -i 's/Начинаю работу$/Начинаю работу\"/' broken.sh", 'bash broken.sh'] }),
        term('s24-3-3', 'do', 'Запустите greet с трассировкой и посмотрите, во что раскрылась подстановка $(date).', { files: SX, checks: [{ cmd: 'bash\\s+-x\\s+(\\./)?greet' }, { out: "^\\+ date \\+%A$" }, { out: "^\\+ echo 'Привет, learner!" }], hints: ['bash -x greet'], solution: ['bash -x greet'] }),
        pick('s24-3-4', 'choose', 'Какая запись равна ls -ad?', ['ls --all --directory', 'ls --add', 'ls -all', 'ls --a --d'], 0, '-a = --all, -d = --directory.'),
        term('s24-3-5', 'do', 'Выполните ls -l -r -h для каталога data, записав ключи -r и -h длинными (--reverse, --human-readable).', { files: SX, checks: [{ cmd: '--reverse' }, { cmd: '--human-readable' }, { out: 'people\\.csv' }], hints: ['ls -l --reverse --human-readable data'], solution: ['ls -l --reverse --human-readable data'] }),
        term('s24-3-6', 'do', 'Создайте скрипт listing, где команда ls -l --reverse data разбита на три строки продолжением \\. Запустите его.', { files: SX, checks: [{ file: '/home/learner/listing', re: 'ls -l \\\\\\n\\s+--reverse \\\\\\n\\s+data' }, { last: '^total' }], hints: ["cat > listing <<'EOF'\n#!/bin/bash\nls -l \\\n    --reverse \\\n    data\nEOF", 'bash listing'], solution: ["cat > listing <<'EOF'\n#!/bin/bash\nls -l \\\n    --reverse \\\n    data\nEOF", 'bash listing'] }),
        pick('s24-3-7', 'predict', 'Что покажет bash -x для строки echo "$HOME" в скрипте?', ['+ echo "$HOME"', '+ echo /home/learner', '$HOME', 'Ничего'], 1, 'Трассировка показывает уже раскрытые значения.'),
        pick('s24-3-8', 'choose', 'Скрипт «молча» делает не то. С чего начать поиск?', ['Удалить и написать заново', 'bash -x скрипт', 'chmod 777', 'sudo скрипт'], 1, 'Трассировка покажет, какие команды реально выполнились.'),
      ],
    },
  ],
  scenario: {
    title: 'Набор личных утилит',
    intro: 'Заведите себе каталог для скриптов и первую полезную утилиту — короткую сводку о системе.',
    files: SANDBOX,
    steps: [
      { goal: 'Создайте каталог ~/bin.', checks: [{ file: '/home/learner/bin', is: 'dir' }], hint: 'mkdir ~/bin', solution: ['mkdir ~/bin'] },
      { goal: 'Создайте ~/bin/sysinfo: шебанг, комментарий и три команды — echo "Хост: $(hostname)", echo "Пользователь: $USER", uptime.', checks: [{ file: '/home/learner/bin/sysinfo', re: '^#!/bin/bash\\n#' }, { file: '/home/learner/bin/sysinfo', has: '$(hostname)' }, { file: '/home/learner/bin/sysinfo', has: 'uptime' }], hint: "cat > ~/bin/sysinfo <<'EOF' … EOF (или nano ~/bin/sysinfo)", solution: ["cat > ~/bin/sysinfo <<'EOF'\n#!/bin/bash\n# sysinfo — сводка о системе\necho \"Хост: $(hostname)\"\necho \"Пользователь: $USER\"\nuptime\nEOF"] },
      { goal: 'Проверьте синтаксис скрипта, не запуская его.', checks: [{ cmd: 'bash\\s+-n\\s+.*sysinfo' }], hint: 'bash -n ~/bin/sysinfo', solution: ['bash -n ~/bin/sysinfo'] },
      { goal: 'Сделайте скрипт исполняемым только для себя (700) и запустите по имени.', checks: [{ file: '/home/learner/bin/sysinfo', mode: '700' }, { last: '^Хост: linux\\nПользователь: learner\\n.*up' }], hint: 'chmod 700 ~/bin/sysinfo; sysinfo', solution: ['chmod 700 ~/bin/sysinfo', 'sysinfo'] },
    ],
  },
}
