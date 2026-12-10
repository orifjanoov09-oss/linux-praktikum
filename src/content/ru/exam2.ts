import type { Exam } from '../types'

/** Зачёт второй части (главы 11–13): окружение, файлы запуска, PATH, приглашение. */
export const exam2: Exam = {
  id: 'shotts-exam-2',
  title: 'Зачёт: настройка среды (главы 11–13)',
  scenes: [
    {
      title: 'Рабочее место нового сотрудника',
      intro: 'Вам выдали учётную запись и папку со служебными скриптами. Настройте окружение так, чтобы всё работало в каждом новом окне.',
      files: {
        '/home/learner/scripts/deploy': { c: '#!/bin/bash\necho "выкладка: $STAGE"\n', x: true },
      },
      steps: [
        { goal: 'Сделайте резервную копию ~/.bashrc в ~/.bashrc.bak.', checks: [{ file: '/home/learner/.bashrc.bak', has: 'alias ll=' }], hint: 'cp ~/.bashrc ~/.bashrc.bak', solution: ['cp ~/.bashrc ~/.bashrc.bak'] },
        { goal: 'Допишите в ~/.bashrc строку, добавляющую ~/scripts в PATH ($ — буквально).', checks: [{ file: '/home/learner/.bashrc', has: 'export PATH=$PATH:$HOME/scripts' }], hint: "echo 'export PATH=$PATH:$HOME/scripts' >> ~/.bashrc", solution: ["echo 'export PATH=$PATH:$HOME/scripts' >> ~/.bashrc"] },
        { goal: 'Допишите туда же переменную окружения STAGE=test (через export).', checks: [{ file: '/home/learner/.bashrc', has: 'export STAGE=test' }], hint: "echo 'export STAGE=test' >> ~/.bashrc", solution: ["echo 'export STAGE=test' >> ~/.bashrc"] },
        { goal: "Допишите приглашение PS1='\\u:\\W> ' в конец ~/.bashrc.", checks: [{ file: '/home/learner/.bashrc', has: "PS1='\\u:\\W> '" }], hint: "echo \"PS1='\\u:\\W> '\" >> ~/.bashrc", solution: ["echo \"PS1='\\u:\\W> '\" >> ~/.bashrc"] },
        { goal: 'Примените настройки в текущем окне и запустите deploy просто по имени.', checks: [{ out: '^выкладка: test$' }, { var: 'PS1', eq: '\\u:\\W> ' }], hint: 'source ~/.bashrc; deploy', solution: ['source ~/.bashrc', 'deploy'] },
      ],
    },
  ],
  quiz: [
    { q: 'Чем export X=1 отличается от X=1?', options: ['Ничем', 'Переменную увидят запущенные программы', 'Переменная сохранится навсегда', 'Переменная станет только для чтения'], answer: 1, why: 'export помещает переменную в окружение дочерних процессов.' },
    { q: 'Какой файл читает новое окно терминала в Ubuntu?', options: ['~/.profile', '~/.bashrc', '/etc/passwd', '~/.bash_history'], answer: 1, why: 'Невходная интерактивная оболочка читает ~/.bashrc.' },
    { q: 'Как применить изменения ~/.bashrc без нового окна?', options: ['bash ~/.bashrc', 'source ~/.bashrc', 'chmod +x ~/.bashrc', 'cat ~/.bashrc'], answer: 1, why: 'bash запустит дочернюю оболочку, и изменения исчезнут вместе с ней.' },
    { q: 'Что сломает команда export PATH=/opt/bin?', options: ['Ничего', 'Системные команды перестанут находиться', 'Удалит /opt/bin', 'Сбросит пароль'], answer: 1, why: 'PATH заменён целиком. Правильно: export PATH=$PATH:/opt/bin.' },
    { q: 'Почему свой скрипт в текущем каталоге запускают как ./script?', options: ['Так быстрее', 'Текущего каталога нет в PATH', 'Иначе нет прав', 'Таково требование vi'], answer: 1, why: 'Поиск по имени идёт только по каталогам из PATH.' },
    { q: 'Как выйти из vi без сохранения?', options: [':wq', ':q!', 'ZZ', 'Ctrl+C'], answer: 1, why: ':q! выбрасывает правки.' },
    { q: 'Что делает :%s/a/b/g в vi?', options: ['Ищет a', 'Заменяет a на b во всём файле', 'Удаляет строку', 'Сохраняет файл'], answer: 1, why: '% — все строки, g — все вхождения.' },
    { q: 'Что покажет \\W в каталоге ~/projects/web?', options: ['~/projects/web', 'web', 'learner', '/home'], answer: 1, why: '\\W — только имя текущего каталога.' },
    { q: 'Зачем коды цвета в PS1 обрамляют \\[ и \\]?', options: ['Для яркости', 'Чтобы bash знал, что эти символы невидимые', 'Это синтаксис массивов', 'Без них цвет не работает'], answer: 1, why: 'Иначе bash неверно считает длину строки и ломает перенос.' },
  ],
}
