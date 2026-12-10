import type { Exam } from '../types'

const ACCESS = [
  '10.0.0.5 - - [23/Nov/2026:10:00:01] "GET /index.html HTTP/1.1" 200 512',
  '10.0.0.7 - - [23/Nov/2026:10:00:03] "GET /about.html HTTP/1.1" 200 300',
  '10.0.0.5 - - [23/Nov/2026:10:01:10] "GET /old.html HTTP/1.1" 404 0',
  '10.0.0.9 - - [23/Nov/2026:10:02:00] "GET /index.html HTTP/1.1" 200 512',
  '10.0.0.5 - - [23/Nov/2026:10:03:12] "GET /admin HTTP/1.1" 404 0',
  '10.0.0.7 - - [23/Nov/2026:10:04:40] "GET /old.html HTTP/1.1" 404 0',
  '10.0.0.5 - - [23/Nov/2026:10:05:05] "GET /index.html HTTP/1.1" 200 512',
].join('\n') + '\n'

/** Зачёт третьей части (главы 14–23): пакеты, носители, сеть, поиск, архивы, тексты, печать, сборка. */
export const exam3: Exam = {
  id: 'shotts-exam-3',
  title: 'Зачёт: повседневные задачи (главы 14–23)',
  scenes: [
    {
      title: 'Ночное обслуживание',
      intro: 'В ~/srv копятся журналы и мусор. Наведите порядок, сделайте резервную копию и разнесите её в два места: на сервер и на флешку.',
      files: {
        '/home/learner/srv/logs/app.log': 'INFO старт\nERROR диск заполнен\n',
        '/home/learner/srv/logs/db.log': 'INFO соединение\n',
        '/home/learner/srv/logs/cache.tmp': 'мусор\n',
        '/home/learner/srv/tmp/a.tmp': 'мусор\n',
        '/home/learner/srv/tmp/b.tmp': 'мусор\n',
      },
      steps: [
        { goal: 'Одной командой find удалите в ~/srv все файлы *.tmp.', checks: [{ cmd: 'find' }, { file: '/home/learner/srv/logs/cache.tmp', exists: false }, { file: '/home/learner/srv/tmp/b.tmp', exists: false }, { file: '/home/learner/srv/logs/app.log', exists: true }], hint: "find ~/srv -name '*.tmp' -delete", solution: ["find ~/srv -name '*.tmp' -delete"] },
        { goal: 'Упакуйте каталог ~/srv/logs в сжатый архив ~/backup/logs.tar.gz (внутри — путь logs/…).', checks: [{ file: '/home/learner/backup/logs.tar.gz', has: 'logs/app.log' }], hint: 'mkdir -p ~/backup; tar czf ~/backup/logs.tar.gz -C ~/srv logs', solution: ['mkdir -p ~/backup', 'tar czf ~/backup/logs.tar.gz -C ~/srv logs'] },
        { goal: 'Отправьте архив на сервер server в каталог backup (домашний каталог learner).', checks: [{ remote: '/home/learner/backup/logs.tar.gz', exists: true }], hint: 'scp ~/backup/logs.tar.gz server:backup/', solution: ['scp ~/backup/logs.tar.gz server:backup/'] },
        { goal: 'Подключите флешку /dev/sdb1 к /mnt/flash и скопируйте туда архив.', checks: [{ file: '/mnt/flash/logs.tar.gz', exists: true }], hint: 'sudo mount /dev/sdb1 /mnt/flash; sudo cp ~/backup/logs.tar.gz /mnt/flash/', solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo cp ~/backup/logs.tar.gz /mnt/flash/'] },
        { goal: 'Безопасно отключите флешку.', checks: [{ cmd: 'umount' }, { file: '/mnt/flash/logs.tar.gz', exists: false }], hint: 'sudo umount /mnt/flash', solution: ['sudo umount /mnt/flash'] },
      ],
    },
    {
      title: 'Разбор журнала веб-сервера',
      intro: 'Руководитель просит короткий отчёт по access.log: сколько ошибок, кто самый активный и какие страницы не найдены.',
      files: { '/home/learner/access.log': ACCESS },
      steps: [
        { goal: 'Посчитайте, сколько запросов завершились кодом 404.', checks: [{ cmd: 'grep' }, { last: '^3$' }], hint: "grep -c ' 404 ' access.log", solution: ["grep -c ' 404 ' access.log"] },
        { goal: 'Выведите самый активный IP-адрес с числом запросов (одна строка).', checks: [{ cmd: 'uniq\\s+-c' }, { last: '^\\s*4 10\\.0\\.0\\.5$' }], hint: "cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -1", solution: ["cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -1"] },
        { goal: 'Сохраните в errors.txt отсортированный список страниц без повторов, которые вернули 404.', checks: [{ file: '/home/learner/errors.txt', eq: '/admin\n/old.html\n' }], hint: "grep ' 404 ' access.log | cut -d' ' -f6 | sort -u > errors.txt", solution: ["grep ' 404 ' access.log | cut -d' ' -f6 | sort -u > errors.txt"] },
        { goal: 'Замените в копии журнала clean.log все IP-адреса на слово «скрыт» (sed -E, регулярное выражение).', checks: [{ file: '/home/learner/clean.log', re: '^скрыт - - \\[' }, { file: '/home/learner/clean.log', re: '^(?![\\s\\S]*10\\.0\\.0)' }], hint: "sed -E 's/^[0-9]+(\\.[0-9]+){3}/скрыт/' access.log > clean.log", solution: ["sed -E 's/^[0-9]+(\\.[0-9]+){3}/скрыт/' access.log > clean.log"] },
        { goal: 'Пронумеруйте errors.txt и «распечатайте» на принтер pdf с заголовком задания errors.', checks: [{ file: '/home/learner/PDF/errors-job1.pdf', re: '1\\t/admin' }], hint: 'nl errors.txt | lpr -P pdf -T errors', solution: ['nl errors.txt | lpr -P pdf -T errors'] },
      ],
    },
    {
      title: 'Срочная сборка',
      intro: 'Разработчик ушёл в отпуск, оставив утилиту tool с ошибкой. Её нужно собрать и установить для всех пользователей.',
      pkgs: ['build-essential'],
      files: {
        '/home/learner/tool/main.c': '#include <stdio.h>\n\nint main(void)\n{\n    printf("tool 2.0: всё готово\\n")\n    return 0;\n}\n',
        '/home/learner/tool/Makefile': 'PREFIX = /usr/local\n\ntool: main.c\n\tgcc -o tool main.c\n\ninstall: tool\n\tcp tool $(PREFIX)/bin/tool\n\nclean:\n\trm -f tool\n',
      },
      steps: [
        { goal: 'Перейдите в ~/tool, найдите ошибку компиляции, исправьте её и соберите программу через make.', checks: [{ file: '/home/learner/tool/tool', exists: true }, { hist: '^\\s*make' }], hint: 'make покажет строку с ошибкой. sed -i \'s/")$/");/\' main.c; make', solution: ['cd ~/tool', "sed -i 's/\")$/\");/' main.c", 'make'] },
        { goal: 'Установите tool в систему и запустите её просто по имени.', checks: [{ file: '/usr/local/bin/tool', exists: true }, { last: '^tool 2\\.0: всё готово$' }], hint: 'sudo make install; tool', solution: ['sudo make install', 'tool'] },
        { goal: 'Удалите результаты сборки в каталоге исходников (установленная копия должна остаться).', checks: [{ cmd: 'make\\s+clean' }, { file: '/home/learner/tool/tool', exists: false }, { file: '/usr/local/bin/tool', exists: true }], hint: 'make clean', solution: ['make clean'] },
      ],
    },
  ],
  quiz: [
    { q: 'Чем apt отличается от dpkg?', options: ['Ничем', 'apt скачивает пакеты и разрешает зависимости, dpkg работает с уже скачанным .deb', 'dpkg новее', 'apt только для root'], answer: 1, why: 'apt — высокоуровневый, dpkg — низкоуровневый.' },
    { q: 'Почему перед извлечением флешки выполняют umount?', options: ['Чтобы стереть данные', 'Чтобы записать буферы на носитель и освободить его', 'Чтобы сменить владельца', 'Не обязательно'], answer: 1, why: 'Иначе часть данных может не записаться.' },
    { q: 'Что делает ssh-copy-id server?', options: ['Копирует файлы на сервер', 'Кладёт ваш открытый ключ в authorized_keys на сервере', 'Создаёт ключ', 'Меняет пароль'], answer: 1, why: 'После этого вход идёт по ключу.' },
    { q: 'Чем locate отличается от find?', options: ['Ничем', 'locate ищет по базе (быстро, но может отставать), find обходит каталоги сейчас', 'find только по именам', 'locate удаляет файлы'], answer: 1, why: 'База locate обновляется updatedb.' },
    { q: "Что делает tar czf a.tar.gz dir?", options: ['Распаковывает', 'Создаёт сжатый gzip архив каталога', 'Показывает содержимое', 'Сравнивает'], answer: 1, why: 'c — create, z — gzip, f — файл архива.' },
    { q: 'Что найдёт grep -E \'^[0-9]{3}$\'?', options: ['Строки, содержащие 3 цифры', 'Строки ровно из трёх цифр', 'Числа больше 3', 'Ничего'], answer: 1, why: '^ и $ привязывают шаблон ко всей строке.' },
    { q: 'Почему перед uniq обычно ставят sort?', options: ['Для красоты', 'uniq убирает только соседние повторы', 'uniq не работает без sort', 'sort ускоряет вывод'], answer: 1, why: 'sort собирает одинаковые строки вместе.' },
    { q: 'Какой командой отменить задание печати office-4?', options: ['kill 4', 'cancel office-4', 'lpq -d 4', 'rm office-4'], answer: 1, why: 'cancel (или lprm 4).' },
    { q: 'gcc сообщил «undefined reference to `report\'». Что это значит?', options: ['Синтаксическая ошибка', 'Компоновщик не нашёл код функции — не хватает файла или библиотеки', 'Нет прав', 'Файл слишком большой'], answer: 1, why: 'Ошибка этапа компоновки.' },
    { q: 'Куда по умолчанию ставит программы sudo make install?', options: ['/usr/bin', '/usr/local/bin', '~/bin', '/opt'], answer: 1, why: '/usr/local — для установленного вручную.' },
  ],
}
