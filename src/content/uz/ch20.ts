import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const TX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/sales.csv': 'sana,mahsulot,summa\n2026-01-03,choy,120\n2026-01-03,qahva,300\n2026-01-04,choy,90\n2026-01-05,shakar,45\n2026-01-05,qahva,300\n',
  '/home/learner/data/ids.txt': '3 Aziza\n1 Bobur\n2 Vali\n',
  '/home/learner/data/cities.txt': '1 Samarqand\n2 Xiva\n3 Toshkent\n',
  '/home/learner/data/team-a.txt': 'Aziza\nBobur\nVali\n',
  '/home/learner/data/team-b.txt': 'Bobur\nVali\nZafar\n',
  '/home/learner/config.old': 'port=80\nhost=localhost\ndebug=false\n',
  '/home/learner/config.new': 'port=8080\nhost=localhost\ndebug=false\nlog=on\n',
  '/home/learner/dos.txt': 'satr1\r\nsatr2\r\n',
}

export const ch20: Chapter = {
  id: 20, book: 'shotts', title: 'Matnni qayta ishlash', ref: { url: BOOK },
  summary: 'Saralash va sanash (sort, uniq), ustunlar (cut, paste, join), fayllarni solishtirish (comm, diff, patch), belgilar va matnni almashtirish (tr, sed).',
  topics: [
    {
      id: 'sort-uniq',
      title: 'sort va uniq: tartiblash va sanash',
      lead: '«Nimadan koʻproq?» degan savol Linuxda sort | uniq -c | sort -nr konveyeri bilan hal qilinadi. Nega aynan shunday ekanini tushunib olish kerak.',
      model: [
        '`sort` satrlarni alifbo tartibida joylaydi. `-n` — sonlar sifatida (aks holda 10 soni 2 dan oldin turadi), `-r` — teskari tartibda, `-u` — takrorlarni olib tashlaydi, `-h` — K, M, G qoʻshimchalari bilan.',
        'Ustun boʻyicha saralash: `-t` ajratgichni, `-k N` maydon raqamini bildiradi. `sort -t, -k3 -n sales.csv` — CSV ning uchinchi maydoni boʻyicha, son sifatida saralaydi.',
        '`uniq` faqat **yonma-yon turgan** takrorlarni olib tashlaydi, shuning uchun undan oldin deyarli doim sort turadi. `uniq -c` — sanogʻi bilan, `uniq -d` — faqat takrorlanadiganlar, `uniq -u` — faqat noyoblar.',
        'Chastota tahlili: `cut … | sort | uniq -c | sort -nr | head` — eng koʻp uchraydigan qiymatlar tepada chiqadi.',
      ],
      syntax: { synopsis: 'sort [-nruh] [-t ajratgich -k maydon] fayl   uniq [-cdu]', options: [['sort -n', 'sonlar sifatida', 'narxlar, hajmlar'], ['sort -r', 'kamayish tartibida', 'kattalari tepada'], ['sort -t, -k3', 'CSV ning 3-maydoni boʻyicha', 'jadvallar'], ['uniq -c', 'takrorlarni sanash', 'chastotalar'], ['sort | uniq -c | sort -nr', 'reyting', 'nimadan koʻproq']] },
      examples: [
        { title: 'Sonlar', cmd: 'sort -n data/numbers.txt', out: '2', note: '-n siz tartib 10, 2, 33, 4 boʻlardi.' },
        { title: 'Har bir ism necha marta', cmd: 'sort data/names.txt | uniq -c', out: '3 Aziza', note: 'uniq -c satr oldiga sonni qoʻyadi.' },
      ],
      confuse: [
        { a: ['uniq fayl', 'faqat yonma-yon takrorlar'], b: ['sort fayl | uniq', 'barcha takrorlar'], rule: 'Avval sort.' },
        { a: ['sort', '10 soni 2 dan oldin (matn sifatida)'], b: ['sort -n', '2 soni 10 dan oldin'], rule: 'Sonlar uchun — -n.' },
      ],
      errors: [{ msg: 'uniq takrorlarni olib tashlamadi', why: 'Bir xil satrlar yonma-yon turmagan. uniq dan oldin sort qoʻshing.' }],
      quiz: [{ q: 'Nega uniq dan oldin sort qoʻyiladi?', options: ['Shunda tezroq ishlaydi', 'uniq faqat yonma-yon turgan takrorlarni olib tashlaydi', 'uniq sort siz ishlamaydi', 'Chiroyli boʻlishi uchun'], answer: 1, why: 'sort bir xil satrlarni yonma-yon qilib yigʻadi.' }],
      tasks: [
        term('s20-1-1', 'repeat', 'data/numbers.txt ni sonlar sifatida kamayish tartibida saralang.', { files: TX, checks: [{ cmd: 'sort\\s+-(nr|rn)|sort\\s+-n\\s+-r|sort\\s+-r\\s+-n' }, { last: '^33\\n10\\n4\\n2$' }], hints: ['sort -nr data/numbers.txt'], solution: ['sort -nr data/numbers.txt'] }),
        term('s20-1-2', 'do', 'data/names.txt dagi ismlar roʻyxatini takrorlarsiz chiqaring.', { files: TX, checks: [{ cmd: 'sort' }, { last: '^Aziza\\nBobur\\nVali$' }], hints: ['sort -u data/names.txt'], solution: ['sort -u data/names.txt'] }),
        term('s20-1-3', 'do', 'data/names.txt dagi ismlar reytingini tuzing: har biri necha marta uchraydi, eng koʻp uchraydigani tepada.', { files: TX, checks: [{ cmd: 'uniq\\s+-c' }, { cmd: 'sort\\s+-(nr|rn)' }, { last: '^\\s*3 Aziza' }], hints: ['sort data/names.txt | uniq -c | sort -nr'], solution: ['sort data/names.txt | uniq -c | sort -nr'] }),
        pick('s20-1-4', 'predict', 'Fayl: Aziza, Bobur, Aziza. sort siz uniq nima chiqaradi?', ['Aziza, Bobur', 'Aziza, Bobur, Aziza', 'Aziza', 'Xato'], 1, 'Takrorlar yonma-yon emas.', 'uniq file'),
        term('s20-1-5', 'do', 'data/sales.csv ni summa (3-maydon, sonlar) boʻyicha saralang, sarlavha satrini tashlab ketib (tail -n +2).', { files: TX, checks: [{ cmd: 'tail\\s+-n\\s*\\+2' }, { cmd: '-t\\s*,|-t,' }, { last: '^2026-01-05,shakar,45' }], hints: ['tail -n +2 data/sales.csv | sort -t, -k3 -n'], solution: ['tail -n +2 data/sales.csv | sort -t, -k3 -n'] }),
        term('s20-1-6', 'do', 'data/names.txt dan faqat bir martadan koʻp uchraydigan ismlarni chiqaring.', { files: TX, checks: [{ cmd: 'uniq\\s+-d' }, { last: '^Aziza\\nBobur$' }], hints: ['sort data/names.txt | uniq -d'], solution: ['sort data/names.txt | uniq -d'] }),
        pick('s20-1-7', 'choose', 'du -sh natijasini saralash kerak. sort ning qaysi kaliti kerak?', ['-n', '-h', '-r', '-u'], 1, '-h K, M, G ni tushunadi.'),
        term('s20-1-8', 'do', 'logs/app.log da har bir darajadagi (INFO, ERROR, WARN) satrlar sonini sanang.', { files: TX, checks: [{ cmd: 'cut|awk' }, { cmd: 'uniq\\s+-c' }, { out: '3 INFO' }], hints: ["cut -d' ' -f1 logs/app.log | sort | uniq -c"], solution: ["cut -d' ' -f1 logs/app.log | sort | uniq -c"] }),
      ],
    },
    {
      id: 'cut-paste',
      title: 'Ustunlar: cut, paste, join',
      lead: 'Maʼlumotlarning koʻpchiligi jadval: CSV, maydonlari boʻshliq bilan ajratilgan jurnallar, ikki nuqta bilan ajratilgan /etc/passwd. Uchta utilita bunday jadvallarni ustunlar boʻyicha kesadi va yopishtiradi.',
      model: [
        '`cut -d ajratgich -f maydonlar` maydonlarni kesib oladi: `cut -d, -f2 sales.csv` — ikkinchi ustun; `-f1,3` — birinchi va uchinchi; `-f2-` — ikkinchisidan oxirigacha. `cut -c1-5` — 1-belgidan 5-belgigacha.',
        '`paste fayl1 fayl2` fayllarni **satrma-satr** tabulyatsiya bilan yopishtiradi: birinchi satr birinchi bilan, ikkinchisi ikkinchi bilan. `-d,` — oʻzingizning ajratgichingiz.',
        '`join fayl1 fayl2` birinchi maydonidagi kaliti **bir xil** satrlarni birlashtiradi, maʼlumotlar bazalaridagi JOIN kabi. Ikkala fayl ham **kalit boʻyicha saralangan** boʻlishi kerak.',
        '/etc/passwd da ajratgich — ikki nuqta: `cut -d: -f1 /etc/passwd` — foydalanuvchilar roʻyxati.',
      ],
      syntax: { synopsis: 'cut -d X -f N[,M]  |  cut -c A-B   paste [-d X] f1 f2   join f1 f2', options: [['cut -d, -f2', 'CSV ning 2-ustuni', 'bitta ustun'], ['cut -d: -f1,7', '1 va 7-maydonlar', 'nom va shell'], ['cut -c1-4', '1–4-belgilar', 'qatʼiy kenglik'], ['paste a b', 'satrma-satr yopishtirish', 'ikki roʻyxat yonma-yon'], ['join a b', 'umumiy kalit boʻyicha', 'jadvallarni bogʻlash']] },
      examples: [
        { title: 'Birinchi ustun', cmd: 'cut -d, -f1 data/people.csv', out: 'ism', note: 'Ajratgich — vergul.' },
        { title: 'Tizim foydalanuvchilari', cmd: 'cut -d: -f1 /etc/passwd | head -3', out: 'root', note: 'passwd da maydonlar ikki nuqta bilan ajratilgan.' },
      ],
      confuse: [
        { a: ['paste', 'satr raqami boʻyicha yopishtiradi'], b: ['join', 'mos keladigan kalit boʻyicha yopishtiradi'], rule: 'join kalit boʻyicha saralashni talab qiladi.' },
        { a: ['cut -f', 'ajratgich boʻyicha maydonlar'], b: ['cut -c', 'belgilar oʻrni'], rule: 'Jadval — -f, kenglik — -c.' },
      ],
      errors: [{ msg: 'cut satrni butunlay chiqaryapti', why: 'Ajratgich topilmadi, cut esa odatda tabulyatsiyani kutadi. -d ni koʻrsating.' }, { msg: 'join: file 1 is not in sorted order', why: 'Ikkala faylni ham birinchi maydon boʻyicha saralang.' }],
      quiz: [{ q: 'cut -d: -f1 /etc/passwd nimani chiqaradi?', options: ['Parollarni', 'Foydalanuvchi nomlarini', 'Uy kataloglarini', 'Shell larni'], answer: 1, why: 'Birinchi maydon — nom.' }],
      tasks: [
        term('s20-2-1', 'repeat', 'data/sales.csv dan faqat «mahsulot» ustunini (ikkinchisini) chiqaring.', { files: TX, checks: [{ cmd: 'cut\\s+-d\\s*,\\s*-f\\s*2|cut\\s+-f\\s*2\\s+-d\\s*,' }, { last: '^mahsulot\\nchoy' }], hints: ['cut -d, -f2 data/sales.csv'], solution: ['cut -d, -f2 data/sales.csv'] }),
        term('s20-2-2', 'do', 'Noyob mahsulotlar roʻyxatini (sarlavhasiz) chiqaring: har biri bir martadan.', { files: TX, checks: [{ cmd: 'cut' }, { cmd: 'sort' }, { last: '^choy\\nqahva\\nshakar$' }], hints: ['tail -n +2 data/sales.csv | cut -d, -f2 | sort -u'], solution: ['tail -n +2 data/sales.csv | cut -d, -f2 | sort -u'] }),
        term('s20-2-3', 'do', '/etc/passwd dan learner foydalanuvchisining nomi va shell ini (1 va 7-maydonlar) chiqaring.', { files: TX, checks: [{ cmd: 'cut\\s+-d\\s*:\\s*-f\\s*1,7|cut\\s+-d:\\s*-f1,7' }, { out: '^learner:/bin/bash$' }], hints: ['grep learner /etc/passwd | cut -d: -f1,7'], solution: ['grep learner /etc/passwd | cut -d: -f1,7'] }),
        term('s20-2-4', 'do', 'data/team-a.txt va data/team-b.txt ni satrma-satr vergul bilan yopishtiring.', { files: TX, checks: [{ cmd: 'paste\\s+-d\\s*,' }, { last: '^Aziza,Bobur' }], hints: ['paste -d, data/team-a.txt data/team-b.txt'], solution: ['paste -d, data/team-a.txt data/team-b.txt'] }),
        term('s20-2-5', 'do', 'data/ids.txt (raqam ism) va data/cities.txt (raqam shahar) ni raqam boʻyicha birlashtiring. ids.txt ni saralashni unutmang.', { files: TX, checks: [{ cmd: 'join' }, { out: '^1 Bobur Samarqand$' }, { out: '^3 Aziza Toshkent$' }], hints: ['sort data/ids.txt > ids.sorted; join ids.sorted data/cities.txt', 'yoki join <(sort data/ids.txt) data/cities.txt'], solution: ['join <(sort data/ids.txt) data/cities.txt'] }),
        pick('s20-2-6', 'predict', "echo 'a:b:c:d' | cut -d: -f2- nima chiqaradi?", ['b', 'b:c:d', 'a:b', 'c:d'], 1, '2- — ikkinchisidan oxirigacha.'),
        term('s20-2-7', 'fix', 'Buyruq people.csv dan shaharlarni chiqarishi kerak, lekin satrlarni butunlay chiqaryapti. Tuzating.', { files: TX, broken: 'cut -f2 data/people.csv', checks: [{ cmd: '-d\\s*,' }, { last: '^shahar\\nToshkent\\nSamarqand\\nXiva$' }], hints: ['cut odatda tabulyatsiya boʻyicha ajratadi.'], solution: ['cut -d, -f2 data/people.csv'] }),
        term('s20-2-8', 'do', 'logs/app.log ning har bir satridan dastlabki 10 ta belgini chiqaring.', { files: TX, checks: [{ cmd: 'cut\\s+-c\\s*1-10' }, { out: '^ERROR conf$' }], hints: ['cut -c1-10 logs/app.log'], solution: ['cut -c1-10 logs/app.log'] }),
      ],
    },
    {
      id: 'diff',
      title: 'Solishtirish: comm, diff, patch',
      lead: '«Nima oʻzgardi?» — administrator va dasturchi eng koʻp beradigan savollardan biri. Unga diff javob beradi, patch esa bu javobni boshqa faylga qoʻllay oladi.',
      model: [
        '`comm fayl1 fayl2` **saralangan** roʻyxatlarni solishtiradi va uch ustun chiqaradi: faqat birinchisida, faqat ikkinchisida, ikkalasida bor satrlar. `-12` 1 va 2-ustunlarni yashiradi, umumiy satrlar qoladi; `-23` — faqat birinchisida bor satrlar qoladi.',
        '`diff eski yangi` yangisini olish uchun eskisida nimani oʻzgartirish kerakligini koʻrsatadi: `<` — eski fayl satri, `>` — yangisi; `1c1` (oʻzgartirish), `3a4` (qoʻshish), `5d4` (oʻchirish) kabi kodlar.',
        '`diff -u` — **yagona format**: `-` bilan boshlangan satrlar oʻchirilgan, `+` bilan boshlanganlar qoʻshilgan, probel bilan boshlanganlar — kontekst. Git va kod koʻrib chiqishlarida oʻzgarishlar aynan shunday koʻrsatiladi. `diff -r` kataloglarni solishtiradi.',
        '`diff -u old new > fix.diff` oʻzgarishlarni **patch**ga saqlaydi. `patch fayl < fix.diff` uni eski faylning boshqa nusxasiga qoʻllaydi, `patch -R` — qaytarib oladi.',
      ],
      syntax: { synopsis: 'comm [-123] a b   diff [-u] [-r] eski yangi   patch [-R] fayl < patch', options: [['comm -12 a b', 'umumiy satrlar', 'roʻyxatlar kesishmasi'], ['comm -23 a b', 'faqat a da', 'kim yetishmayapti'], ['diff a b', 'farqlar', 'nima oʻzgardi'], ['diff -u a b > p.diff', 'patch', 'oʻzgarishlarni uzatish'], ['patch f < p.diff', 'qoʻllash', 'nusxani yangilash']] },
      examples: [
        { title: 'Yagona format', cmd: 'diff -u Documents/notes.txt projects/notes.txt', out: '--- Documents/notes.txt', note: '- oʻchirilgan, + qoʻshilgan.' },
        { title: 'Ikki roʻyxatdagi umumiy', cmd: 'comm -12 <(sort -u data/names.txt) <(printf "Aziza\\nZafar\\n")', out: 'Aziza', note: '<(…) almashtirish saralangan kirishni joyida beradi.' },
      ],
      confuse: [
        { a: ['diff a b', 'a ni b ga aylantirish uchun nimani oʻzgartirish'], b: ['diff b a', 'teskarisi'], rule: 'Avval eskisi, keyin yangisi.' },
        { a: ['comm', 'roʻyxatlar (saralangan)'], b: ['diff', 'fayllar satrma-satr, tartibi bilan'], rule: 'Toʻplamlar — comm, versiyalar — diff.' },
      ],
      errors: [{ msg: 'comm: file 1 is not in sorted order', why: 'comm saralangan kirishni talab qiladi.' }, { msg: 'Reversed (or previously applied) patch detected!', why: 'Patch allaqachon qoʻllangan. Qaytarish — patch -R.' }],
      quiz: [{ q: 'diff -u dagi «+log=on» satri nimani bildiradi?', options: ['Oʻchirilgan', 'Yangi faylda qoʻshilgan', 'Oʻzgarmagan', 'Xato'], answer: 1, why: '+ — qoʻshilgan.' }],
      tasks: [
        term('s20-3-1', 'repeat', 'config.old va config.new ni oddiy diff bilan solishtiring.', { files: TX, checks: [{ cmd: 'diff\\s+config\\.old\\s+config\\.new' }, { out: '^> port=8080$' }], hints: ['diff config.old config.new'], solution: ['diff config.old config.new'] }),
        term('s20-3-2', 'do', 'config.old va config.new orasidagi farqlarni yagona formatda koʻrsating.', { files: TX, checks: [{ cmd: 'diff\\s+-u' }, { out: '^\\+log=on$' }, { out: '^-port=80$' }], hints: ['diff -u config.old config.new'], solution: ['diff -u config.old config.new'] }),
        term('s20-3-3', 'do', 'Ikkala jamoada ham bor ishtirokchilarni chiqaring (data/team-a.txt va team-b.txt allaqachon saralangan).', { files: TX, checks: [{ cmd: 'comm\\s+-12' }, { last: '^Bobur\\nVali$' }], hints: ['comm -12 data/team-a.txt data/team-b.txt'], solution: ['comm -12 data/team-a.txt data/team-b.txt'] }),
        term('s20-3-4', 'do', 'Faqat A jamoasida kim borligini chiqaring.', { files: TX, checks: [{ cmd: 'comm\\s+-23' }, { last: '^Aziza$' }], hints: ['comm -23 data/team-a.txt data/team-b.txt'], solution: ['comm -23 data/team-a.txt data/team-b.txt'] }),
        term('s20-3-5', 'do', 'config.old va config.new orasidagi oʻzgarishlarni conf.diff patchiga saqlang, keyin uni server.conf nusxasiga qoʻllang (nusxani config.old dan yarating).', { files: TX, checks: [{ file: '/home/learner/conf.diff', has: '+log=on' }, { file: '/home/learner/server.conf', eq: 'port=8080\nhost=localhost\ndebug=false\nlog=on\n' }], hints: ['diff -u config.old config.new > conf.diff', 'cp config.old server.conf; patch server.conf < conf.diff'], solution: ['diff -u config.old config.new > conf.diff', 'cp config.old server.conf', 'patch server.conf < conf.diff'] }),
        pick('s20-3-6', 'predict', 'Fayllar bir xil boʻlsa, diff nima koʻrsatadi?', ['Ikkala faylni', 'Hech narsa', 'Xatoni', '0'], 1, 'Farq yoʻq — natija yoʻq (tugash kodi 0).'),
        term('s20-3-7', 'do', 'Patch server.conf ga allaqachon qoʻllangan. Uni qaytarib oling, fayl eski versiyaga qaytsin.', { files: { ...TX, '/home/learner/server.conf': 'port=8080\nhost=localhost\ndebug=false\nlog=on\n', '/home/learner/conf.diff': '--- config.old\n+++ config.new\n@@ -1,3 +1,4 @@\n-port=80\n+port=8080\n host=localhost\n debug=false\n+log=on\n' }, checks: [{ cmd: 'patch\\s+-R' }, { file: '/home/learner/server.conf', eq: 'port=80\nhost=localhost\ndebug=false\n' }], hints: ['patch -R server.conf < conf.diff'], solution: ['patch -R server.conf < conf.diff'] }),
        pick('s20-3-8', 'choose', 'Ikki saralanmagan e-mail roʻyxati bor. Umumiy manzillarni bir satrda qanday topish mumkin?', ['comm -12 a b', 'comm -12 <(sort a) <(sort b)', 'diff a b', 'join a b'], 1, 'comm ga saralangan kirish kerak; jarayonlarni almashtirish uni vaqtinchalik fayllarsiz beradi.'),
      ],
    },
    {
      id: 'tr-sed',
      title: 'Almashtirish: tr va sed',
      lead: 'Butun fayldagi bir soʻzni boshqasiga almashtirish, keraksiz belgilarni olib tashlash, harf registrini oʻzgartirish — bular tr va sed (oqimli muharrir) ishi.',
      model: [
        '`tr toʻplam1 toʻplam2` **belgilarni** almashtiradi: `tr a-z A-Z` — bosh harflarga. `tr -d \'\\r\'` — belgilarni oʻchiradi (masalan, Windows satr oxirlarini). `tr -s \' \'` — takrorlarni siqadi. tr faqat stdin dan oʻqiydi: `tr … < fayl`. Diqqat: GNU tr **baytlar** bilan ishlaydi, koʻp baytli belgilar (masalan, ʻ yoki kirill harflari) esa UTF-8 da bir necha bayt boʻladi, shuning uchun tr matnni buzishi mumkin. Bunday matn uchun sed bor: `sed \'s/.*/\\U&/\'` — hammasi bosh harflarga (`\\L` — kichik harflarga).',
        '`sed \'s/eski/yangi/\'` har bir satrda **shablon boʻyicha matnni** (muntazam ifodalar!) almashtiradi: birinchi uchragan joyini; `g` bayrogʻi bilan — hammasini. Natija ekranga chiqadi, fayl oʻzgarmaydi.',
        '`sed -i` faylni **joyida** tuzatadi (nusxasiz, ehtiyot boʻling!). `sed -n \'2,4p\'` — 2–4-satrlarni chiqaradi. `sed \'/^#/d\'` — shablon boʻyicha satrlarni oʻchiradi. `sed -E` — kengaytirilgan muntazam ifodalar.',
        'Guruhlar va teskari havolalar: `sed -E \'s/(.*)=(.*)/\\2=\\1/\'` qismlarning oʻrnini almashtiradi. Almashtirishdagi `&` — topilgan matnning hammasi. Matnda slesh koʻp boʻlsa, ajratgichni almashtirish mumkin: `s|/usr|/opt|`.',
      ],
      syntax: { synopsis: "tr [-ds] t1 [t2] < f   sed [-n] [-i] [-E] 's/shablon/almashtirish/[g]' f", options: [['tr a-z A-Z', 'bosh harflarga', 'registr'], ["tr -d '\\r'", 'belgilarni oʻchirish', 'Windows dan kelgan fayllar'], ["sed 's/a/b/g'", 'barcha a larni b ga almashtirish', 'matnni tuzatish'], ["sed -n '2,4p'", '2–4-satrlar', 'fayldan parcha'], ["sed '/x/d'", 'x bor satrlarni oʻchirish', 'filtr'], ['sed -i', 'faylni tuzatish', 'doimiy oʻzgarishlar']] },
      examples: [
        { title: 'Registr', cmd: 'echo hello | tr a-z A-Z', out: 'HELLO', note: 'Birinchi toʻplamdagi har bir harf — ikkinchisidagi mos harfga.' },
        { title: 'Almashtirish', cmd: "sed 's/INFO/info/' logs/app.log | head -2", out: 'info server ishga tushdi', note: 'Fayl oʻzgarmadi — natija ekranga chiqdi.' },
        { title: 'Fayldan parcha', cmd: "sed -n '2,3p' logs/app.log", out: 'ERROR config.yml fayli topilmadi', note: '-n barcha satrlarni chiqarishni oʻchiradi, p tanlanganlarini chiqaradi.' },
      ],
      confuse: [
        { a: ['tr', 'belgima-belgi, shablonlarsiz'], b: ['sed', 'muntazam ifodalar boʻyicha, butun soʻzlar'], rule: "tr 'olma' 'anor' harflarni almashtiradi: o→a, l→n, m→o, a→r!" },
        { a: ["sed 's/a/b/'", 'satrdagi birinchi uchragani'], b: ["sed 's/a/b/g'", 'barcha uchraganlari'], rule: 'g — global.' },
        { a: ['sed …', 'ekranga'], b: ['sed -i …', 'faylning oʻziga'], rule: '-i siz tekshiring, keyin qoʻshing.' },
      ],
      errors: [{ msg: "sed: -e expression #1: unterminated `s' command", why: 'Qiyshiq chiziq yetishmayapti: s/a/b/.' }],
      quiz: [
        { q: "sed 's/olma/anor/g' file nima qiladi?", options: ['Faylni oʻzgartiradi', 'Almashtirilgan matnni chiqaradi, fayl oʻzgarmaydi', 'Satrlarni oʻchiradi', 'Xato'], answer: 1, why: '-i siz fayl oʻzgarmaydi.' },
        { q: 'dos.txt faylidan \\r belgilarini qanday oʻchirish mumkin?', options: ["tr -d '\\r' < dos.txt", "sed 's/r//'", "cut -d'\\r'", "rm '\\r'"], answer: 0, why: 'tr -d belgilarni oʻchiradi.' },
      ],
      tasks: [
        term('s20-4-1', 'repeat', "logs/app.log dagi barcha ERROR ni XATO ga almashtirib chiqaring (faylni oʻzgartirmang).", { files: TX, checks: [{ cmd: "sed\\s+['\"]s/ERROR/XATO/g?['\"]" }, { out: '^XATO config' }, { file: '/home/learner/logs/app.log', has: 'ERROR' }], hints: ["sed 's/ERROR/XATO/' logs/app.log"], solution: ["sed 's/ERROR/XATO/' logs/app.log"] }),
        term('s20-4-2', 'do', 'config.new dagi port=8080 ni faylning oʻzida port=9090 ga almashtiring.', { files: TX, checks: [{ cmd: 'sed\\s+-i' }, { file: '/home/learner/config.new', has: 'port=9090' }], hints: ["sed -i 's/8080/9090/' config.new"], solution: ["sed -i 's/8080/9090/' config.new"] }),
        term('s20-4-3', 'do', 'Documents/todo.txt ni bosh harflar bilan chiqaring. tr baytlar bilan ishlaydi va koʻp baytli belgilarni buzishi mumkin, shuning uchun \\U li sed dan foydalaning.', { files: TX, checks: [{ cmd: 'sed' }, { cmd: '\\\\U' }, { out: '^ZAXIRA NUSXA OLISH$' }], hints: ["sed 's/.*/\\U&/' Documents/todo.txt"], solution: ["sed 's/.*/\\U&/' Documents/todo.txt"] }),
        term('s20-4-4', 'do', 'dos.txt fayli Windows dan kelgan (satr oxirlari \\r\\n). \\r belgilarisiz tuzatilgan nusxasini unix.txt ga saqlang.', { files: TX, checks: [{ cmd: 'tr\\s+-d' }, { file: '/home/learner/unix.txt', eq: 'satr1\nsatr2\n' }], hints: ["tr -d '\\r' < dos.txt > unix.txt"], solution: ["tr -d '\\r' < dos.txt > unix.txt"] }),
        term('s20-4-5', 'do', 'app.log ni INFO satrlarisiz chiqaring, sed dan foydalaning.', { files: TX, checks: [{ cmd: "sed\\s+['\"]/INFO/d" }, { last: '^ERROR config' }], hints: ["sed '/INFO/d' logs/app.log"], solution: ["sed '/INFO/d' logs/app.log"] }),
        pick('s20-4-6', 'predict', "echo 'olma va olma' | sed 's/olma/anor/' nima chiqaradi?", ['anor va anor', 'anor va olma', 'olma va anor', 'Xato'], 1, 'g siz — faqat birinchi uchragani.'),
        term('s20-4-7', 'fix', 'Buyruq «olma» soʻzini «anor» ga almashtirishi kerak, lekin boshqa soʻzlarni buzyapti. Tuzating.', { files: { ...TX, '/home/learner/pets.txt': 'olma va olmaxon\n' }, broken: 'tr olma anor < pets.txt', checks: [{ cmd: 'sed' }, { last: '^anor va olmaxon$' }], hints: ['tr belgilarni almashtiradi. Soʻz chegaralari bilan sed kerak: \\bolma\\b.'], solution: ["sed 's/\\bolma\\b/anor/g' pets.txt"] }),
        term('s20-4-8', 'do', 'config.old satrlarida kalit bilan qiymatning oʻrnini almashtiring (port=80 → 80=port), ekranga chiqaring.', { files: TX, checks: [{ cmd: 'sed\\s+-E|\\\\\\(' }, { out: '^80=port$' }], hints: ["sed -E 's/(.*)=(.*)/\\2=\\1/' config.old"], solution: ["sed -E 's/(.*)=(.*)/\\2=\\1/' config.old"] }),
        term('s20-4-9', 'do', 'sed yordamida data/sales.csv ning faqat 2 va 3-satrlarini chiqaring.', { files: TX, checks: [{ cmd: "sed\\s+-n\\s+['\"]2,3p" }, { last: '^2026-01-03,choy,120\\n2026-01-03,qahva,300$' }], hints: ["sed -n '2,3p' data/sales.csv"], solution: ["sed -n '2,3p' data/sales.csv"] }),
      ],
    },
  ],
  scenario: {
    title: 'Savdo hisoboti',
    intro: 'Buxgalteriya Windows dan olingan maʼlumotlar faylini yubordi. Undan qisqa javoblar tayyorlang.',
    files: { ...TX, '/home/learner/export.csv': 'sana,mahsulot,summa\r\n2026-01-03,choy,120\r\n2026-01-03,qahva,300\r\n2026-01-04,choy,90\r\n2026-01-05,qahva,300\r\n' },
    steps: [
      { goal: 'export.csv dan \\r ni olib tashlang, natijani sales.csv ga saqlang.', checks: [{ file: '/home/learner/sales.csv', eq: 'sana,mahsulot,summa\n2026-01-03,choy,120\n2026-01-03,qahva,300\n2026-01-04,choy,90\n2026-01-05,qahva,300\n' }], hint: "tr -d '\\r' < export.csv > sales.csv", solution: ["tr -d '\\r' < export.csv > sales.csv"] },
      { goal: 'Har bir mahsulot necha marta sotilgan? Eng koʻp sotilgani tepada boʻlsin.', checks: [{ cmd: 'uniq\\s+-c' }, { out: '^\\s*2 choy|^\\s*2 qahva' }], hint: 'tail -n +2 sales.csv | cut -d, -f2 | sort | uniq -c | sort -nr', solution: ['tail -n +2 sales.csv | cut -d, -f2 | sort | uniq -c | sort -nr'] },
      { goal: 'Eng yirik savdoni (summasi eng katta satrni) koʻrsating.', checks: [{ cmd: 'sort' }, { last: ',300$' }], hint: 'tail -n +2 sales.csv | sort -t, -k3 -nr | head -1', solution: ['tail -n +2 sales.csv | sort -t, -k3 -nr | head -1'] },
      { goal: 'sales.csv dagi 2026-01-03 koʻrinishidagi sanalarni 03.01.2026 koʻrinishiga almashtiring (joyida, guruhli sed -E).', checks: [{ file: '/home/learner/sales.csv', has: '03.01.2026,choy,120' }], hint: "sed -E -i 's/([0-9]{4})-([0-9]{2})-([0-9]{2})/\\3.\\2.\\1/' sales.csv", solution: ["sed -E -i 's/([0-9]{4})-([0-9]{2})-([0-9]{2})/\\3.\\2.\\1/' sales.csv"] },
    ],
  },
}
