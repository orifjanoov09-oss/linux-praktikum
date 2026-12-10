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

/** 3-qism sinovi (14–23-boblar): paketlar, tashuvchilar, tarmoq, qidiruv, arxivlar, matnlar, bosib chiqarish, kompilyatsiya. */
export const exam3: Exam = {
  id: 'shotts-exam-3',
  title: 'Sinov: kundalik vazifalar (14–23-boblar)',
  scenes: [
    {
      title: 'Tungi xizmat koʻrsatish',
      intro: '~/srv da jurnallar va keraksiz fayllar toʻplanib qolgan. Tartibga keltiring, zaxira nusxa oling va uni ikki joyga joylang: serverga va flesh-diskka.',
      files: {
        '/home/learner/srv/logs/app.log': 'INFO ishga tushdi\nERROR disk toʻlgan\n',
        '/home/learner/srv/logs/db.log': 'INFO ulanish\n',
        '/home/learner/srv/logs/cache.tmp': 'axlat\n',
        '/home/learner/srv/tmp/a.tmp': 'axlat\n',
        '/home/learner/srv/tmp/b.tmp': 'axlat\n',
      },
      steps: [
        { goal: 'Bitta find buyrugʻi bilan ~/srv dagi barcha *.tmp fayllarni oʻchiring.', checks: [{ cmd: 'find' }, { file: '/home/learner/srv/logs/cache.tmp', exists: false }, { file: '/home/learner/srv/tmp/b.tmp', exists: false }, { file: '/home/learner/srv/logs/app.log', exists: true }], hint: "find ~/srv -name '*.tmp' -delete", solution: ["find ~/srv -name '*.tmp' -delete"] },
        { goal: '~/srv/logs katalogini siqilgan ~/backup/logs.tar.gz arxiviga joylang (ichida yoʻl logs/… boʻlsin).', checks: [{ file: '/home/learner/backup/logs.tar.gz', has: 'logs/app.log' }], hint: 'mkdir -p ~/backup; tar czf ~/backup/logs.tar.gz -C ~/srv logs', solution: ['mkdir -p ~/backup', 'tar czf ~/backup/logs.tar.gz -C ~/srv logs'] },
        { goal: 'Arxivni server nomli serverdagi backup katalogiga yuboring (learner ning uy katalogida).', checks: [{ remote: '/home/learner/backup/logs.tar.gz', exists: true }], hint: 'scp ~/backup/logs.tar.gz server:backup/', solution: ['scp ~/backup/logs.tar.gz server:backup/'] },
        { goal: '/dev/sdb1 flesh-diskni /mnt/flash ga montaj qiling va arxivni oʻsha yerga nusxalang.', checks: [{ file: '/mnt/flash/logs.tar.gz', exists: true }], hint: 'sudo mount /dev/sdb1 /mnt/flash; sudo cp ~/backup/logs.tar.gz /mnt/flash/', solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo cp ~/backup/logs.tar.gz /mnt/flash/'] },
        { goal: 'Flesh-diskni xavfsiz uzing.', checks: [{ cmd: 'umount' }, { file: '/mnt/flash/logs.tar.gz', exists: false }], hint: 'sudo umount /mnt/flash', solution: ['sudo umount /mnt/flash'] },
      ],
    },
    {
      title: 'Veb-server jurnalini tahlil qilish',
      intro: 'Rahbar access.log boʻyicha qisqa hisobot soʻrayapti: nechta xato boʻlgan, kim eng faol va qaysi sahifalar topilmagan.',
      files: { '/home/learner/access.log': ACCESS },
      steps: [
        { goal: 'Nechta soʻrov 404 kodi bilan tugaganini hisoblang.', checks: [{ cmd: 'grep' }, { last: '^3$' }], hint: "grep -c ' 404 ' access.log", solution: ["grep -c ' 404 ' access.log"] },
        { goal: 'Eng faol IP-manzilni soʻrovlar soni bilan chiqaring (bitta satr).', checks: [{ cmd: 'uniq\\s+-c' }, { last: '^\\s*4 10\\.0\\.0\\.5$' }], hint: "cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -1", solution: ["cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -1"] },
        { goal: '404 qaytargan sahifalarning saralangan, takrorlanmaydigan roʻyxatini errors.txt ga saqlang.', checks: [{ file: '/home/learner/errors.txt', eq: '/admin\n/old.html\n' }], hint: "grep ' 404 ' access.log | cut -d' ' -f6 | sort -u > errors.txt", solution: ["grep ' 404 ' access.log | cut -d' ' -f6 | sort -u > errors.txt"] },
        { goal: 'Jurnal nusxasi clean.log da barcha IP-manzillarni «yashirin» soʻziga almashtiring (sed -E, muntazam ifoda).', checks: [{ file: '/home/learner/clean.log', re: '^yashirin - - \\[' }, { file: '/home/learner/clean.log', re: '^(?![\\s\\S]*10\\.0\\.0)' }], hint: "sed -E 's/^[0-9]+(\\.[0-9]+){3}/yashirin/' access.log > clean.log", solution: ["sed -E 's/^[0-9]+(\\.[0-9]+){3}/yashirin/' access.log > clean.log"] },
        { goal: 'errors.txt ni raqamlang va pdf printeriga errors bosma ish sarlavhasi bilan «chop eting».', checks: [{ file: '/home/learner/PDF/errors-job1.pdf', re: '1\\t/admin' }], hint: 'nl errors.txt | lpr -P pdf -T errors', solution: ['nl errors.txt | lpr -P pdf -T errors'] },
      ],
    },
    {
      title: 'Shoshilinch kompilyatsiya',
      intro: 'Dasturchi tool utilitasini xato bilan qoldirib, taʼtilga chiqib ketdi. Uni kompilyatsiya qilib, barcha foydalanuvchilar uchun oʻrnatish kerak.',
      pkgs: ['build-essential'],
      files: {
        '/home/learner/tool/main.c': '#include <stdio.h>\n\nint main(void)\n{\n    printf("tool 2.0: hammasi tayyor\\n")\n    return 0;\n}\n',
        '/home/learner/tool/Makefile': 'PREFIX = /usr/local\n\ntool: main.c\n\tgcc -o tool main.c\n\ninstall: tool\n\tcp tool $(PREFIX)/bin/tool\n\nclean:\n\trm -f tool\n',
      },
      steps: [
        { goal: '~/tool ga oʻting, kompilyatsiya xatosini toping, tuzating va dasturni make orqali yigʻing.', checks: [{ file: '/home/learner/tool/tool', exists: true }, { hist: '^\\s*make' }], hint: 'make xato satrini koʻrsatadi. sed -i \'s/")$/");/\' main.c; make', solution: ['cd ~/tool', "sed -i 's/\")$/\");/' main.c", 'make'] },
        { goal: 'tool ni tizimga oʻrnating va uni shunchaki nomi bilan ishga tushiring.', checks: [{ file: '/usr/local/bin/tool', exists: true }, { last: '^tool 2\\.0: hammasi tayyor$' }], hint: 'sudo make install; tool', solution: ['sudo make install', 'tool'] },
        { goal: 'Manba kodlari katalogidagi yigʻish natijalarini oʻchiring (oʻrnatilgan nusxa qolishi kerak).', checks: [{ cmd: 'make\\s+clean' }, { file: '/home/learner/tool/tool', exists: false }, { file: '/usr/local/bin/tool', exists: true }], hint: 'make clean', solution: ['make clean'] },
      ],
    },
  ],
  quiz: [
    { q: 'apt va dpkg ning farqi nimada?', options: ['Farqi yoʻq', 'apt paketlarni yuklab oladi va bogʻliqliklarni hal qiladi, dpkg esa yuklab olingan .deb bilan ishlaydi', 'dpkg yangiroq', 'apt faqat root uchun'], answer: 1, why: 'apt — yuqori darajali, dpkg — quyi darajali.' },
    { q: 'Flesh-diskni chiqarishdan oldin nega umount bajariladi?', options: ['Maʼlumotlarni oʻchirish uchun', 'Buferlarni tashuvchiga yozib, uni boʻshatish uchun', 'Egasini almashtirish uchun', 'Shart emas'], answer: 1, why: 'Aks holda maʼlumotning bir qismi yozilmay qolishi mumkin.' },
    { q: 'ssh-copy-id server nima qiladi?', options: ['Fayllarni serverga nusxalaydi', 'Ochiq kalitingizni serverdagi authorized_keys ga joylaydi', 'Kalit yaratadi', 'Parolni oʻzgartiradi'], answer: 1, why: 'Shundan keyin kirish kalit orqali boʻladi.' },
    { q: 'locate va find ning farqi nimada?', options: ['Farqi yoʻq', 'locate bazadan qidiradi (tez, lekin eskirgan boʻlishi mumkin), find esa kataloglarni hozir aylanib chiqadi', 'find faqat nomlar boʻyicha', 'locate fayllarni oʻchiradi'], answer: 1, why: 'locate bazasini updatedb yangilaydi.' },
    { q: 'tar czf a.tar.gz dir nima qiladi?', options: ['Arxivni ochadi', 'Katalogning gzip bilan siqilgan arxivini yaratadi', 'Tarkibini koʻrsatadi', 'Solishtiradi'], answer: 1, why: 'c — create, z — gzip, f — arxiv fayli.' },
    { q: 'grep -E \'^[0-9]{3}$\' nimani topadi?', options: ['3 ta raqam bor satrlarni', 'Roppa-rosa uchta raqamdan iborat satrlarni', '3 dan katta sonlarni', 'Hech narsani'], answer: 1, why: '^ va $ shablonni butun satrga bogʻlaydi.' },
    { q: 'uniq dan oldin odatda nega sort qoʻyiladi?', options: ['Chiroyli boʻlishi uchun', 'uniq faqat yonma-yon takrorlarni olib tashlaydi', 'uniq sort siz ishlamaydi', 'sort natijani tezlashtiradi'], answer: 1, why: 'sort bir xil satrlarni birga jamlaydi.' },
    { q: 'office-4 bosib chiqarish bosma ishi qaysi buyruq bilan bekor qilinadi?', options: ['kill 4', 'cancel office-4', 'lpq -d 4', 'rm office-4'], answer: 1, why: 'cancel (yoki lprm 4).' },
    { q: 'gcc «undefined reference to `report\'» deb xabar berdi. Bu nima degani?', options: ['Sintaksis xatosi', 'Bogʻlovchi funksiya kodini topa olmadi — fayl yoki kutubxona yetishmayapti', 'Huquq yoʻq', 'Fayl juda katta'], answer: 1, why: 'Bu bogʻlash bosqichidagi xato.' },
    { q: 'sudo make install dasturlarni odatda qayerga oʻrnatadi?', options: ['/usr/bin', '/usr/local/bin', '~/bin', '/opt'], answer: 1, why: '/usr/local — qoʻlda oʻrnatilganlar uchun.' },
  ],
}
