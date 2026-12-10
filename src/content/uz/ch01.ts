import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch01: Chapter = {
  id: 1, book: 'shotts', title: 'Shell nima', ref: { url: BOOK },
  summary: 'Terminal, bash shelli va taklif satri (prompt). Buyruq qanday tuziladi, oldingi buyruqlarni qanday takrorlash mumkin va birinchi foydali utilitalar.',
  topics: [
    {
      id: 'shell',
      title: 'Shell, terminal va taklif satri',
      lead: 'Buyruqlarni oʻrganishdan oldin kim bilan gaplashayotganingizni tushunib olish kerak. Linuxda siz bilan tizim orasida ikkita dastur turadi va ularni koʻpincha adashtirishadi.',
      model: [
        '**Terminal** — siz yozadigan va javobni oʻqiydigan oyna. U oʻzi hech narsa bajarmaydi: faqat bosgan tugmalaringizni uzatadi va matnni koʻrsatadi.',
        '**Shell** (qobiq) — terminal ichidagi, buyruqlaringizni tushunadigan dastur. Ubuntu va Debianda bu `bash`. Shell satrni oʻqiydi, kerakli dasturni topadi, ishga tushiradi va natijani koʻrsatadi.',
        'Shell tinglashga tayyor boʻlganda **taklif satrini** (prompt) chiqaradi: `learner@linux:~$`. U chapdan oʻngga oʻqiladi: foydalanuvchi `learner`, kompyuter `linux`, joriy katalog `~` (sizning uy katalogingiz), `$` belgisi esa siz oddiy foydalanuvchi ekanligingizni bildiradi. `$` oʻrnida `#` turgan boʻlsa, siz `root` administrator sifatida ishlayapsiz va har qanday xato xavfliroq.',
        'Har bir buyruq bir xil tuzilgan: avval **buyruq nomi**, keyin boʻshliq bilan ajratilgan **kalitlar** (defis bilan boshlanadi, buyruq xatti-harakatini oʻzgartiradi) va **argumentlar** (ustida ishlanadigan narsa: fayllar, matn). Boʻshliq ajratuvchi hisoblanadi, shuning uchun ortiqcha yoki tushib qolgan boʻshliq maʼnoni oʻzgartiradi.',
        'Linux bosh va kichik harflarni farqlaydi: `echo` va `Echo` ikki xil soʻz. Buyruqlar deyarli doim kichik harflar bilan yoziladi.',
      ],
      syntax: {
        synopsis: 'buyruq [kalitlar] [argumentlar]',
        options: [
          ['echo matn', 'argumentlarini chiqaradi', 'shell sizni eshitayotganini tekshirish; xabar chiqarish'],
          ['whoami', 'joriy foydalanuvchi nomini chiqaradi', 'kimning nomidan ishlayotganingizni bilish'],
          ['hostname', 'kompyuter nomini chiqaradi', 'bir nechta mashinada ishlaganda adashmaslik'],
          ['clear', 'ekranni tozalaydi (buyruqlar tarixi saqlanadi)', 'ekran toʻlib ketganda'],
        ],
      },
      examples: [
        { title: 'Birinchi buyruq', cmd: 'echo Salom, Linux', out: 'Salom, Linux', note: 'echo ikkita argument oldi: «Salom,» va «Linux», va ularni boʻshliq bilan ajratib chiqardi.' },
        { title: 'Men kimman va qayerdaman', cmd: 'whoami', out: 'learner', note: 'Taklif satrining birinchi qismi bilan bir xil.' },
        { title: 'Nomdagi xato', cmd: 'Echo Salom', out: 'bash: Echo: command not found', note: 'Shell bosh harf bilan yozilgan «Echo» dasturini topa olmadi. Xabar kim shikoyat qilayotganining nomi bilan boshlanadi: bu yerda bu bash.' },
      ],
      confuse: [
        { a: ['Terminal', 'matn kiritish va chiqarish uchun oyna'], b: ['Shell (bash)', 'buyruqlarni tushunadigan va bajaradigan dastur'], rule: 'Terminal koʻrsatadi, shell oʻylaydi.' },
        { a: ['$', 'oddiy foydalanuvchi'], b: ['#', 'root administrator'], rule: '# belgisini koʻrsangiz, ehtiyot boʻling: huquqlar cheksiz.' },
      ],
      errors: [
        { msg: 'bash: Date: command not found', why: 'Xato yozilgan yoki harf registri notoʻgʻri. Buyruqlar kichik harflar bilan yoziladi.' },
        { msg: 'echo: command not found («ecoh» kiritilgandan keyin)', why: 'Harflar almashib ketgan. ↑ ni bosing, tuzating va qayta ishga tushiring.' },
      ],
      quiz: [
        { q: 'learner@linux:~$ taklif satridagi ~ nimani bildiradi?', options: ['Tizim ildizini', 'Foydalanuvchining uy katalogini', 'Xatoni', 'Administratorni'], answer: 1, why: 'Tilda — /home/learner uy katalogingizning qisqartmasi.' },
        { q: 'Buyruqlarni qaysi dastur bajaradi?', options: ['Terminal', 'bash shelli', 'Monitor', 'Taklif satri'], answer: 1, why: 'Terminal faqat matnni koʻrsatadi, bajarishni shell qiladi.' },
        { q: 'echo bilan Echo nimasi bilan farq qiladi?', options: ['Hech nimasi bilan', 'Bular ikki xil soʻz: Linux harf registrini farqlaydi', 'Echo tezroq ishlaydi', 'Echo root uchun'], answer: 1, why: 'Registr hamma joyda muhim: buyruqlarda, fayllarda, kalitlarda.' },
      ],
      tasks: [
        pick('s1-1-1', 'predict', 'Bu buyruq nimani chiqaradi?', ['Salom dunyo', '"Salom dunyo"', 'Salom', 'Xatoni'], 0, 'echo argumentlarini bitta boʻshliq bilan ajratib chiqaradi.', 'echo Salom dunyo'),
        term('s1-1-2', 'repeat', 'echo buyrugʻi bilan ekranga «Men Linux oʻrganyapman» iborasini chiqaring.', { checks: [{ cmd: '^\\s*echo\\b' }, { out: '^Men Linux oʻrganyapman$' }], hints: ['Buyruq — echo, qolgan hammasi uning argumentlari.', 'echo Men Linux oʻrganyapman'], solution: ['echo Men Linux oʻrganyapman'] }),
        term('s1-1-3', 'do', 'Qaysi nom bilan ishlayotganingizni bilib oling.', { checks: [{ cmd: '\\bwhoami\\b' }, { out: '^learner$' }], hints: ['Buyruq nomi — «who am I» (men kimman) soʻzlari qoʻshib yozilgan.'], solution: ['whoami'] }),
        term('s1-1-4', 'fix', 'Bu buyruq xato beradi. Uni tuzating va bajaring.', { broken: 'Echo Tayyor', checks: [{ cmd: '^\\s*echo\\s' }, { out: '^Tayyor$' }], hints: ['Xabarni oʻqing: shell qaysi soʻzni topa olmadi?', 'Buyruqlar kichik harflar bilan yoziladi.'], solution: ['echo Tayyor'] }),
        pick('s1-1-5', 'choose', 'Ishlayotgan kompyuteringiz nomini bilish kerak. Qaysi buyruq mos keladi?', ['whoami', 'hostname', 'echo', 'clear'], 1, 'whoami — foydalanuvchi nomi, hostname — kompyuter nomi.'),
        term('s1-1-6', 'do', 'Kompyuter nomini chiqaring.', { checks: [{ cmd: '^\\s*hostname\\b' }, { out: '^linux$' }], hints: ['Buyruq shunday ataladi: host nomi.'], solution: ['hostname'] }),
        pick('s1-1-7', 'predict', 'Taklif satri shunday: root@linux:/etc#. Nima deyish mumkin?', ['Siz uy katalogidagi oddiy foydalanuvchisiz', 'Siz /etc katalogidagi root administratorsiz', 'Bu xato', 'Siz root katalogidasiz'], 1, '@ dan oldin foydalanuvchi, ikki nuqtadan keyin katalog, # belgisi esa administrator huquqlarini bildiradi.'),
        term('s1-1-8', 'do', 'Bitta echo buyrugʻi bilan ichida foydalanuvchi nomingiz boʻlgan satrni chiqaring: «Mening ismim learner».', { checks: [{ cmd: '^\\s*echo\\b' }, { out: '^Mening ismim learner$' }], hints: ['echo dan keyin matnni yozing, xolos.'], solution: ['echo Mening ismim learner'] }),
      ],
    },
    {
      id: 'history-keys',
      title: 'Buyruqlar tarixi va kursor',
      lead: 'Buyruqni har safar qaytadan yozish sekin va xavfli. Shell kiritgan hamma narsangizni eslab qoladi va istalgan satrga tez qaytishga imkon beradi.',
      model: [
        'Bajarilgan har bir buyruq **tarixga** tushadi. **↑** strelkasi oldingi buyruqni koʻrsatadi, yana bir marta ↑ bosilsa — undan oldingisini. **↓** — yangilariga qaytaradi. Topilgan satrni tuzatib, yana Enter bosish mumkin.',
        '`history` buyrugʻi raqamlangan roʻyxatni chiqaradi. Yarim soat oldin nima qilganingizni raqam boʻyicha topish qulay.',
        'Satr ichida **←** va **→** ishlaydi. Tez oʻtishlar: **Ctrl+A** — satr boshiga, **Ctrl+E** — satr oxiriga, **Ctrl+U** — kursorgacha hammasini oʻchirish, **Ctrl+W** — chapdagi soʻzni oʻchirish. **Ctrl+L** ekranni clear buyrugʻidek tozalaydi.',
        '**Ctrl+C** juda uzoq ishlayotgan yoki «qotib qolgan» buyruqni toʻxtatadi va yangi boʻsh satr beradi.',
      ],
      syntax: {
        synopsis: 'history [son]',
        options: [
          ['history', 'butun tarix raqamlari bilan', 'avval nima kiritganingizni topish'],
          ['history 5', 'faqat oxirgi 5 ta buyruq', 'tarix uzun boʻlganda'],
          ['↑ / ↓', 'tarixni varaqlash', 'oldingi buyruqni takrorlash yoki tuzatish'],
          ['Ctrl+C', 'buyruqni toʻxtatish yoki yozilgan satrni bekor qilish', 'buyruq qotib qolganda yoki fikringizdan qaytganda'],
        ],
      },
      examples: [
        { title: 'Oxirgi buyruqlar', cmd: 'history 3', out: '    1  whoami\n    2  hostname\n    3  history 3', note: 'Chapdagi raqam — buyruqning tarixdagi tartib raqami. history buyrugʻining oʻzi ham roʻyxatga tushadi.', live: true },
        { title: 'Tuzatib takrorlash', cmd: 'echo bir', out: 'bir', note: 'Endi ↑ ni bosing — «echo bir» paydo boʻladi. Soʻzni «ikki» ga almashtirib Enter bosing: qaytadan yozmasdan tuzatish.' },
      ],
      confuse: [
        { a: ['clear / Ctrl+L', 'ekranni tozalaydi'], b: ['history -c', 'buyruqlar tarixining oʻzini oʻchiradi'], rule: 'Ekranni tozalash hech narsani oʻchirmaydi: ↑ baribir ishlaydi.' },
      ],
      errors: [
        { msg: 'Satr «tiqilib qoldi», taklif satri yoʻq', why: 'Buyruq hali ishlayapti yoki kiritish kutyapti. Ctrl+C ni bosing.' },
      ],
      quiz: [
        { q: 'Oldingi buyruqni eng tez qanday takrorlash mumkin?', options: ['Qaytadan yozish', '↑ strelkasi va Enter', 'Ctrl+C', 'clear'], answer: 1, why: '↑ oldingi buyruqni tarixdan chiqarib beradi.' },
        { q: 'Terminalda Ctrl+C nima qiladi?', options: ['Matnni nusxalaydi', 'Buyruqni toʻxtatadi', 'Ekranni tozalaydi', 'Tarixni koʻrsatadi'], answer: 1, why: 'Linux terminalida Ctrl+C — toʻxtatish signali. Nusxalash bu yerda Ctrl+Shift+C.' },
      ],
      tasks: [
        term('s1-2-1', 'repeat', 'Ikkita buyruqni bajaring: whoami va hostname, keyin tarixni koʻrsating.', { checks: [{ hist: '^whoami$' }, { hist: '^hostname$' }, { last: 'hostname' }], hints: ['Uchta alohida buyruq ketma-ket.', 'Oxirgisi — history.'], solution: ['whoami', 'hostname', 'history'] }),
        pick('s1-2-2', 'predict', 'Siz echo A, keyin echo B ni bajardingiz, soʻng ↑ ni ikki marta bosdingiz. Satrda nima paydo boʻladi?', ['echo B', 'echo A', 'Boʻsh', 'history'], 1, 'Birinchi ↑ oxirgi buyruqni (echo B), ikkinchisi oldingisini (echo A) beradi.'),
        term('s1-2-3', 'do', 'echo birinchi buyrugʻini bajaring, keyin ↑ strelkasi bilan uni chiqaring, soʻzni «ikkinchi» ga almashtiring va bajaring.', { checks: [{ hist: '^echo birinchi$' }, { hist: '^echo ikkinchi$' }], hints: ['Birinchi buyruqdan keyin ↑ ni bosing — satr qaytadi.', 'Soʻzni oʻchiring va yangisini yozing.'], solution: ['echo birinchi', 'echo ikkinchi'] }),
        term('s1-2-4', 'do', 'Tarixdagi faqat oxirgi 2 ta buyruqni koʻrsating.', { checks: [{ cmd: '^\\s*history\\s+2\\s*$' }, { last: '^\\s+\\d+\\s+\\S' }], hints: ['history son qabul qiladi.'], solution: ['echo misol', 'history 2'] }),
        pick('s1-2-5', 'choose', 'Ekran matn bilan toʻlib ketdi, lekin tarixni saqlab qolmoqchisiz. Nimani tanlaysiz?', ['history -c', 'clear', 'Ctrl+C', 'exit'], 1, 'clear (yoki Ctrl+L) faqat ekranni tozalaydi, tarix saqlanadi.'),
        term('s1-2-6', 'do', 'Ekranni buyruq bilan tozalang.', { checks: [{ cmd: '^\\s*clear\\s*$' }], hints: ['Buyruq — clear.'], solution: ['clear'] }),
        pick('s1-2-7', 'choose', 'Uzun satr yozdingiz-u, ishga tushirmaslikka qaror qildingiz. Boʻsh satrni eng tez qanday olasiz?', ['Backspace ni bosib turish', 'Ctrl+C', 'Enter', 'clear'], 1, 'Ctrl+C yozilganni ishga tushirmasdan bekor qiladi.'),
        term('s1-2-8', 'do', 'Istalgan uchta echo buyrugʻini bajaring, keyin tarixdan faqat ularni toping: tarixning oxirgi 4 qatorini chiqaring.', { checks: [{ cmd: 'history\\s+4' }, { out: 'echo' }], hints: ['Ketma-ket uchta echo, keyin history 4.'], solution: ['echo 1', 'echo 2', 'echo 3', 'history 4'] }),
      ],
    },
    {
      id: 'simple-cmds',
      title: 'Birinchi foydali buyruqlar: date, cal, df, free, exit',
      lead: 'Bu buyruqlar har qanday tizim tekshiruvi boshlanadigan savollarga javob beradi: soat nechchi, qancha boʻsh joy bor, xotira yetarlimi.',
      model: [
        '`date` sana va vaqtni koʻrsatadi. Unga **format** berish mumkin: `+` bilan boshlanadigan argument. Format ichida foiz bilan yozilgan kodlar sananing qismlari bilan almashtiriladi: `%Y` — yil, `%m` — oy, `%d` — kun, `%H:%M` — soat va daqiqa.',
        '`cal` joriy oyning kalendarini chizadi. `df` (disk free) disklarni va ularda qancha joy boʻshligini koʻrsatadi, `free` — operativ xotirani.',
        'df va free da raqamlar odatda kilobaytlarda chiqadi, oʻqish noqulay. `-h` kaliti (human-readable) ularni K, M, G ga oʻtkazadi. Bu Linuxdagi eng tez-tez ishlatiladigan kalitlardan biri.',
        '`exit` shell seansini tugatadi. Oddiy terminalda oyna yopiladi; bizning oʻquv terminalimizda seans shunchaki qayta ishga tushadi.',
      ],
      syntax: {
        synopsis: 'date [+format]   df [-h]   free [-h]   cal',
        options: [
          ['date +%F', 'sana 2026-12-09 koʻrinishida', 'fayl va hisobot nomlari uchun'],
          ['date +%H:%M', 'faqat vaqt', 'qisqa vaqt belgisi'],
          ['df -h', 'disklardagi joy G/M da', 'disk toʻlib qolmayotganini tekshirish'],
          ['free -h', 'xotira Gi/Mi da', 'operativ xotira yetarli yoki yoʻqligini bilish'],
        ],
      },
      examples: [
        { title: 'Fayl nomi uchun sana', cmd: 'date +%F', out: '2026-12-09', note: '%F — %Y-%m-%d ning qisqartmasi. Bunday sanalarni saralash qulay.', live: true },
        { title: 'Boʻsh joy', cmd: 'df -h', out: 'Filesystem Size Used Avail Use% Mounted on\n/dev/sda2   49G  12G   35G  26% /', note: 'Size — disk hajmi, Used — band, Avail — boʻsh, Use% — toʻlganlik, Mounted on — qayerga ulangan. Asosiy qator — / ga ulangani.' },
        { title: 'Xotira', cmd: 'free -h', out: '               total        used        free\nMem:           3.8Gi       1.1Gi       1.9Gi', note: 'total — jami, used — dasturlar band qilgan, free — mutlaqo boʻsh.' },
      ],
      confuse: [
        { a: ['df', 'diskdagi joy (doimiy xotira)'], b: ['free', 'operativ xotira (RAM)'], rule: 'Disk — df, xotira — free.' },
        { a: ['date %F', 'xato chiqaradi'], b: ['date +%F', 'format plyus bilan boshlanadi'], rule: '+ boʻlmasa, date bu format ekanini tushunmaydi.' },
      ],
      errors: [
        { msg: "date: invalid date '%F'", why: 'Formatdan oldin plyus unutilgan: date +%F kerak.' },
      ],
      quiz: [
        { q: 'df va free dagi -h kaliti nima qiladi?', options: ['Maʼlumotnomani koʻrsatadi', 'Raqamlarni tushunarli K/M/G birliklariga oʻtkazadi', 'Natijani yashiradi', 'Tarixni koʻrsatadi'], answer: 1, why: '-h — human-readable, «inson uchun».' },
        { q: 'Diskdagi boʻsh joyni qaysi buyruq koʻrsatadi?', options: ['free', 'df', 'cal', 'date'], answer: 1, why: 'df — disk free.' },
      ],
      tasks: [
        pick('s1-3-1', 'predict', 'Buyruq nimani chiqaradi?', ['2026-12-09 (joriy sana)', '%Y-%m-%d', 'Xatoni', 'Kalendarni'], 0, '+ date ga keyingisi format ekanini aytadi; %Y-%m-%d yil, oy va kun bilan almashtiriladi.', 'date +%Y-%m-%d'),
        term('s1-3-2', 'repeat', 'Joriy sanani YYYY-MM-DD formatida chiqaring.', { checks: [{ cmd: '^\\s*date\\s+\\+' }, { last: '^\\d{4}-\\d{2}-\\d{2}$' }], hints: ['Format plyus bilan boshlanadi.', 'date +%F'], solution: ['date +%F'] }),
        term('s1-3-3', 'do', 'Faqat joriy vaqtni SS:DD koʻrinishida chiqaring.', { checks: [{ cmd: '^\\s*date\\s+\\+' }, { last: '^\\d{2}:\\d{2}$' }], hints: ['%H — soat, %M — daqiqa, ularning orasida ikki nuqta.'], solution: ['date +%H:%M'] }),
        term('s1-3-4', 'fix', 'Buyruq sanani chiqarishi kerak, lekin xato beryapti. Tuzating.', { broken: 'date %F', checks: [{ last: '^\\d{4}-\\d{2}-\\d{2}$' }], hints: ['Xato xabarini oʻqing: date formatni tushunmadi.', '%F dan oldin nima yetishmayapti?'], solution: ['date +%F'] }),
        pick('s1-3-5', 'choose', 'Foydalanuvchi shikoyat qilyapti: «faylni saqlay olmayapman, joy yoʻq deb yozyapti». Birinchi nimani tekshirasiz?', ['free -h', 'df -h', 'cal', 'whoami'], 1, 'Fayllar uchun joy diskda, uni df koʻrsatadi.'),
        term('s1-3-6', 'do', 'Disklardagi boʻsh joyni tushunarli birliklarda koʻrsating.', { checks: [{ cmd: '^\\s*df\\b.*-\\w*h' }, { out: 'Filesystem\\s+Size' }], hints: ['df va -h kaliti.'], solution: ['df -h'] }),
        term('s1-3-7', 'do', 'Operativ xotiraning qancha qismi boʻshligini tushunarli birliklarda koʻrsating.', { checks: [{ cmd: '^\\s*free\\b.*-\\w*h' }, { out: 'Mem:' }], hints: ['Xotira — free.'], solution: ['free -h'] }),
        pick('s1-3-8', 'predict', 'df -h natijasida / uchun Use% 95% turibdi. Bu nimani anglatadi?', ['95% boʻsh', 'Disk deyarli toʻlgan', 'Xotira band', 'Hammasi joyida'], 1, 'Use% — band joy ulushi. 95% — tozalash vaqti keldi.'),
        term('s1-3-9', 'do', 'Joriy oyning kalendarini koʻrsating, keyin ekranni tozalang.', { checks: [{ out: 'Su Mo Tu We Th Fr Sa' }, { cmd: '^\\s*clear\\s*$' }], hints: ['cal, keyin clear.'], solution: ['cal', 'clear'] }),
      ],
    },
  ],
  scenario: {
    title: 'Yangi serverga birinchi kirish',
    intro: 'Sizni notanish mashinaga kiritishdi. Biror narsani oʻzgartirishdan oldin u haqida maʼlumot yigʻing.',
    files: {},
    steps: [
      { goal: 'Qaysi foydalanuvchi bilan kirganingizni tekshiring.', checks: [{ out: '^learner$' }, { cmd: 'whoami' }], hint: 'whoami', solution: ['whoami'] },
      { goal: 'Mashina nomini bilib oling.', checks: [{ cmd: 'hostname' }, { out: '^linux$' }], hint: 'hostname', solution: ['hostname'] },
      { goal: 'Disklarda qancha joy boʻshligini tekshiring (tushunarli birliklarda).', checks: [{ cmd: 'df\\s+-\\w*h' }], hint: 'df -h', solution: ['df -h'] },
      { goal: 'Operativ xotirani tekshiring (tushunarli birliklarda).', checks: [{ cmd: 'free\\s+-\\w*h' }], hint: 'free -h', solution: ['free -h'] },
    ],
  },
}
