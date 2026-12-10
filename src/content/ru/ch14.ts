import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch14: Chapter = {
  id: 14, book: 'shotts', title: 'Управление пакетами', ref: { url: BOOK },
  summary: 'Пакеты и репозитории, apt: найти, установить, обновить, удалить. dpkg: что установлено и какому пакету принадлежит файл.',
  topics: [
    {
      id: 'pkg-model',
      title: 'Пакеты и репозитории: поиск и сведения',
      lead: 'В Linux программы не скачивают с сайтов: их берут из репозитория — проверенного хранилища дистрибутива. Это безопаснее и проще обновлять.',
      model: [
        '**Пакет** — архив с программой, её файлами и описанием: версия, назначение, от каких других пакетов она зависит (**зависимости**). **Репозиторий** — сервер, где лежат тысячи пакетов для вашего дистрибутива.',
        'Есть два уровня инструментов. Низкий — **dpkg**: ставит и описывает отдельный .deb-файл, но сам не скачивает и не решает зависимости. Высокий — **apt**: находит пакет в репозитории, скачивает его вместе с зависимостями и вызывает dpkg.',
        'Список пакетов в репозиториях хранится локально. `sudo apt update` обновляет этот **список** (но не программы!). Делайте это перед установкой.',
        'Поиск: `apt search слово` — по названию и описанию. `apt show пакет` — подробности: версия, размер, описание, зависимости. Искать и читать можно без sudo — меняет систему только установка.',
      ],
      syntax: { synopsis: 'apt search слово   apt show пакет   sudo apt update', options: [['apt search', 'найти пакет', 'не знаете точного имени'], ['apt show', 'сведения о пакете', 'что это и какая версия'], ['sudo apt update', 'обновить список пакетов', 'перед установкой']] },
      examples: [
        { title: 'Найти пакет', cmd: 'apt search tree', out: 'tree/noble 2.1.1-2ubuntu3 amd64', note: 'Имя/выпуск, версия, архитектура, а ниже — описание.' },
        { title: 'Сведения', cmd: 'apt show tree', out: 'Package: tree', note: 'Версия, раздел, описание.' },
      ],
      confuse: [
        { a: ['apt update', 'обновить СПИСОК пакетов'], b: ['apt upgrade', 'обновить сами УСТАНОВЛЕННЫЕ программы'], rule: 'Сначала update, потом upgrade.' },
        { a: ['dpkg', 'низкий уровень: один .deb, без зависимостей'], b: ['apt', 'высокий: репозиторий, зависимости'], rule: 'Повседневно — apt.' },
      ],
      errors: [{ msg: 'E: Unable to locate package xyz', why: 'Нет такого пакета или устарел список: опечатка или нужен sudo apt update.' }],
      quiz: [
        { q: 'Что делает sudo apt update?', options: ['Обновляет все программы', 'Обновляет список доступных пакетов', 'Обновляет ядро', 'Удаляет старые пакеты'], answer: 1, why: 'Программы обновляет apt upgrade.' },
        { q: 'Чем apt лучше dpkg для установки?', options: ['Он быстрее', 'Сам скачивает пакет и его зависимости', 'Ему не нужен sudo', 'Ничем'], answer: 1, why: 'dpkg работает только с готовым файлом.' },
      ],
      tasks: [
        term('s14-1-1', 'repeat', 'Найдите в репозитории пакет со словом tree.', { checks: [{ cmd: 'apt(-cache)?\\s+search\\s+tree' }, { out: 'tree/noble' }], hints: ['apt search tree'], solution: ['apt search tree'] }),
        term('s14-1-2', 'do', 'Посмотрите подробные сведения о пакете htop.', { checks: [{ cmd: 'apt(-cache)?\\s+show\\s+htop' }, { out: 'Package: htop' }], hints: ['apt show htop'], solution: ['apt show htop'] }),
        pick('s14-1-3', 'choose', 'Вы хотите поставить программу, но список пакетов давно не обновлялся. Что сделать первым?', ['sudo apt upgrade', 'sudo apt update', 'apt show', 'dpkg -l'], 1, 'Свежий список — затем установка.'),
        term('s14-1-4', 'do', 'Обновите список пакетов (пароль sudo — любой).', { checks: [{ cmd: 'sudo\\s+apt(-get)?\\s+update' }, { out: 'Reading package lists... Done' }], hints: ['sudo apt update'], solution: ['sudo apt update'] }),
        pick('s14-1-5', 'predict', 'Что ответит команда без sudo?', ['Установит пакет', 'Ошибку доступа к lock-файлу: are you root?', 'Покажет сведения', 'Ничего'], 1, 'Установка меняет систему — нужны права root.', 'apt install tree'),
        term('s14-1-6', 'do', 'Найдите пакет для подсчёта ASCII-баннеров: ищите слово banner.', { checks: [{ cmd: 'apt\\s+search\\s+banner' }, { out: 'figlet' }], hints: ['apt search banner'], solution: ['apt search banner'] }),
        pick('s14-1-7', 'choose', 'Какая команда покажет версию пакета git в репозитории?', ['apt search git', 'apt show git', 'git --help', 'dpkg -S git'], 1, 'apt show — поле Version.'),
        term('s14-1-8', 'do', 'Найдите пакеты, связанные с JSON, и выясните версию пакета jq.', { checks: [{ cmd: 'apt\\s+search\\s+json' }, { cmd: 'apt\\s+show\\s+jq' }, { out: 'Version: 1\\.7' }], hints: ['apt search json; apt show jq'], solution: ['apt search json', 'apt show jq'] }),
        pick('s14-1-9', 'choose', 'Где безопаснее всего брать программы для Linux?', ['С любого сайта', 'Из репозитория дистрибутива', 'Из письма', 'С флешки друга'], 1, 'Пакеты репозитория проверены и подписаны.'),
      ],
    },
    {
      id: 'apt-install',
      title: 'Установка, обновление, удаление',
      lead: 'Установить программу — одна команда. Важно понимать, что именно происходит, и уметь убрать её за собой.',
      model: [
        '`sudo apt install пакет` скачивает пакет и всё, от чего он зависит, и устанавливает. Можно сразу несколько: `sudo apt install tree htop`. Ключ `-y` отвечает «да» на вопрос о подтверждении.',
        '`sudo apt upgrade` обновляет **все** установленные пакеты до версий из списка (поэтому перед ним — `apt update`). Обычный ритуал: `sudo apt update && sudo apt upgrade`.',
        '`sudo apt remove пакет` удаляет программу, оставляя её настройки. `sudo apt purge пакет` — вместе с настройками. `sudo apt autoremove` убирает зависимости, которые больше никому не нужны.',
        'Если команда не установлена, Ubuntu часто подсказывает: «Command \'tree\' not found, but can be installed with: sudo apt install tree». Это сообщение — готовый рецепт.',
      ],
      syntax: { synopsis: 'sudo apt install|remove|purge пакет   sudo apt upgrade   sudo apt autoremove', options: [['install', 'установить (с зависимостями)', 'нужна программа'], ['remove', 'удалить, настройки оставить', 'может, вернётесь'], ['purge', 'удалить с настройками', 'начисто'], ['upgrade', 'обновить всё установленное', 'регулярно'], ['autoremove', 'убрать ненужные зависимости', 'уборка']] },
      examples: [
        { title: 'Нет команды — подсказка', cmd: 'tree projects', out: "Command 'tree' not found, but can be installed with:", note: 'Ubuntu подсказывает, какой пакет поставить.' },
        { title: 'Установка', cmd: 'sudo apt install tree', out: 'The following NEW packages will be installed:', note: 'Скачивание, распаковка (Unpacking) и настройка (Setting up).' },
      ],
      confuse: [
        { a: ['apt remove', 'программа удалена, настройки остались'], b: ['apt purge', 'удалено всё, включая настройки'], rule: 'purge — «зачистить».' },
        { a: ['apt upgrade', 'обновить программы'], b: ['apt update', 'обновить список'], rule: 'update && upgrade.' },
      ],
      errors: [{ msg: 'are you root?', why: 'Забыли sudo.' }, { msg: 'Could not get lock /var/lib/dpkg/lock-frontend', why: 'Другая установка ещё идёт. Подождите.' }],
      quiz: [
        { q: 'Как обновить все установленные программы?', options: ['sudo apt update', 'sudo apt update && sudo apt upgrade', 'sudo apt install all', 'apt show'], answer: 1, why: 'Список, потом программы.' },
        { q: 'Чем purge отличается от remove?', options: ['Ничем', 'purge удаляет и настройки', 'purge быстрее', 'remove удаляет настройки'], answer: 1, why: 'remove оставляет конфигурацию.' },
      ],
      tasks: [
        term('s14-2-1', 'repeat', 'Установите пакет tree и покажите им дерево каталога projects.', { checks: [{ pkg: 'tree' }, { out: '2 directories, 5 files' }], hints: ['sudo apt install tree', 'tree projects'], solution: ['sudo apt install tree', 'tree projects'] }),
        term('s14-2-2', 'fix', 'Установка не проходит. Исправьте команду.', { broken: 'apt install htop', checks: [{ pkg: 'htop' }], hints: ['Установке нужны права root.'], solution: ['sudo apt install htop'] }),
        term('s14-2-3', 'do', 'Одной командой установите два пакета: cowsay и figlet. Затем выведите figlet привет.', { checks: [{ pkg: 'cowsay' }, { pkg: 'figlet' }, { cmd: '^\\s*figlet\\b' }], hints: ['sudo apt install cowsay figlet'], solution: ['sudo apt install cowsay figlet', 'figlet привет'] }),
        pick('s14-2-4', 'choose', 'Вы больше не будете пользоваться cowsay и хотите убрать и программу, и её настройки. Что выбрать?', ['apt remove', 'apt purge', 'apt autoremove', 'rm /usr/games/cowsay'], 1, 'purge удаляет и настройки.'),
        term('s14-2-5', 'do', 'Пакет tree уже установлен. Удалите его.', { pkgs: ['tree'], checks: [{ cmd: 'sudo\\s+apt(-get)?\\s+(remove|purge)\\s+tree' }, { out: 'Removing tree' }], hints: ['sudo apt remove tree'], solution: ['sudo apt remove tree'] }),
        term('s14-2-6', 'do', 'Обновите список пакетов и сразу все программы одной строкой (через &&).', { checks: [{ cmd: 'apt\\s+update\\s*&&\\s*sudo\\s+apt\\s+upgrade' }, { out: 'Calculating upgrade... Done' }], hints: ['sudo apt update && sudo apt upgrade'], solution: ['sudo apt update && sudo apt upgrade'] }),
        pick('s14-2-7', 'predict', 'Пакет tree не установлен. Что выведет команда?', ['Дерево каталогов', "Command 'tree' not found, but can be installed with: sudo apt install tree", 'Permission denied', 'Ничего'], 1, 'Ubuntu подсказывает пакет.', 'tree'),
        term('s14-2-8', 'do', 'Команда rsync не найдена. Прочитайте подсказку системы и установите нужный пакет, затем проверьте rsync --version.', { checks: [{ pkg: 'rsync' }, { out: 'rsync\\s+version' }], hints: ['Запустите rsync — система подскажет пакет.'], solution: ['sudo apt install rsync', 'rsync --version'] }),
        pick('s14-2-9', 'choose', 'После удаления нескольких программ остались ненужные зависимости. Как убрать?', ['sudo apt clean', 'sudo apt autoremove', 'sudo apt purge all', 'rm -rf /usr/lib'], 1, 'autoremove убирает зависимости-сироты.'),
      ],
    },
    {
      id: 'dpkg-query',
      title: 'Что установлено: dpkg -l, dpkg -L, dpkg -S',
      lead: 'Иногда нужно узнать не «где взять», а «что уже стоит»: какая версия, какие файлы принёс пакет, откуда взялась программа.',
      model: [
        '`dpkg -l` — все установленные пакеты таблицей; `dpkg -l имя` — один пакет. Первые буквы **ii** означают «должен быть установлен — установлен».',
        '`dpkg -L пакет` — список файлов, которые поставил пакет: где лежит программа, её справка, настройки.',
        '`dpkg -S путь` — обратный вопрос: **какому пакету принадлежит файл**. Например, `dpkg -S /usr/bin/ls` → coreutils.',
        'Для короткого списка есть `apt list --installed`. А `which программа` подскажет путь к файлу, который потом удобно передать в dpkg -S.',
      ],
      syntax: { synopsis: 'dpkg -l [пакет]   dpkg -L пакет   dpkg -S файл   apt list --installed', options: [['dpkg -l', 'список установленных', 'что стоит'], ['dpkg -L', 'файлы пакета', 'куда легла программа'], ['dpkg -S', 'пакет файла', 'откуда эта программа'], ['apt list --installed', 'краткий список', 'обзор']] },
      examples: [
        { title: 'Чей файл', cmd: 'dpkg -S /usr/bin/ls', out: 'coreutils: /usr/bin/ls', note: 'ls входит в пакет coreutils вместе с cp, mv и другими.' },
        { title: 'Установленные', cmd: 'dpkg -l | head -8', out: 'Desired=Unknown/Install/Remove/Purge/Hold', note: 'ii в начале строки — пакет установлен.' },
      ],
      confuse: [
        { a: ['dpkg -L пакет', 'файлы этого пакета'], b: ['dpkg -S файл', 'пакет этого файла'], rule: 'L — List, S — Search.' },
      ],
      errors: [{ msg: 'dpkg-query: no path found matching pattern', why: 'Файл не принадлежит ни одному пакету (создан вручную).' }],
      quiz: [{ q: 'Как узнать, какой пакет установил /usr/bin/ls?', options: ['dpkg -L ls', 'dpkg -S /usr/bin/ls', 'apt show ls', 'which ls'], answer: 1, why: 'dpkg -S ищет владельца файла.' }],
      tasks: [
        term('s14-3-1', 'repeat', 'Узнайте, какому пакету принадлежит /usr/bin/ls.', { checks: [{ cmd: 'dpkg\\s+-S' }, { out: '^coreutils: /usr/bin/ls$' }], hints: ['dpkg -S /usr/bin/ls'], solution: ['dpkg -S /usr/bin/ls'] }),
        term('s14-3-2', 'do', 'Выведите первые 10 установленных пакетов.', { checks: [{ cmd: 'dpkg\\s+-l\\s*\\|\\s*head|apt\\s+list\\s+--installed\\s*\\|\\s*head' }], hints: ['dpkg -l | head'], solution: ['dpkg -l | head'] }),
        term('s14-3-3', 'do', 'Проверьте, установлен ли пакет curl (строка ii).', { checks: [{ cmd: 'dpkg\\s+-l\\s+curl|apt\\s+list\\s+--installed' }, { out: '^ii\\s+curl' }], hints: ['dpkg -l curl'], solution: ['dpkg -l curl'] }),
        term('s14-3-4', 'do', 'Покажите первые 5 файлов, которые поставил пакет coreutils.', { checks: [{ cmd: 'dpkg\\s+-L\\s+coreutils' }, { out: '^/usr/bin' }], hints: ['dpkg -L coreutils | head -5'], solution: ['dpkg -L coreutils | head -5'] }),
        pick('s14-3-5', 'choose', 'Нужно узнать, откуда в системе взялась программа grep. Какие команды?', ['which grep, затем dpkg -S этот путь', 'apt search grep', 'grep --help', 'dpkg -L grep'], 0, 'which даёт путь, dpkg -S — пакет.'),
        term('s14-3-6', 'do', 'Узнайте пакет, которому принадлежит программа cp, не набирая путь вручную (подстановка $(which cp)).', { checks: [{ cmd: 'dpkg\\s+-S\\s+\\$\\(which\\s+cp\\)' }, { out: '^coreutils: /usr/bin/cp$' }], hints: ['dpkg -S $(which cp)'], solution: ['dpkg -S $(which cp)'] }),
        pick('s14-3-7', 'predict', 'Что означают буквы ii в начале строки dpkg -l?', ['Пакет повреждён', 'Пакет установлен', 'Пакет удалён', 'Есть обновление'], 1, 'Желаемое: install, состояние: installed.'),
        term('s14-3-8', 'do', 'Посчитайте, сколько пакетов помечено как установленные (строки, начинающиеся с ii).', { checks: [{ cmd: "dpkg\\s+-l\\s*\\|\\s*grep\\s+(-c\\s+)?['\"]?\\^ii" }, { last: '^\\d+$' }], hints: ["dpkg -l | grep -c '^ii'"], solution: ["dpkg -l | grep -c '^ii'"] }),
      ],
    },
  ],
  scenario: {
    title: 'Подготовка машины к работе',
    intro: 'Новый компьютер: обновите систему, поставьте нужные утилиты и проверьте, что они на месте.',
    files: {},
    steps: [
      { goal: 'Обновите список пакетов и установленные программы.', checks: [{ cmd: 'apt\\s+update' }, { cmd: 'apt\\s+upgrade' }], hint: 'sudo apt update && sudo apt upgrade', solution: ['sudo apt update && sudo apt upgrade'] },
      { goal: 'Установите tree и htop одной командой.', checks: [{ pkg: 'tree' }, { pkg: 'htop' }], hint: 'sudo apt install tree htop', solution: ['sudo apt install tree htop'] },
      { goal: 'Убедитесь через dpkg, что tree установлен.', checks: [{ out: '^ii\\s+tree' }], hint: 'dpkg -l tree', solution: ['dpkg -l tree'] },
      { goal: 'Узнайте, какому пакету принадлежит файл /usr/bin/htop.', checks: [{ out: '^htop: /usr/bin/htop$' }], hint: 'dpkg -S /usr/bin/htop', solution: ['dpkg -S /usr/bin/htop'] },
    ],
  },
}
