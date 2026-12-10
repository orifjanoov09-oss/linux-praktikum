import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch11: Chapter = {
  id: 11, book: 'shotts', title: 'Окружение', ref: { url: BOOK },
  summary: 'Переменные оболочки и окружения, printenv и export, файлы запуска (~/.profile, ~/.bashrc), PATH и постоянные настройки.',
  topics: [
    {
      id: 'env-vars',
      title: 'Переменные оболочки и окружения',
      lead: 'Каждая программа получает от оболочки набор настроек — окружение: кто вы, где ваш дом, на каком языке говорить, где искать программы.',
      model: [
        'Оболочка хранит **переменные**. Часть из них — **переменные окружения**: они передаются каждой программе, которую вы запускаете. Остальные — **переменные оболочки**: живут только в bash.',
        'Важные переменные окружения: `HOME` (домашний каталог), `USER` (имя), `PATH` (где искать программы), `LANG` (язык), `EDITOR` (редактор по умолчанию), `SHELL`, `PWD`, `TERM`.',
        '`printenv` показывает переменные окружения, `printenv ИМЯ` — одну. `env` — то же, что printenv. `set` показывает **все** переменные оболочки (и функции) — вывод длинный, его смотрят через less.',
        '`ИМЯ=значение` создаёт переменную оболочки. `export ИМЯ` превращает её в переменную окружения — теперь её увидят запущенные программы. Сокращённо: `export ИМЯ=значение`.',
      ],
      syntax: { synopsis: 'printenv [ИМЯ]   env   set   ИМЯ=значение   export ИМЯ[=значение]', options: [['printenv', 'все переменные окружения', 'посмотреть настройки'], ['printenv HOME', 'одна переменная', 'узнать значение'], ['set | less', 'все переменные оболочки', 'полная картина'], ['export X=1', 'создать и передать программам', 'настройки для программ'], ['unset X', 'удалить переменную', 'убрать лишнее']] },
      examples: [
        { title: 'Одна переменная', cmd: 'printenv HOME', out: '/home/learner', note: 'Без знака $: printenv принимает имя.' },
        { title: 'Язык и редактор', cmd: 'echo $LANG $EDITOR', out: 'en_US.UTF-8 nano', note: 'Программы читают LANG, чтобы выбрать язык сообщений.' },
        { title: 'Видна ли программам', cmd: 'X=1; printenv X; export X; printenv X', out: '1', note: 'Пока X не экспортирована, printenv её не видит. После export — видит.' },
      ],
      confuse: [
        { a: ['X=1', 'переменная только для этой оболочки'], b: ['export X=1', 'видна и запущенным программам'], rule: 'Нужно программе — export.' },
        { a: ['printenv HOME', 'имя без $'], b: ['echo $HOME', 'значение через $'], rule: 'printenv получает имя, echo — уже подставленное значение.' },
      ],
      errors: [{ msg: 'printenv X ничего не выводит', why: 'Переменная не экспортирована или не существует.' }],
      quiz: [
        { q: 'Чем export отличается от простого присваивания?', options: ['Ничем', 'Переменную видят запущенные программы', 'Переменная сохраняется навсегда', 'Удаляет переменную'], answer: 1, why: 'export передаёт переменную в окружение потомков.' },
        { q: 'Что хранит PATH?', options: ['Домашний каталог', 'Список каталогов, где искать программы', 'Пароль', 'Текущий каталог'], answer: 1, why: 'По PATH оболочка находит команды.' },
      ],
      tasks: [
        term('s11-1-1', 'repeat', 'Выведите значение переменной окружения HOME командой printenv.', { checks: [{ cmd: 'printenv\\s+HOME' }, { last: '^/home/learner$' }], hints: ['printenv HOME'], solution: ['printenv HOME'] }),
        term('s11-1-2', 'do', 'Найдите в окружении все переменные, имя или значение которых содержит HOME.', { checks: [{ cmd: '(env|printenv)\\s*\\|\\s*grep' }, { out: '^HOME=/home/learner$' }], hints: ['printenv | grep HOME'], solution: ['printenv | grep HOME'] }),
        pick('s11-1-3', 'predict', 'Что выведет последняя команда?', ['msk', 'Ничего', 'TOWN', 'Ошибку'], 1, 'TOWN не экспортирована, printenv её не видит.', 'TOWN=msk; printenv TOWN'),
        term('s11-1-4', 'do', 'Создайте переменную окружения PROJECT=linux и проверьте её через printenv.', { checks: [{ cmd: '\\bexport\\b' }, { last: '^linux$' }], hints: ['export PROJECT=linux; printenv PROJECT'], solution: ['export PROJECT=linux', 'printenv PROJECT'] }),
        term('s11-1-5', 'fix', 'Переменная создана, но программы её не видят. Исправьте, чтобы printenv COLOR показала red.', { broken: 'COLOR=red; printenv COLOR', checks: [{ last: '^red$' }, { cmd: 'export' }], hints: ['Нужно экспортировать переменную.'], solution: ['export COLOR=red', 'printenv COLOR'] }),
        pick('s11-1-6', 'choose', 'Какая переменная задаёт язык сообщений программ?', ['LANG', 'SHELL', 'TERM', 'USER'], 0, 'LANG — язык и кодировка.'),
        term('s11-1-7', 'do', 'Удалите переменную EDITOR и убедитесь, что echo $EDITOR печатает пустую строку.', { checks: [{ cmd: 'unset\\s+EDITOR' }, { last: '^$' }], hints: ['unset EDITOR; echo $EDITOR'], solution: ['unset EDITOR', 'echo $EDITOR'] }),
        term('s11-1-8', 'do', 'Посмотрите все переменные оболочки командой set, найдя в ней строку с PS1.', { checks: [{ cmd: 'set\\s*\\|\\s*grep\\s+PS1' }, { out: '^PS1=' }], hints: ['set | grep PS1'], solution: ['set | grep PS1'] }),
        pick('s11-1-9', 'predict', 'Что выведет команда?', ['/home/learner', 'HOME', '$HOME', 'Ошибку'], 0, 'printenv печатает значение переменной.', 'printenv HOME'),
      ],
    },
    {
      id: 'startup',
      title: 'Файлы запуска: ~/.profile и ~/.bashrc',
      lead: 'Почему псевдоним ll работает в каждом новом окне? Потому что при запуске bash читает файлы настроек. Где что лежит — важно знать, чтобы ваши настройки не терялись.',
      model: [
        'Есть два вида сеансов. **Входной** (login) — когда вы входите в систему (по ssh, на консоли): bash читает `/etc/profile`, затем `~/.profile`. **Невходной** — новое окно терминала: bash читает `~/.bashrc`.',
        'В Ubuntu `~/.profile` сам вызывает `~/.bashrc`, поэтому на практике **почти всё пишут в ~/.bashrc**: псевдонимы, функции, переменные, вид приглашения.',
        'Системные настройки для всех пользователей лежат в `/etc` (`/etc/profile`, `/etc/bash.bashrc`). Личные — в домашнем каталоге, файлы скрытые (с точкой): `ls -a ~`.',
        'Изменения в ~/.bashrc вступают в силу в **новом** окне. Чтобы применить их сразу в текущем, выполните `source ~/.bashrc` (или короче `. ~/.bashrc`).',
      ],
      syntax: { synopsis: 'source ~/.bashrc   . ~/.bashrc', options: [['~/.bashrc', 'настройки каждого окна', 'псевдонимы, функции, PS1'], ['~/.profile', 'настройки входа', 'PATH, переменные окружения'], ['/etc/profile', 'для всех пользователей', 'системные (правит root)'], ['source файл', 'выполнить в текущей оболочке', 'применить без перезапуска']] },
      examples: [
        { title: 'Какие файлы настроек есть', cmd: 'ls -a ~', out: '.bash_logout', note: '.bashrc, .profile и .bash_logout — ваши файлы запуска.' },
        { title: 'Что внутри .bashrc', cmd: 'cat ~/.bashrc', out: '# ~/.bashrc: executed by bash(1) for non-login shells.', note: 'Здесь видно, откуда берётся псевдоним ll.' },
      ],
      confuse: [
        { a: ['~/.bashrc', 'каждое новое окно терминала'], b: ['~/.profile', 'вход в систему'], rule: 'Не знаете куда — пишите в ~/.bashrc.' },
        { a: ['bash ~/.bashrc', 'выполнит в ДОЧЕРНЕЙ оболочке — изменения пропадут'], b: ['source ~/.bashrc', 'выполнит в ТЕКУЩЕЙ'], rule: 'Чтобы применить настройки, нужен source.' },
      ],
      errors: [{ msg: 'Добавил псевдоним в .bashrc, а он не работает', why: 'Окно было открыто раньше. Выполните source ~/.bashrc.' }],
      quiz: [
        { q: 'Какой файл читает новое окно терминала в Ubuntu?', options: ['/etc/passwd', '~/.bashrc', '~/.history', '/bin/bash'], answer: 1, why: 'Невходная интерактивная оболочка читает ~/.bashrc.' },
        { q: 'Как применить изменения .bashrc без нового окна?', options: ['bash ~/.bashrc', 'source ~/.bashrc', 'cat ~/.bashrc', 'chmod +x ~/.bashrc'], answer: 1, why: 'source выполняет файл в текущей оболочке.' },
      ],
      tasks: [
        term('s11-2-1', 'repeat', 'Выведите содержимое файла ~/.bashrc.', { checks: [{ cmd: 'cat\\s+~/\\.bashrc|cat\\s+/home/learner/\\.bashrc|cat\\s+\\.bashrc' }, { out: 'alias ll=' }], hints: ['cat ~/.bashrc'], solution: ['cat ~/.bashrc'] }),
        term('s11-2-2', 'do', 'Найдите в ~/.bashrc строки с псевдонимами (alias).', { checks: [{ cmd: 'grep\\s+alias' }, { out: "alias la='ls -A'" }], hints: ['grep alias ~/.bashrc'], solution: ['grep alias ~/.bashrc'] }),
        pick('s11-2-3', 'choose', 'Куда добавить свой псевдоним, чтобы он работал в каждом новом окне?', ['/etc/passwd', '~/.bashrc', '~/.bash_history', '/tmp'], 1, '~/.bashrc выполняется при открытии каждого окна.'),
        term('s11-2-4', 'do', 'Прочитайте ~/.profile и убедитесь, что он подключает .bashrc.', { checks: [{ cmd: 'cat\\s+~/\\.profile|less\\s+~/\\.profile|cat\\s+\\.profile' }, { out: '\\.bashrc' }], hints: ['cat ~/.profile'], solution: ['cat ~/.profile'] }),
        pick('s11-2-5', 'predict', 'Вы дописали alias gs=\'git status\' в ~/.bashrc в уже открытом окне. Что будет при вводе gs?', ['Работает', 'command not found — файл ещё не перечитан', 'Ошибка синтаксиса', 'Откроется .bashrc'], 1, 'Нужно source ~/.bashrc или новое окно.'),
        term('s11-2-6', 'do', "Допишите в ~/.bashrc псевдоним gs='ls -la' и примените файл без нового окна.", { checks: [{ file: '/home/learner/.bashrc', has: "alias gs='ls -la'" }, { alias: 'gs', has: 'ls -la' }], hints: ['>> дописывает; source применяет.'], solution: ["echo \"alias gs='ls -la'\" >> ~/.bashrc", 'source ~/.bashrc'] }),
        term('s11-2-7', 'fix', 'После изменения .bashrc псевдонимы так и не появились. Исправьте способ применения.', { files: undefined, broken: 'bash ~/.bashrc', checks: [{ cmd: '^\\s*(source|\\.)\\s+~/\\.bashrc' }], hints: ['bash запускает дочернюю оболочку, изменения исчезают вместе с ней.'], solution: ['source ~/.bashrc'] }),
        pick('s11-2-8', 'choose', 'Нужно изменить настройку для ВСЕХ пользователей системы. Где?', ['~/.bashrc', '/etc/profile или /etc/bash.bashrc', '~/.profile', '/tmp/profile'], 1, 'Общие настройки — в /etc.'),
        term('s11-2-9', 'do', 'Перед правкой сделайте резервную копию ~/.bashrc под именем ~/.bashrc.bak.', { checks: [{ file: '/home/learner/.bashrc.bak', has: 'alias ll=' }], hints: ['cp ~/.bashrc ~/.bashrc.bak (или cp ~/.bashrc{,.bak})'], solution: ['cp ~/.bashrc ~/.bashrc.bak'] }),
      ],
    },
    {
      id: 'path',
      title: 'PATH: где оболочка ищет программы',
      lead: 'Почему ls запускается просто по имени, а ваш скрипт — только как ./script? Ответ — переменная PATH.',
      model: [
        '`PATH` — список каталогов через двоеточие. Когда вы вводите имя команды, bash ищет файл с таким именем в каждом из этих каталогов **по порядку** и запускает первый найденный.',
        'Текущего каталога в PATH нет — из соображений безопасности. Поэтому свой скрипт запускают как `./script.sh` (явный путь).',
        'Чтобы запускать свои программы по имени, добавьте их каталог: `export PATH=$PATH:$HOME/bin` — к старому значению дописывается новый каталог. Чтобы это действовало всегда, строку кладут в ~/.bashrc или ~/.profile.',
        'В Ubuntu каталог `~/bin` уже прописан в PATH (если он существует) — достаточно создать его и положить туда скрипт.',
      ],
      syntax: { synopsis: 'echo $PATH   export PATH=$PATH:каталог   which имя', options: [['echo $PATH', 'показать список каталогов', 'почему команда не находится'], ['export PATH=$PATH:$HOME/tools', 'добавить каталог в конец', 'свои программы'], ['which имя', 'какой файл запустится', 'проверка'], ['./script', 'запуск из текущего каталога', 'без изменения PATH']] },
      examples: [
        { title: 'Список каталогов', cmd: 'echo $PATH', out: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games', note: 'Каталоги перечислены через двоеточие; поиск идёт слева направо.' },
        { title: 'Откуда команда', cmd: 'which ls', out: '/usr/bin/ls', note: 'ls найдена в /usr/bin.' },
      ],
      confuse: [
        { a: ['export PATH=$PATH:/x', 'добавить к старому'], b: ['export PATH=/x', 'заменить целиком — ls, cp перестанут находиться'], rule: 'Всегда начинайте с $PATH:.' },
        { a: ['script.sh', 'ищется в PATH'], b: ['./script.sh', 'запуск из текущего каталога'], rule: 'Текущего каталога в PATH нет.' },
      ],
      errors: [{ msg: 'bash: ls: command not found (после правки PATH)', why: 'PATH перезаписан без $PATH. Откройте новое окно или верните: export PATH=/usr/local/bin:/usr/bin:/bin.' }, { msg: 'bash: myscript: command not found', why: 'Каталог скрипта не в PATH. Запустите ./myscript или добавьте каталог.' }],
      quiz: [
        { q: 'Почему скрипт в текущем каталоге запускают как ./script?', options: ['Так быстрее', 'Текущего каталога нет в PATH', 'Иначе нет прав', 'Это обязательно для bash'], answer: 1, why: 'Поиск по имени идёт только по PATH.' },
        { q: 'Как правильно добавить каталог в PATH?', options: ['export PATH=/opt/bin', 'export PATH=$PATH:/opt/bin', 'PATH+/opt/bin', 'set PATH /opt/bin'], answer: 1, why: 'Сохраняем старое значение и дописываем.' },
      ],
      tasks: [
        term('s11-3-1', 'repeat', 'Покажите содержимое переменной PATH.', { checks: [{ cmd: 'PATH' }, { last: '/usr/bin' }], hints: ['echo $PATH'], solution: ['echo $PATH'] }),
        term('s11-3-2', 'do', 'Скрипт hi лежит в ~/tools. Добавьте этот каталог в PATH и запустите hi просто по имени.', { files: { '/home/learner/tools/hi': { c: '#!/bin/bash\necho привет из tools\n', x: true } }, checks: [{ out: '^привет из tools$' }, { cmd: '^\\s*hi\\s*$' }], hints: ['export PATH=$PATH:$HOME/tools', 'Затем hi.'], solution: ['export PATH=$PATH:$HOME/tools', 'hi'] }),
        pick('s11-3-3', 'predict', 'Что случится после этой команды?', ['Ничего', 'Команды вроде ls перестанут находиться', 'Добавится /opt/bin', 'Ошибка синтаксиса'], 1, 'PATH заменён целиком, системных каталогов в нём больше нет.', 'export PATH=/opt/bin'),
        term('s11-3-4', 'fix', 'Команда должна добавить ~/tools в PATH, но затирает весь список. Наберите правильную и проверьте, что ls по-прежнему работает.', { files: { '/home/learner/tools/': { dir: true } }, broken: 'export PATH=$HOME/tools', checks: [{ var: 'PATH', eq: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games:/home/learner/tools' }, { cmd: '^\\s*ls' }], hints: ['Начните значение с $PATH:'], solution: ['export PATH=$PATH:$HOME/tools', 'ls'] }),
        term('s11-3-5', 'do', 'Сделайте свою команду: создайте ~/bin, положите туда скрипт projects/scripts/hello.sh под именем hello и запустите его по имени с аргументом мир.', { checks: [{ file: '/home/learner/bin/hello', exists: true }, { out: '^Привет, мир$' }], hints: ['mkdir -p ~/bin; cp …; hello мир', '~/bin уже есть в PATH.'], solution: ['mkdir -p ~/bin', 'cp projects/scripts/hello.sh ~/bin/hello', 'hello мир'] }),
        pick('s11-3-6', 'choose', 'В PATH есть /usr/local/bin и /usr/bin, и в обоих лежит программа tool. Какая запустится?', ['Из /usr/bin', 'Из того каталога, что раньше в PATH', 'Обе', 'Ошибка'], 1, 'Поиск идёт слева направо.'),
        term('s11-3-7', 'do', 'Узнайте, какой файл запустится по команде cp.', { checks: [{ cmd: 'which\\s+cp|type\\s+cp' }, { out: '/usr/bin/cp' }], hints: ['which cp'], solution: ['which cp'] }),
        term('s11-3-8', 'do', 'Чтобы ~/tools был в PATH всегда, допишите строку export PATH=$PATH:$HOME/tools в ~/.bashrc (сохранив $ буквально).', { checks: [{ file: '/home/learner/.bashrc', has: 'export PATH=$PATH:$HOME/tools' }], hints: ['Одинарные кавычки сохранят $ буквально.'], solution: ["echo 'export PATH=$PATH:$HOME/tools' >> ~/.bashrc"] }),
        pick('s11-3-9', 'predict', 'В текущем каталоге есть исполняемый файл build. Что ответит bash на команду build?', ['Запустит его', 'command not found', 'Permission denied', 'Покажет содержимое'], 1, 'Текущего каталога нет в PATH: нужно ./build.', 'build'),
      ],
    },
  ],
  scenario: {
    title: 'Своё рабочее окружение',
    intro: 'Настройте среду так, чтобы ваши инструменты были под рукой в каждом новом окне.',
    files: { '/home/learner/tools/backup': { c: '#!/bin/bash\necho резервная копия готова\n', x: true } },
    steps: [
      { goal: 'Сделайте резервную копию ~/.bashrc в ~/.bashrc.bak.', checks: [{ file: '/home/learner/.bashrc.bak', exists: true }], hint: 'cp', solution: ['cp ~/.bashrc ~/.bashrc.bak'] },
      { goal: 'Допишите в ~/.bashrc строку, добавляющую ~/tools в PATH (с $ буквально).', checks: [{ file: '/home/learner/.bashrc', has: 'PATH=$PATH:$HOME/tools' }], hint: "echo 'export PATH=$PATH:$HOME/tools' >> ~/.bashrc", solution: ["echo 'export PATH=$PATH:$HOME/tools' >> ~/.bashrc"] },
      { goal: 'Допишите туда же переменную окружения EDITOR=vim (export).', checks: [{ file: '/home/learner/.bashrc', has: 'export EDITOR=vim' }], hint: "echo 'export EDITOR=vim' >> ~/.bashrc", solution: ["echo 'export EDITOR=vim' >> ~/.bashrc"] },
      { goal: 'Примените файл и запустите backup просто по имени.', checks: [{ out: '^резервная копия готова$' }, { var: 'EDITOR', eq: 'vim' }], hint: 'source ~/.bashrc; backup', solution: ['source ~/.bashrc', 'backup'] },
    ],
  },
}
