import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch18: Chapter = {
  id: 18, book: 'shotts', title: 'Arxivlash va zaxira nusxalar', ref: { url: BOOK },
  summary: 'Siqish (gzip, bzip2, zip), tar arxivlari (yaratish, koʻrish, ochish, tanlab ochish) va rsync bilan nusxalarni sinxronlash: mahalliy va serverga.',
  topics: [
    {
      id: 'compress',
      title: 'Siqish: gzip, bzip2, zip',
      lead: 'Jurnallar, eksportlar va zaxira nusxalar koʻp joy egallaydi, siqilganda esa bir necha barobar kichrayadi. Linuxda siqish va arxivga joylash — ikki xil amal, buni darhol tushunib olish muhim.',
      model: [
        '`gzip fayl` faylni siqadi va uni `fayl.gz` bilan **almashtiradi**. `gunzip fayl.gz` (yoki `gzip -d`) asl faylni qaytaradi. `-k` (keep) asl nusxani qoldiradi. `gzip -l fayl.gz` — siqish darajasi.',
        '`zcat fayl.gz` mazmunni diskka ochmasdan chiqaradi: eski jurnallar uchun qulay: `zcat app.log.gz | grep ERROR`. `zgrep` va `zless` ham bor.',
        '`bzip2` / `bunzip2` — xuddi shu, kuchliroq siqadi, lekin sekinroq; kengaytmasi `.bz2`.',
        'gzip **bitta faylni** siqadi. Katalogni siqish uchun uni avval bitta faylga, yaʼni tar arxiviga joylash kerak (keyingi mavzu). **zip** formati ikkalasini birdaniga bajaradi va Windows uchun tushunarli: `zip -r arxiv.zip katalog`, `unzip arxiv.zip`, `unzip -l` — roʻyxat. zip/unzip paketlari odatda alohida oʻrnatiladi.',
      ],
      syntax: { synopsis: 'gzip [-k] fayl   gunzip fayl.gz   zcat fayl.gz   bzip2 fayl   zip -r a.zip dir   unzip [-l] [-d katalog] a.zip', options: [['gzip f', 'siqish (f → f.gz)', 'eski jurnal'], ['gzip -k f', 'asl nusxani qoldirib siqish', 'ikkalasi ham kerak'], ['zcat f.gz', 'ochmasdan oʻqish', 'eski jurnallarda grep'], ['zip -r a.zip dir', 'katalogning zip arxivi', 'Windows foydalanuvchisiga joʻnatish'], ['unzip -d dir a.zip', 'katalogga ochish', 'tartibni buzmaslik']] },
      examples: [
        { title: 'Asl nusxani qoldirib siqish', cmd: 'gzip -k logs/app.log; ls logs', out: 'app.log app.log.gz old.log', note: '-k siz asl app.log yoʻqolib ketardi.' },
        { title: 'Siqilganni oʻqish', cmd: 'gzip logs/app.log; zcat logs/app.log.gz | head -2', out: 'INFO server ishga tushdi', note: 'Diskka hech narsa ochilmadi.' },
      ],
      confuse: [
        { a: ['gzip', 'bitta faylni siqadi'], b: ['tar', 'koʻp faylni bittaga joylaydi (siqmasdan)'], rule: 'tar + gzip = .tar.gz.' },
        { a: ['gzip f', 'f oʻrniga f.gz qoladi'], b: ['gzip -k f', 'ikkalasi ham qoladi'], rule: 'k — keep.' },
      ],
      errors: [{ msg: 'gzip: dir is a directory -- ignored', why: 'gzip kataloglarni siqmaydi: tar czf yoki zip -r dan foydalaning.' }, { msg: 'unknown suffix -- ignored', why: 'gunzip .gz bilan tugaydigan fayl kutadi.' }],
      quiz: [
        { q: 'gzip report.txt dan keyin nima qoladi?', options: ['report.txt va report.txt.gz', 'Faqat report.txt.gz', 'Faqat report.txt', 'report.zip'], answer: 1, why: 'gzip faylni siqilgani bilan almashtiradi.' },
        { q: 'Siqilgan jurnalda ERROR ni ochmasdan qanday qidirish mumkin?', options: ['grep ERROR log.gz', 'zcat log.gz | grep ERROR', 'gunzip | grep', 'cat log.gz | grep'], answer: 1, why: 'zcat ochilgan mazmunni chiqaradi.' },
      ],
      tasks: [
        term('s18-1-1', 'repeat', 'logs/old.log ni gzip utilitasi bilan siqing.', { checks: [{ file: '/home/learner/logs/old.log.gz', exists: true }, { file: '/home/learner/logs/old.log', exists: false }], hints: ['gzip logs/old.log'], solution: ['gzip logs/old.log'] }),
        term('s18-1-2', 'do', 'logs/app.log ni siqing, lekin asl nusxani ham saqlab qoling.', { checks: [{ file: '/home/learner/logs/app.log.gz', exists: true }, { file: '/home/learner/logs/app.log', exists: true }], hints: ['gzip -k logs/app.log'], solution: ['gzip -k logs/app.log'] }),
        term('s18-1-3', 'do', 'Jurnal allaqachon siqilgan (logs/app.log.gz). Undan ERROR bor satrlarni faylni diskka ochmasdan toping.', { files: undefined, checks: [{ cmd: 'zcat|zgrep|gzip\\s+-dc|gunzip\\s+-c' }, { out: 'ERROR maʼlumotlar bazasiga ulanishda xato' }, { file: '/home/learner/logs/app.log.gz', exists: true }], hints: ['Avval gzip logs/app.log, keyin zcat logs/app.log.gz | grep ERROR.'], solution: ['gzip logs/app.log', 'zcat logs/app.log.gz | grep ERROR'] }),
        pick('s18-1-4', 'predict', 'Buyruq nima deb javob beradi?', ['Katalogni siqadi', 'gzip: Documents is a directory -- ignored', 'Documents.tar.gz yaratadi', 'Hech narsa'], 1, 'gzip kataloglarni siqmaydi.', 'gzip Documents'),
        term('s18-1-5', 'do', 'Siqilgan data/names.txt.gz faylini qaytadan oching (avval names.txt ni siqing, ochadigan narsa boʻlsin).', { checks: [{ cmd: 'gunzip|gzip\\s+-d' }, { file: '/home/learner/data/names.txt', exists: true }, { file: '/home/learner/data/names.txt.gz', exists: false }], hints: ['gzip data/names.txt; gunzip data/names.txt.gz'], solution: ['gzip data/names.txt', 'gunzip data/names.txt.gz'] }),
        term('s18-1-6', 'do', 'zip ni oʻrnating va Pictures katalogini pics.zip ga joylang.', { checks: [{ pkg: 'zip' }, { file: '/home/learner/pics.zip', exists: true }, { cmd: 'zip\\s+-r' }], hints: ['sudo apt install zip', 'zip -r pics.zip Pictures'], solution: ['sudo apt install zip', 'zip -r pics.zip Pictures'] }),
        term('s18-1-7', 'do', 'docs.zip arxivi bor. Uning tarkibini koʻring, keyin restore katalogiga oching.', { files: undefined, pkgs: ['zip', 'unzip'], checks: [{ cmd: 'unzip\\s+-l' }, { file: '/home/learner/restore/Documents/notes.txt', exists: true }], hints: ['zip -r docs.zip Documents — arxiv yaratish', 'unzip -l docs.zip; unzip docs.zip -d restore'], solution: ['zip -r docs.zip Documents', 'unzip -l docs.zip', 'unzip docs.zip -d restore'] }),
        pick('s18-1-8', 'choose', 'Katalogni Windowsdagi hamkasbga joʻnatish kerak. Qaysi format qulayroq?', ['.tar', '.gz', '.zip', '.bz2'], 2, 'Windows zip ni qoʻshimcha dasturlarsiz ochadi.'),
        term('s18-1-9', 'do', 'data/people.csv ni gzip dan kuchliroq siqing: bzip2 utilitasi bilan.', { checks: [{ file: '/home/learner/data/people.csv.bz2', exists: true }], hints: ['bzip2 data/people.csv'], solution: ['bzip2 data/people.csv'] }),
      ],
    },
    {
      id: 'tar',
      title: 'tar arxivlari',
      lead: 'tar — Linuxdagi asosiy arxiv formati: u bilan manba kodlari, zaxira nusxalar, serverga joylanadigan materiallar joylanadi. Amalning uchta harfi va bir-ikkita modifikatorni eslab qolish kifoya.',
      model: [
        'Amal (bitta): **c** — arxiv yaratish, **t** — roʻyxatni koʻrsatish, **x** — chiqarib olish. Modifikatorlar: **f** nom — arxiv fayli (deyarli doim kerak, nom oldidan oxirgi boʻlib qoʻyiladi), **v** — batafsil, **z** — gzip siqish bilan (`.tar.gz`, `.tgz`), **j** — bzip2 (`.tar.bz2`).',
        'Yaratish: `tar czf proj.tar.gz projects`. Koʻrish: `tar tzf proj.tar.gz`. Chiqarib olish: `tar xzf proj.tar.gz`. Harflar oldidagi defis shart emas: `tar -czf` = `tar czf`.',
        '`-C katalog` — boshqa katalogga nisbatan ochish (yoki joylash): `tar xzf proj.tar.gz -C /tmp`. -C siz fayllar joriy katalogda paydo boʻladi va mavjudlarining ustidan yozib yuborishi mumkin!',
        'Faqat bir qismini chiqarib olish mumkin: `tar xf docs.tar Documents/notes.txt`. Yoʻllar `tar tf` koʻrsatganidek yoziladi.',
      ],
      syntax: { synopsis: 'tar c|t|x [v][z|j]f arxiv [fayllar…] [-C katalog]', options: [['tar czf a.tar.gz dir', 'siqilgan arxiv yaratish', 'katalog zaxirasi'], ['tar tzf a.tar.gz', 'fayllar roʻyxati', 'ichida nima bor'], ['tar xzf a.tar.gz', 'shu yerga ochish', 'tiklash'], ['-C dir', 'boshqa katalogga', 'tartibni buzmaslik'], ['tar xf a.tar yoʻl', 'bitta faylni chiqarish', 'faqat shu kerak']] },
      examples: [
        { title: 'Yaratish va koʻrish', cmd: 'tar czf proj.tar.gz projects; tar tzf proj.tar.gz', out: 'projects/', note: 'Roʻyxatda kataloglar / bilan tugaydi.' },
        { title: 'Batafsil', cmd: 'tar cvf docs.tar Documents', out: 'Documents/notes.txt', note: 'v har bir joylangan faylni chiqaradi.' },
      ],
      confuse: [
        { a: ['tar czf a.tar.gz dir', 'c — yaratish'], b: ['tar xzf a.tar.gz', 'x — chiqarib olish'], rule: 'c — create, x — extract, t — table.' },
        { a: ['tar cf a.tar dir', 'siqishsiz'], b: ['tar czf a.tar.gz dir', 'gzip siqish bilan'], rule: 'z — gzip.' },
        { a: ['tar czf dir a.tar.gz', 'arxiv dir deb nomlanadi! — xato'], b: ['tar czf a.tar.gz dir', 'f dan keyin — arxiv nomi'], rule: 'f va darhol arxiv nomi.' },
      ],
      errors: [{ msg: 'tar: Cowardly refusing to create an empty archive', why: 'Nimani joylash kerakligini koʻrsatmadingiz.' }, { msg: 'Not found in archive', why: 'Yoʻl tar tf koʻrsatgan bilan mos kelmayapti.' }],
      quiz: [
        { q: 'a.tar.gz tarkibini qaysi buyruq koʻrsatadi?', options: ['tar xzf a.tar.gz', 'tar tzf a.tar.gz', 'tar czf a.tar.gz', 'cat a.tar.gz'], answer: 1, why: 't — roʻyxat.' },
        { q: 'Arxivni /tmp ga qanday ochish mumkin?', options: ['tar xzf a.tar.gz /tmp', 'tar xzf a.tar.gz -C /tmp', 'cd a.tar.gz /tmp', 'tar -C a.tar.gz'], answer: 1, why: '-C katalogni belgilaydi.' },
      ],
      tasks: [
        term('s18-2-1', 'repeat', 'projects katalogini siqilgan proj.tar.gz arxiviga joylang.', { checks: [{ file: '/home/learner/proj.tar.gz', re: '^GZ1' }, { cmd: 'tar\\s+-?c' }], hints: ['tar czf proj.tar.gz projects'], solution: ['tar czf proj.tar.gz projects'] }),
        term('s18-2-2', 'do', 'Documents dan docs.tar.gz arxivini yarating va undagi fayllar roʻyxatini chiqaring.', { checks: [{ cmd: 'tar\\s+-?t' }, { out: '^Documents/todo\\.txt$' }], hints: ['tar czf docs.tar.gz Documents; tar tzf docs.tar.gz'], solution: ['tar czf docs.tar.gz Documents', 'tar tzf docs.tar.gz'] }),
        term('s18-2-3', 'do', 'projects ni proj.tar.gz ga joylang va uni restore katalogiga oching (uni yarating).', { checks: [{ file: '/home/learner/restore/projects/web/index.html', exists: true }, { cmd: '-C\\s+restore' }], hints: ['mkdir restore; tar xzf proj.tar.gz -C restore'], solution: ['tar czf proj.tar.gz projects', 'mkdir restore', 'tar xzf proj.tar.gz -C restore'] }),
        term('s18-2-4', 'fix', 'Buyruq projects/web dan site.tar.gz arxivini yaratishi kerak, lekin argumentlar adashtirilgan. Tuzating.', { broken: 'tar czf projects/web site.tar.gz', checks: [{ file: '/home/learner/site.tar.gz', re: '^GZ1' }], hints: ['f dan keyin — arxiv nomi, keyin nimani joylash.'], solution: ['tar czf site.tar.gz projects/web'] }),
        pick('s18-2-5', 'predict', 'Allaqachon oʻzgartirilgan projects/notes.txt bor katalogda buyruq nima qiladi?', ['Tasdiq soʻraydi', 'Uning ustidan arxivdagi versiyani indamay yozib yuboradi', 'Oʻtkazib yuboradi', 'Xato'], 1, 'tar qayta soʻramaydi: shuning uchun boʻsh katalogga -C orqali ochiladi.', 'tar xzf proj.tar.gz'),
        term('s18-2-6', 'do', 'docs.tar arxividan (uni Documents dan yarating) /tmp katalogiga faqat Documents/todo.txt faylini chiqarib oling.', { checks: [{ file: '/tmp/Documents/todo.txt', exists: true }, { file: '/tmp/Documents/notes.txt', exists: false }], hints: ['tar cf docs.tar Documents', 'tar xf docs.tar Documents/todo.txt -C /tmp'], solution: ['tar cf docs.tar Documents', 'tar xf docs.tar Documents/todo.txt -C /tmp'] }),
        term('s18-2-7', 'do', 'logs katalogining bzip2 siqishli logs.tar.bz2 arxivini yarating.', { checks: [{ file: '/home/learner/logs.tar.bz2', re: '^BZ1' }], hints: ['tar cjf logs.tar.bz2 logs'], solution: ['tar cjf logs.tar.bz2 logs'] }),
        pick('s18-2-8', 'choose', 'tar da qaysi harf gzip siqishga javob beradi?', ['g', 'z', 'j', 'c'], 1, 'z — gzip, j — bzip2.'),
        term('s18-2-9', 'do', 'Documents katalogining backup-SANA.tar.gz arxivini yarating, bunda SANA — bugungi sana, YYYY-MM-DD koʻrinishida ($(date +%F) oʻrniga qoʻyish).', { checks: [{ cmd: 'backup-\\$\\(date \\+%F\\)\\.tar\\.gz' }, { cmd: 'tar\\s+-?c' }], hints: ['tar czf backup-$(date +%F).tar.gz Documents'], solution: ['tar czf backup-$(date +%F).tar.gz Documents'] }),
      ],
    },
    {
      id: 'rsync',
      title: 'Zaxira nusxalar: rsync',
      lead: 'Har bir zaxirada butun katalogni qaytadan nusxalash uzoq davom etadi. rsync faqat oʻzgarganini koʻchiradi (mahalliy yoki serverga) va nusxani aniq koʻzgu holida ushlab tura oladi.',
      model: [
        '`rsync -av manba qabul_qiluvchi`: **-a** (archive) — rekursiv, huquqlar va oʻzgartirish vaqti bilan; **-v** — nima nusxalanayotganini koʻrsatish. Qayta ishga tushirganda faqat yangi va oʻzgargan fayllar nusxalanadi.',
        '**Manba oxiridagi slesh muhim**: `rsync -av Documents/ backup/` Documents **tarkibini** backup ga nusxalaydi; `rsync -av Documents backup/` esa `backup/Documents` ni yaratadi.',
        '`--delete` qabul qiluvchida manbada endi yoʻq fayllarni oʻchiradi: nusxa aniq koʻzguga aylanadi. Bu xavfli, shuning uchun avval **quruq yurgizish** `-n` (dry run) bajariladi: rsync hech narsani oʻzgartirmay, nima qilishini koʻrsatadi.',
        'Qabul qiluvchi boshqa kompyuterda boʻlishi mumkin: `rsync -av Documents server:backup/` — rsync ssh orqali ishlaydi. Oʻquv tizimida rsync paketi alohida oʻrnatiladi.',
      ],
      syntax: { synopsis: 'rsync -av [-n] [--delete] manba[/] [foyd@tugun:]qabul_qiluvchi', options: [['-a', 'arxiv rejimi (rekursiya, huquqlar, vaqt)', 'zaxira uchun doim'], ['-v', 'batafsil', 'nima nusxalanayotganini koʻrish'], ['-n', 'quruq yurgizish', '--delete dan oldin'], ['--delete', 'qabul qiluvchidagi ortiqchani oʻchirish', 'aniq koʻzgu'], ['dir/ vs dir', 'tarkibi yoki katalogning oʻzi', 'qayerga tushadi']] },
      examples: [{ title: 'Qayta ishga tushirish', cmd: 'sudo apt install rsync > /dev/null; rsync -av Documents/ backup/; rsync -av Documents/ backup/', out: 'sending incremental file list', note: 'Ikkinchi marta roʻyxat boʻsh: hammasi allaqachon nusxalangan.' }],
      confuse: [
        { a: ['rsync -av Documents/ backup/', 'tarkibi → backup'], b: ['rsync -av Documents backup/', 'backup/Documents'], rule: 'Slesh = «ichidagilar».' },
        { a: ['cp -r', 'har safar hammasini nusxalaydi'], b: ['rsync -a', 'faqat oʻzgarishlarni'], rule: 'Muntazam nusxalar uchun — rsync.' },
      ],
      errors: [{ msg: 'Command \'rsync\' not found', why: 'sudo apt install rsync.' }],
      quiz: [{ q: 'Nega --delete dan oldin rsync -n ishga tushiriladi?', options: ['Shunda tezroq', 'Hech narsani oʻzgartirmay, nima oʻchirilishini koʻrish uchun', '-n siz ishlamaydi', 'Siqish uchun'], answer: 1, why: '-n — dry run.' }],
      tasks: [
        term('s18-3-1', 'repeat', 'Documents tarkibini rsync -av bilan backup katalogiga nusxalang.', { pkgs: ['rsync'], checks: [{ file: '/home/learner/backup/notes.txt', exists: true }, { cmd: 'rsync\\s+-a' }], hints: ['rsync -av Documents/ backup/'], solution: ['rsync -av Documents/ backup/'] }),
        pick('s18-3-2', 'predict', 'notes.txt qayerda paydo boʻladi?', ['backup/notes.txt', 'backup/Documents/notes.txt', 'Documents/backup/notes.txt', 'Xato'], 1, 'Sleshsiz katalogning oʻzi nusxalanadi.', 'rsync -av Documents backup/'),
        term('s18-3-3', 'fix', 'Documents fayllari bevosita backup da turishi kerak, buyruq esa ularni backup/Documents ga qoʻymoqda. Tuzating.', { pkgs: ['rsync'], broken: 'rsync -av Documents backup/', checks: [{ file: '/home/learner/backup/notes.txt', exists: true }], hints: ['Manba oxiridagi slesh.'], solution: ['rsync -av Documents/ backup/'] }),
        term('s18-3-4', 'do', 'rsync ni oʻrnating va projects katalogining backup ga nusxasini oling (backup/projects paydo boʻlsin).', { checks: [{ pkg: 'rsync' }, { file: '/home/learner/backup/projects/web/app.js', exists: true }], hints: ['sudo apt install rsync; rsync -av projects backup/'], solution: ['sudo apt install rsync', 'rsync -av projects backup/'] }),
        term('s18-3-5', 'do', 'Documents/ ni backup/ ga nusxalang, Documents/todo.txt ni oʻchiring va avval quruq yurgizish bilan, keyin chindan backup ni aniq koʻzguga aylantiring.', { pkgs: ['rsync'], checks: [{ cmd: 'rsync\\s+-[a-z]*n[a-z]*\\s.*--delete|rsync\\s+.*--delete.*-n|rsync\\s+-n' }, { file: '/home/learner/backup/todo.txt', exists: false }, { file: '/home/learner/backup/notes.txt', exists: true }], hints: ['rsync -avn --delete Documents/ backup/', 'keyin n siz'], solution: ['rsync -av Documents/ backup/', 'rm Documents/todo.txt', 'rsync -avn --delete Documents/ backup/', 'rsync -av --delete Documents/ backup/'] }),
        pick('s18-3-6', 'choose', 'Siz rsync ni har kuni kechqurun ishga tushirasiz. Hech narsa oʻzgarmagan boʻlsa, ikkinchi marta nimani nusxalaydi?', ['Hammasini qaytadan', 'Hech narsani', 'Faqat kataloglarni', 'Faqat yashirin fayllarni'], 1, 'rsync faqat farqlarni koʻchiradi.'),
        term('s18-3-7', 'do', 'Documents katalogini rsync orqali oʻquv serverining backup katalogiga nusxalang.', { pkgs: ['rsync'], checks: [{ remote: '/home/learner/backup/Documents/notes.txt', exists: true }, { cmd: 'rsync\\s+.*server:' }], hints: ['rsync -av Documents server:backup/'], solution: ['rsync -av Documents server:backup/'] }),
        pick('s18-3-8', 'choose', '--delete nimasi bilan xavfli?', ['Hech nimasi bilan', 'Qabul qiluvchida manbada yoʻq hamma narsani oʻchiradi: kataloglarni adashtirgan boʻlsangiz ham', 'Manbani oʻchiradi', 'root talab qiladi'], 1, 'Shuning uchun avval -n.'),
      ],
    },
  ],
  scenario: {
    title: 'Haftalik zaxira nusxa',
    intro: 'Tushunarli tartibni sozlang: xotira uchun arxiv va serverda koʻzgu.',
    files: {},
    steps: [
      { goal: 'Documents va projects ni bitta siqilgan weekly.tar.gz arxiviga joylang.', checks: [{ file: '/home/learner/weekly.tar.gz', re: '^GZ1' }], hint: 'tar czf weekly.tar.gz Documents projects', solution: ['tar czf weekly.tar.gz Documents projects'] },
      { goal: 'Arxivda projects/web/index.html borligini tekshiring.', checks: [{ cmd: 'tar\\s+-?t' }, { out: '^projects/web/index\\.html$' }], hint: 'tar tzf weekly.tar.gz', solution: ['tar tzf weekly.tar.gz'] },
      { goal: 'rsync ni oʻrnating va Documents/ ning serverdagi backup/docs/ ga koʻzgusini yarating.', checks: [{ remote: '/home/learner/backup/docs/report.txt', exists: true }], hint: 'sudo apt install rsync; rsync -av Documents/ server:backup/docs/', solution: ['sudo apt install rsync', 'rsync -av Documents/ server:backup/docs/'] },
      { goal: 'weekly.tar.gz arxivining oʻzini serverdagi backup/ ga nusxalang.', checks: [{ remote: '/home/learner/backup/weekly.tar.gz', exists: true }], hint: 'scp weekly.tar.gz server:backup/', solution: ['scp weekly.tar.gz server:backup/'] },
    ],
  },
}
