import type { FsSpec } from '../../engine/vfs'

/**
 * Shared playground for every chapter (Uzbek course). Lesson examples are written to work in it
 * verbatim: when changing these files, run the examples again (npm test).
 * Same paths and the same sort order of lines as the Russian sandbox, so lessons translate one to one.
 */
export const SANDBOX: FsSpec = {
  '/home/learner/Documents/report.txt': 'Noyabr hisoboti\nSavdo 12% ga oshdi\nXarajatlar 3% ga kamaydi\n',
  '/home/learner/Documents/notes.txt': 'non sotib olish\nonamga qoʻngʻiroq qilish\ngrep ni oʻrganish\n',
  '/home/learner/Documents/todo.txt': 'zaxira nusxa olish\ntizimni yangilash\n',
  '/home/learner/Pictures/cat.jpg': 'JPG\nmushuk',
  '/home/learner/Pictures/dog.png': 'PNG\nit',
  '/home/learner/Pictures/img1.jpg': 'JPG\n1',
  '/home/learner/Pictures/img2.jpg': 'JPG\n2',
  '/home/learner/Pictures/img10.jpg': 'JPG\n10',
  '/home/learner/Pictures/Img3.JPG': 'JPG\n3',
  '/home/learner/Music/': { dir: true },
  '/home/learner/projects/notes.txt': 'sayt uchun gʻoyalar\n',
  '/home/learner/projects/web/index.html': '<!DOCTYPE html>\n<h1>Salom</h1>\n',
  '/home/learner/projects/web/style.css': 'body { margin: 0 }\n',
  '/home/learner/projects/web/app.js': 'console.log("hi")\n',
  '/home/learner/projects/scripts/hello.sh': { c: '#!/bin/bash\necho "Salom, $1"\n', x: true },
  '/home/learner/logs/app.log': 'INFO server ishga tushdi\nERROR config.yml fayli topilmadi\nINFO soʻrov /index.html\nWARN sekin javob 2.1s\nERROR maʼlumotlar bazasiga ulanishda xato\nINFO soʻrov /about.html\n',
  '/home/learner/logs/old.log': 'INFO eski yozuv\n',
  '/home/learner/data/names.txt': 'Bobur\nAziza\nVali\nAziza\nBobur\nAziza\n',
  '/home/learner/data/numbers.txt': '10\n2\n33\n4\n',
  '/home/learner/data/people.csv': 'ism,shahar,yosh\nAziza,Toshkent,31\nBobur,Samarqand,27\nVali,Xiva,45\n',
}
