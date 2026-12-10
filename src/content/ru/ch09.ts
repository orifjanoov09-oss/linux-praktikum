import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'

const SCRIPT: FsSpec = { '/home/learner/run.sh': '#!/bin/bash\necho работает\n', '/home/learner/secret.txt': 'пароль от wifi\n' }

export const ch09: Chapter = {
  id: 9, book: 'shotts', title: 'Права доступа', ref: { url: BOOK },
  summary: 'Владельцы и группы, права rwx, chmod в символьной и числовой форме, umask, особые биты, sudo, su и chown.',
  topics: [
    {
      id: 'perm-model',
      title: 'Модель прав: владелец, группа, остальные',
      lead: 'Linux изначально многопользовательская система. Права решают, кто может читать, менять и запускать каждый файл.',
      model: [
        'У каждого файла есть **владелец** (пользователь) и **группа**. Все остальные пользователи — это «**остальные**» (others). Для каждой из трёх категорий задаётся свой набор прав.',
        'Права: **r** (read) — читать, **w** (write) — изменять, **x** (execute) — запускать как программу. В `ls -l` это девять символов после типа: `rwx r-x r--` — тройки для владельца, группы и остальных. Дефис означает «права нет».',
        'Для **каталога** смысл немного другой: r — видеть список имён, w — создавать и удалять файлы внутри, x — входить в каталог (cd) и обращаться к файлам в нём.',
        '`id` показывает ваш идентификатор и группы. Файл, к которому вам нельзя, отвечает «Permission denied» — например, `/etc/shadow` с хешами паролей читает только root.',
      ],
      syntax: { synopsis: 'ls -l файл   id   groups', options: [['r', 'чтение (файл) / список имён (каталог)', 'cat, ls'], ['w', 'изменение / создание и удаление внутри', 'редактировать, rm в каталоге'], ['x', 'запуск / вход в каталог', './script, cd'], ['id', 'кто я и в каких группах', 'понять, почему нет доступа']] },
      examples: [
        { title: 'Кто я', cmd: 'id', out: 'uid=1000(learner) gid=1000(learner) groups=1000(learner),27(sudo),100(users)', note: 'Вы в группе sudo — значит, можете выполнять команды от имени администратора.' },
        { title: 'Права скрипта', cmd: 'ls -l projects/scripts/hello.sh', out: '-rwxr-xr-x 1 learner users', note: 'Владелец: rwx — всё. Группа и остальные: r-x — читать и запускать, менять нельзя.' },
        { title: 'Закрытый файл', cmd: 'cat /etc/shadow', out: 'cat: /etc/shadow: Permission denied', note: 'Права rw-r----- и владелец root: остальным не положено ничего.' },
      ],
      confuse: [
        { a: ['x у файла', 'можно запустить'], b: ['x у каталога', 'можно войти (cd)'], rule: 'Для каталогов x — «проход».' },
        { a: ['w у файла', 'менять содержимое'], b: ['w у каталога', 'создавать и удалять файлы внутри'], rule: 'Удалить файл можно, если есть w у каталога, даже без w у самого файла.' },
      ],
      errors: [{ msg: 'Permission denied', why: 'У вашей категории (владелец/группа/остальные) нет нужного права. Смотрите ls -l и id.' }],
      quiz: [
        { q: 'Что означают права r-x для группы?', options: ['Читать и менять', 'Читать и запускать', 'Только запускать', 'Ничего'], answer: 1, why: 'r — чтение, x — запуск, w нет.' },
        { q: 'В правах -rw-r----- кто может читать файл?', options: ['Все', 'Владелец и группа', 'Только владелец', 'Только остальные'], answer: 1, why: 'Владелец rw-, группа r--, остальные ---.' },
      ],
      tasks: [
        pick('s9-1-1', 'predict', 'Права файла: -rw-r--r--. Что может сделать посторонний пользователь?', ['Читать', 'Читать и менять', 'Запускать', 'Ничего'], 0, 'Третья тройка r-- — только чтение.'),
        term('s9-1-2', 'repeat', 'Узнайте свой идентификатор пользователя и список групп.', { checks: [{ cmd: '^\\s*id\\b' }, { out: 'uid=1000\\(learner\\)' }], hints: ['id'], solution: ['id'] }),
        term('s9-1-3', 'do', 'Посмотрите права файла /etc/shadow.', { checks: [{ cmd: 'ls\\s+-\\w*l\\w*\\s+/etc/shadow' }, { out: '-rw-r----- 1 root root' }], hints: ['ls -l /etc/shadow'], solution: ['ls -l /etc/shadow'] }),
        pick('s9-1-4', 'predict', 'Права /etc/shadow: -rw-r----- root root. Что ответит cat /etc/shadow для learner?', ['Покажет файл', 'Permission denied', 'Пусто', 'Попросит пароль'], 1, 'learner не владелец и не в группе root — для «остальных» прав нет.', 'cat /etc/shadow'),
        pick('s9-1-5', 'choose', 'Какое право нужно у КАТАЛОГА, чтобы перейти в него командой cd?', ['r', 'w', 'x', 'никакое'], 2, 'x у каталога — право прохода.'),
        term('s9-1-6', 'do', 'Выясните, в каких группах вы состоите, командой groups.', { checks: [{ cmd: '^\\s*groups' }, { out: 'sudo' }], hints: ['groups'], solution: ['groups'] }),
        pick('s9-1-7', 'predict', 'Строка: drwx------ 2 alice alice dir. Сможет ли learner выполнить ls dir?', ['Да', 'Нет: у остальных нет прав', 'Только с -a', 'Только просмотреть имена'], 1, 'Для «остальных» права ---.'),
        term('s9-1-8', 'do', 'Убедитесь, что в домашний каталог пользователя root заглянуть нельзя (ls /root).', { checks: [{ cmd: 'ls\\s+/root' }, { out: 'Permission denied' }], hints: ['ls /root'], solution: ['ls /root'] }),
        pick('s9-1-9', 'choose', 'У файла нет права w, но у каталога, где он лежит, w есть. Можно ли удалить файл?', ['Нет', 'Да: удаление — операция над каталогом', 'Только root', 'Только переименовать'], 1, 'Удаление меняет каталог, поэтому решает w у каталога (rm лишь спросит подтверждение).'),
      ],
    },
    {
      id: 'chmod',
      title: 'chmod: символьная и числовая форма',
      lead: 'chmod меняет права. Есть две записи: словами (u+x) — удобно точечно поправить, числами (755) — сразу задать всё целиком.',
      model: [
        '**Символьная форма:** кому (`u` владелец, `g` группа, `o` остальные, `a` все) + действие (`+` добавить, `-` убрать, `=` установить ровно) + права (`r w x`). Примеры: `chmod u+x run.sh`, `chmod go-w file`, `chmod a=r file`. Несколько правил через запятую: `chmod u+x,g-w f`.',
        '**Числовая форма:** каждая тройка — сумма чисел: r=4, w=2, x=1. `7` = rwx, `6` = rw-, `5` = r-x, `4` = r--, `0` = ---. Три цифры — владелец, группа, остальные: `755` = rwxr-xr-x, `644` = rw-r--r--, `600` = rw-------.',
        'Частые значения: **755** — скрипты и каталоги, **644** — обычные файлы, **600** — личные секреты, **700** — личный каталог.',
        'Менять права может только **владелец** файла (или root). `-R` — рекурсивно для каталога со всем содержимым.',
      ],
      syntax: { synopsis: 'chmod права файл…   chmod -R права каталог', options: [['chmod u+x f', 'добавить запуск владельцу', 'сделать скрипт исполняемым'], ['chmod go-rwx f', 'отнять всё у группы и остальных', 'закрыть файл'], ['chmod 755 f', 'rwxr-xr-x', 'скрипты, каталоги'], ['chmod 644 f', 'rw-r--r--', 'обычные файлы'], ['chmod 600 f', 'rw-------', 'секреты, ключи']] },
      examples: [
        { title: 'Числами', cmd: 'touch f1; chmod 600 f1; ls -l f1', out: '-rw------- 1 learner users', note: '6 = r+w для владельца, 0 для остальных.' },
        { title: 'Словами', cmd: 'touch f2; chmod u+x,g+w f2; ls -l f2', out: '-rwxrw-r--', note: 'Из 644 стало: владельцу добавили x, группе — w.' },
        { title: 'Чужой файл', cmd: 'chmod 777 /etc/hostname', out: "chmod: changing permissions of '/etc/hostname': Operation not permitted", note: 'Менять права может только владелец.' },
      ],
      confuse: [
        { a: ['chmod +x f', 'добавить x всем (a)'], b: ['chmod u+x f', 'только владельцу'], rule: 'Без указания «кому» действие применяется ко всем.' },
        { a: ['chmod g=r f', 'у группы станет ровно r'], b: ['chmod g+r f', 'добавить r, остальное не трогать'], rule: '= заменяет, + и - правят.' },
      ],
      errors: [{ msg: "chmod: changing permissions of 'x': Operation not permitted", why: 'Вы не владелец файла. Нужен sudo.' }, { msg: "chmod: invalid mode: '8'", why: 'Цифры прав только от 0 до 7.' }],
      quiz: [
        { q: 'Какой числовой режим соответствует rwxr-xr-x?', options: ['644', '755', '777', '700'], answer: 1, why: '7=rwx, 5=r-x, 5=r-x.' },
        { q: 'Что делает chmod go-w file?', options: ['Добавляет запись группе и остальным', 'Убирает запись у группы и остальных', 'Убирает всё', 'Делает файл исполняемым'], answer: 1, why: 'g и o, действие -, право w.' },
      ],
      tasks: [
        pick('s9-2-1', 'predict', 'Какие права будут у файла после команды?', ['rwxr-xr-x', 'rw-r--r--', 'rwx------', 'rw-------'], 3, '6 = rw-, 0 = ---.', 'chmod 600 file'),
        term('s9-2-2', 'repeat', 'Сделайте скрипт run.sh исполняемым для владельца.', { files: SCRIPT, checks: [{ file: '/home/learner/run.sh', mode: '744' }], hints: ['chmod u+x run.sh'], solution: ['chmod u+x run.sh'] }),
        term('s9-2-3', 'do', 'Закройте secret.txt от всех, кроме владельца (чтение и запись владельцу), числовым режимом.', { files: SCRIPT, checks: [{ file: '/home/learner/secret.txt', mode: '600' }], hints: ['6 для владельца, 0 для остальных.'], solution: ['chmod 600 secret.txt'] }),
        term('s9-2-4', 'do', 'Сделайте run.sh исполняемым и запустите его как ./run.sh.', { files: SCRIPT, checks: [{ out: '^работает$' }], hints: ['chmod +x run.sh, затем ./run.sh'], solution: ['chmod +x run.sh', './run.sh'] }),
        pick('s9-2-5', 'choose', 'Какой режим обычно ставят на скрипт, который могут запускать все, но менять только владелец?', ['777', '755', '644', '600'], 1, 'rwxr-xr-x.'),
        term('s9-2-6', 'fix', 'Скрипт не запускается: «Permission denied». Исправьте права и запустите его.', { files: SCRIPT, broken: './run.sh', checks: [{ out: '^работает$' }], hints: ['Нет права x.'], solution: ['chmod u+x run.sh', './run.sh'] }),
        term('s9-2-7', 'do', 'Уберите у группы и остальных право записи на все файлы каталога shared рекурсивно.', { files: { '/home/learner/shared/a.txt': { c: 'a', m: 0o666 }, '/home/learner/shared/sub/b.txt': { c: 'b', m: 0o666 } }, checks: [{ file: '/home/learner/shared/a.txt', mode: '644' }, { file: '/home/learner/shared/sub/b.txt', mode: '644' }, { cmd: '-R' }], hints: ['chmod -R go-w shared'], solution: ['chmod -R go-w shared'] }),
        pick('s9-2-8', 'predict', 'Файл был rw-r--r--. Какие права после chmod g=rw,o= file?', ['rw-rw----', 'rw-rw-r--', 'rw-r-----', 'rwxrw----'], 0, 'g стало ровно rw, у o — пусто.', 'chmod g=rw,o= file'),
        term('s9-2-9', 'do', 'Создайте каталог private и сделайте его доступным только вам (rwx владельцу, ничего остальным).', { checks: [{ file: '/home/learner/private', is: 'dir', mode: '700' }], hints: ['mkdir private; chmod 700 private'], solution: ['mkdir private', 'chmod 700 private'] }),
        term('s9-2-10', 'fix', 'Нужно дать группе право чтения файла report.txt, не меняя остальные права, но команда стирает лишнее. Исправьте.', { files: { '/home/learner/report.txt': { c: 'r', m: 0o600 } }, broken: 'chmod g=r report.txt', checks: [{ file: '/home/learner/report.txt', mode: '640' }, { cmd: 'chmod\\s+(g\\+r|640)' }], hints: ['= заменяет набор полностью. Нужно добавить.'], solution: ['chmod g+r report.txt'] }),
      ],
    },
    {
      id: 'umask',
      title: 'umask и особые права',
      lead: 'Откуда у нового файла права 644? Их определяет маска umask. А в ls -l иногда встречаются загадочные s и t — это особые биты.',
      model: [
        'Новые файлы создаются с правами **666** (rw-rw-rw-), каталоги — **777**. Из них **вычитаются** биты маски `umask`. Обычная маска **0022** убирает w у группы и остальных: файлы получают 644, каталоги — 755.',
        '`umask` без аргументов показывает маску, `umask 077` — устанавливает: новые файлы будут 600, каталоги 700 (только вы). Маска действует до конца сеанса.',
        'Особые биты: **setuid** (`s` в правах владельца, например у `/usr/bin/passwd`) — программа запускается с правами своего владельца; **setgid** — с правами группы; **sticky bit** (`t` у каталога `/tmp`) — удалять файлы в общем каталоге может только их владелец.',
        'Числами особые биты — четвёртая цифра спереди: 4000 setuid, 2000 setgid, 1000 sticky. `chmod 1777 dir` — общий каталог как /tmp.',
      ],
      syntax: { synopsis: 'umask [маска]   chmod +t каталог   chmod u+s программа', options: [['umask', 'показать маску', 'понять права новых файлов'], ['umask 077', 'новые файлы только для вас', 'работа с секретами'], ['t (sticky)', 'удалять может только владелец', '/tmp и общие каталоги'], ['s (setuid)', 'запуск с правами владельца', 'passwd']] },
      examples: [
        { title: 'Маска', cmd: 'umask', out: '0022', note: '666 − 022 = 644 для файлов, 777 − 022 = 755 для каталогов.' },
        { title: 'Sticky bit у /tmp', cmd: 'ls -ld /tmp', out: 'drwxrwxrwt', note: 'Писать могут все (rwx у остальных), но t не даёт удалять чужие файлы.' },
      ],
      confuse: [
        { a: ['umask 022', 'файлы 644'], b: ['umask 077', 'файлы 600'], rule: 'Маска — то, что ОТНИМАЕТСЯ.' },
        { a: ['t у каталога', 'чужие файлы не удалить'], b: ['s у программы', 'запуск с правами владельца'], rule: 's — для программ, t — для общих каталогов.' },
      ],
      errors: [{ msg: 'Новый файл получил неожиданные права', why: 'Проверьте umask: кто-то мог изменить маску.' }],
      quiz: [
        { q: 'umask 027. Какие права у нового файла?', options: ['640', '644', '750', '600'], answer: 0, why: '666 − 027 = 640 (rw-r-----).' },
        { q: 'Зачем у /tmp буква t?', options: ['Временный каталог', 'Чтобы чужие файлы нельзя было удалить', 'Только для root', 'Файлы удаляются при перезагрузке'], answer: 1, why: 'Sticky bit защищает файлы владельцев в общем каталоге.' },
      ],
      tasks: [
        term('s9-3-1', 'repeat', 'Покажите текущую маску umask.', { checks: [{ cmd: '^\\s*umask\\s*$' }, { last: '^0022$' }], hints: ['umask'], solution: ['umask'] }),
        pick('s9-3-2', 'predict', 'Маска 0022. Какие права получит новый файл после touch?', ['666', '644', '755', '600'], 1, '666 − 022 = 644.', 'touch new.txt'),
        term('s9-3-3', 'do', 'Установите umask 077 и создайте файл private.txt — он должен получить права 600.', { checks: [{ file: '/home/learner/private.txt', mode: '600' }], hints: ['umask 077; touch private.txt'], solution: ['umask 077', 'touch private.txt'] }),
        term('s9-3-4', 'do', 'Убедитесь, что у каталога /tmp установлен sticky bit (одна строка о самом каталоге).', { checks: [{ cmd: 'ls\\s+-\\w*d\\w*\\s+/tmp|ls\\s+-l\\s+-d\\s+/tmp' }, { out: 'drwxrwxrwt' }], hints: ['ls -ld /tmp'], solution: ['ls -ld /tmp'] }),
        pick('s9-3-5', 'choose', 'Нужно, чтобы все создаваемые в этом сеансе файлы были видны только вам. Что выполнить?', ['chmod 600 *', 'umask 077', 'umask 000', 'chown learner'], 1, 'Маска влияет на все новые файлы.'),
        term('s9-3-6', 'do', 'Создайте общий каталог shared с правами как у /tmp: всем rwx и sticky bit.', { checks: [{ file: '/home/learner/shared', is: 'dir', mode: '1777' }], hints: ['chmod 1777 shared'], solution: ['mkdir shared', 'chmod 1777 shared'] }),
        pick('s9-3-7', 'predict', 'Маска 0027. Какие права у нового каталога?', ['750', '755', '770', '700'], 0, '777 − 027 = 750.', 'mkdir dir'),
        term('s9-3-8', 'fix', 'Нужно, чтобы новые файлы получали права 640, но маска задана неверно. Установите правильную и создайте файл log.txt.', { broken: 'umask 640', checks: [{ file: '/home/learner/log.txt', mode: '640' }], hints: ['umask — то, что отнимается, а не итоговые права.', '666 − ? = 640'], solution: ['umask 027', 'touch log.txt'] }),
        pick('s9-3-9', 'choose', 'В правах программы стоит -rwsr-xr-x. Что означает s?', ['Программа скрыта', 'Запускается с правами владельца (setuid)', 'Sticky bit', 'Символическая ссылка'], 1, 's на месте x владельца — setuid.'),
      ],
    },
    {
      id: 'sudo-chown',
      title: 'sudo, su и chown',
      lead: 'Обычной работе права администратора не нужны. Но иногда нужно установить программу или поменять системный файл — для этого есть sudo.',
      model: [
        '`sudo команда` выполняет одну команду от имени **root**. Спросит **ваш** пароль (не пароль root) и запомнит его на несколько минут. Работает, только если вы в группе sudo.',
        '`su -` полностью переключает вас на другого пользователя (по умолчанию root) — приглашение меняется на `#`. `exit` возвращает обратно. В Ubuntu предпочитают sudo: каждое действие видно и записывается в журнал.',
        '`chown пользователь файл` меняет владельца, `chown пользователь:группа файл` — и группу. Менять владельца может только root, поэтому почти всегда это `sudo chown`. `chgrp` меняет только группу.',
        'Правило безопасности: не работайте под root постоянно. Используйте sudo для отдельных команд и проверяйте их перед Enter.',
      ],
      syntax: { synopsis: 'sudo команда   su [-] [пользователь]   chown [-R] владелец[:группа] файл', options: [['sudo cmd', 'одна команда от root', 'установка, системные файлы'], ['sudo -l', 'что вам разрешено', 'проверить права'], ['su -', 'стать root', 'долгая админ-работа (редко)'], ['chown u:g f', 'сменить владельца и группу', 'передать файл другому пользователю']] },
      examples: [
        { title: 'От имени root', cmd: 'sudo whoami', note: 'Спросит пароль (здесь подойдёт любой) и напечатает root.' },
        { title: 'Владельца меняет root', cmd: 'touch f; chown root f', out: "chown: changing ownership of 'f': Operation not permitted", note: 'Без sudo нельзя. sudo chown root f — сработает.' },
      ],
      confuse: [
        { a: ['sudo команда', 'одна команда от root, ваш пароль'], b: ['su -', 'целый сеанс root, пароль root'], rule: 'В Ubuntu — sudo.' },
        { a: ['chmod', 'меняет права'], b: ['chown', 'меняет владельца'], rule: 'mod — режим, own — владелец.' },
      ],
      errors: [{ msg: 'learner is not in the sudoers file', why: 'Пользователь не в группе sudo — попросите администратора.' }, { msg: 'Operation not permitted (chown)', why: 'Нужен sudo.' }],
      quiz: [
        { q: 'Какой пароль спрашивает sudo в Ubuntu?', options: ['Пароль root', 'Ваш собственный', 'Никакой', 'Пароль группы'], answer: 1, why: 'sudo проверяет, что за клавиатурой именно вы.' },
        { q: 'Чем chown отличается от chmod?', options: ['Ничем', 'chown меняет владельца, chmod — права', 'chown быстрее', 'chmod только для каталогов'], answer: 1, why: 'own — владелец, mod — режим.' },
      ],
      tasks: [
        term('s9-4-1', 'repeat', 'Выполните whoami от имени администратора через sudo.', { checks: [{ cmd: 'sudo\\s+whoami' }, { out: '^root$' }], hints: ['sudo whoami (пароль — любой непустой).'], solution: ['sudo whoami'] }),
        pick('s9-4-2', 'predict', 'learner выполняет команду. Что будет?', ['Владельцем станет root', "chown: ... Operation not permitted", 'Попросит пароль', 'Файл удалится'], 1, 'Менять владельца может только root.', 'chown root notes.txt'),
        term('s9-4-3', 'do', 'Передайте файл Documents/report.txt во владение пользователю alice.', { checks: [{ file: '/home/learner/Documents/report.txt', owner: 'alice' }], hints: ['sudo chown alice …'], solution: ['sudo chown alice Documents/report.txt'] }),
        term('s9-4-4', 'do', 'Прочитайте /etc/shadow с правами администратора.', { checks: [{ cmd: 'sudo\\s+cat\\s+/etc/shadow' }, { out: 'root:' }], hints: ['sudo cat /etc/shadow'], solution: ['sudo cat /etc/shadow'] }),
        term('s9-4-5', 'fix', 'Нужно создать каталог /opt/tools, но команда отвечает Permission denied. Исправьте.', { broken: 'mkdir /opt/tools', checks: [{ file: '/opt/tools', is: 'dir' }], hints: ['Каталог /opt принадлежит root.'], solution: ['sudo mkdir /opt/tools'] }),
        pick('s9-4-6', 'choose', 'Нужно сменить у файла и владельца, и группу на alice. Что выбрать?', ['chmod alice f', 'sudo chown alice:alice f', 'sudo chgrp alice f', 'su alice f'], 1, 'chown владелец:группа.'),
        term('s9-4-7', 'do', 'Смените у Documents/notes.txt владельца на bob и группу на bob одной командой.', { checks: [{ file: '/home/learner/Documents/notes.txt', owner: 'bob' }, { cmd: 'chown\\s+bob:bob' }], hints: ['sudo chown bob:bob файл'], solution: ['sudo chown bob:bob Documents/notes.txt'] }),
        pick('s9-4-8', 'predict', 'После su - приглашение выглядит как root@linux:~#. Как вернуться к learner?', ['cd', 'exit', 'sudo learner', 'logout root'], 1, 'exit завершает сеанс root.'),
        term('s9-4-9', 'do', 'Посмотрите, какие команды вам разрешено выполнять через sudo.', { checks: [{ cmd: 'sudo\\s+-l' }, { out: 'may run the following' }], hints: ['sudo -l'], solution: ['sudo -l'] }),
      ],
    },
  ],
  scenario: {
    title: 'Общий проект для команды',
    intro: 'Вы готовите каталог проекта, где скрипты должны запускаться, а секреты — быть закрыты.',
    files: { '/home/learner/team/deploy.sh': '#!/bin/bash\necho деплой\n', '/home/learner/team/token.txt': { c: 'abc123\n', m: 0o644 } },
    steps: [
      { goal: 'Сделайте team/deploy.sh исполняемым для всех (режим 755) и запустите его.', checks: [{ file: '/home/learner/team/deploy.sh', mode: '755' }, { out: '^деплой$' }], hint: 'chmod 755; затем ./team/deploy.sh', solution: ['chmod 755 team/deploy.sh', './team/deploy.sh'] },
      { goal: 'Закройте team/token.txt: читать и писать — только владельцу.', checks: [{ file: '/home/learner/team/token.txt', mode: '600' }], hint: 'chmod 600', solution: ['chmod 600 team/token.txt'] },
      { goal: 'Передайте каталог team со всем содержимым пользователю alice (владелец и группа alice).', checks: [{ file: '/home/learner/team/deploy.sh', owner: 'alice' }, { file: '/home/learner/team', owner: 'alice' }], hint: 'sudo chown -R alice:alice team', solution: ['sudo chown -R alice:alice team'] },
    ],
  },
}
