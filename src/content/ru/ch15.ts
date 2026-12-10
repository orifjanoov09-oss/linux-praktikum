import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch15: Chapter = {
  id: 15, book: 'shotts', title: 'Носители информации', ref: { url: BOOK },
  summary: 'Диски и разделы, единое дерево каталогов, mount и umount, место на дисках (df, du), форматирование (mkfs), проверка (fsck), образы (dd) и контрольные суммы.',
  topics: [
    {
      id: 'mount',
      title: 'Устройства и монтирование',
      lead: 'В Linux нет «диска D:». Всё — одно дерево от /, а флешки и диски прикрепляются (монтируются) в какой-нибудь его каталог.',
      model: [
        'Диски — это файлы-устройства в `/dev`: первый диск **sda**, второй **sdb** и так далее; разделы на них — **sda1**, **sda2**, **sdb1**. Флешка в учебном терминале — `/dev/sdb` с одним разделом `/dev/sdb1`.',
        '`lsblk` показывает диски и разделы деревом и куда они смонтированы (столбец MOUNTPOINTS). `lsblk -f` добавляет файловую систему, метку и UUID.',
        '**Монтирование** — прикрепить файловую систему раздела к каталогу (**точке монтирования**): `sudo mount /dev/sdb1 /mnt/flash`. После этого содержимое флешки видно в /mnt/flash. `mount` без аргументов — список всего смонтированного.',
        'Перед извлечением флешку **отмонтируют**: `sudo umount /mnt/flash` — система дописывает данные из кэша. Если вы стоите внутри /mnt/flash, будет «target is busy»: сначала выйдите (`cd`). Внимание: команда пишется **umount**, без буквы n.',
        'Что монтировать при загрузке, записано в `/etc/fstab`. Чтобы узнать UUID и тип раздела, есть `sudo blkid`.',
      ],
      syntax: { synopsis: 'lsblk [-f]   sudo mount устройство каталог   sudo umount каталог   mount', options: [['lsblk', 'диски и разделы', 'что подключено'], ['lsblk -f', 'с типом ФС и меткой', 'что на флешке'], ['sudo mount /dev/sdb1 /mnt/flash', 'подключить раздел', 'открыть флешку'], ['sudo umount /mnt/flash', 'отключить', 'перед извлечением'], ['mount | grep sdb', 'смонтирована ли', 'проверка']] },
      examples: [
        { title: 'Диски и разделы', cmd: 'lsblk', out: 'NAME MAJ:MIN RM SIZE RO TYPE MOUNTPOINTS', note: 'sdb — флешка (RM=1, съёмная), у sdb1 пока нет точки монтирования.' },
        { title: 'Где что смонтировано', cmd: 'mount | head -3', out: 'sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime)', note: 'Устройство on каталог type файловая_система (параметры).' },
        { title: 'Файлы устройств', cmd: 'ls /dev/sd*', out: '/dev/sda /dev/sda1 /dev/sda2 /dev/sdb /dev/sdb1', note: 'Диски и разделы — это файлы в /dev.' },
      ],
      confuse: [
        { a: ['/dev/sdb', 'весь диск (флешка целиком)'], b: ['/dev/sdb1', 'раздел на нём — его и монтируют'], rule: 'Монтируют раздел с цифрой.' },
        { a: ['umount', 'правильно'], b: ['unmount', 'такой команды нет'], rule: 'u-mount.' },
      ],
      errors: [{ msg: 'mount: only root can do that', why: 'Монтирование меняет систему — нужен sudo.' }, { msg: 'umount: /mnt/flash: target is busy.', why: 'Кто-то (часто вы сами) находится в этом каталоге. Выйдите: cd.' }, { msg: 'mount point does not exist', why: 'Каталога нет. Создайте: sudo mkdir -p /mnt/flash.' }],
      quiz: [
        { q: 'Зачем отмонтировать флешку перед извлечением?', options: ['Так требует закон', 'Чтобы дописать данные из кэша и не испортить файлы', 'Чтобы стереть её', 'Не нужно'], answer: 1, why: 'Запись часто откладывается.' },
        { q: 'Что такое точка монтирования?', options: ['Файл устройства', 'Каталог, в котором видно содержимое раздела', 'Номер раздела', 'Метка диска'], answer: 1, why: 'Например /mnt/flash.' },
      ],
      tasks: [
        term('s15-1-1', 'repeat', 'Покажите диски и разделы командой lsblk.', { checks: [{ cmd: '^\\s*lsblk' }, { out: 'sdb1' }], hints: ['lsblk'], solution: ['lsblk'] }),
        term('s15-1-2', 'do', 'Смонтируйте раздел флешки /dev/sdb1 в /mnt/flash и посмотрите её содержимое.', { checks: [{ cmd: 'mount\\s+/dev/sdb1\\s+/mnt/flash' }, { out: 'readme\\.txt' }], hints: ['sudo mount /dev/sdb1 /mnt/flash', 'ls /mnt/flash'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'ls /mnt/flash'] }),
        term('s15-1-3', 'fix', 'Команда должна смонтировать флешку, но выдаёт ошибку. Исправьте.', { broken: 'mount /dev/sdb1 /mnt/flash', checks: [{ cmd: 'sudo\\s+mount\\s+/dev/sdb1' }, { out: '^/dev/sdb1\\s+on\\s+/mnt/flash|readme' }], hints: ['Нужны права root. Затем проверьте ls /mnt/flash.'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'ls /mnt/flash'] }),
        pick('s15-1-4', 'predict', 'Вы находитесь в /mnt/flash. Что ответит sudo umount /mnt/flash?', ['Отмонтирует', 'target is busy', 'not mounted', 'Permission denied'], 1, 'Каталог занят вашей оболочкой.'),
        term('s15-1-5', 'do', 'Флешка смонтирована, а вы стоите внутри неё. Отмонтируйте её правильно.', { cwd: '/home/learner', checks: [{ cmd: 'umount' }, { cmd: '^\\s*cd' }, { file: '/mnt/flash/readme.txt', exists: false }], hints: ['Сначала cd, затем sudo umount /mnt/flash. Проверьте lsblk.'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'cd /mnt/flash', 'cd', 'sudo umount /mnt/flash', 'lsblk'] }),
        pick('s15-1-6', 'choose', 'Какую команду использовать, чтобы узнать файловую систему и метку флешки?', ['lsblk -f', 'df', 'mount -l', 'ls /dev'], 0, '-f — filesystems.'),
        term('s15-1-7', 'do', 'Узнайте метку (LABEL) и тип файловой системы раздела /dev/sdb1.', { checks: [{ cmd: 'blkid|lsblk\\s+-f' }, { out: 'FLASH' }, { out: 'vfat' }], hints: ['lsblk -f или sudo blkid /dev/sdb1'], solution: ['lsblk -f'] }),
        term('s15-1-8', 'do', 'Смонтируйте флешку и скопируйте на неё Documents/report.txt (на vfat, смонтированной root, писать может только root).', { checks: [{ cmd: 'mount\\s+/dev/sdb1' }, { file: '/mnt/flash/report.txt', exists: true }], hints: ['sudo mount …; sudo cp Documents/report.txt /mnt/flash/'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo cp Documents/report.txt /mnt/flash/'] }),
        pick('s15-1-9', 'choose', 'Где записано, какие разделы монтировать при загрузке?', ['/etc/passwd', '/etc/fstab', '/dev/sda', '~/.bashrc'], 1, 'fstab — file systems table.'),
      ],
    },
    {
      id: 'space',
      title: 'Свободное место: df и du',
      lead: '«Диск заполнен» — частая беда сервера. Две команды отвечают на два вопроса: сколько свободно и кто всё занял.',
      model: [
        '`df -h` (disk free) — свободное место на **смонтированных файловых системах**: размер, занято, свободно, процент, куда смонтировано. `-h` — в понятных единицах (K, M, G). `df -h каталог` — только та ФС, где лежит каталог. `-T` добавляет тип ФС.',
        '`du` (disk usage) — сколько занимают **файлы и каталоги**. `du -sh каталог` — итог одной строкой. `du -h --max-depth=1` — по подкаталогам первого уровня.',
        'Найти самых «толстых»: `du -sh * | sort -h` — размеры, отсортированные по-человечески (`sort -h` понимает K, M, G). Самые большие — внизу.',
        '`free -h` — то же для оперативной памяти: сколько всего, занято и доступно (available).',
      ],
      syntax: { synopsis: 'df -h [каталог]   du -sh путь   du -sh * | sort -h   free -h', options: [['df -h', 'место на ФС', 'сколько свободно'], ['df -hT', 'с типом ФС', 'ext4 или vfat'], ['du -sh dir', 'размер каталога', 'сколько весит'], ['du -sh * | sort -h', 'кто больше всех', 'уборка'], ['free -h', 'оперативная память', 'хватает ли RAM']] },
      examples: [
        { title: 'Место на корне', cmd: 'df -h /', out: '/dev/sda2 49G 12G 35G 26% /', note: 'Корневая ФС занята на 26%.' },
        { title: 'Кто больше всех', cmd: 'du -sh * | sort -h', out: '4K\tMusic', note: 'Самый большой каталог — в конце списка.' },
        { title: 'Память', cmd: 'free -h', out: 'total used free shared buff/cache available', note: 'Смотрите на available.' },
      ],
      confuse: [
        { a: ['df', 'свободно на файловых системах'], b: ['du', 'сколько занимают файлы'], rule: 'df — free, du — usage.' },
        { a: ['sort -n', 'числа: 4K < 12M неверно'], b: ['sort -h', 'понимает K, M, G'], rule: 'Для вывода du — sort -h.' },
      ],
      errors: [{ msg: 'No space left on device', why: 'ФС заполнена: df -h найдёт какая, du -sh * | sort -h — что занимает.' }],
      quiz: [{ q: 'Как узнать размер каталога одной строкой?', options: ['df -h dir', 'du -sh dir', 'ls -l dir', 'free dir'], answer: 1, why: 's — summary, h — human.' }],
      tasks: [
        term('s15-2-1', 'repeat', 'Покажите свободное место на всех файловых системах в понятных единицах.', { checks: [{ cmd: 'df\\s+-h' }, { out: '/dev/sda2' }], hints: ['df -h'], solution: ['df -h'] }),
        term('s15-2-2', 'do', 'Узнайте, сколько всего занимает каталог projects (одной строкой).', { checks: [{ cmd: 'du\\s+-sh\\s+projects' }, { last: '^32K\\s+projects$' }], hints: ['du -sh projects'], solution: ['du -sh projects'] }),
        term('s15-2-3', 'do', 'Выведите размеры всех каталогов в домашнем каталоге, отсортировав от меньшего к большему.', { checks: [{ cmd: 'du\\s+-sh\\s+\\*\\s*\\|\\s*sort\\s+-h' }, { last: 'projects$' }], hints: ['du -sh * | sort -h'], solution: ['du -sh * | sort -h'] }),
        pick('s15-2-4', 'choose', 'Сервер пишет «No space left on device». С чего начать?', ['free -h', 'df -h', 'du -sh /', 'lsblk'], 1, 'Сначала понять, какая ФС заполнена.'),
        term('s15-2-5', 'do', 'Покажите, на какой файловой системе лежит ваш домашний каталог и сколько на ней свободно.', { checks: [{ cmd: 'df\\s+(-h\\s+)?(~|\\.|/home/learner|\\$HOME)' }, { last: '/dev/sda2' }], hints: ['df -h ~'], solution: ['df -h ~'] }),
        term('s15-2-6', 'do', 'Смонтируйте флешку и покажите места на всех ФС вместе с их типами.', { checks: [{ cmd: 'df\\s+-(hT|Th)|df\\s+-T' }, { out: '/dev/sdb1\\s+vfat' }], hints: ['sudo mount /dev/sdb1 /mnt/flash; df -hT'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'df -hT'] }),
        pick('s15-2-7', 'predict', 'Почему для сортировки вывода du -sh используют sort -h, а не sort -n?', ['sort -n медленнее', 'sort -n не понимает K, M, G и поставит 12M раньше 900K', 'sort -h сортирует по имени', 'Без разницы'], 1, '-h — human-numeric.'),
        term('s15-2-8', 'do', 'Покажите, сколько оперативной памяти доступно, в понятных единицах.', { checks: [{ cmd: 'free\\s+-h' }, { out: 'available' }], hints: ['free -h'], solution: ['free -h'] }),
        term('s15-2-9', 'do', 'Покажите размеры подкаталогов текущего каталога только первого уровня.', { checks: [{ cmd: 'du\\s+.*--max-depth=1|du\\s+.*-d\\s*1' }, { out: '\\./projects' }], hints: ['du -h --max-depth=1'], solution: ['du -h --max-depth=1'] }),
      ],
    },
    {
      id: 'mkfs-dd',
      title: 'Форматирование, проверка, образы, контрольные суммы',
      lead: 'Подготовить флешку под Linux, проверить её на ошибки, снять копию целиком и убедиться, что файл не испорчен, — четыре навыка обращения с носителями.',
      model: [
        '**Форматирование** создаёт на разделе новую файловую систему и **стирает всё**. `sudo mkfs.ext4 /dev/sdb1` — ФС Linux; `sudo mkfs.vfat /dev/sdb1` — FAT, которую понимают Windows и фотоаппараты. Метка: `-L ИМЯ` для ext4, `-n ИМЯ` для vfat. Раздел перед этим **отмонтируют**.',
        '`sudo fsck /dev/sdb1` проверяет ФС и чинит ошибки. Тоже только на **отмонтированном** разделе.',
        '`dd` копирует данные блоками: `sudo dd if=/dev/sdb of=flash.img bs=4M` — образ всей флешки в файл (if — откуда, of — куда, bs — размер блока). Ошибка в of= может стереть диск, поэтому dd прозвали «disk destroyer». `dd if=/dev/zero of=файл bs=1M count=10` создаёт файл из нулей нужного размера.',
        '**Контрольная сумма** — «отпечаток» файла. `md5sum файл` или надёжнее `sha256sum файл`. Изменится хоть байт — изменится и сумма. Так проверяют скачанные образы и копии.',
      ],
      syntax: { synopsis: 'sudo mkfs.ext4 [-L метка] раздел   sudo fsck раздел   dd if=откуда of=куда bs=N [count=N]   sha256sum файл', options: [['mkfs.ext4 / mkfs.vfat', 'создать ФС (стирает всё)', 'новая флешка'], ['fsck', 'проверить и починить', 'ошибки ФС'], ['dd if=/dev/sdb of=x.img', 'образ диска', 'резервная копия целиком'], ['sha256sum', 'контрольная сумма', 'файл не изменился?']] },
      examples: [
        { title: 'Контрольная сумма', cmd: 'md5sum Documents/notes.txt', out: '2e6fde1127fc152610b5ef1789a528b4 Documents/notes.txt', note: 'Сумма и имя файла.' },
        { title: 'Файл из нулей', cmd: 'dd if=/dev/zero of=zero.bin bs=1K count=4', out: '4+0 records in', note: 'Четыре блока по 1 КБ. Итог dd пишет в поток ошибок.' },
      ],
      confuse: [
        { a: ['mkfs', 'новая ФС — данные стёрты'], b: ['fsck', 'проверка ФС — данные сохраняются'], rule: 'mkfs только для чистой флешки.' },
        { a: ['if=', 'input file — откуда'], b: ['of=', 'output file — куда'], rule: 'Перепутаете — затрёте источник.' },
      ],
      errors: [{ msg: 'contains a mounted filesystem', why: 'Сначала sudo umount.' }, { msg: 'Permission denied while trying to open', why: 'Нужен sudo.' }],
      quiz: [
        { q: 'Что сделает mkfs.ext4 с файлами на разделе?', options: ['Сохранит', 'Сотрёт', 'Сожмёт', 'Проверит'], answer: 1, why: 'Создаётся новая пустая ФС.' },
        { q: 'Как убедиться, что скачанный образ не повреждён?', options: ['ls -l', 'Сравнить sha256sum с опубликованной', 'file образ', 'du -sh'], answer: 1, why: 'Сумма меняется от любого байта.' },
      ],
      tasks: [
        term('s15-3-1', 'repeat', 'Вычислите sha256-сумму файла Documents/notes.txt.', { checks: [{ cmd: 'sha256sum' }, { out: '^2e6fde1127fc1526' }], hints: ['sha256sum Documents/notes.txt'], solution: ['sha256sum Documents/notes.txt'] }),
        term('s15-3-2', 'do', 'Отформатируйте флешку /dev/sdb1 в ext4 с меткой BACKUP.', { checks: [{ cmd: 'mkfs(\\.ext4|\\s+-t\\s+ext4)' }, { out: 'Writing superblocks' }, { cmd: '-L\\s+BACKUP' }], hints: ['sudo mkfs.ext4 -L BACKUP /dev/sdb1'], solution: ['sudo mkfs.ext4 -L BACKUP /dev/sdb1'] }),
        term('s15-3-3', 'fix', 'Флешка смонтирована, и форматирование отказывает. Исправьте порядок действий и отформатируйте её в vfat.', { broken: 'sudo mount /dev/sdb1 /mnt/flash; sudo mkfs.vfat /dev/sdb1', checks: [{ cmd: 'umount' }, { out: '^mkfs\\.fat' }], hints: ['Сначала sudo umount /mnt/flash.'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo umount /mnt/flash', 'sudo mkfs.vfat /dev/sdb1'] }),
        term('s15-3-4', 'do', 'Проверьте файловую систему флешки на ошибки.', { checks: [{ cmd: 'fsck\\s+/dev/sdb1' }, { out: '/dev/sdb1: \\d+ files' }], hints: ['sudo fsck /dev/sdb1 (флешка не должна быть смонтирована).'], solution: ['sudo fsck /dev/sdb1'] }),
        pick('s15-3-5', 'predict', 'Что произойдёт, если перепутать if и of в команде снятия образа?', ['Ничего', 'Содержимое файла запишется поверх флешки', 'Ошибка синтаксиса', 'dd спросит подтверждение'], 1, 'dd не переспрашивает.', 'dd if=flash.img of=/dev/sdb'),
        term('s15-3-6', 'do', 'Снимите образ всей флешки /dev/sdb в файл flash.img блоками по 4M.', { checks: [{ cmd: 'dd\\s+if=/dev/sdb\\s+of=flash\\.img' }, { file: '/home/learner/flash.img', exists: true }], hints: ['sudo dd if=/dev/sdb of=flash.img bs=4M'], solution: ['sudo dd if=/dev/sdb of=flash.img bs=4M'] }),
        term('s15-3-7', 'do', 'Создайте файл blank.bin размером 8 КБ из нулей (блоки по 1K).', { checks: [{ cmd: 'dd\\s+if=/dev/zero' }, { out: '^8192 bytes' }], hints: ['dd if=/dev/zero of=blank.bin bs=1K count=8'], solution: ['dd if=/dev/zero of=blank.bin bs=1K count=8'] }),
        term('s15-3-8', 'do', 'Скопируйте Documents/notes.txt в notes.bak и докажите, что копия совпадает: выведите md5-суммы обоих файлов одной командой.', { checks: [{ file: '/home/learner/notes.bak', exists: true }, { cmd: 'md5sum\\s+\\S+\\s+\\S+|sha256sum\\s+\\S+\\s+\\S+' }, { out: 'notes\\.bak$' }], hints: ['md5sum Documents/notes.txt notes.bak'], solution: ['cp Documents/notes.txt notes.bak', 'md5sum Documents/notes.txt notes.bak'] }),
        pick('s15-3-9', 'choose', 'Флешку нужно читать в Windows и на фотоаппарате. Какую ФС выбрать?', ['ext4', 'vfat', 'swap', 'tmpfs'], 1, 'FAT понимают почти все устройства.'),
      ],
    },
  ],
  scenario: {
    title: 'Перенос архива на флешку',
    intro: 'Нужно подготовить флешку под Linux-архив и перенести на неё отчёты.',
    files: {},
    steps: [
      { goal: 'Проверьте, что флешка (sdb1) видна в системе и какая на ней ФС.', checks: [{ cmd: 'lsblk|blkid' }, { out: 'sdb1' }], hint: 'lsblk -f', solution: ['lsblk -f'] },
      { goal: 'Отформатируйте её в ext4 с меткой ARCHIVE.', checks: [{ out: 'Writing superblocks' }, { cmd: '-L\\s+ARCHIVE' }], hint: 'sudo mkfs.ext4 -L ARCHIVE /dev/sdb1', solution: ['sudo mkfs.ext4 -L ARCHIVE /dev/sdb1'] },
      { goal: 'Смонтируйте её в /mnt/flash и скопируйте туда каталог Documents целиком.', checks: [{ file: '/mnt/flash/Documents/report.txt', exists: true }], hint: 'sudo mount …; sudo cp -r Documents /mnt/flash/', solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo cp -r Documents /mnt/flash/'] },
      { goal: 'Сравните контрольные суммы оригинала и копии Documents/report.txt.', checks: [{ cmd: '(md5|sha256)sum\\s+.*report\\.txt\\s+.*report\\.txt' }], hint: 'md5sum Documents/report.txt /mnt/flash/Documents/report.txt', solution: ['md5sum Documents/report.txt /mnt/flash/Documents/report.txt'] },
      { goal: 'Безопасно отмонтируйте флешку.', checks: [{ cmd: 'umount' }, { file: '/mnt/flash/Documents', exists: false }], hint: 'sudo umount /mnt/flash', solution: ['sudo umount /mnt/flash'] },
    ],
  },
}
