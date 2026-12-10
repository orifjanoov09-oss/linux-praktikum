import type { FsSpec } from '../../engine/vfs'

/**
 * Общая песочница-полигон для всех глав. Примеры в теории написаны так,
 * чтобы работать в ней дословно: меняя этот набор, проверьте примеры (npm test).
 */
export const SANDBOX: FsSpec = {
  '/home/learner/Documents/report.txt': 'Отчёт за ноябрь\nПродажи выросли на 12%\nРасходы снизились на 3%\n',
  '/home/learner/Documents/notes.txt': 'купить хлеб\nпозвонить маме\nвыучить grep\n',
  '/home/learner/Documents/todo.txt': 'сделать бэкап\nобновить систему\n',
  '/home/learner/Pictures/cat.jpg': 'JPG\nкот',
  '/home/learner/Pictures/dog.png': 'PNG\nпёс',
  '/home/learner/Pictures/img1.jpg': 'JPG\n1',
  '/home/learner/Pictures/img2.jpg': 'JPG\n2',
  '/home/learner/Pictures/img10.jpg': 'JPG\n10',
  '/home/learner/Pictures/Img3.JPG': 'JPG\n3',
  '/home/learner/Music/': { dir: true },
  '/home/learner/projects/notes.txt': 'идеи для сайта\n',
  '/home/learner/projects/web/index.html': '<!DOCTYPE html>\n<h1>Привет</h1>\n',
  '/home/learner/projects/web/style.css': 'body { margin: 0 }\n',
  '/home/learner/projects/web/app.js': 'console.log("hi")\n',
  '/home/learner/projects/scripts/hello.sh': { c: '#!/bin/bash\necho "Привет, $1"\n', x: true },
  '/home/learner/logs/app.log': 'INFO старт сервера\nERROR не найден файл config.yml\nINFO запрос /index.html\nWARN медленный ответ 2.1s\nERROR сбой соединения с базой\nINFO запрос /about.html\n',
  '/home/learner/logs/old.log': 'INFO давняя запись\n',
  '/home/learner/data/names.txt': 'Борис\nАнна\nВера\nАнна\nБорис\nАнна\n',
  '/home/learner/data/numbers.txt': '10\n2\n33\n4\n',
  '/home/learner/data/people.csv': 'имя,город,возраст\nАнна,Москва,31\nБорис,Казань,27\nВера,Омск,45\n',
}
