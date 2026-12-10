import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'
import { DOWNLOADS } from '../../engine/commands/sources'

const HELLO = '#include <stdio.h>\n\nint main(void)\n{\n    printf("Привет, мир!\\n");\n    return 0;\n}\n'
const BROKEN = '#include <stdio.h>\n\nint main(void)\n{\n    printf("Сумма: %d\\n", 2 + 3)\n    return 0;\n}\n'
const NOINC = 'int main(void)\n{\n    printf("Без заголовка\\n");\n    return 0;\n}\n'
const EXIT = '#include <stdio.h>\n\nint main(void)\n{\n    printf("Проверка диска...\\n");\n    return 2;\n}\n'
const MAIN = '#include <stdio.h>\n\nvoid header(void);\nvoid footer(void);\n\nint main(void)\n{\n    header();\n    printf("Задач выполнено: %d\\n", 7);\n    footer();\n    return 0;\n}\n'
const UTIL = '#include <stdio.h>\n\nvoid header(void)\n{\n    printf("=== Отчёт ===\\n");\n}\n\nvoid footer(void)\n{\n    printf("=== Конец ===\\n");\n}\n'
const MK = 'CC = gcc\n\nreport: main.o util.o\n\t$(CC) -o report main.o util.o\n\nmain.o: main.c\n\t$(CC) -c main.c\n\nutil.o: util.c\n\t$(CC) -c util.c\n\nclean:\n\trm -f *.o report\n'
const TGZ = DOWNLOADS['ftp.example.org/pub/greet/greet-1.0.tar.gz']
const REPORT_OUT = '^=== Отчёт ===\\nЗадач выполнено: 7\\n=== Конец ===$'

const CX: FsSpec = {
  ...SANDBOX,
  '/home/learner/c/hello.c': HELLO,
  '/home/learner/c/broken.c': BROKEN,
  '/home/learner/c/noinc.c': NOINC,
  '/home/learner/c/exit.c': EXIT,
  '/home/learner/c/check.sh': { c: '#!/bin/bash\necho "Я скрипт: меня читает bash"\n', m: 0o755 },
  '/home/learner/report/main.c': MAIN,
  '/home/learner/report/util.c': UTIL,
}
const RX: FsSpec = { ...CX, '/home/learner/report/Makefile': MK }
const B = ['build-essential']

export const ch23: Chapter = {
  id: 23, book: 'shotts', title: 'Компиляция программ', ref: { url: BOOK },
  polygon: { files: RX, pkgs: B },
  summary: 'Как исходный текст становится программой: компилятор gcc, объектные файлы и компоновка, автоматизация сборки make и установка программ из исходников (./configure, make, make install).',
  topics: [
    {
      id: 'compile-model',
      title: 'Что такое компиляция',
      lead: 'Процессор не понимает текст на языке C — он выполняет машинные коды. Компилятор переводит один язык в другой заранее, один раз, а результат можно запускать сколько угодно.',
      model: [
        '**Исходный код** (source) — текст программы: `hello.c`. **Компилятор** (`gcc`) переводит его в машинный код и сохраняет **исполняемый файл** — двоичный, в формате ELF.',
        'Сборка идёт в два шага: компиляция каждого `.c` в **объектный файл** `.o` (машинный код, но ещё не программа) и **компоновка** (linking) — связывание объектных файлов и библиотек в одну программу. Компоновщик — `ld`, gcc вызывает его сам.',
        'Сравните со **скриптами**: bash читает и выполняет скрипт строка за строкой каждый раз (интерпретация). Скомпилированная программа не нуждается в исходнике и работает быстрее.',
        'Инструменты сборки в Ubuntu — пакет **build-essential** (gcc, make и стандартные заголовки). `file` отличает исходник от программы: «C source» против «ELF 64-bit … executable».',
        'Зачем компилировать самому, если есть apt? Нужна свежая версия, которой ещё нет в репозитории, нестандартные параметры сборки или собственная программа.',
      ],
      syntax: { synopsis: 'sudo apt install build-essential   gcc --version   file программа', options: [['build-essential', 'gcc + make + заголовки', 'один пакет для сборки'], ['gcc --version', 'версия компилятора', 'проверить установку'], ['file x', 'тип файла', 'исходник или ELF'], ['.c', 'исходный код', 'читает человек'], ['.o', 'объектный файл', 'полуфабрикат'], ['a.out', 'программа по умолчанию', 'если не указан -o']] },
      examples: [
        { title: 'Что лежит в /usr/bin', cmd: 'file /usr/bin/ls', out: '/usr/bin/ls: ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked', note: 'Команды системы — скомпилированные программы.' },
        { title: 'Исходник и скрипт', cmd: 'file c/hello.c c/check.sh', out: 'c/hello.c: C source, Unicode text, UTF-8 text', note: 'Исходник — текст, скрипт — тоже текст, но исполняемый.' },
      ],
      confuse: [
        { a: ['скрипт (bash)', 'интерпретатор читает при каждом запуске'], b: ['программа (gcc)', 'переведена в машинный код заранее'], rule: 'Скрипт без bash не работает; программа без исходника — работает.' },
        { a: ['.o', 'объектный файл, запустить нельзя'], b: ['исполняемый файл', 'результат компоновки'], rule: 'Запускают только скомпонованное.' },
      ],
      errors: [{ msg: "Command 'gcc' not found, but can be installed with: sudo apt install build-essential", why: 'Инструменты сборки не установлены.' }],
      quiz: [{ q: 'Что делает компоновщик?', options: ['Проверяет орфографию', 'Связывает объектные файлы и библиотеки в программу', 'Сжимает программу', 'Запускает программу'], answer: 1, why: 'Linking — сборка частей в целое.' }],
      tasks: [
        term('s23-1-1', 'repeat', 'Установите инструменты сборки — пакет build-essential.', { files: CX, checks: [{ pkg: 'build-essential' }], hints: ['sudo apt install build-essential'], solution: ['sudo apt install build-essential'] }),
        term('s23-1-2', 'do', 'Проверьте, какая версия gcc установлена.', { files: CX, pkgs: B, checks: [{ cmd: 'gcc\\s+(--version|-v)' }, { out: '^gcc \\(Ubuntu' }], hints: ['gcc --version'], solution: ['gcc --version'] }),
        term('s23-1-3', 'do', 'Узнайте, где лежит программа make.', { files: CX, pkgs: B, checks: [{ cmd: 'which\\s+make|type\\s+make|command\\s+-v\\s+make' }, { out: '/usr/bin/make' }], hints: ['which make'], solution: ['which make'] }),
        term('s23-1-4', 'do', 'Определите тип файлов c/hello.c и c/check.sh одной командой.', { files: CX, checks: [{ cmd: '^\\s*file\\s' }, { out: 'hello\\.c: C source' }, { out: 'check\\.sh: Bourne-Again shell script' }], hints: ['file c/hello.c c/check.sh'], solution: ['file c/hello.c c/check.sh'] }),
        pick('s23-1-5', 'predict', 'Можно ли запустить c/hello.c как программу: ./c/hello.c?', ['Да, это программа', 'Нет: это текст, его сначала надо скомпилировать', 'Да, если есть gcc', 'Только через sudo'], 1, 'Исходник — текст для компилятора.'),
        pick('s23-1-6', 'choose', 'Какой файл получается после gcc -c util.c?', ['util', 'a.out', 'util.o', 'util.so'], 2, '-c — только компиляция, результат — объектный файл.'),
        term('s23-1-7', 'do', 'Убедитесь, что команда cp — скомпилированная программа, а не скрипт (определите тип файла, в котором она лежит).', { files: CX, checks: [{ cmd: 'file\\s+(/usr)?/bin/cp|file\\s+\\$\\(which\\s+cp\\)' }, { out: 'ELF 64-bit' }], hints: ['file /usr/bin/cp', 'или file $(which cp)'], solution: ['file $(which cp)'] }),
        pick('s23-1-8', 'predict', 'Вы удалили hello.c после компиляции. Будет ли работать ./hello?', ['Нет', 'Да — программа уже содержит машинный код', 'Только после make', 'Только у root'], 1, 'Исходник нужен для сборки, не для запуска.'),
      ],
    },
    {
      id: 'gcc',
      title: 'gcc: собрать и запустить',
      lead: 'Одна команда — и текст становится программой. Но компилятор строг: одна пропущенная точка с запятой, и программы не будет. Научимся читать его сообщения.',
      model: [
        '`gcc hello.c` собирает программу с именем **a.out**. `gcc -o hello hello.c` — с понятным именем. Запуск — по пути: `./hello` (текущий каталог не входит в PATH).',
        'Программа из нескольких файлов: `gcc -o report main.c util.c` — или по шагам: `gcc -c main.c` и `gcc -c util.c` (получаются .o), затем `gcc -o report main.o util.o` (компоновка).',
        '**Ошибка** (error) — программа не собрана. Формат: `файл:строка:столбец: error: описание`. Читайте первую ошибку: остальные часто её следствие. «expected \';\' before \'return\'» — на указанной строке не хватает точки с запятой.',
        '**Предупреждение** (warning) — программа собрана, но что-то подозрительно: например, «implicit declaration of function \'printf\'» — забыт `#include <stdio.h>`. Предупреждения стоит исправлять.',
        'Ошибка компоновщика «undefined reference to `footer\'» — функция объявлена, но её код не попал в сборку: забыли второй файл.',
        'Код возврата программы — число из `return` в main: `./prog; echo $?`.',
      ],
      syntax: { synopsis: 'gcc [-c] [-o имя] файлы.c|файлы.o [-Wall]', options: [['gcc f.c', 'собрать a.out', 'быстрая проверка'], ['gcc -o prog f.c', 'собрать prog', 'обычно так'], ['gcc -c f.c', 'только f.o', 'большие проекты'], ['gcc -o p a.o b.o', 'скомпоновать', 'из объектных файлов'], ['-Wall', 'все предупреждения', 'ловить ошибки заранее']] },
      examples: [
        { title: 'Сборка и запуск', cmd: 'gcc -o c/hello c/hello.c && ./c/hello', out: 'Привет, мир!', note: '&& — запуск только если сборка удалась.' },
        { title: 'Ошибка компиляции', cmd: 'gcc c/broken.c', out: "c/broken.c:5:33: error: expected ';' before 'return'", note: 'Строка 5, после столбца 32 не хватает «;».' },
      ],
      confuse: [
        { a: ['error', 'программа НЕ собрана'], b: ['warning', 'собрана, но есть подозрение'], rule: 'После error исправлять обязательно.' },
        { a: ['gcc f.c', 'результат a.out'], b: ['gcc -o f f.c', 'результат f'], rule: '-o задаёт имя выхода.' },
        { a: ["expected ';'", 'синтаксис, компилятор'], b: ['undefined reference', 'компоновщик: не хватает части программы'], rule: 'collect2/ld в сообщении — проблема компоновки.' },
      ],
      errors: [
        { msg: "error: expected ';' before 'return'", why: 'Не хватает точки с запятой в конце предыдущей строки.' },
        { msg: "undefined reference to `footer'", why: 'Код функции в другом файле — добавьте его в команду сборки.' },
        { msg: 'bash: hello: command not found', why: 'Запускайте по пути: ./hello.' },
      ],
      quiz: [
        { q: 'gcc вывел только warning. Создан ли исполняемый файл?', options: ['Нет', 'Да', 'Только .o', 'Только с -Wall'], answer: 1, why: 'Предупреждения не останавливают сборку.' },
        { q: 'Как получить код возврата программы после запуска?', options: ['echo $?', 'echo $0', 'echo $!', 'gcc -v'], answer: 0, why: '$? — код последней команды.' },
      ],
      tasks: [
        term('s23-2-1', 'repeat', 'Соберите c/hello.c в программу c/hello и запустите её.', { files: CX, pkgs: B, checks: [{ file: '/home/learner/c/hello', has: 'Привет, мир!' }, { last: '^Привет, мир!$' }], hints: ['gcc -o c/hello c/hello.c', './c/hello'], solution: ['gcc -o c/hello c/hello.c', './c/hello'] }),
        term('s23-2-2', 'do', 'Перейдите в c и соберите hello.c без ключа -o. Запустите получившийся файл.', { files: CX, pkgs: B, checks: [{ file: '/home/learner/c/a.out', exists: true }, { cmd: '\\./a\\.out' }, { last: '^Привет, мир!$' }], hints: ['cd c; gcc hello.c; ./a.out'], solution: ['cd c', 'gcc hello.c', './a.out'] }),
        term('s23-2-3', 'fix', 'c/broken.c не компилируется. Прочитайте ошибку, исправьте файл (sed или редактор) и соберите программу c/sum.', { files: CX, pkgs: B, broken: 'gcc -o c/sum c/broken.c', checks: [{ file: '/home/learner/c/sum', has: 'Сумма: 5' }], hints: ['gcc c/broken.c — смотрите номер строки.', "sed -i 's/2 + 3)$/2 + 3);/' c/broken.c"], solution: ["sed -i 's/2 + 3)$/2 + 3);/' c/broken.c", 'gcc -o c/sum c/broken.c'] }),
        pick('s23-2-4', 'predict', "gcc сообщил: «noinc.c:3:5: warning: implicit declaration of function 'printf'». Что делать?", ['Ничего, это ошибка компилятора', 'Добавить #include <stdio.h> в начало файла', 'Переименовать printf', 'Запустить с sudo'], 1, 'printf объявлен в stdio.h.'),
        term('s23-2-5', 'fix', 'c/noinc.c собирается с предупреждением. Добавьте первой строкой #include <stdio.h> и соберите c/noinc без предупреждений.', { files: CX, pkgs: B, broken: 'gcc -o c/noinc c/noinc.c', checks: [{ file: '/home/learner/c/noinc.c', re: '^#include <stdio\\.h>' }, { file: '/home/learner/c/noinc', has: 'Без заголовка' }, { cmd: 'gcc' }], hints: ["sed -i '1i #include <stdio.h>' c/noinc.c"], solution: ["sed -i '1i #include <stdio.h>' c/noinc.c", 'gcc -o c/noinc c/noinc.c'] }),
        term('s23-2-6', 'do', 'Соберите программу report из двух файлов report/main.c и report/util.c одной командой и запустите.', { files: CX, pkgs: B, checks: [{ file: '/home/learner/report/report', exists: true }, { last: REPORT_OUT }], hints: ['cd report; gcc -o report main.c util.c; ./report'], solution: ['cd report', 'gcc -o report main.c util.c', './report'] }),
        term('s23-2-7', 'fix', 'Сборка падает с «undefined reference to `header\'». Исправьте команду.', { files: CX, pkgs: B, cwd: '/home/learner/report', broken: 'gcc -o report main.c', checks: [{ cmd: 'util\\.(c|o)' }, { file: '/home/learner/report/report', exists: true }], hints: ['Функции header и footer — в util.c.'], solution: ['gcc -o report main.c util.c'] }),
        term('s23-2-8', 'do', 'Соберите report по шагам: сначала объектные файлы main.o и util.o (-c), затем скомпонуйте их в report.', { files: CX, pkgs: B, cwd: '/home/learner/report', checks: [{ file: '/home/learner/report/main.o', exists: true }, { file: '/home/learner/report/util.o', exists: true }, { cmd: 'gcc\\s+-o\\s+report\\s+(main\\.o\\s+util\\.o|util\\.o\\s+main\\.o)' }, { file: '/home/learner/report/report', exists: true }], hints: ['gcc -c main.c util.c', 'gcc -o report main.o util.o'], solution: ['gcc -c main.c util.c', 'gcc -o report main.o util.o'] }),
        term('s23-2-9', 'do', 'Соберите c/exit.c в c/exit, запустите и выведите код возврата программы.', { files: CX, pkgs: B, checks: [{ cmd: 'echo\\s+\\$\\?' }, { last: '^2$' }], hints: ['gcc -o c/exit c/exit.c', './c/exit; echo $?'], solution: ['gcc -o c/exit c/exit.c', './c/exit; echo $?'] }),
      ],
    },
    {
      id: 'make',
      title: 'make: сборка по правилам',
      lead: 'В настоящем проекте сотни файлов. Пересобирать всё после правки одного — долго, помнить команды — тяжело. make читает правила из Makefile и пересобирает только то, что изменилось.',
      model: [
        'Makefile состоит из **правил**: `цель: зависимости`, а под ними — **команды**, каждая с отступом **табуляцией** (не пробелами!). `report: main.o util.o` + `\\tgcc -o report main.o util.o`.',
        '`make` строит первую цель файла; `make цель` — указанную. Для каждой цели make сначала строит зависимости, а команды выполняет, только если цели нет или какая-то зависимость **новее** её (сравнивает время изменения).',
        'Поэтому повторный `make` отвечает «\'report\' is up to date», а после правки util.c пересобирает только util.o и report.',
        'Переменные: `CC = gcc`, использование — `$(CC)`. Цель **clean** по традиции удаляет результаты сборки: `make clean`. `make -n` показывает команды, не выполняя их.',
        'Частая ошибка — пробелы вместо табуляции: «*** missing separator.  Stop.».',
      ],
      syntax: { synopsis: 'make [-n] [цель]', options: [['make', 'первая цель', 'собрать проект'], ['make clean', 'цель clean', 'убрать результаты'], ['make -n', 'показать команды', 'проверить без выполнения'], ['цель: зав', 'правило', 'что из чего'], ['<TAB>команда', 'рецепт', 'как строить'], ['$(CC)', 'переменная', 'сменить компилятор в одном месте']] },
      examples: [
        { title: 'Посмотреть без выполнения', cmd: 'cd report && make -n', out: 'gcc -c main.c', note: 'make перечислит все команды сборки по порядку.' },
      ],
      confuse: [
        { a: ['TAB в начале команды', 'правильно'], b: ['пробелы', 'missing separator'], rule: 'В редакторе проверяйте табуляцию.' },
        { a: ['is up to date', 'всё свежее, делать нечего'], b: ['No rule to make target', 'нет правила и нет файла'], rule: 'Первое — успех, второе — ошибка.' },
      ],
      errors: [{ msg: 'Makefile:4: *** missing separator.  Stop.', why: 'Команда начинается с пробелов вместо табуляции.' }, { msg: "make: *** No rule to make target 'x.c', needed by 'x.o'.  Stop.", why: 'Нет файла-зависимости — опечатка в имени?' }],
      quiz: [{ q: 'Как make понимает, что цель надо пересобрать?', options: ['Всегда пересобирает', 'Сравнивает время изменения цели и зависимостей', 'Спрашивает пользователя', 'По размеру файла'], answer: 1, why: 'Зависимость новее цели — пересобрать.' }],
      tasks: [
        term('s23-3-1', 'repeat', 'В каталоге report есть Makefile. Соберите проект командой make и запустите report.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: '^\\s*make\\s*$' }, { file: '/home/learner/report/report', exists: true }, { last: REPORT_OUT }], hints: ['make', './report'], solution: ['make', './report'] }),
        term('s23-3-2', 'do', 'Посмотрите, какие команды выполнит make, не выполняя их.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: 'make\\s+-n' }, { out: '^gcc -o report main\\.o util\\.o$' }, { file: '/home/learner/report/report', exists: false }], hints: ['make -n'], solution: ['make -n'] }),
        term('s23-3-3', 'do', 'Соберите проект, затем «измените» util.c (touch) и снова запустите make — посмотрите, что пересобралось.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: 'touch\\s+util\\.c' }, { last: '^gcc -c util\\.c\\ngcc -o report main\\.o util\\.o$' }], hints: ['make; touch util.c; make'], solution: ['make', 'touch util.c', 'make'] }),
        pick('s23-3-4', 'predict', 'Проект собран, ничего не менялось. Что ответит make?', ["make: 'report' is up to date.", 'Пересоберёт всё', 'Ошибку', 'Удалит .o'], 0, 'Цель новее всех зависимостей.'),
        term('s23-3-5', 'do', 'Соберите проект, а затем удалите результаты сборки штатной целью.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: 'make\\s+clean' }, { file: '/home/learner/report/main.o', exists: false }, { file: '/home/learner/report/report', exists: false }, { hist: '^\\s*make\\s*$' }], hints: ['make', 'make clean'], solution: ['make', 'make clean'] }),
        term('s23-3-6', 'do', "Создайте в c/ Makefile с одним правилом: цель hello зависит от hello.c, команда — gcc -o hello hello.c (через printf, \\t — табуляция). Соберите через make.", { files: CX, pkgs: B, cwd: '/home/learner/c', checks: [{ file: '/home/learner/c/Makefile', re: '^hello:\\s*hello\\.c\\n\\tgcc' }, { file: '/home/learner/c/hello', exists: true }, { cmd: '^\\s*make' }], hints: ["printf 'hello: hello.c\\n\\tgcc -o hello hello.c\\n' > Makefile", 'make'], solution: ["printf 'hello: hello.c\\n\\tgcc -o hello hello.c\\n' > Makefile", 'make'] }),
        term('s23-3-7', 'fix', 'make сообщает «missing separator». Исправьте Makefile (в нём пробелы вместо табуляции) и соберите.', { files: { ...CX, '/home/learner/c/Makefile': 'hello: hello.c\n        gcc -o hello hello.c\n' }, pkgs: B, cwd: '/home/learner/c', broken: 'make', checks: [{ file: '/home/learner/c/Makefile', re: '\\n\\tgcc' }, { file: '/home/learner/c/hello', exists: true }], hints: ["sed -i 's/^ */\\t/' Makefile — заменить пробелы в начале строк на TAB", 'но первая строка начинается без пробелов — она не изменится'], solution: ["sed -i 's/^ \\+/\\t/' Makefile", 'make'] }),
        pick('s23-3-8', 'choose', 'В Makefile написано CC = gcc. Как временно собрать другим компилятором, не меняя файл?', ['make CC=clang', 'make -CC clang', 'CC make', 'Только правкой файла'], 0, 'Переменные можно задать в командной строке make.'),
      ],
    },
    {
      id: 'from-source',
      title: 'Установка из исходников',
      lead: 'Классический ритуал свободного ПО: скачать архив, распаковать, ./configure, make, sudo make install. Теперь вы понимаете каждый шаг.',
      model: [
        'Исходники распространяют архивом `программа-версия.tar.gz`. Скачать: `wget URL`, распаковать: `tar xzf архив` — появится каталог программа-версия. Первым делом читают **README** (и INSTALL).',
        '`./configure` — скрипт, который проверяет систему (есть ли компилятор, библиотеки) и **создаёт Makefile** под неё. Если чего-то не хватает — сообщит «configure: error: …». Ключ `--prefix=каталог` меняет место установки.',
        '`make` собирает программу внутри каталога исходников. `sudo make install` копирует её в систему — по умолчанию в **/usr/local/bin** (это каталог для программ, установленных вручную, мимо apt). Нужен root: /usr/local принадлежит root.',
        'Без прав root ставят к себе: `./configure --prefix=$HOME/.local`, затем `make install` без sudo — программа окажется в ~/.local/bin.',
        'После установки программа доступна по имени, без ./, — /usr/local/bin есть в PATH.',
      ],
      syntax: { synopsis: 'tar xzf p-1.0.tar.gz; cd p-1.0; ./configure [--prefix=…]; make; sudo make install', options: [['wget URL', 'скачать архив', 'шаг 0'], ['tar xzf', 'распаковать', 'шаг 1'], ['./configure', 'проверить систему, создать Makefile', 'шаг 2'], ['make', 'собрать', 'шаг 3'], ['sudo make install', 'установить в /usr/local', 'шаг 4'], ['--prefix=$HOME/.local', 'установить к себе', 'без sudo']] },
      examples: [
        { title: 'Скачать исходники', cmd: 'wget -q ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz && tar tzf greet-1.0.tar.gz', out: 'greet-1.0/configure', note: 'tar t — посмотреть содержимое, не распаковывая.' },
      ],
      confuse: [
        { a: ['make', 'собирает в каталоге исходников'], b: ['make install', 'копирует в систему'], rule: 'sudo нужен только для install.' },
        { a: ['/usr/bin', 'программы из пакетов (apt)'], b: ['/usr/local/bin', 'установленные вручную'], rule: 'Не смешивайте: apt не знает о make install.' },
      ],
      errors: [
        { msg: 'configure: error: no acceptable C compiler found in $PATH', why: 'Не установлен gcc: sudo apt install build-essential.' },
        { msg: "cp: cannot create regular file '/usr/local/bin/greet': Permission denied", why: 'make install без sudo — или используйте --prefix=$HOME/.local.' },
        { msg: 'make: *** No targets specified and no makefile found.  Stop.', why: 'Забыли ./configure — Makefile ещё не создан.' },
      ],
      quiz: [{ q: 'Что создаёт ./configure?', options: ['Программу', 'Makefile под вашу систему', 'Архив', 'Пакет .deb'], answer: 1, why: 'Дальше по Makefile работает make.' }],
      tasks: [
        term('s23-4-1', 'repeat', 'Скачайте исходники: ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz', { files: CX, checks: [{ cmd: 'wget|curl' }, { file: '/home/learner/greet-1.0.tar.gz', exists: true }], hints: ['wget ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz'], solution: ['wget ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz'] }),
        term('s23-4-2', 'do', 'Распакуйте greet-1.0.tar.gz, перейдите в каталог исходников и прочитайте README.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, checks: [{ cwd: '/home/learner/greet-1.0' }, { cmd: '(cat|less|more)\\s+README' }, { out: 'sudo make install' }], hints: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0; cat README'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', 'cat README'] }),
        term('s23-4-3', 'fix', 'configure ругается на отсутствие компилятора. Установите нужный пакет и повторите ./configure.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, broken: 'tar xzf greet-1.0.tar.gz; cd greet-1.0; ./configure', checks: [{ pkg: 'build-essential' }, { file: '/home/learner/greet-1.0/Makefile', exists: true }], hints: ['sudo apt install build-essential', 'cd greet-1.0 (если ещё не там) и ./configure'], solution: ['tar xzf greet-1.0.tar.gz', 'sudo apt install build-essential', 'cd greet-1.0', './configure'] }),
        term('s23-4-4', 'do', 'Распакуйте архив, выполните ./configure и make. Запустите собранную программу из каталога исходников.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, pkgs: B, checks: [{ file: '/home/learner/greet-1.0/greet', exists: true }, { last: '^\\*\\*\\* greet 1\\.0 \\*\\*\\*\\nWelcome to Linux!$' }], hints: ['tar xzf greet-1.0.tar.gz; cd greet-1.0', './configure; make; ./greet'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', './configure', 'make', './greet'] }),
        pick('s23-4-5', 'predict', 'make install без sudo выдал «Permission denied». Почему?', ['Программа не собрана', '/usr/local/bin принадлежит root', 'Нет Makefile', 'Неправильный архив'], 1, 'Запись в системные каталоги — только root.'),
        term('s23-4-6', 'do', 'Установите greet в систему (/usr/local/bin) и запустите её просто по имени.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, pkgs: B, checks: [{ file: '/usr/local/bin/greet', exists: true }, { cmd: '^\\s*greet\\s*$' }, { last: 'Welcome' }], hints: ['tar xzf greet-1.0.tar.gz; cd greet-1.0; ./configure; make', 'sudo make install', 'greet'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', './configure', 'make', 'sudo make install', 'greet'] }),
        term('s23-4-7', 'do', 'Установите greet без прав root — в ~/.local (ключ --prefix у configure).', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, pkgs: B, checks: [{ cmd: '--prefix=' }, { file: '/home/learner/.local/bin/greet', exists: true }, { file: '/usr/local/bin/greet', exists: false }], hints: ['./configure --prefix=$HOME/.local', 'make install (без sudo)'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', './configure --prefix=$HOME/.local', 'make install'] }),
        pick('s23-4-8', 'choose', 'В каком порядке выполняют шаги установки из исходников?', ['make → ./configure → make install', './configure → make → sudo make install', 'sudo make install → make', 'tar → make install'], 1, 'Проверить систему → собрать → установить.'),
      ],
    },
  ],
  scenario: {
    title: 'Своя сборка',
    intro: 'Коллега прислал ссылку на исходники greet. Соберите и установите программу, ничего не испортив в системе.',
    files: CX,
    steps: [
      { goal: 'Установите инструменты сборки.', checks: [{ pkg: 'build-essential' }], hint: 'sudo apt install build-essential', solution: ['sudo apt install build-essential'] },
      { goal: 'Скачайте ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz и распакуйте.', checks: [{ file: '/home/learner/greet-1.0/configure', exists: true }], hint: 'wget …; tar xzf greet-1.0.tar.gz', solution: ['wget ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz', 'tar xzf greet-1.0.tar.gz'] },
      { goal: 'Подготовьте сборку для установки в ~/.local и соберите программу.', checks: [{ file: '/home/learner/greet-1.0/Makefile', has: 'PREFIX = /home/learner/.local' }, { file: '/home/learner/greet-1.0/greet', exists: true }], hint: 'cd greet-1.0; ./configure --prefix=$HOME/.local; make', solution: ['cd greet-1.0', './configure --prefix=$HOME/.local', 'make'] },
      { goal: 'Установите и запустите ~/.local/bin/greet.', checks: [{ file: '/home/learner/.local/bin/greet', exists: true }, { last: 'Welcome to Linux!' }], hint: 'make install; ~/.local/bin/greet', solution: ['make install', '~/.local/bin/greet'] },
      { goal: 'Уберите за собой промежуточные файлы сборки в каталоге исходников.', checks: [{ cmd: 'make\\s+clean' }, { file: '/home/learner/greet-1.0/main.o', exists: false }], hint: 'make clean', solution: ['make clean'] },
    ],
  },
}
