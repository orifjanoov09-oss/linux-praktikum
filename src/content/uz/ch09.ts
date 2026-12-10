import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'

const SCRIPT: FsSpec = { '/home/learner/run.sh': '#!/bin/bash\necho ishlayapti\n', '/home/learner/secret.txt': 'wifi paroli\n' }

export const ch09: Chapter = {
  id: 9, book: 'shotts', title: 'Kirish huquqlari', ref: { url: BOOK },
  summary: 'Egalar va guruhlar, rwx huquqlari, chmod ning belgili va raqamli shakli, umask, maxsus bitlar, sudo, su va chown.',
  topics: [
    {
      id: 'perm-model',
      title: 'Huquqlar modeli: ega, guruh, boshqalar',
      lead: 'Linux dastlabdan koʻp foydalanuvchili tizim. Huquqlar har bir faylni kim oʻqishi, oʻzgartirishi va ishga tushirishi mumkinligini hal qiladi.',
      model: [
        'Har bir faylning **egasi** (foydalanuvchi) va **guruhi** bor. Qolgan barcha foydalanuvchilar «**boshqalar**» (others) hisoblanadi. Uch toifaning har biri uchun alohida huquqlar toʻplami beriladi.',
        'Huquqlar: **r** (read) — oʻqish, **w** (write) — oʻzgartirish, **x** (execute) — dastur sifatida ishga tushirish. `ls -l` da bular tur belgisidan keyingi toʻqqiz belgi: `rwx r-x r--` — ega, guruh va boshqalar uchun uchtalik. Chiziqcha «huquq yoʻq» degani.',
        '**Katalog** uchun maʼno biroz boshqacha: r — nomlar roʻyxatini koʻrish, w — ichida fayl yaratish va oʻchirish, x — katalogga kirish (cd) va undagi fayllarga murojaat qilish.',
        '`id` sizning identifikatoringiz va guruhlaringizni koʻrsatadi. Sizga ruxsat yoʻq faylga «Permission denied» deb javob beriladi, masalan, parol xeshlari saqlanadigan `/etc/shadow` ni faqat root oʻqiy oladi.',
      ],
      syntax: { synopsis: 'ls -l fayl   id   groups', options: [['r', 'oʻqish (fayl) / nomlar roʻyxati (katalog)', 'cat, ls'], ['w', 'oʻzgartirish / ichida yaratish va oʻchirish', 'tahrirlash, katalogda rm'], ['x', 'ishga tushirish / katalogga kirish', './script, cd'], ['id', 'men kimman va qaysi guruhlardaman', 'nega kirish yoʻqligini tushunish']] },
      examples: [
        { title: 'Men kimman', cmd: 'id', out: 'uid=1000(learner) gid=1000(learner) groups=1000(learner),27(sudo),100(users)', note: 'Siz sudo guruhidasiz, demak buyruqlarni administrator nomidan bajara olasiz.' },
        { title: 'Skript huquqlari', cmd: 'ls -l projects/scripts/hello.sh', out: '-rwxr-xr-x 1 learner users', note: 'Ega: rwx, yaʼni hammasi. Guruh va boshqalar: r-x, oʻqish va ishga tushirish mumkin, oʻzgartirib boʻlmaydi.' },
        { title: 'Yopiq fayl', cmd: 'cat /etc/shadow', out: 'cat: /etc/shadow: Permission denied', note: 'Huquqlari rw-r----- va egasi root: boshqalarga hech narsa berilmagan.' },
      ],
      confuse: [
        { a: ['faylda x', 'ishga tushirish mumkin'], b: ['katalogda x', 'kirish mumkin (cd)'], rule: 'Kataloglar uchun x — «oʻtish».' },
        { a: ['faylda w', 'tarkibini oʻzgartirish'], b: ['katalogda w', 'ichida fayl yaratish va oʻchirish'], rule: 'Fayl oʻzida w boʻlmasa ham, katalogda w boʻlsa, uni oʻchirish mumkin.' },
      ],
      errors: [{ msg: 'Permission denied', why: 'Sizning toifangizda (ega/guruh/boshqalar) kerakli huquq yoʻq. ls -l va id ga qarang.' }],
      quiz: [
        { q: 'Guruh uchun r-x huquqlari nimani anglatadi?', options: ['Oʻqish va oʻzgartirish', 'Oʻqish va ishga tushirish', 'Faqat ishga tushirish', 'Hech narsa'], answer: 1, why: 'r — oʻqish, x — ishga tushirish, w yoʻq.' },
        { q: '-rw-r----- huquqlarida faylni kim oʻqiy oladi?', options: ['Hamma', 'Ega va guruh', 'Faqat ega', 'Faqat boshqalar'], answer: 1, why: 'Ega rw-, guruh r--, boshqalar ---.' },
      ],
      tasks: [
        pick('s9-1-1', 'predict', 'Fayl huquqlari: -rw-r--r--. Begona foydalanuvchi nima qila oladi?', ['Oʻqiy oladi', 'Oʻqiy va oʻzgartira oladi', 'Ishga tushira oladi', 'Hech narsa'], 0, 'Uchinchi uchtalik r-- — faqat oʻqish.'),
        term('s9-1-2', 'repeat', 'Foydalanuvchi identifikatoringiz va guruhlar roʻyxatini bilib oling.', { checks: [{ cmd: '^\\s*id\\b' }, { out: 'uid=1000\\(learner\\)' }], hints: ['id'], solution: ['id'] }),
        term('s9-1-3', 'do', '/etc/shadow faylining huquqlarini koʻrsating.', { checks: [{ cmd: 'ls\\s+-\\w*l\\w*\\s+/etc/shadow' }, { out: '-rw-r----- 1 root root' }], hints: ['ls -l /etc/shadow'], solution: ['ls -l /etc/shadow'] }),
        pick('s9-1-4', 'predict', '/etc/shadow huquqlari: -rw-r----- root root. cat /etc/shadow learner ga nima deb javob beradi?', ['Faylni koʻrsatadi', 'Permission denied', 'Boʻsh', 'Parol soʻraydi'], 1, 'learner ega ham emas, root guruhida ham emas. «Boshqalar» uchun huquq yoʻq.', 'cat /etc/shadow'),
        pick('s9-1-5', 'choose', 'cd buyrugʻi bilan KATALOGGA kirish uchun katalogda qaysi huquq kerak?', ['r', 'w', 'x', 'hech qaysi'], 2, 'Katalogda x — oʻtish huquqi.'),
        term('s9-1-6', 'do', 'groups buyrugʻi bilan qaysi guruhlarga kirishingizni bilib oling.', { checks: [{ cmd: '^\\s*groups' }, { out: 'sudo' }], hints: ['groups'], solution: ['groups'] }),
        pick('s9-1-7', 'predict', 'Satr: drwx------ 2 alice alice dir. learner ls dir ni bajara oladimi?', ['Ha', 'Yoʻq: boshqalarda huquq yoʻq', 'Faqat -a bilan', 'Faqat nomlarni koʻra oladi'], 1, '«Boshqalar» uchun huquqlar ---.'),
        term('s9-1-8', 'do', 'root foydalanuvchisining uy katalogiga qarab boʻlmasligiga ishonch hosil qiling (ls /root).', { checks: [{ cmd: 'ls\\s+/root' }, { out: 'Permission denied' }], hints: ['ls /root'], solution: ['ls /root'] }),
        pick('s9-1-9', 'choose', 'Faylda w huquqi yoʻq, lekin u turgan katalogda w bor. Faylni oʻchirish mumkinmi?', ['Yoʻq', 'Ha: oʻchirish katalog ustidagi amal', 'Faqat root', 'Faqat nomini oʻzgartirish'], 1, 'Oʻchirish katalogni oʻzgartiradi, shuning uchun katalogdagi w hal qiladi (rm faqat tasdiq soʻraydi).'),
      ],
    },
    {
      id: 'chmod',
      title: 'chmod: belgili va raqamli shakl',
      lead: 'chmod huquqlarni oʻzgartiradi. Ikki yozuv bor: soʻz bilan (u+x) — nuqtaviy tuzatish uchun qulay, raqam bilan (755) — hammasini birdan belgilash uchun.',
      model: [
        '**Belgili shakl:** kimga (`u` ega, `g` guruh, `o` boshqalar, `a` hamma) + amal (`+` qoʻshish, `-` olib tashlash, `=` aynan oʻrnatish) + huquqlar (`r w x`). Misollar: `chmod u+x run.sh`, `chmod go-w file`, `chmod a=r file`. Bir nechta qoida vergul bilan: `chmod u+x,g-w f`.',
        '**Raqamli shakl:** har bir uchtalik sonlar yigʻindisi: r=4, w=2, x=1. `7` = rwx, `6` = rw-, `5` = r-x, `4` = r--, `0` = ---. Uch raqam: ega, guruh, boshqalar. `755` = rwxr-xr-x, `644` = rw-r--r--, `600` = rw-------.',
        'Tez-tez ishlatiladigan qiymatlar: **755** — skriptlar va kataloglar, **644** — oddiy fayllar, **600** — shaxsiy sirlar, **700** — shaxsiy katalog.',
        'Huquqlarni faqat faylning **egasi** (yoki root) oʻzgartira oladi. `-R` — katalogni butun tarkibi bilan rekursiv oʻzgartiradi.',
      ],
      syntax: { synopsis: 'chmod huquqlar fayl…   chmod -R huquqlar katalog', options: [['chmod u+x f', 'egaga ishga tushirishni qoʻshish', 'skriptni bajariladigan qilish'], ['chmod go-rwx f', 'guruh va boshqalardan hammasini olish', 'faylni yopish'], ['chmod 755 f', 'rwxr-xr-x', 'skriptlar, kataloglar'], ['chmod 644 f', 'rw-r--r--', 'oddiy fayllar'], ['chmod 600 f', 'rw-------', 'sirlar, kalitlar']] },
      examples: [
        { title: 'Raqamlar bilan', cmd: 'touch f1; chmod 600 f1; ls -l f1', out: '-rw------- 1 learner users', note: '6 = ega uchun r+w, boshqalar uchun 0.' },
        { title: 'Soʻzlar bilan', cmd: 'touch f2; chmod u+x,g+w f2; ls -l f2', out: '-rwxrw-r--', note: '644 dan shunday boʻldi: egaga x, guruhga w qoʻshildi.' },
        { title: 'Birovning fayli', cmd: 'chmod 777 /etc/hostname', out: "chmod: changing permissions of '/etc/hostname': Operation not permitted", note: 'Huquqlarni faqat ega oʻzgartira oladi.' },
      ],
      confuse: [
        { a: ['chmod +x f', 'x ni hammaga qoʻshish (a)'], b: ['chmod u+x f', 'faqat egaga'], rule: '«Kimga» koʻrsatilmasa, amal hammaga qoʻllanadi.' },
        { a: ['chmod g=r f', 'guruhda aynan r qoladi'], b: ['chmod g+r f', 'r ni qoʻshish, qolganiga tegmaslik'], rule: '= almashtiradi, + va - tuzatadi.' },
      ],
      errors: [{ msg: "chmod: changing permissions of 'x': Operation not permitted", why: 'Siz faylning egasi emassiz. sudo kerak.' }, { msg: "chmod: invalid mode: '8'", why: 'Huquq raqamlari faqat 0 dan 7 gacha.' }],
      quiz: [
        { q: 'rwxr-xr-x qaysi raqamli rejimga mos keladi?', options: ['644', '755', '777', '700'], answer: 1, why: '7=rwx, 5=r-x, 5=r-x.' },
        { q: 'chmod go-w file nima qiladi?', options: ['Guruh va boshqalarga yozishni qoʻshadi', 'Guruh va boshqalardan yozishni oladi', 'Hammasini oladi', 'Faylni bajariladigan qiladi'], answer: 1, why: 'g va o, amal -, huquq w.' },
      ],
      tasks: [
        pick('s9-2-1', 'predict', 'Buyruqdan keyin faylning huquqlari qanday boʻladi?', ['rwxr-xr-x', 'rw-r--r--', 'rwx------', 'rw-------'], 3, '6 = rw-, 0 = ---.', 'chmod 600 file'),
        term('s9-2-2', 'repeat', 'run.sh skriptini ega uchun bajariladigan qiling.', { files: SCRIPT, checks: [{ file: '/home/learner/run.sh', mode: '744' }], hints: ['chmod u+x run.sh'], solution: ['chmod u+x run.sh'] }),
        term('s9-2-3', 'do', 'secret.txt ni egasidan boshqa hammadan yoping (egaga oʻqish va yozish), raqamli rejim bilan.', { files: SCRIPT, checks: [{ file: '/home/learner/secret.txt', mode: '600' }], hints: ['Ega uchun 6, boshqalar uchun 0.'], solution: ['chmod 600 secret.txt'] }),
        term('s9-2-4', 'do', 'run.sh ni bajariladigan qiling va ./run.sh sifatida ishga tushiring.', { files: SCRIPT, checks: [{ out: '^ishlayapti$' }], hints: ['chmod +x run.sh, keyin ./run.sh'], solution: ['chmod +x run.sh', './run.sh'] }),
        pick('s9-2-5', 'choose', 'Hamma ishga tushira oladigan, lekin faqat ega oʻzgartira oladigan skriptga odatda qaysi rejim qoʻyiladi?', ['777', '755', '644', '600'], 1, 'rwxr-xr-x.'),
        term('s9-2-6', 'fix', 'Skript ishga tushmayapti: «Permission denied». Huquqlarni tuzating va skriptni ishga tushiring.', { files: SCRIPT, broken: './run.sh', checks: [{ out: '^ishlayapti$' }], hints: ['x huquqi yoʻq.'], solution: ['chmod u+x run.sh', './run.sh'] }),
        term('s9-2-7', 'do', 'shared katalogidagi barcha fayllardan guruh va boshqalarning yozish huquqini rekursiv olib tashlang.', { files: { '/home/learner/shared/a.txt': { c: 'a', m: 0o666 }, '/home/learner/shared/sub/b.txt': { c: 'b', m: 0o666 } }, checks: [{ file: '/home/learner/shared/a.txt', mode: '644' }, { file: '/home/learner/shared/sub/b.txt', mode: '644' }, { cmd: '-R' }], hints: ['chmod -R go-w shared'], solution: ['chmod -R go-w shared'] }),
        pick('s9-2-8', 'predict', 'Fayl rw-r--r-- edi. chmod g=rw,o= file dan keyin huquqlar qanday boʻladi?', ['rw-rw----', 'rw-rw-r--', 'rw-r-----', 'rwxrw----'], 0, 'g aynan rw boʻldi, o da hech narsa qolmadi.', 'chmod g=rw,o= file'),
        term('s9-2-9', 'do', 'private katalogini yarating va uni faqat oʻzingiz kira oladigan qiling (egaga rwx, boshqalarga hech narsa).', { checks: [{ file: '/home/learner/private', is: 'dir', mode: '700' }], hints: ['mkdir private; chmod 700 private'], solution: ['mkdir private', 'chmod 700 private'] }),
        term('s9-2-10', 'fix', 'Guruhga report.txt ni oʻqish huquqini berish kerak, qolgan huquqlarga tegmasdan. Lekin buyruq ortiqchasini ham oʻchirib yuboradi. Tuzating.', { files: { '/home/learner/report.txt': { c: 'r', m: 0o600 } }, broken: 'chmod g=r report.txt', checks: [{ file: '/home/learner/report.txt', mode: '640' }, { cmd: 'chmod\\s+(g\\+r|640)' }], hints: ['= toʻplamni butunlay almashtiradi. Qoʻshish kerak.'], solution: ['chmod g+r report.txt'] }),
      ],
    },
    {
      id: 'umask',
      title: 'umask va maxsus huquqlar',
      lead: 'Yangi faylda 644 huquqlari qayerdan keladi? Ularni umask niqobi belgilaydi. ls -l da esa baʼzan sirli s va t harflari uchraydi, bular maxsus bitlar.',
      model: [
        'Yangi fayllar **666** (rw-rw-rw-), kataloglar **777** huquqlari bilan yaratiladi. Ulardan `umask` niqobining bitlari **ayiriladi**. Odatiy **0022** niqobi guruh va boshqalardan w ni oladi: fayllar 644, kataloglar 755 boʻladi.',
        '`umask` argumentsiz niqobni koʻrsatadi, `umask 077` uni oʻrnatadi: yangi fayllar 600, kataloglar 700 boʻladi (faqat siz uchun). Niqob seans oxirigacha amal qiladi.',
        'Maxsus bitlar: **setuid** (eganing huquqlaridagi `s`, masalan `/usr/bin/passwd` da) — dastur oʻz egasining huquqlari bilan ishga tushadi. **setgid** — guruh huquqlari bilan. **sticky bit** (`/tmp` katalogidagi `t`) — umumiy katalogda fayllarni faqat ularning egasi oʻchira oladi.',
        'Raqamlarda maxsus bitlar oldindagi toʻrtinchi raqam: 4000 setuid, 2000 setgid, 1000 sticky. `chmod 1777 dir` — /tmp kabi umumiy katalog.',
      ],
      syntax: { synopsis: 'umask [niqob]   chmod +t katalog   chmod u+s dastur', options: [['umask', 'niqobni koʻrsatish', 'yangi fayllar huquqlarini tushunish'], ['umask 077', 'yangi fayllar faqat siz uchun', 'sirlar bilan ishlash'], ['t (sticky)', 'faqat ega oʻchira oladi', '/tmp va umumiy kataloglar'], ['s (setuid)', 'ega huquqlari bilan ishga tushish', 'passwd']] },
      examples: [
        { title: 'Niqob', cmd: 'umask', out: '0022', note: 'Fayllar uchun 666 − 022 = 644, kataloglar uchun 777 − 022 = 755.' },
        { title: '/tmp dagi sticky bit', cmd: 'ls -ld /tmp', out: 'drwxrwxrwt', note: 'Hamma yoza oladi (boshqalarda rwx), lekin t birovning faylini oʻchirishga yoʻl qoʻymaydi.' },
      ],
      confuse: [
        { a: ['umask 022', 'fayllar 644'], b: ['umask 077', 'fayllar 600'], rule: 'Niqob — AYIRILADIGAN narsa.' },
        { a: ['katalogda t', 'birovning faylini oʻchirib boʻlmaydi'], b: ['dasturda s', 'ega huquqlari bilan ishga tushadi'], rule: 's — dasturlar uchun, t — umumiy kataloglar uchun.' },
      ],
      errors: [{ msg: 'Yangi fayl kutilmagan huquqlarga ega boʻldi', why: 'umask ni tekshiring: kimdir niqobni oʻzgartirgan boʻlishi mumkin.' }],
      quiz: [
        { q: 'umask 027. Yangi faylning huquqlari qanday?', options: ['640', '644', '750', '600'], answer: 0, why: '666 − 027 = 640 (rw-r-----).' },
        { q: '/tmp da nega t harfi bor?', options: ['Vaqtinchalik katalog', 'Birovning fayllarini oʻchirib boʻlmasligi uchun', 'Faqat root uchun', 'Fayllar qayta yuklashda oʻchadi'], answer: 1, why: 'Sticky bit umumiy katalogda egalarning fayllarini himoya qiladi.' },
      ],
      tasks: [
        term('s9-3-1', 'repeat', 'Joriy umask niqobini koʻrsating.', { checks: [{ cmd: '^\\s*umask\\s*$' }, { last: '^0022$' }], hints: ['umask'], solution: ['umask'] }),
        pick('s9-3-2', 'predict', 'Niqob 0022. touch dan keyin yangi fayl qanday huquq oladi?', ['666', '644', '755', '600'], 1, '666 − 022 = 644.', 'touch new.txt'),
        term('s9-3-3', 'do', 'umask 077 ni oʻrnating va private.txt faylini yarating. U 600 huquqlarini olishi kerak.', { checks: [{ file: '/home/learner/private.txt', mode: '600' }], hints: ['umask 077; touch private.txt'], solution: ['umask 077', 'touch private.txt'] }),
        term('s9-3-4', 'do', '/tmp katalogida sticky bit oʻrnatilganiga ishonch hosil qiling (katalogning oʻzi haqida bitta satr).', { checks: [{ cmd: 'ls\\s+-\\w*d\\w*\\s+/tmp|ls\\s+-l\\s+-d\\s+/tmp' }, { out: 'drwxrwxrwt' }], hints: ['ls -ld /tmp'], solution: ['ls -ld /tmp'] }),
        pick('s9-3-5', 'choose', 'Shu seansda yaratiladigan barcha fayllar faqat sizga koʻrinishi kerak. Nimani bajarish kerak?', ['chmod 600 *', 'umask 077', 'umask 000', 'chown learner'], 1, 'Niqob barcha yangi fayllarga taʼsir qiladi.'),
        term('s9-3-6', 'do', '/tmp kabi huquqlarga ega umumiy shared katalogini yarating: hammaga rwx va sticky bit.', { checks: [{ file: '/home/learner/shared', is: 'dir', mode: '1777' }], hints: ['chmod 1777 shared'], solution: ['mkdir shared', 'chmod 1777 shared'] }),
        pick('s9-3-7', 'predict', 'Niqob 0027. Yangi katalogning huquqlari qanday?', ['750', '755', '770', '700'], 0, '777 − 027 = 750.', 'mkdir dir'),
        term('s9-3-8', 'fix', 'Yangi fayllar 640 huquqini olishi kerak, lekin niqob notoʻgʻri berilgan. Toʻgʻrisini oʻrnating va log.txt faylini yarating.', { broken: 'umask 640', checks: [{ file: '/home/learner/log.txt', mode: '640' }], hints: ['umask — ayiriladigan narsa, yakuniy huquqlar emas.', '666 − ? = 640'], solution: ['umask 027', 'touch log.txt'] }),
        pick('s9-3-9', 'choose', 'Dastur huquqlarida -rwsr-xr-x turibdi. s nimani anglatadi?', ['Dastur yashirin', 'Ega huquqlari bilan ishga tushadi (setuid)', 'Sticky bit', 'Ramziy havola'], 1, 'Ega x oʻrnidagi s — setuid.'),
      ],
    },
    {
      id: 'sudo-chown',
      title: 'sudo, su va chown',
      lead: 'Oddiy ish uchun administrator huquqlari kerak emas. Lekin baʼzan dastur oʻrnatish yoki tizim faylini oʻzgartirish kerak boʻladi, buning uchun sudo bor.',
      model: [
        '`sudo buyruq` bitta buyruqni **root** nomidan bajaradi. U **sizning** parolingizni soʻraydi (root parolini emas) va uni bir necha daqiqa eslab qoladi. Faqat siz sudo guruhida boʻlsangiz ishlaydi.',
        '`su -` sizni boshqa foydalanuvchiga (sukut boʻyicha root) toʻliq oʻtkazadi, taklif satri `#` ga almashadi. `exit` orqaga qaytaradi. Ubuntuda sudo afzal koʻriladi: har bir amal koʻrinadi va jurnalga yoziladi.',
        '`chown foydalanuvchi fayl` egani oʻzgartiradi, `chown foydalanuvchi:guruh fayl` guruhni ham. Egani faqat root oʻzgartira oladi, shuning uchun deyarli doim `sudo chown` ishlatiladi. `chgrp` faqat guruhni oʻzgartiradi.',
        'Xavfsizlik qoidasi: doim root ostida ishlamang. sudo ni alohida buyruqlar uchun ishlating va Enter dan oldin buyruqni tekshiring.',
      ],
      syntax: { synopsis: 'sudo buyruq   su [-] [foydalanuvchi]   chown [-R] ega[:guruh] fayl', options: [['sudo cmd', 'bitta buyruq root nomidan', 'oʻrnatish, tizim fayllari'], ['sudo -l', 'sizga nima ruxsat etilgan', 'huquqlarni tekshirish'], ['su -', 'root boʻlish', 'uzoq administrator ishi (kamdan-kam)'], ['chown u:g f', 'ega va guruhni oʻzgartirish', 'faylni boshqa foydalanuvchiga topshirish']] },
      examples: [
        { title: 'root nomidan', cmd: 'sudo whoami', note: 'Parol soʻraydi (bu yerda istalgani mos keladi) va root deb chiqaradi.' },
        { title: 'Egani root oʻzgartiradi', cmd: 'touch f; chown root f', out: "chown: changing ownership of 'f': Operation not permitted", note: 'sudo siz mumkin emas. sudo chown root f ishlaydi.' },
      ],
      confuse: [
        { a: ['sudo buyruq', 'bitta buyruq root nomidan, sizning parolingiz'], b: ['su -', 'butun root seansi, root paroli'], rule: 'Ubuntuda — sudo.' },
        { a: ['chmod', 'huquqlarni oʻzgartiradi'], b: ['chown', 'egani oʻzgartiradi'], rule: 'mod — rejim, own — ega.' },
      ],
      errors: [{ msg: 'learner is not in the sudoers file', why: 'Foydalanuvchi sudo guruhida emas. Administratordan soʻrang.' }, { msg: 'Operation not permitted (chown)', why: 'sudo kerak.' }],
      quiz: [
        { q: 'Ubuntuda sudo qaysi parolni soʻraydi?', options: ['root parolini', 'Oʻzingizning parolingizni', 'Hech qaysini', 'Guruh parolini'], answer: 1, why: 'sudo klaviatura orqasida aynan siz ekanligingizni tekshiradi.' },
        { q: 'chown chmod dan nimasi bilan farq qiladi?', options: ['Hech nimasi bilan', 'chown egani, chmod huquqlarni oʻzgartiradi', 'chown tezroq', 'chmod faqat kataloglar uchun'], answer: 1, why: 'own — ega, mod — rejim.' },
      ],
      tasks: [
        term('s9-4-1', 'repeat', 'sudo orqali whoami ni administrator nomidan bajaring.', { checks: [{ cmd: 'sudo\\s+whoami' }, { out: '^root$' }], hints: ['sudo whoami (parol — istalgan boʻsh boʻlmagan).'], solution: ['sudo whoami'] }),
        pick('s9-4-2', 'predict', 'learner buyruqni bajaryapti. Nima boʻladi?', ['Ega root boʻladi', "chown: ... Operation not permitted", 'Parol soʻraydi', 'Fayl oʻchadi'], 1, 'Egani faqat root oʻzgartira oladi.', 'chown root notes.txt'),
        term('s9-4-3', 'do', 'Documents/report.txt faylini alice foydalanuvchisiga topshiring.', { checks: [{ file: '/home/learner/Documents/report.txt', owner: 'alice' }], hints: ['sudo chown alice …'], solution: ['sudo chown alice Documents/report.txt'] }),
        term('s9-4-4', 'do', '/etc/shadow ni administrator huquqlari bilan oʻqing.', { checks: [{ cmd: 'sudo\\s+cat\\s+/etc/shadow' }, { out: 'root:' }], hints: ['sudo cat /etc/shadow'], solution: ['sudo cat /etc/shadow'] }),
        term('s9-4-5', 'fix', '/opt/tools katalogini yaratish kerak, lekin buyruq Permission denied deb javob beryapti. Tuzating.', { broken: 'mkdir /opt/tools', checks: [{ file: '/opt/tools', is: 'dir' }], hints: ['/opt katalogi root ga tegishli.'], solution: ['sudo mkdir /opt/tools'] }),
        pick('s9-4-6', 'choose', 'Fayl egasini ham, guruhini ham alice ga almashtirish kerak. Nimani tanlaysiz?', ['chmod alice f', 'sudo chown alice:alice f', 'sudo chgrp alice f', 'su alice f'], 1, 'chown ega:guruh.'),
        term('s9-4-7', 'do', 'Documents/notes.txt ning egasini bob ga, guruhini ham bob ga bitta buyruq bilan almashtiring.', { checks: [{ file: '/home/learner/Documents/notes.txt', owner: 'bob' }, { cmd: 'chown\\s+bob:bob' }], hints: ['sudo chown bob:bob fayl'], solution: ['sudo chown bob:bob Documents/notes.txt'] }),
        pick('s9-4-8', 'predict', 'su - dan keyin taklif satri root@linux:~# koʻrinishida. learner ga qanday qaytiladi?', ['cd', 'exit', 'sudo learner', 'logout root'], 1, 'exit root seansini tugatadi.'),
        term('s9-4-9', 'do', 'sudo orqali qaysi buyruqlarni bajarishga ruxsat berilganini koʻring.', { checks: [{ cmd: 'sudo\\s+-l' }, { out: 'may run the following' }], hints: ['sudo -l'], solution: ['sudo -l'] }),
      ],
    },
  ],
  scenario: {
    title: 'Jamoa uchun umumiy loyiha',
    intro: 'Siz loyiha katalogini tayyorlayapsiz: skriptlar ishga tushishi, sirlar esa yopiq boʻlishi kerak.',
    files: { '/home/learner/team/deploy.sh': '#!/bin/bash\necho joylashtirish\n', '/home/learner/team/token.txt': { c: 'abc123\n', m: 0o644 } },
    steps: [
      { goal: 'team/deploy.sh ni hamma uchun bajariladigan qiling (755 rejimi) va ishga tushiring.', checks: [{ file: '/home/learner/team/deploy.sh', mode: '755' }, { out: '^joylashtirish$' }], hint: 'chmod 755; keyin ./team/deploy.sh', solution: ['chmod 755 team/deploy.sh', './team/deploy.sh'] },
      { goal: 'team/token.txt ni yoping: oʻqish va yozish faqat egaga.', checks: [{ file: '/home/learner/team/token.txt', mode: '600' }], hint: 'chmod 600', solution: ['chmod 600 team/token.txt'] },
      { goal: 'team katalogini butun tarkibi bilan alice foydalanuvchisiga topshiring (ega va guruh alice).', checks: [{ file: '/home/learner/team/deploy.sh', owner: 'alice' }, { file: '/home/learner/team', owner: 'alice' }], hint: 'sudo chown -R alice:alice team', solution: ['sudo chown -R alice:alice team'] },
    ],
  },
}
