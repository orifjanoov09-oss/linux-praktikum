import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

/** Poligon + qidirish uchun eski fayllar va axlat. */
const MESS: FsSpec = {
  ...SANDBOX,
  '/home/learner/tmp/a.tmp': 'x\n',
  '/home/learner/tmp/b.tmp': '',
  '/home/learner/tmp/keep.txt': 'muhim\n',
  '/home/learner/projects/web/old.bak': 'eski\n',
  '/home/learner/Documents/draft.bak': '',
}

export const ch17: Chapter = {
  id: 17, book: 'shotts', title: 'Fayllarni qidirish', ref: { url: BOOK },
  summary: 'locate — nomlar bazasi boʻyicha bir lahzada qidirish; find — har qanday belgi boʻyicha qidirish (nom, tur, hajm, vaqt, huquqlar) va topilganlar ustida amallar (-delete, -exec, xargs).',
  topics: [
    {
      id: 'locate-find',
      title: 'locate va find: nom va tur boʻyicha qidirish',
      lead: '«Hisobot yozilgan fayl qayerdadir edi…» — Linuxda uni yuz minglab fayllar orasidan ham bitta buyruq bilan topadilar.',
      model: [
        '`locate nom_qismi` oldindan yigʻilgan **nomlar bazasi** boʻyicha qidiradi: bir lahzada, butun tizim boʻylab. Kamchiligi: baza sutkada bir marta yangilanadi (`sudo updatedb`), yangi fayllar unda boʻlmasligi mumkin.',
        '`find qayerda shartlar` kataloglarni **aynan hozir** aylanib chiqadi: sekinroq, lekin aniq va har qanday belgi boʻyicha. Shartsiz hammasini ketma-ket chiqaradi: `find Documents`.',
        '`-name \'shablon\'` — nom boʻyicha, shablonlar bilan (`*.txt`). Shablon **tirnoqqa olinadi**, aks holda shell `*` ni find dan oldin ochib yuboradi. `-iname` — harf registrini hisobga olmasdan.',
        '`-type f` — faqat oddiy fayllar, `-type d` — faqat kataloglar, `-type l` — havolalar. Ketma-ket bir nechta shart «VA» maʼnosini beradi: `find . -type f -name \'*.log\'`.',
      ],
      syntax: { synopsis: "locate nom   find [qayerda] [-name 'shablon'] [-iname …] [-type f|d|l]", options: [['locate notes', 'baza boʻyicha tez', 'tizimning biror joyida'], ["find . -name '*.txt'", 'nom shabloni boʻyicha', 'barcha matnlilar'], ["-iname '*.jpg'", 'registrni hisobga olmay', 'JPG va jpg'], ['-type d', 'faqat kataloglar', 'tuzilma'], ['-maxdepth 1', 'daraja chuqurligidan oshmay', 'faqat yuqori daraja']] },
      examples: [
        { title: 'Barcha .txt', cmd: "find . -name '*.txt'", out: './Documents/notes.txt', note: 'Yoʻl boshlanish nuqtasidan koʻrsatiladi.' },
        { title: 'Faqat kataloglar', cmd: 'find . -type d', out: '.', note: 'Boshlangʻich katalogning oʻzi ham mos keladi.' },
        { title: 'Nomlar bazasi boʻyicha', cmd: 'locate notes.txt', out: '/home/learner/Documents/notes.txt', note: 'Bir lahzada, lekin faqat bazada borini.' },
      ],
      confuse: [
        { a: ['locate', 'nomlar bazasi: tez, ortda qolishi mumkin'], b: ['find', 'jonli aylanib chiqish: sekinroq, aniq'], rule: 'Yangi fayl — faqat find.' },
        { a: ["find . -name '*.txt'", 'shablonni find oladi'], b: ['find . -name *.txt', 'shell * ni oldindan ochadi: xato yoki notoʻgʻri natija'], rule: 'Shablonlar — tirnoqda.' },
      ],
      errors: [{ msg: 'find: paths must precede expression', why: 'Tirnoqsiz shablon bir nechta nomga ochilib ketdi. Uni tirnoqqa oling.' }],
      quiz: [
        { q: 'Nega locate bir daqiqa oldin yaratilgan faylni topmasligi mumkin?', options: ['U faqat /usr da qidiradi', 'Nomlar bazasi hali yangilanmagan', 'sudo kerak', 'U faqat kataloglarni qidiradi'], answer: 1, why: 'Yangilash — sudo updatedb.' },
        { q: 'Faqat kataloglarni qanday topish mumkin?', options: ['-type f', '-type d', '-name d', '-dir'], answer: 1, why: 'd — directory.' },
      ],
      tasks: [
        term('s17-1-1', 'repeat', 'Uy katalogidan kengaytmasi .txt boʻlgan barcha fayllarni toping.', { files: MESS, checks: [{ cmd: "find\\s+\\S*\\s*-name\\s+['\"]\\*\\.txt['\"]" }, { out: 'Documents/notes\\.txt' }], hints: ["find . -name '*.txt'"], solution: ["find . -name '*.txt'"] }),
        term('s17-1-2', 'do', 'Pictures dagi barcha .jpg rasmlarini kengaytma registridan qatʼi nazar toping.', { files: MESS, checks: [{ cmd: '-iname' }, { out: 'Img3\\.JPG' }], hints: ["find Pictures -iname '*.jpg'"], solution: ["find Pictures -iname '*.jpg'"] }),
        term('s17-1-3', 'do', 'projects ning barcha ichki kataloglarini chiqaring (projects ning oʻzi ham kiradi).', { files: MESS, checks: [{ cmd: 'find\\s+projects\\s+-type\\s+d' }, { last: 'projects/web' }], hints: ['find projects -type d'], solution: ['find projects -type d'] }),
        term('s17-1-4', 'fix', 'Buyruq butun uy katalogidagi barcha .bak fayllarni topishi kerak, lekin shablon vaqtidan oldin ochilib ketyapti. Tuzating.', { files: MESS, broken: 'find . -name *.bak', checks: [{ cmd: "-name\\s+['\"]\\*\\.bak['\"]|-name\\s+\\\\\\*\\.bak" }, { out: 'old\\.bak' }, { out: 'draft\\.bak' }], hints: ['Shablon atrofiga tirnoq qoʻying.'], solution: ["find . -name '*.bak'"] }),
        pick('s17-1-5', 'choose', 'Tizimda sshd_config fayli qayerdaligini tez topish kerak. Nima eng tez?', ['find / -name sshd_config', 'locate sshd_config', 'ls -R /', 'grep sshd_config'], 1, 'locate baza boʻyicha bir lahzada qidiradi.'),
        term('s17-1-6', 'do', 'locate orqali nomida notes bor barcha fayllarni toping.', { files: MESS, checks: [{ cmd: 'locate\\s+notes' }, { out: '/home/learner/projects/notes\\.txt' }], hints: ['locate notes'], solution: ['locate notes'] }),
        pick('s17-1-7', 'predict', 'Buyruq nimani chiqaradi (a.txt va b.log fayllari bor katalogda)?', ['./a.txt', './a.txt va ./b.log', 'Hech narsa', 'Xatoni'], 0, 'Faqat nomi *.txt ga mos fayllar.', "find . -type f -name '*.txt'"),
        term('s17-1-8', 'do', 'projects katalogida jami nechta oddiy fayl borligini sanang (find + wc).', { files: MESS, checks: [{ cmd: 'find\\s+projects\\s+-type\\s+f\\s*\\|\\s*wc\\s+-l' }, { last: '^6$' }], hints: ['find projects -type f | wc -l'], solution: ['find projects -type f | wc -l'] }),
        term('s17-1-9', 'do', 'Uy katalogining faqat yuqori darajadagi (ichma-ich boʻlmagan) fayl va kataloglaridan nomi bosh harf bilan boshlanadiganlarini chiqaring.', { files: MESS, checks: [{ cmd: '-maxdepth\\s+1' }, { out: '^\\./Documents$' }], hints: ["find . -maxdepth 1 -name '[A-Z]*'"], solution: ["find . -maxdepth 1 -name '[A-Z]*'"] }),
      ],
    },
    {
      id: 'find-tests',
      title: 'find: hajm, vaqt, huquqlar, boʻshlik',
      lead: 'find ning kuchi shartlarda: «bir megabaytdan katta fayllar», «oxirgi sutkada oʻzgartirilganlar», «bajariladiganlar», «boʻshlar». Nom boʻyicha topib boʻlmaydiganni shunday topadilar.',
      model: [
        '`-size +1M` — megabaytdan katta, `-size -10k` — 10 KB dan kichik, `-size 0` — nol hajmli. Harflar: `c` bayt, `k` KB, `M` MB, `G` GB. `+` belgisi — katta, `-` — kichik, belgisiz — roppa-rosa.',
        '`-mtime -1` — bir sutkadan kam oldin oʻzgartirilgan, `-mtime +30` — 30 sutkadan koʻp oldin. `-mmin -10` — oxirgi 10 daqiqada. Xuddi shu + va - belgilari.',
        '`-empty` — boʻsh fayllar va kataloglar. `-user nom` — egasi boʻyicha. `-perm 644` — roppa-rosa shunday huquqlar, `-perm -u+x` — egasi uchun bajariladiganlar (hech boʻlmaganda shu bitlar).',
        'Shartlar birlashtiriladi: ketma-ket — «VA», `-o` — «YOKI», `!` yoki `-not` — «EMAS». Guruhlar — ekranlangan qavslarda: `\\( -name \'*.tmp\' -o -name \'*.bak\' \\)`.',
      ],
      syntax: { synopsis: 'find qayerda [-size ±N] [-mtime ±N] [-empty] [-perm …] [-user u] [! …] [… -o …]', options: [['-size +1M', '1 MB dan katta', 'nima joy egallayapti'], ['-mtime -1', 'sutkada oʻzgartirilgan', 'bugun nimani tahrir qildim'], ['-empty', 'boʻshlar', 'axlat'], ['-perm -u+x', 'egasi bajaradiganlar', 'skriptlar'], ['-o / !', 'YOKI / EMAS', 'murakkab shartlar']] },
      examples: [
        { title: 'Boʻshlar', cmd: 'find . -empty', out: './Music', note: 'Music boʻsh katalogi.' },
        { title: 'Bajariladiganlar', cmd: 'find . -type f -perm -u+x', out: './projects/scripts/hello.sh', note: 'x huquqli skript.' },
      ],
      confuse: [
        { a: ['-mtime -7', '7 kundan yangi'], b: ['-mtime +7', '7 kundan eski'], rule: 'Minus — yaqinda, plyus — anchadan beri.' },
        { a: ["-name '*.tmp' -name '*.bak'", 'VA — bir vaqtda, bunday boʻlmaydi'], b: ["-name '*.tmp' -o -name '*.bak'", 'YOKI — kerak boʻlgani'], rule: 'Turli variantlar — -o orqali.' },
      ],
      errors: [{ msg: "find: invalid argument '+1m' to '-size'", why: 'Megabaytlar — katta M.' }],
      quiz: [{ q: 'Oxirgi sutkada oʻzgartirilgan fayllarni qanday topish mumkin?', options: ['-mtime +1', '-mtime -1', '-mtime 1', '-newer 1'], answer: 1, why: 'Minus — sutkadan kam oldin.' }],
      tasks: [
        term('s17-2-1', 'repeat', 'Uy katalogidagi barcha boʻsh fayl va kataloglarni toping.', { files: MESS, checks: [{ cmd: '-empty' }, { out: '\\./tmp/b\\.tmp' }], hints: ['find . -empty'], solution: ['find . -empty'] }),
        term('s17-2-2', 'do', 'Egasi uchun bajariladigan oddiy fayllarni toping.', { files: MESS, checks: [{ cmd: '-perm\\s+(-u\\+x|-100|/u\\+x|-0100)|-executable' }, { last: 'hello\\.sh' }], hints: ['find . -type f -perm -u+x'], solution: ['find . -type f -perm -u+x'] }),
        term('s17-2-3', 'do', 'Sanasi 2020-01-01 boʻlgan ancient.txt faylini yarating (touch -d) va uy katalogidan 30 kundan eski fayllarni toping.', { files: MESS, checks: [{ cmd: 'touch\\s+-d' }, { cmd: '-mtime\\s+\\+30' }, { out: 'ancient\\.txt' }], hints: ["touch -d '2020-01-01' ancient.txt", 'find . -mtime +30'], solution: ["touch -d '2020-01-01' ancient.txt", 'find . -mtime +30'] }),
        pick('s17-2-4', 'predict', 'Buyruq nimani topadi?', ['1 KB dan katta fayllarni', '1 KB dan kichik fayllarni', 'Roppa-rosa 1 KB fayllarni', 'Xato'], 0, '+ — katta.', 'find . -size +1k'),
        term('s17-2-5', 'do', 'Bitta find buyrugʻi bilan barcha .tmp YOKI .bak fayllarni toping.', { files: MESS, checks: [{ cmd: '-o' }, { out: 'a\\.tmp' }, { out: 'old\\.bak' }], hints: ["find . \\( -name '*.tmp' -o -name '*.bak' \\)"], solution: ["find . \\( -name '*.tmp' -o -name '*.bak' \\)"] }),
        term('s17-2-6', 'do', 'logs ichidan .log bilan TUGAMAYDIGAN fayllarni toping.', { files: { ...MESS, '/home/learner/logs/readme.md': '# jurnallar\n' }, checks: [{ cmd: "(!|-not)\\s+-name" }, { last: 'readme\\.md' }], hints: ["find logs -type f ! -name '*.log'"], solution: ["find logs -type f ! -name '*.log'"] }),
        pick('s17-2-7', 'choose', 'Nega find . -name \'*.tmp\' -name \'*.bak\' hech narsa topmaydi?', ['sudo kerak', 'Ketma-ket ikki shart — bu VA, nom ikkalasi bilan ham tugay olmaydi', 'Tirnoqlarda xato bor', 'find .bak ni qidirmaydi'], 1, 'YOKI uchun -o kerak.'),
        term('s17-2-8', 'do', 'projects/web katalogidan huquqlari roppa-rosa 644 boʻlgan fayllarni toping.', { files: MESS, checks: [{ cmd: '-perm\\s+0?644' }, { out: 'style\\.css' }], hints: ['find projects/web -perm 644'], solution: ['find projects/web -perm 644'] }),
        term('s17-2-9', 'do', 'Hajmi nol boʻlgan oddiy fayllarni toping.', { files: MESS, checks: [{ cmd: '-size\\s+0|-empty' }, { cmd: '-type\\s+f' }, { out: 'draft\\.bak' }], hints: ['find . -type f -size 0'], solution: ['find . -type f -size 0'] }),
      ],
    },
    {
      id: 'find-actions',
      title: 'Topilganlar ustida amallar: -delete, -exec, xargs',
      lead: 'Topishning oʻzi yetarli emas: odatda topilganni oʻchirish, nomini oʻzgartirish, siqish yoki sanash kerak boʻladi. find natijalarni boshqa buyruqlarga uzata oladi.',
      model: [
        'Sukut boʻyicha find nomlarni chiqaradi (`-print` amali). `-delete` topilganni oʻchiradi: **avval doim -delete siz ishga tushiring** va roʻyxatga qarang!',
        '`-exec buyruq {} \\;` buyruqni topilgan **har bir** fayl uchun bajaradi; `{}` nom bilan almashtiriladi, `\\;` — buyruq oxiri. `-exec buyruq {} +` — nomlarni bitta buyruqqa birdaniga **dasta** qilib beradi (tezroq). `-exec` oʻrniga `-ok` tasdiq soʻraydi.',
        'Muqobil — **xargs** ga konveyer: `find … | xargs buyruq`. xargs kirish satrlarini buyruq argumentlariga aylantiradi. Nomlarda boʻshliq boʻlsa, `find … -print0 | xargs -0 …` juftligidan foydalaning.',
        'Tozalash namunasi: `find tmp -name \'*.tmp\' -delete`; barcha matnlardagi satrlarni sanash: `find . -name \'*.txt\' | xargs wc -l`.',
      ],
      syntax: { synopsis: "find … -delete   find … -exec cmd {} \\;   find … -exec cmd {} +   find … | xargs cmd", options: [['-delete', 'topilganni oʻchirish', 'tozalash (avval koʻrib oling!)'], ['-exec cmd {} \\;', 'bittadan fayl', 'har biri uchun'], ['-exec cmd {} +', 'dasta bilan', 'tezroq'], ['-ok', 'tasdiq bilan', 'ehtiyot boʻling'], ['| xargs cmd', 'nomlar argumentlarga', 'konveyer']] },
      examples: [
        { title: 'Topilgan haqida tafsilot', cmd: "find . -name '*.sh' -exec ls -l {} \\;", out: 'hello.sh', note: 'ls -l har bir topilgan fayl uchun bajarildi.', live: true },
        { title: 'Barcha matnlardagi satrlar', cmd: "find . -name '*.txt' | xargs wc -l", out: '3 ./Documents/notes.txt', note: 'xargs barcha nomlarni bitta wc buyrugʻiga uzatdi.' },
      ],
      confuse: [
        { a: ['-exec … \\;', 'buyruq har bir fayl uchun ishga tushadi'], b: ['-exec … +', 'koʻp fayl uchun bitta ishga tushirish'], rule: 'Buyruq koʻp nom qabul qilsa, + tezroq.' },
        { a: ['find … | wc -l', 'topilgan fayllarni sanaydi'], b: ['find … | xargs wc -l', 'topilgan fayllar ICHIDAGI satrlarni sanaydi'], rule: 'xargs nomlarni argument sifatida uzatadi.' },
      ],
      errors: [{ msg: "find: missing argument to `-exec'", why: 'Oxirida \\; yoki + ni unutdingiz.' }],
      quiz: [{ q: 'find … -delete dan oldin nima qilish kerak?', options: ['Hech narsa', 'Xuddi shu buyruqni -delete siz ishga tushirib, roʻyxatni tekshirish', 'sudo', 'chmod 777'], answer: 1, why: 'Oʻchirilganni qaytarib boʻlmaydi.' }],
      tasks: [
        term('s17-3-1', 'repeat', 'tmp katalogidagi barcha .tmp fayllarni find yordamida oʻchiring.', { files: MESS, checks: [{ file: '/home/learner/tmp/a.tmp', exists: false }, { file: '/home/learner/tmp/b.tmp', exists: false }, { file: '/home/learner/tmp/keep.txt', exists: true }, { cmd: '-delete|-exec\\s+rm' }], hints: ["find tmp -name '*.tmp' -delete"], solution: ["find tmp -name '*.tmp' -delete"] }),
        term('s17-3-2', 'do', 'Har bir .bak faylning batafsil maʼlumotini (ls -l) -exec orqali chiqaring.', { files: MESS, checks: [{ cmd: '-exec\\s+ls\\s+-l' }, { out: '^-rw.*old\\.bak' }], hints: ["find . -name '*.bak' -exec ls -l {} \\;"], solution: ["find . -name '*.bak' -exec ls -l {} \\;"] }),
        term('s17-3-3', 'do', 'logs katalogidagi barcha .log fayllardagi satrlarni find va xargs orqali sanang.', { files: MESS, checks: [{ cmd: 'find.*\\|\\s*xargs\\s+wc' }, { out: 'total' }], hints: ["find logs -name '*.log' | xargs wc -l"], solution: ["find logs -name '*.log' | xargs wc -l"] }),
        term('s17-3-4', 'fix', 'Buyruq topilgan fayllar uchun ls -l ni bajarishi kerak, lekin find xato beryapti. Tuzating.', { files: MESS, broken: "find . -name '*.sh' -exec ls -l {}", checks: [{ cmd: "-exec\\s+ls\\s+-l\\s+\\{\\}\\s+(\\\\;|\\+)" }, { out: 'hello\\.sh' }], hints: ['-exec oxirida \\; yoki + kerak.'], solution: ["find . -name '*.sh' -exec ls -l {} +"] }),
        pick('s17-3-5', 'predict', 'Buyruq nimani sanaydi?', ['Barcha .txt dagi satrlar sonini', 'Topilgan .txt fayllar sonini', 'Fayllar hajmini', 'Xato'], 1, 'wc -l find natijasidagi satrlarni sanaydi: har bir fayl uchun bittadan.', "find . -name '*.txt' | wc -l"),
        term('s17-3-5b', 'do', 'projects dagi har bir .css faylning nusxasini oxiriga .orig qoʻshib oling (-exec cp {} {}.orig \\; orqali).', { files: MESS, checks: [{ file: '/home/learner/projects/web/style.css.orig', exists: true }], hints: ["find projects -name '*.css' -exec cp {} {}.orig \\;"], solution: ["find projects -name '*.css' -exec cp {} {}.orig \\;"] }),
        pick('s17-3-6', 'choose', 'Fayl nomlarida boʻshliq bor va xargs ularni boʻlaklarga boʻlib yuboryapti. Nimani tanlash kerak?', ['find … | xargs -n1', 'find … -print0 | xargs -0 …', 'find … | sort', 'Fayllar nomini qoʻlda oʻzgartirish'], 1, 'Nol bayt — ishonchli ajratgich.'),
        term('s17-3-7', 'do', 'Documents dagi barcha .txt fayllarni toping va -exec … + orqali bitta tar buyrugʻi bilan docs.tar.gz arxiviga joylang.', { files: MESS, checks: [{ file: '/home/learner/docs.tar.gz', exists: true }, { cmd: '-exec\\s+tar\\s+.*\\+' }], hints: ["find Documents -name '*.txt' -exec tar czf docs.tar.gz {} +"], solution: ["find Documents -name '*.txt' -exec tar czf docs.tar.gz {} +"] }),
        term('s17-3-8', 'do', 'projects dagi barcha .sh fayllarni find va xargs orqali hamma uchun bajariladigan qiling.', { files: { ...MESS, '/home/learner/projects/scripts/deploy.sh': '#!/bin/bash\necho deploy\n' }, checks: [{ file: '/home/learner/projects/scripts/deploy.sh', mode: '755' }, { cmd: 'xargs\\s+chmod|-exec\\s+chmod' }], hints: ["find projects -name '*.sh' | xargs chmod +x"], solution: ["find projects -name '*.sh' | xargs chmod +x"] }),
      ],
    },
  ],
  scenario: {
    title: 'Uy katalogini tozalash',
    intro: 'Disk axlatga toʻlib ketgan. Keraksizini topib olib tashlang, muhimiga tegmang.',
    files: MESS,
    steps: [
      { goal: 'Barcha .tmp va .bak fayllar roʻyxatini koʻring (oʻchirmasdan).', checks: [{ cmd: '-o' }, { out: 'old\\.bak' }, { out: 'a\\.tmp' }], hint: "find . \\( -name '*.tmp' -o -name '*.bak' \\)", solution: ["find . \\( -name '*.tmp' -o -name '*.bak' \\)"] },
      { goal: 'Endi ularni xuddi shu buyruq bilan -delete qoʻshib oʻchiring.', checks: [{ file: '/home/learner/projects/web/old.bak', exists: false }, { file: '/home/learner/tmp/a.tmp', exists: false }, { file: '/home/learner/tmp/keep.txt', exists: true }], hint: 'oxiriga -delete qoʻshing', solution: ["find . \\( -name '*.tmp' -o -name '*.bak' \\) -delete"] },
      { goal: 'Boʻsh kataloglarni toping va oʻchiring (Music dan tashqari: uni saqlab qoling, avval unga playlist.txt faylini joylang).', checks: [{ file: '/home/learner/Music/playlist.txt', exists: true }, { cmd: '-type\\s+d\\s+-empty' }], hint: 'touch Music/playlist.txt; find . -type d -empty -delete', solution: ['touch Music/playlist.txt', 'find . -type d -empty -delete'] },
      { goal: 'Nechta oddiy fayl qolganini sanang.', checks: [{ cmd: 'find\\s+.*-type\\s+f.*\\|\\s*wc\\s+-l' }, { last: '^\\d+$' }], hint: 'find . -type f | wc -l', solution: ['find . -type f | wc -l'] },
    ],
  },
}
