import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch11: Chapter = {
  id: 11, book: 'shotts', title: 'Muhit', ref: { url: BOOK },
  summary: 'Shell va muhit oʻzgaruvchilari, printenv va export, ishga tushirish fayllari (~/.profile, ~/.bashrc), PATH va doimiy sozlamalar.',
  topics: [
    {
      id: 'env-vars',
      title: 'Shell va muhit oʻzgaruvchilari',
      lead: 'Har bir dastur shelldan bir toʻplam sozlamalarni oladi, bu muhit: siz kimsiz, uyingiz qayerda, qaysi tilda gaplashish kerak, dasturlarni qayerdan qidirish kerak.',
      model: [
        'Shell **oʻzgaruvchilarni** saqlaydi. Ularning bir qismi **muhit oʻzgaruvchilari**: ular siz ishga tushirgan har bir dasturga uzatiladi. Qolganlari — **shell oʻzgaruvchilari**: faqat bash ichida yashaydi.',
        'Muhim muhit oʻzgaruvchilari: `HOME` (uy katalogi), `USER` (nom), `PATH` (dasturlarni qayerdan qidirish), `LANG` (til), `EDITOR` (sukut boʻyicha muharrir), `SHELL`, `PWD`, `TERM`.',
        '`printenv` muhit oʻzgaruvchilarini koʻrsatadi, `printenv NOM` — bittasini. `env` — printenv bilan bir xil. `set` shellning **barcha** oʻzgaruvchilarini (va funksiyalarini) koʻrsatadi. Natija uzun, shuning uchun uni less orqali koʻrishadi.',
        '`NOM=qiymat` shell oʻzgaruvchisini yaratadi. `export NOM` uni muhit oʻzgaruvchisiga aylantiradi: endi ishga tushirilgan dasturlar uni koʻradi. Qisqacha: `export NOM=qiymat`.',
      ],
      syntax: { synopsis: 'printenv [NOM]   env   set   NOM=qiymat   export NOM[=qiymat]', options: [['printenv', 'barcha muhit oʻzgaruvchilari', 'sozlamalarni koʻrish'], ['printenv HOME', 'bitta oʻzgaruvchi', 'qiymatini bilish'], ['set | less', 'barcha shell oʻzgaruvchilari', 'toʻliq manzara'], ['export X=1', 'yaratish va dasturlarga uzatish', 'dasturlar uchun sozlamalar'], ['unset X', 'oʻzgaruvchini oʻchirish', 'ortiqchasini olib tashlash']] },
      examples: [
        { title: 'Bitta oʻzgaruvchi', cmd: 'printenv HOME', out: '/home/learner', note: '$ belgisisiz: printenv nomni qabul qiladi.' },
        { title: 'Til va muharrir', cmd: 'echo $LANG $EDITOR', out: 'en_US.UTF-8 nano', note: 'Dasturlar xabarlar tilini tanlash uchun LANG ni oʻqiydi.' },
        { title: 'Dasturlarga koʻrinadimi', cmd: 'X=1; printenv X; export X; printenv X', out: '1', note: 'X eksport qilinmaguncha printenv uni koʻrmaydi. export dan keyin koʻradi.' },
      ],
      confuse: [
        { a: ['X=1', 'faqat shu shell uchun oʻzgaruvchi'], b: ['export X=1', 'ishga tushirilgan dasturlarga ham koʻrinadi'], rule: 'Dasturga kerak boʻlsa, export.' },
        { a: ['printenv HOME', 'nom $ siz'], b: ['echo $HOME', 'qiymat $ orqali'], rule: 'printenv nomni oladi, echo esa allaqachon qoʻyilgan qiymatni.' },
      ],
      errors: [{ msg: 'printenv X hech narsa chiqarmaydi', why: 'Oʻzgaruvchi eksport qilinmagan yoki mavjud emas.' }],
      quiz: [
        { q: 'export oddiy qiymat berishdan nimasi bilan farq qiladi?', options: ['Hech nimasi bilan', 'Oʻzgaruvchini ishga tushirilgan dasturlar koʻradi', 'Oʻzgaruvchi abadiy saqlanadi', 'Oʻzgaruvchini oʻchiradi'], answer: 1, why: 'export oʻzgaruvchini avlodlar muhitiga uzatadi.' },
        { q: 'PATH nimani saqlaydi?', options: ['Uy katalogini', 'Dasturlar qidiriladigan kataloglar roʻyxatini', 'Parolni', 'Joriy katalogni'], answer: 1, why: 'Shell buyruqlarni PATH orqali topadi.' },
      ],
      tasks: [
        term('s11-1-1', 'repeat', 'HOME muhit oʻzgaruvchisining qiymatini printenv buyrugʻi bilan chiqaring.', { checks: [{ cmd: 'printenv\\s+HOME' }, { last: '^/home/learner$' }], hints: ['printenv HOME'], solution: ['printenv HOME'] }),
        term('s11-1-2', 'do', 'Muhitdan nomida yoki qiymatida HOME boʻlgan barcha oʻzgaruvchilarni toping.', { checks: [{ cmd: '(env|printenv)\\s*\\|\\s*grep' }, { out: '^HOME=/home/learner$' }], hints: ['printenv | grep HOME'], solution: ['printenv | grep HOME'] }),
        pick('s11-1-3', 'predict', 'Oxirgi buyruq nimani chiqaradi?', ['msk', 'Hech narsa', 'TOWN', 'Xato'], 1, 'TOWN eksport qilinmagan, printenv uni koʻrmaydi.', 'TOWN=msk; printenv TOWN'),
        term('s11-1-4', 'do', 'PROJECT=linux muhit oʻzgaruvchisini yarating va uni printenv orqali tekshiring.', { checks: [{ cmd: '\\bexport\\b' }, { last: '^linux$' }], hints: ['export PROJECT=linux; printenv PROJECT'], solution: ['export PROJECT=linux', 'printenv PROJECT'] }),
        term('s11-1-5', 'fix', 'Oʻzgaruvchi yaratilgan, lekin dasturlar uni koʻrmayapti. printenv COLOR red ni koʻrsatadigan qilib tuzating.', { broken: 'COLOR=red; printenv COLOR', checks: [{ last: '^red$' }, { cmd: 'export' }], hints: ['Oʻzgaruvchini eksport qilish kerak.'], solution: ['export COLOR=red', 'printenv COLOR'] }),
        pick('s11-1-6', 'choose', 'Qaysi oʻzgaruvchi dasturlar xabarlarining tilini belgilaydi?', ['LANG', 'SHELL', 'TERM', 'USER'], 0, 'LANG — til va kodlash.'),
        term('s11-1-7', 'do', 'EDITOR oʻzgaruvchisini oʻchiring va echo $EDITOR boʻsh satr chiqarishiga ishonch hosil qiling.', { checks: [{ cmd: 'unset\\s+EDITOR' }, { last: '^$' }], hints: ['unset EDITOR; echo $EDITOR'], solution: ['unset EDITOR', 'echo $EDITOR'] }),
        term('s11-1-8', 'do', 'set buyrugʻi bilan shellning barcha oʻzgaruvchilarini koʻring, ichidan PS1 bor satrni toping.', { checks: [{ cmd: 'set\\s*\\|\\s*grep\\s+PS1' }, { out: '^PS1=' }], hints: ['set | grep PS1'], solution: ['set | grep PS1'] }),
        pick('s11-1-9', 'predict', 'Buyruq nimani chiqaradi?', ['/home/learner', 'HOME', '$HOME', 'Xato'], 0, 'printenv oʻzgaruvchining qiymatini chiqaradi.', 'printenv HOME'),
      ],
    },
    {
      id: 'startup',
      title: 'Ishga tushirish fayllari: ~/.profile va ~/.bashrc',
      lead: 'll taxallusi nega har bir yangi oynada ishlaydi? Chunki bash ishga tushganda sozlamalar fayllarini oʻqiydi. Sozlamalaringiz yoʻqolib ketmasligi uchun nima qayerda turishini bilish muhim.',
      model: [
        'Seanslar ikki xil. **Kirish** (login) seansi — tizimga kirganingizda (ssh orqali, konsolda): bash `/etc/profile` ni, keyin `~/.profile` ni oʻqiydi. **Kirish boʻlmagan** seans — terminalning yangi oynasi: bash `~/.bashrc` ni oʻqiydi.',
        'Ubuntuda `~/.profile` oʻzi `~/.bashrc` ni chaqiradi, shuning uchun amalda **deyarli hamma narsa ~/.bashrc ga yoziladi**: taxalluslar, funksiyalar, oʻzgaruvchilar, taklif satrining koʻrinishi.',
        'Barcha foydalanuvchilar uchun tizim sozlamalari `/etc` da turadi (`/etc/profile`, `/etc/bash.bashrc`). Shaxsiylari uy katalogida, fayllar yashirin (nuqtali): `ls -a ~`.',
        '~/.bashrc dagi oʻzgarishlar **yangi** oynada kuchga kiradi. Ularni joriy oynada darhol qoʻllash uchun `source ~/.bashrc` ni bajaring (yoki qisqasi `. ~/.bashrc`).',
      ],
      syntax: { synopsis: 'source ~/.bashrc   . ~/.bashrc', options: [['~/.bashrc', 'har bir oynaning sozlamalari', 'taxalluslar, funksiyalar, PS1'], ['~/.profile', 'kirish sozlamalari', 'PATH, muhit oʻzgaruvchilari'], ['/etc/profile', 'barcha foydalanuvchilar uchun', 'tizim (root tahrirlaydi)'], ['source fayl', 'joriy shellda bajarish', 'qayta ishga tushirmasdan qoʻllash']] },
      examples: [
        { title: 'Qanday sozlamalar fayllari bor', cmd: 'ls -a ~', out: '.bash_logout', note: '.bashrc, .profile va .bash_logout — sizning ishga tushirish fayllaringiz.' },
        { title: '.bashrc ichida nima bor', cmd: 'cat ~/.bashrc', out: "alias ll='ls -alF'", note: 'll taxallusi qayerdan kelishi shu yerda koʻrinadi.' },
      ],
      confuse: [
        { a: ['~/.bashrc', 'terminalning har bir yangi oynasi'], b: ['~/.profile', 'tizimga kirish'], rule: 'Qayerga yozishni bilmasangiz, ~/.bashrc ga yozing.' },
        { a: ['bash ~/.bashrc', 'BOLA shellda bajaradi: oʻzgarishlar yoʻqoladi'], b: ['source ~/.bashrc', 'JORIY shellda bajaradi'], rule: 'Sozlamalarni qoʻllash uchun source kerak.' },
      ],
      errors: [{ msg: '.bashrc ga taxallus qoʻshdim, lekin ishlamayapti', why: 'Oyna oldinroq ochilgan edi. source ~/.bashrc ni bajaring.' }],
      quiz: [
        { q: 'Ubuntuda terminalning yangi oynasi qaysi faylni oʻqiydi?', options: ['/etc/passwd', '~/.bashrc', '~/.history', '/bin/bash'], answer: 1, why: 'Kirish boʻlmagan interaktiv shell ~/.bashrc ni oʻqiydi.' },
        { q: '.bashrc dagi oʻzgarishlarni yangi oynasiz qanday qoʻllash mumkin?', options: ['bash ~/.bashrc', 'source ~/.bashrc', 'cat ~/.bashrc', 'chmod +x ~/.bashrc'], answer: 1, why: 'source faylni joriy shellda bajaradi.' },
      ],
      tasks: [
        term('s11-2-1', 'repeat', '~/.bashrc faylining tarkibini chiqaring.', { checks: [{ cmd: 'cat\\s+~/\\.bashrc|cat\\s+/home/learner/\\.bashrc|cat\\s+\\.bashrc' }, { out: 'alias ll=' }], hints: ['cat ~/.bashrc'], solution: ['cat ~/.bashrc'] }),
        term('s11-2-2', 'do', '~/.bashrc dan taxalluslar (alias) bor satrlarni toping.', { checks: [{ cmd: 'grep\\s+alias' }, { out: "alias la='ls -A'" }], hints: ['grep alias ~/.bashrc'], solution: ['grep alias ~/.bashrc'] }),
        pick('s11-2-3', 'choose', 'Oʻz taxallusingiz har bir yangi oynada ishlashi uchun uni qayerga qoʻshasiz?', ['/etc/passwd', '~/.bashrc', '~/.bash_history', '/tmp'], 1, '~/.bashrc har bir oyna ochilganda bajariladi.'),
        term('s11-2-4', 'do', '~/.profile ni oʻqing va u .bashrc ni ulashiga ishonch hosil qiling.', { checks: [{ cmd: 'cat\\s+~/\\.profile|less\\s+~/\\.profile|cat\\s+\\.profile' }, { out: '\\.bashrc' }], hints: ['cat ~/.profile'], solution: ['cat ~/.profile'] }),
        pick('s11-2-5', 'predict', 'Siz allaqachon ochiq oynada ~/.bashrc ga alias gs=\'git status\' ni qoʻshdingiz. gs deb yozsangiz nima boʻladi?', ['Ishlaydi', 'command not found: fayl hali qayta oʻqilmagan', 'Sintaksis xatosi', '.bashrc ochiladi'], 1, 'source ~/.bashrc yoki yangi oyna kerak.'),
        term('s11-2-6', 'do', "~/.bashrc ga gs='ls -la' taxallusini qoʻshing va faylni yangi oynasiz qoʻllang.", { checks: [{ file: '/home/learner/.bashrc', has: "alias gs='ls -la'" }, { alias: 'gs', has: 'ls -la' }], hints: ['>> qoʻshib yozadi; source qoʻllaydi.'], solution: ["echo \"alias gs='ls -la'\" >> ~/.bashrc", 'source ~/.bashrc'] }),
        term('s11-2-7', 'fix', '.bashrc ni oʻzgartirgandan keyin taxalluslar baribir paydo boʻlmadi. Qoʻllash usulini tuzating.', { files: undefined, broken: 'bash ~/.bashrc', checks: [{ cmd: '^\\s*(source|\\.)\\s+~/\\.bashrc' }], hints: ['bash bola shell ishga tushiradi, oʻzgarishlar u bilan birga yoʻqoladi.'], solution: ['source ~/.bashrc'] }),
        pick('s11-2-8', 'choose', 'Tizimning BARCHA foydalanuvchilari uchun sozlamani oʻzgartirish kerak. Qayerda?', ['~/.bashrc', '/etc/profile yoki /etc/bash.bashrc', '~/.profile', '/tmp/profile'], 1, 'Umumiy sozlamalar /etc da.'),
        term('s11-2-9', 'do', 'Tahrirlashdan oldin ~/.bashrc ning zaxira nusxasini ~/.bashrc.bak nomi bilan yarating.', { checks: [{ file: '/home/learner/.bashrc.bak', has: 'alias ll=' }], hints: ['cp ~/.bashrc ~/.bashrc.bak (yoki cp ~/.bashrc{,.bak})'], solution: ['cp ~/.bashrc ~/.bashrc.bak'] }),
      ],
    },
    {
      id: 'path',
      title: 'PATH: shell dasturlarni qayerdan qidiradi',
      lead: 'ls nega shunchaki nomi bilan ishga tushadi-yu, sizning skriptingiz faqat ./script koʻrinishida ishga tushadi? Javob — PATH oʻzgaruvchisida.',
      model: [
        '`PATH` — ikki nuqta bilan ajratilgan kataloglar roʻyxati. Buyruq nomini kiritganingizda bash shu nomli faylni har bir katalogdan **tartib bilan** qidiradi va topilgan birinchisini ishga tushiradi.',
        'PATH da joriy katalog yoʻq: bu xavfsizlik uchun. Shuning uchun oʻz skriptingiz `./script.sh` (aniq yoʻl) koʻrinishida ishga tushiriladi.',
        'Oʻz dasturlaringizni nomi bilan ishga tushirish uchun ularning katalogini qoʻshing: `export PATH=$PATH:$HOME/bin`. Eski qiymatga yangi katalog qoʻshib yoziladi. Bu doim amal qilishi uchun satrni ~/.bashrc yoki ~/.profile ga qoʻyishadi.',
        'Ubuntuda `~/bin` katalogi PATH da allaqachon yozilgan (agar u mavjud boʻlsa). Uni yaratib, ichiga skript qoʻyish yetarli.',
      ],
      syntax: { synopsis: 'echo $PATH   export PATH=$PATH:katalog   which nom', options: [['echo $PATH', 'kataloglar roʻyxatini koʻrsatish', 'buyruq nega topilmayapti'], ['export PATH=$PATH:$HOME/tools', 'katalogni oxiriga qoʻshish', 'oʻz dasturlaringiz'], ['which nom', 'qaysi fayl ishga tushadi', 'tekshirish'], ['./script', 'joriy katalogdan ishga tushirish', 'PATH ni oʻzgartirmasdan']] },
      examples: [
        { title: 'Kataloglar roʻyxati', cmd: 'echo $PATH', out: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games', note: 'Kataloglar ikki nuqta bilan sanalgan. Qidiruv chapdan oʻngga ketadi.' },
        { title: 'Buyruq qayerdan', cmd: 'which ls', out: '/usr/bin/ls', note: 'ls /usr/bin dan topildi.' },
      ],
      confuse: [
        { a: ['export PATH=$PATH:/x', 'eskisiga qoʻshish'], b: ['export PATH=/x', 'butunlay almashtirish: ls, cp topilmay qoladi'], rule: 'Doim $PATH: bilan boshlang.' },
        { a: ['script.sh', 'PATH dan qidiriladi'], b: ['./script.sh', 'joriy katalogdan ishga tushirish'], rule: 'PATH da joriy katalog yoʻq.' },
      ],
      errors: [{ msg: 'bash: ls: command not found (PATH ni tuzatgandan keyin)', why: 'PATH $PATH siz qayta yozilgan. Yangi oyna oching yoki qaytaring: export PATH=/usr/local/bin:/usr/bin:/bin.' }, { msg: 'bash: myscript: command not found', why: 'Skript katalogi PATH da emas. ./myscript ni ishga tushiring yoki katalogni qoʻshing.' }],
      quiz: [
        { q: 'Joriy katalogdagi skript nega ./script koʻrinishida ishga tushiriladi?', options: ['Shunda tezroq', 'Joriy katalog PATH da yoʻq', 'Aks holda huquq yoʻq', 'Bu bash uchun majburiy'], answer: 1, why: 'Nom boʻyicha qidiruv faqat PATH boʻyicha ketadi.' },
        { q: 'Katalogni PATH ga toʻgʻri qoʻshish qanday?', options: ['export PATH=/opt/bin', 'export PATH=$PATH:/opt/bin', 'PATH+/opt/bin', 'set PATH /opt/bin'], answer: 1, why: 'Eski qiymatni saqlab, ustiga qoʻshamiz.' },
      ],
      tasks: [
        term('s11-3-1', 'repeat', 'PATH oʻzgaruvchisining tarkibini koʻrsating.', { checks: [{ cmd: 'PATH' }, { last: '/usr/bin' }], hints: ['echo $PATH'], solution: ['echo $PATH'] }),
        term('s11-3-2', 'do', 'hi skripti ~/tools da turibdi. Shu katalogni PATH ga qoʻshing va hi ni shunchaki nomi bilan ishga tushiring.', { files: { '/home/learner/tools/hi': { c: '#!/bin/bash\necho tools dan salom\n', x: true } }, checks: [{ out: '^tools dan salom$' }, { cmd: '^\\s*hi\\s*$' }], hints: ['export PATH=$PATH:$HOME/tools', 'Keyin hi.'], solution: ['export PATH=$PATH:$HOME/tools', 'hi'] }),
        pick('s11-3-3', 'predict', 'Bu buyruqdan keyin nima boʻladi?', ['Hech narsa', 'ls kabi buyruqlar topilmay qoladi', '/opt/bin qoʻshiladi', 'Sintaksis xatosi'], 1, 'PATH butunlay almashtirildi, unda tizim kataloglari endi yoʻq.', 'export PATH=/opt/bin'),
        term('s11-3-4', 'fix', 'Buyruq ~/tools ni PATH ga qoʻshishi kerak, lekin butun roʻyxatni oʻchirib yuboradi. Toʻgʻrisini yozing va ls hamon ishlashini tekshiring.', { files: { '/home/learner/tools/': { dir: true } }, broken: 'export PATH=$HOME/tools', checks: [{ var: 'PATH', eq: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games:/home/learner/tools' }, { cmd: '^\\s*ls' }], hints: ['Qiymatni $PATH: bilan boshlang.'], solution: ['export PATH=$PATH:$HOME/tools', 'ls'] }),
        term('s11-3-5', 'do', 'Oʻz buyrugʻingizni yarating: ~/bin ni yarating, projects/scripts/hello.sh skriptini hello nomi bilan unga qoʻying va uni nomi bilan, dunyo argumenti bilan ishga tushiring.', { checks: [{ file: '/home/learner/bin/hello', exists: true }, { out: '^Salom, dunyo$' }], hints: ['mkdir -p ~/bin; cp …; hello dunyo', '~/bin PATH da allaqachon bor.'], solution: ['mkdir -p ~/bin', 'cp projects/scripts/hello.sh ~/bin/hello', 'hello dunyo'] }),
        pick('s11-3-6', 'choose', 'PATH da /usr/local/bin va /usr/bin bor, ikkalasida ham tool dasturi turibdi. Qaysi biri ishga tushadi?', ['/usr/bin dagisi', 'PATH da oldinroq turgan katalogdagisi', 'Ikkalasi', 'Xato'], 1, 'Qidiruv chapdan oʻngga ketadi.'),
        term('s11-3-7', 'do', 'cp buyrugʻi bilan qaysi fayl ishga tushishini bilib oling.', { checks: [{ cmd: 'which\\s+cp|type\\s+cp' }, { out: '/usr/bin/cp' }], hints: ['which cp'], solution: ['which cp'] }),
        term('s11-3-8', 'do', '~/tools doim PATH da boʻlishi uchun ~/.bashrc ga export PATH=$PATH:$HOME/tools satrini qoʻshing ($ ni aynan saqlab).', { checks: [{ file: '/home/learner/.bashrc', has: 'export PATH=$PATH:$HOME/tools' }], hints: ['Bitta tirnoq $ ni aynan saqlaydi.'], solution: ["echo 'export PATH=$PATH:$HOME/tools' >> ~/.bashrc"] }),
        pick('s11-3-9', 'predict', 'Joriy katalogda build bajariladigan fayli bor. bash build buyrugʻiga nima deb javob beradi?', ['Uni ishga tushiradi', 'command not found', 'Permission denied', 'Tarkibini koʻrsatadi'], 1, 'Joriy katalog PATH da yoʻq: ./build kerak.', 'build'),
      ],
    },
  ],
  scenario: {
    title: 'Oʻz ish muhitingiz',
    intro: 'Muhitni sozlang, vositalaringiz har bir yangi oynada qoʻl ostida boʻlsin.',
    files: { '/home/learner/tools/backup': { c: '#!/bin/bash\necho zaxira nusxa tayyor\n', x: true } },
    steps: [
      { goal: '~/.bashrc ning zaxira nusxasini ~/.bashrc.bak ga yarating.', checks: [{ file: '/home/learner/.bashrc.bak', exists: true }], hint: 'cp', solution: ['cp ~/.bashrc ~/.bashrc.bak'] },
      { goal: '~/.bashrc ga ~/tools ni PATH ga qoʻshadigan satrni yozing ($ ni aynan saqlab).', checks: [{ file: '/home/learner/.bashrc', has: 'PATH=$PATH:$HOME/tools' }], hint: "echo 'export PATH=$PATH:$HOME/tools' >> ~/.bashrc", solution: ["echo 'export PATH=$PATH:$HOME/tools' >> ~/.bashrc"] },
      { goal: 'Shu yerga EDITOR=vim muhit oʻzgaruvchisini ham qoʻshing (export).', checks: [{ file: '/home/learner/.bashrc', has: 'export EDITOR=vim' }], hint: "echo 'export EDITOR=vim' >> ~/.bashrc", solution: ["echo 'export EDITOR=vim' >> ~/.bashrc"] },
      { goal: 'Faylni qoʻllang va backup ni shunchaki nomi bilan ishga tushiring.', checks: [{ out: '^zaxira nusxa tayyor$' }, { var: 'EDITOR', eq: 'vim' }], hint: 'source ~/.bashrc; backup', solution: ['source ~/.bashrc', 'backup'] },
    ],
  },
}
