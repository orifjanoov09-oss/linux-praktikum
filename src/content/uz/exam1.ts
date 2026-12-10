import type { Exam } from '../types'

/** 1-qism sinovi (1–10-boblar): bitta ish vaziyati va tushunishga doir savollar. */
export const exam1to6: Exam = {
  id: 'shotts-exam-1',
  title: 'Sinov: shell asoslari (1–10-boblar)',
  scenes: [
    {
      title: 'Hisobotlarni tartibga keltiring',
      intro: 'reports katalogida yuklab olingan fayllar va qoralamalar toʻplanib qolgan. Ularni tartibga keltiring, ortiqcha hech narsani oʻchirmang.',
      files: {
        '/home/learner/reports/sales-jan.csv': 'oy,summa\nyanvar,120\n',
        '/home/learner/reports/sales-feb.csv': 'oy,summa\nfevral,95\n',
        '/home/learner/reports/draft1.tmp': 'qoralama',
        '/home/learner/reports/draft2.tmp': 'qoralama',
        '/home/learner/reports/server.log': 'INFO ok\nERROR disk\nINFO ok\nERROR tarmoq\nWARN sekin\n',
        '/home/learner/reports/cleanup.sh': '#!/bin/bash\necho tozalash tugadi\n',
      },
      steps: [
        { goal: 'archive/2026 katalogini bitta buyruq bilan yarating (ota katalog hali yoʻq).', checks: [{ file: '/home/learner/archive/2026', is: 'dir' }], hint: 'mkdir -p', solution: ['mkdir -p archive/2026'] },
        { goal: 'reports dagi barcha .csv fayllarni archive/2026 ga nusxalang (asl nusxalar qolsin).', checks: [{ file: '/home/learner/archive/2026/sales-jan.csv', exists: true }, { file: '/home/learner/archive/2026/sales-feb.csv', exists: true }, { file: '/home/learner/reports/sales-jan.csv', exists: true }], hint: 'cp reports/*.csv archive/2026', solution: ['cp reports/*.csv archive/2026'] },
        { goal: 'reports dagi .tmp qoralamalarni oʻchiring.', checks: [{ file: '/home/learner/reports/draft1.tmp', exists: false }, { file: '/home/learner/reports/draft2.tmp', exists: false }, { file: '/home/learner/reports/server.log', exists: true }], hint: 'Avval ls reports/*.tmp, keyin rm.', solution: ['rm reports/*.tmp'] },
        { goal: 'reports/server.log dagi ERROR bor satrlarni uy katalogidagi errors.txt ga saqlang.', checks: [{ file: '/home/learner/errors.txt', eq: 'ERROR disk\nERROR tarmoq\n' }], hint: 'grep … > errors.txt', solution: ['grep ERROR reports/server.log > errors.txt'] },
        { goal: 'Uy katalogida archive/2026 ga ishora qiluvchi latest yorligʻini yarating.', checks: [{ file: '/home/learner/latest', is: 'link', link: 'archive/2026' }], hint: 'ln -s manzil nom', solution: ['ln -s archive/2026 latest'] },
        { goal: 'reports/cleanup.sh ni egasi uchun bajariladigan qiling va ishga tushiring.', checks: [{ out: '^tozalash tugadi$' }], hint: 'chmod u+x, keyin ./reports/cleanup.sh', solution: ['chmod u+x reports/cleanup.sh', './reports/cleanup.sh'] },
        { goal: 'sleep 600 ni fonda ishga tushiring (uzoq yuklab olishni taqlid qiladi), keyin bu ishni toʻxtating.', checks: [{ cmd: 'sleep\\s+600\\s*&' }, { jobs: 0 }, { cmd: '^\\s*kill' }], hint: 'sleep 600 &; kill %1', solution: ['sleep 600 &', 'kill %1'] },
      ],
    },
  ],
  quiz: [
    { q: 'Siz /home/learner/projects da turibsiz. cd ../logs sizni qayerga olib boradi?', options: ['/logs', '/home/learner/logs', '/home/learner/projects/logs', '/home/logs'], answer: 1, why: '.. sizni /home/learner ga koʻtaradi, u yerdan logs ga oʻtasiz.' },
    { q: 'cp va mv ning farqi nimada?', options: ['Farqi yoʻq', 'cp asl nusxani qoldiradi, mv uni koʻchiradi', 'mv kataloglarni nusxalaydi, cp esa yoʻq', 'cp tezroq'], answer: 1, why: 'Nusxa va koʻchirish.' },
    { q: 'rm * .tmp (boʻshliq bilan) nima qiladi?', options: ['.tmp fayllarni oʻchiradi', 'Katalogdagi barcha fayllarni oʻchiradi', 'Hech narsa qilmaydi', 'Tasdiq soʻraydi'], answer: 1, why: '* barcha nomlarga kengayadi.' },
    { q: 'Nega ls > out.txt xato xabarini ekrandan olib tashlamaydi?', options: ['ls da xato bor', '> faqat 1-oqimni yoʻnaltiradi, xatolar esa 2-oqimga ketadi', 'Fayl band', '>> kerak'], answer: 1, why: 'Xatolar — stderr, raqami 2.' },
    { q: 'uniq dan oldin nega sort qoʻyiladi?', options: ['Tezlashtirish uchun', 'uniq faqat yonma-yon takrorlarni olib tashlaydi', 'sort siz xato chiqadi', 'Satrlarni sanash uchun'], answer: 1, why: 'sort bir xil satrlarni yonma-yon jamlaydi.' },
    { q: 'cd nima ekanini — dastur, ichki buyruq yoki taxallus ekanini — qanday bilish mumkin?', options: ['which cd', 'type cd', 'man cd', 'cd --help'], answer: 1, why: 'type buyruqlarning barcha turlarini biladi.' },
    { q: 'echo "$HOME" va echo \'$HOME\' nima chiqaradi?', options: ['Ikkalasi bir xil', 'Uy yoʻlini va aynan $HOME ni', 'Aynan $HOME ni va uy yoʻlini', 'Xato'], answer: 1, why: 'Qoʻshtirnoqda oʻzgaruvchilar kengaytiriladi, bitta tirnoqda esa yoʻq.' },
    { q: 'chmod ning qaysi rejimi rwxr-xr-x beradi?', options: ['644', '755', '700', '777'], answer: 1, why: '7=rwx, 5=r-x, 5=r-x.' },
    { q: 'Ctrl+Z va Ctrl+C ning farqi nimada?', options: ['Farqi yoʻq', 'Ctrl+Z toʻxtatib turadi, Ctrl+C uzadi', 'Ctrl+Z nusxalaydi', 'Ctrl+C toʻxtatib turadi'], answer: 1, why: 'Pauza va toʻxtatish.' },
    { q: 'Jarayon kill PID ga javob bermayapti. Keyin nima qilinadi?', options: ['kill -9 PID', 'kill -STOP PID', 'Bir kun kutish', 'chmod 000'], answer: 0, why: 'KILL signalini ushlab boʻlmaydi.' },
  ],
}
