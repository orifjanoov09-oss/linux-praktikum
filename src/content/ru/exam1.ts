import type { Exam } from '../types'

/** Зачёт первой части (главы 1–10): одна рабочая ситуация и вопросы на понимание. */
export const exam1to6: Exam = {
  id: 'shotts-exam-1',
  title: 'Зачёт: основы оболочки (главы 1–10)',
  scenes: [
    {
      title: 'Наведите порядок в отчётах',
      intro: 'В каталоге reports скопились выгрузки и черновики. Разберите их, ничего лишнего не удалив.',
      files: {
        '/home/learner/reports/sales-jan.csv': 'месяц,сумма\nянварь,120\n',
        '/home/learner/reports/sales-feb.csv': 'месяц,сумма\nфевраль,95\n',
        '/home/learner/reports/draft1.tmp': 'черновик',
        '/home/learner/reports/draft2.tmp': 'черновик',
        '/home/learner/reports/server.log': 'INFO ok\nERROR диск\nINFO ok\nERROR сеть\nWARN медленно\n',
        '/home/learner/reports/cleanup.sh': '#!/bin/bash\necho очистка завершена\n',
      },
      steps: [
        { goal: 'Создайте каталог archive/2026 одной командой (родителя ещё нет).', checks: [{ file: '/home/learner/archive/2026', is: 'dir' }], hint: 'mkdir -p', solution: ['mkdir -p archive/2026'] },
        { goal: 'Скопируйте все .csv из reports в archive/2026 (оригиналы оставьте).', checks: [{ file: '/home/learner/archive/2026/sales-jan.csv', exists: true }, { file: '/home/learner/archive/2026/sales-feb.csv', exists: true }, { file: '/home/learner/reports/sales-jan.csv', exists: true }], hint: 'cp reports/*.csv archive/2026', solution: ['cp reports/*.csv archive/2026'] },
        { goal: 'Удалите черновики .tmp из reports.', checks: [{ file: '/home/learner/reports/draft1.tmp', exists: false }, { file: '/home/learner/reports/draft2.tmp', exists: false }, { file: '/home/learner/reports/server.log', exists: true }], hint: 'Сначала ls reports/*.tmp, потом rm.', solution: ['rm reports/*.tmp'] },
        { goal: 'Сохраните строки с ERROR из reports/server.log в errors.txt (в домашнем каталоге).', checks: [{ file: '/home/learner/errors.txt', eq: 'ERROR диск\nERROR сеть\n' }], hint: 'grep … > errors.txt', solution: ['grep ERROR reports/server.log > errors.txt'] },
        { goal: 'Создайте в домашнем каталоге ярлык latest на archive/2026.', checks: [{ file: '/home/learner/latest', is: 'link', link: 'archive/2026' }], hint: 'ln -s цель имя', solution: ['ln -s archive/2026 latest'] },
        { goal: 'Сделайте reports/cleanup.sh исполняемым для владельца и запустите его.', checks: [{ out: '^очистка завершена$' }], hint: 'chmod u+x, затем ./reports/cleanup.sh', solution: ['chmod u+x reports/cleanup.sh', './reports/cleanup.sh'] },
        { goal: 'Запустите в фоне sleep 600 (имитация долгой выгрузки), затем остановите это задание.', checks: [{ cmd: 'sleep\\s+600\\s*&' }, { jobs: 0 }, { cmd: '^\\s*kill' }], hint: 'sleep 600 &; kill %1', solution: ['sleep 600 &', 'kill %1'] },
      ],
    },
  ],
  quiz: [
    { q: 'Вы в /home/learner/projects. Куда приведёт cd ../logs?', options: ['/logs', '/home/learner/logs', '/home/learner/projects/logs', '/home/logs'], answer: 1, why: '.. поднимает в /home/learner, оттуда в logs.' },
    { q: 'Чем отличаются cp и mv?', options: ['Ничем', 'cp оставляет оригинал, mv его переносит', 'mv копирует каталоги, cp нет', 'cp быстрее'], answer: 1, why: 'Копия против переезда.' },
    { q: 'Что сделает rm * .tmp (с пробелом)?', options: ['Удалит .tmp-файлы', 'Удалит все файлы каталога', 'Ничего', 'Спросит подтверждение'], answer: 1, why: '* раскрывается во все имена.' },
    { q: 'Почему ls > out.txt не убирает с экрана сообщение об ошибке?', options: ['Ошибка в ls', '> перенаправляет только поток 1, а ошибки идут в поток 2', 'Файл занят', 'Нужен >>'], answer: 1, why: 'Ошибки — stderr, номер 2.' },
    { q: 'Зачем перед uniq ставят sort?', options: ['Ускорить', 'uniq убирает только соседние повторы', 'Без sort ошибка', 'Чтобы посчитать строки'], answer: 1, why: 'sort собирает одинаковые строки рядом.' },
    { q: 'Как узнать, что такое cd: программа, встроенная команда или псевдоним?', options: ['which cd', 'type cd', 'man cd', 'cd --help'], answer: 1, why: 'type знает все виды команд.' },
    { q: 'Что выведет echo "$HOME" и echo \'$HOME\'?', options: ['Одно и то же', 'Путь к дому и буквально $HOME', 'Буквально $HOME и путь', 'Ошибку'], answer: 1, why: 'В двойных кавычках переменные раскрываются, в одинарных — нет.' },
    { q: 'Какой режим chmod даёт rwxr-xr-x?', options: ['644', '755', '700', '777'], answer: 1, why: '7=rwx, 5=r-x, 5=r-x.' },
    { q: 'Чем Ctrl+Z отличается от Ctrl+C?', options: ['Ничем', 'Ctrl+Z приостанавливает, Ctrl+C прерывает', 'Ctrl+Z копирует', 'Ctrl+C приостанавливает'], answer: 1, why: 'Пауза против остановки.' },
    { q: 'Процесс не реагирует на kill PID. Что дальше?', options: ['kill -9 PID', 'kill -STOP PID', 'Подождать сутки', 'chmod 000'], answer: 0, why: 'KILL нельзя перехватить.' },
  ],
}
