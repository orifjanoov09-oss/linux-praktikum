import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch08: Chapter = {
  id: 8, book: 'shotts', title: 'Klaviatura bilan tez ishlash', ref: { url: BOOK },
  summary: 'Satrni tez tahrirlash, Tab orqali toʻldirish va tarixni kengaytirish (!!, !$, !n, ^eski^yangi): kamroq yozish, kamroq xato qilish.',
  topics: [
    {
      id: 'line-edit',
      title: 'Satrni tahrirlash',
      lead: 'Boshida xatosi bor uzun buyruqni butunlay oʻchirish shart emas. Bir juft tugmalar birikmasi bilan kursor kerakli joyda boʻladi.',
      model: [
        'Kursor **←** va **→** bilan suriladi, lekin uzun satrda sakrash tezroq: **Ctrl+A** — satr boshiga, **Ctrl+E** — oxiriga.',
        'Boʻlak-boʻlak oʻchirish: **Ctrl+U** — kursordan satr boshigacha hammasini, **Ctrl+K** — kursordan oxirigacha, **Ctrl+W** — kursorning chap tomonidagi bitta soʻzni.',
        '**Ctrl+L** ekranni tozalaydi, lekin yozilgan satrni qoldiradi. **Ctrl+C** satrni butunlay bekor qiladi (yoki buyruqni toʻxtatadi). **Ctrl+D** boʻsh satrda «kiritish tugadi» degani.',
        'Bu birikmalar emacs muharriridan kelgan va Linuxda deyarli hamma joyda ishlaydi: bash da, Python da, psql da, mysql da. Ularni shu yerda oʻrganib, siz barcha konsol dasturlarida tezlashasiz.',
      ],
      syntax: { synopsis: 'Ctrl+A  Ctrl+E  Ctrl+U  Ctrl+K  Ctrl+W  Ctrl+L', options: [['Ctrl+A', 'satr boshiga', 'birinchi soʻzni tuzatish'], ['Ctrl+E', 'satr oxiriga', 'argumentni davom ettirish'], ['Ctrl+U', 'boshigacha oʻchirish', 'oxiriga tegmay, qaytadan boshlash'], ['Ctrl+K', 'oxirigacha oʻchirish', 'dumni olib tashlash'], ['Ctrl+W', 'chapdagi soʻzni oʻchirish', 'oxirgi soʻzni tuzatish']] },
      examples: [
        { title: 'Boshini tuzatish', cmd: 'cta Documents/notes.txt', note: 'Buyruq nomida xato bor. ↑ ni bosing, keyin Ctrl+A — kursor boshida; «cta» ni oʻchirib, cat deb yozing.' },
        { title: 'Oxirgi soʻzni almashtirish', cmd: 'ls Documents', note: '↑ ni bosing, keyin Ctrl+W — Documents soʻzi oʻchdi. Pictures deb yozing va Enter bosing.' },
      ],
      confuse: [
        { a: ['Ctrl+U', 'kursorGACHA oʻchiradi'], b: ['Ctrl+K', 'kursordan KEYIN oʻchiradi'], rule: 'U — chapga, K — oʻngga.' },
        { a: ['Ctrl+L', 'ekranni tozalaydi, satr qoladi'], b: ['Ctrl+C', 'satrni bekor qiladi'], rule: 'L — ekran, C — bekor qilish.' },
      ],
      errors: [{ msg: 'Ctrl+A butun sahifani belgilab qoʻydi', why: 'Fokus terminalda emas edi. Terminalga bosing (yoki shunchaki yozishni boshlang) va takrorlang.' }],
      quiz: [
        { q: 'Uzun satr boshiga qanday sakrash mumkin?', options: ['Home yoki Ctrl+A', 'Ctrl+E', 'Ctrl+U', 'Ctrl+K'], answer: 0, why: 'A — alifboning boshi, satrning boshi.' },
        { q: 'Ctrl+W nimani oʻchiradi?', options: ['Butun satrni', 'Chapdagi bitta soʻzni', 'Ekranni', 'Satr oxirigacha'], answer: 1, why: 'W — word.' },
      ],
      tasks: [
        pick('s8-1-1', 'choose', 'Kursor uzun satr oxirida, xato esa eng birinchi soʻzda. U yerga eng tez qanday borasiz?', ['← ni bosib turish', 'Ctrl+A', 'Ctrl+E', 'Ctrl+K'], 1, 'Ctrl+A — satr boshiga.'),
        pick('s8-1-2', 'choose', 'Faqat oxirgi yozilgan soʻzni oʻchirish kerak. Nimani bosasiz?', ['Ctrl+U', 'Ctrl+K', 'Ctrl+W', 'Ctrl+L'], 2, 'Ctrl+W kursorning chap tomonidagi soʻzni oʻchiradi.'),
        term('s8-1-3', 'repeat', '«cta Documents/notes.txt» deb yozing, keyin birinchi soʻzni cat ga tuzating (Ctrl+A, oʻchirish, yozish) va bajaring.', { checks: [{ cmd: '^\\s*cat\\s+Documents/notes\\.txt' }, { out: 'non sotib olish' }], hints: ['Ctrl+A kursorni satr boshiga olib boradi.'], solution: ['cat Documents/notes.txt'] }),
        pick('s8-1-4', 'predict', '«ls -l /var/log» satri, kursor «-l» dan keyin. Ctrl+K dan keyin nima qoladi?', ['ls -l', '/var/log', 'Boʻsh satr', 'ls'], 0, 'Ctrl+K kursordan satr oxirigacha oʻchiradi.'),
        term('s8-1-5', 'do', 'ls Documents ni bajaring, keyin ↑ bilan satrni qaytaring, oxirgi soʻzni oʻchiring (Ctrl+W) va Pictures ni koʻrsating.', { checks: [{ hist: '^ls Documents$' }, { hist: '^ls Pictures$' }], hints: ['↑, Ctrl+W, Pictures deb yozing.'], solution: ['ls Documents', 'ls Pictures'] }),
        pick('s8-1-6', 'choose', 'Ekran toʻlib ketdi, siz esa buyruq yozishni allaqachon boshlagansiz. Satrni yoʻqotmay ekranni qanday tozalaysiz?', ['clear', 'Ctrl+C', 'Ctrl+L', 'Ctrl+D'], 2, 'Ctrl+L ekranni tozalaydi va yozilganni saqlaydi.'),
        pick('s8-1-7', 'predict', '«rm -r old_projects» satri, kursor oxirida. Ctrl+U dan keyin nima qoladi?', ['rm -r', 'old_projects', 'Boʻsh satr', 'rm'], 2, 'Ctrl+U kursordan boshigacha hammasini oʻchiradi.'),
        term('s8-1-8', 'do', 'echo bir ikki uch satrini yozing, keyin Ctrl+W ni ikki marta va Enter ni bosing, faqat «bir» chiqishi kerak.', { checks: [{ last: '^bir$' }], hints: ['Har bir Ctrl+W bitta soʻzni oʻchiradi.'], solution: ['echo bir'] }),
        pick('s8-1-9', 'choose', 'Buyruq yozdingiz va u xavfli ekanini tushundingiz. Uni bajarmasdan qanday bekor qilasiz?', ['Enter', 'Ctrl+C', 'Ctrl+E', 'Tab'], 1, 'Ctrl+C joriy satrni bekor qiladi.'),
      ],
    },
    {
      id: 'completion',
      title: 'Tab orqali toʻldirish',
      lead: 'Tab — terminaldagi eng foydali tugma. U vaqtni tejaydigina emas, tekshiradi ham: nom toʻldirilmasa, demak, qayerdadir xato qilgansiz.',
      model: [
        'Fayl, katalog yoki buyruq nomining boshini yozing va **Tab** ni bosing, variant bitta boʻlsa, shell uni oxirigacha yozadi. Katalog oxirida `/` paydo boʻladi va yoʻlni davom ettirish mumkin.',
        'Variantlar bir nechta boʻlsa, Tab umumiy qismini yozadi. Ikkinchi marta bosish, **Tab Tab**, hamma variantlarni roʻyxat qilib koʻrsatadi.',
        'Birinchi soʻz **buyruq** sifatida, qolganlari **fayl yoʻllari** sifatida toʻldiriladi. `mkd` + Tab → `mkdir`; `ls Doc` + Tab → `ls Documents/`.',
        'Tab hech narsa qilmasa, bu signal: bunday nom yoʻq (yozishda xato, registr, boshqa katalogdasiz). `ls` ni tekshiring.',
      ],
      syntax: { synopsis: 'nom boshi + Tab   Tab Tab — hamma variantlar', options: [['Tab', 'nomni toʻldirish', 'uzun nomlar va yoʻllar'], ['Tab Tab', 'variantlarni koʻrsatish', 'bir nechtasining boshi bir xil boʻlganda'], ['reaksiya yoʻq', 'bunday nom yoʻq', 'yozishdagi xatoni tekshirish']] },
      examples: [
        { title: 'Yoʻl boʻlak-boʻlak', cmd: 'ls projects/web/', note: 'ls pr yozing, Tab → projects/, keyin w, Tab → web/. Bitta ortiqcha harf yoʻq.' },
        { title: 'Buyruq', cmd: 'whoami', note: 'who yozib, Tab Tab ni bosing: who, whoami, whatis… koʻrasiz. am ni yozing va Tab ni bosing.' },
      ],
      confuse: [{ a: ['Tab (bir marta bosish)', 'variant bitta boʻlsa, toʻldiradi'], b: ['Tab Tab', 'hamma variantlarni koʻrsatadi'], rule: 'Toʻldirilmasa, yana bir marta bosing va roʻyxatni koʻring.' }],
      errors: [{ msg: 'Tab nomni toʻldirmayapti', why: 'Mos nom yoʻq: yozishda xato, boshqa registr yoki notoʻgʻri katalog.' }],
      quiz: [{ q: 'Siz ls Dow yozib Tab ni bosdingiz, hech narsa boʻlmadi. Bu nimani bildiradi?', options: ['Tab buzilgan', 'Joriy katalogda Dow bilan boshlanadigan nom yoʻq', 'sudo kerak', 'Fayl yashirin'], answer: 1, why: 'Tab faqat mavjud nomlarni toʻldiradi.' }],
      tasks: [
        term('s8-2-1', 'repeat', 'Yoʻllarni Tab yordamida yozib, projects/scripts ga oʻting (cd pr Tab, sc Tab).', { checks: [{ cwd: '/home/learner/projects/scripts' }], hints: ['cd pr yozing, Tab ni bosing, keyin sc va Tab.'], solution: ['cd projects/scripts/'] }),
        pick('s8-2-2', 'predict', 'Katalogda data va Documents bor. Siz ls D yozib Tab ni bosdingiz. Nima boʻladi?', ['data toʻldiriladi', 'Documents/ toʻldiriladi', 'Hech narsa: variantlar ikkita', 'Xato'], 1, 'Registr muhim: katta D ga faqat Documents mos keladi.'),
        term('s8-2-3', 'do', 'Yoʻlni Tab yordamida yozib, logs/app.log faylining tarkibini chiqaring.', { checks: [{ cmd: 'cat\\s+logs/app\\.log' }, { out: 'ERROR' }], hints: ['cat lo Tab ap Tab'], solution: ['cat logs/app.log'] }),
        pick('s8-2-4', 'choose', 'Siz who yozdingiz, variantlar esa bir nechta. Ularni qanday koʻrasiz?', ['Enter', 'Tab Tab', 'Ctrl+A', 'Ctrl+L'], 1, 'Ikki marta Tab variantlar roʻyxatini koʻrsatadi.'),
        term('s8-2-5', 'do', '«whoa» + Tab deb yozadigan buyruq bilan foydalanuvchi nomini bilib oling.', { checks: [{ cmd: '^\\s*whoami' }, { out: '^learner$' }], hints: ['whoa, Tab whoami ni toʻldiradi.'], solution: ['whoami'] }),
        pick('s8-2-6', 'predict', 'Siz cd projects/w yozib Tab ni bosdingiz. Nima paydo boʻladi?', ['projects/web', 'projects/web/', 'Fayllar roʻyxati', 'Hech narsa'], 1, 'Katalog slesh bilan toʻldiriladi, yoʻlni davom ettirish uchun.'),
        term('s8-2-7', 'do', 'Yoʻlni Tab bilan yozib, projects/scripts/hello.sh faylining turini aniqlang.', { checks: [{ cmd: 'file\\s+projects/scripts/hello\\.sh' }, { out: 'shell script' }], hints: ['file pr Tab sc Tab h Tab'], solution: ['file projects/scripts/hello.sh'] }),
        pick('s8-2-8', 'choose', 'Fayl borligiga ishonchingiz komil, lekin Tab nomni toʻldirmayapti. Birinchi nimani tekshirasiz?', ['sudo huquqlarini', 'Joriy katalogni va harflar registrini (pwd, ls)', 'Qayta yuklashni', 'Tarmoqqa ulanishni'], 1, 'Koʻpincha siz notoʻgʻri katalogdasiz yoki registrda adashgansiz.'),
      ],
    },
    {
      id: 'history-exp',
      title: 'Tarix: !!, !$, !n va ^eski^yangi',
      lead: 'Shell har bir buyruqni eslab qoladi, maxsus qisqartmalar esa uni bir-ikki belgi bilan takrorlash yoki tuzatish imkonini beradi.',
      model: [
        '`history` — raqamlangan buyruqlar roʻyxati. `!raqam` — shu raqamli buyruqni bajarish. `!!` — oxirgisini takrorlash. `!satr` — «satr» bilan boshlangan oxirgi buyruqni.',
        '`!$` — oldingi buyruqning **oxirgi soʻzi**. Klassika: `mkdir project` → `cd !$`. `!*` — oldingi buyruqning barcha argumentlari.',
        '`^eski^yangi` — oldingi buyruqni takrorlash, undagi «eski» ni «yangi» ga almashtirib. Yozishdagi xatolar uchun juda qulay: `ls /var/lgo` → `^lgo^log`.',
        'Bajarishdan oldin bash buyruq nimaga aylanganini chiqaradi, shuning uchun nima ishga tushayotganini doim koʻrasiz. **Ctrl+R** — tarix boʻyicha interaktiv qidiruv: buyruqning bir qismini yozing, topilganini bajarish uchun Enter bosing.',
        'Ehtiyot boʻling: `!rm` oxirgi rm buyrugʻini, qanday boʻlmasin, takrorlaydi. Zararli buyruqlarda Ctrl+R orqali izlab, koʻrib olgan ishonchliroq.',
      ],
      syntax: { synopsis: 'history   !!   !n   !satr   !$   ^eski^yangi   Ctrl+R', options: [['!!', 'oxirgisini takrorlash', '«Permission denied» dan keyin sudo !!'], ['!$', 'oxirgi argument', 'mkdir dan keyin cd !$'], ['!42', '42-raqamli buyruq', 'history roʻyxatidan'], ['!ls', 'ls bilan boshlangan oxirgi buyruq', 'tez takrorlash'], ['^a^b', 'tuzatib takrorlash', 'yozishdagi xatolar']] },
      examples: [
        { title: 'Oxirgi argument', cmd: 'mkdir demo; cd demo', note: 'Ikkita buyruqda: mkdir demo, keyin cd !$ — bash demo ni qoʻyadi va «cd demo» ni koʻrsatadi.' },
        { title: 'Yozishdagi xatoni tuzatish', cmd: 'ls /var/lgo', note: 'Xato. Endi ^lgo^log — bash «ls /var/log» ni chiqaradi va uni bajaradi.' },
        { title: 'Raqam boʻyicha', cmd: 'history 3', note: 'Kerakli buyruq raqamini toping va !raqam ni bajaring.', live: true },
      ],
      confuse: [
        { a: ['!!', 'butun oxirgi buyruq'], b: ['!$', 'faqat uning oxirgi soʻzi'], rule: '!! — takrorlash, !$ — argumentni qoʻyish.' },
        { a: ['!ls', 'ls bilan boshlangan oxirgi buyruq'], b: ['Ctrl+R ls', 'ishga tushirishdan oldin koʻrib qidirish'], rule: 'Xavfli buyruqlarni Ctrl+R orqali izlang.' },
      ],
      errors: [{ msg: 'bash: !foo: event not found', why: 'Tarixda foo bilan boshlangan buyruq yoʻq.' }, { msg: 'bash: :s^lgo^log^: substitution failed', why: 'Oldingi buyruqda bunday matn yoʻq.' }],
      quiz: [
        { q: 'mkdir reports dan keyin cd !$ buyrugʻi nimani bajaradi…', options: ['cd mkdir', 'cd reports', 'cd !$', 'cd ..'], answer: 1, why: '!$ — oldingi buyruqning oxirgi soʻzi.' },
        { q: '^cat^less nima qiladi?', options: ['cat ni oʻchiradi', 'Oldingi buyruqni cat ni less ga almashtirib takrorlaydi', 'less ni izlaydi', 'Xato'], answer: 1, why: 'Oldingi buyruqda tez almashtirish.' },
      ],
      tasks: [
        term('s8-3-1', 'repeat', 'pwd ni bajaring, keyin uni !! buyrugʻi bilan takrorlang.', { checks: [{ cmd: '^\\s*!!\\s*$' }, { cmd: '^\\s*pwd\\s*$' }], hints: ['Ikkita buyruq: pwd va !!.'], solution: ['pwd', '!!'] }),
        term('s8-3-2', 'do', 'reports katalogini yarating, keyin !$ ishlatib, unga oʻting.', { checks: [{ cwd: '/home/learner/reports' }, { cmd: 'cd\\s+!\\$' }], hints: ['mkdir reports; keyin cd !$'], solution: ['mkdir reports', 'cd !$'] }),
        pick('s8-3-3', 'predict', 'Oldingi buyruq: cp Documents/notes.txt /tmp. ls !$ nimaga aylanadi?', ['ls Documents/notes.txt', 'ls /tmp', 'ls !$', 'ls cp'], 1, '!$ — oldingi buyruqning oxirgi soʻzi.', 'ls !$'),
        term('s8-3-4', 'fix', 'Xatoli buyruq: uni bajaring, keyin ^eski^yangi konstruksiyasi bilan tuzating.', { broken: 'ls /var/lgo', checks: [{ cmd: '^\\^lgo\\^log' }, { out: 'syslog' }], hints: ['^lgo^log'], solution: ['ls /var/lgo', '^lgo^log'] }),
        term('s8-3-5', 'do', 'echo tarix ni bajaring, keyin ls ni, keyin !echo orqali echo bilan boshlangan oxirgi buyruqni takrorlang.', { checks: [{ cmd: '^\\s*!echo' }, { last: 'echo tarix\\ntarix' }], hints: ['!echo'], solution: ['echo tarix', 'ls', '!echo'] }),
        pick('s8-3-6', 'choose', 'Anchadan beri bajarilgan rm buyrugʻini takrorlash kerak, lekin uning argumentlarini aniq eslamaysiz. Qaysi biri xavfsizroq?', ['!rm', 'Ctrl+R ni bosib, rm yozish, koʻrib olish, keyin Enter', '!!', '^rm^rm'], 1, 'Ctrl+R buyruqni bajarishdan oldin koʻrsatadi.'),
        term('s8-3-7', 'do', 'cat Documents/notes.txt ni bajaring, keyin xuddi shu faylni bitta qisqa ^cat^less buyrugʻi bilan less da oching.', { checks: [{ cmd: '^\\^cat\\^less' }, { hist: '^less Documents/notes\\.txt' }], hints: ['Avval cat, keyin ^cat^less.'], solution: ['cat Documents/notes.txt', '^cat^less'] }),
        pick('s8-3-8', 'predict', 'Tarixda: 1 whoami, 2 hostname, 3 date. !2 nimani bajaradi?', ['whoami', 'hostname', 'date', 'history 2'], 1, '!raqam — shu raqamli buyruq.'),
        term('s8-3-9', 'do', 'whoami va hostname ni bajaring, history ni koʻring, keyin whoami ni tarixdagi raqami boʻyicha (!raqam) bajaring.', { checks: [{ cmd: '^\\s*!\\d+\\s*$' }, { last: '^whoami\\nlearner' }], hints: ['history raqamni koʻrsatadi, keyin !1.'], solution: ['whoami', 'hostname', 'history', '!1'] }),
      ],
    },
  ],
  scenario: {
    title: 'Qayta yozmasdan tez tuzatish',
    intro: 'Tezlik usullarini haqiqiy amallarda mashq qiling.',
    files: {},
    steps: [
      { goal: 'archive katalogini yarating va darhol !$ orqali unga oʻting.', checks: [{ cwd: '/home/learner/archive' }, { cmd: 'cd\\s+!\\$' }], hint: 'mkdir archive; cd !$', solution: ['mkdir archive', 'cd !$'] },
      { goal: '~/Documents/report.txt ni bu yerga nusxalang, keyin xuddi shu yoʻl bilan ~/Documents/notes.txt ni ham, oldingi buyruqni ^report^notes orqali tuzatib.', checks: [{ file: '/home/learner/archive/report.txt', exists: true }, { file: '/home/learner/archive/notes.txt', exists: true }, { cmd: '^\\^report\\^notes' }], hint: 'cp ~/Documents/report.txt .; keyin ^report^notes', solution: ['cp ~/Documents/report.txt .', '^report^notes'] },
      { goal: 'Katalogdagi fayllarni koʻrsating, keyin bu buyruqni !! orqali takrorlang.', checks: [{ cmd: '^\\s*!!\\s*$' }], hint: 'ls; keyin !!', solution: ['ls', '!!'] },
    ],
  },
}
