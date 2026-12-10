import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const PX: FsSpec = { ...SANDBOX, '/home/learner/invoice.txt': 'Hisob-faktura 17\nChoy 120\nQahva 300\nJami 420\n' }

export const ch22: Chapter = {
  id: 22, book: 'shotts', title: 'Chop etish', ref: { url: BOOK },
  summary: 'Linuxda chop etish qanday tuzilgan (CUPS), bosma ishlarni yuborish (lpr, lp), navbatni koʻrish (lpq, lpstat) va bekor qilish (cancel, lprm). Oʻquv tizimida ikkita printer bor: office (bosma ishlar navbatda kutadi) va pdf (~/PDF ga chop etadi).',
  topics: [
    {
      id: 'print-send',
      title: 'Chop etishga yuborish: lpr va lp',
      lead: 'Linuxda chop etishni dastur emas, CUPS xizmati bajaradi: buyruq faqat bosma ishni printer navbatiga qoʻyadi, xizmat esa uni oʻsha yerdan oladi. Shuning uchun printer hali jim turgan boʻlsa ham, chop etish buyrugʻi bir zumda «tugaydi».',
      model: [
        'Hujjat yoʻli: **buyruq → navbat (spool) → CUPS → drayver → printer**. Har bir printerning oʻz nomi bor; ulardan biri **odatiy** printer hisoblanadi.',
        'Ikki xil anʼanadan ikkita teng buyruq bor: `lpr fayl` (BSD) bosma ishni jimgina qoʻyadi; `lp fayl` (System V) raqam bilan javob beradi: «request id is office-3».',
        'Printerni tanlash: `lpr -P pdf` yoki `lp -d pdf`. Nusxalar soni: `lpr -# 2` yoki `lp -n 2`. Topshiriq sarlavhasi: `lpr -T nom`.',
        'Fayl nomisiz ikkala buyruq ham **stdin** ni chop etadi, shuning uchun chop etishni konveyerning oxiriga qoʻyish qulay: `pr -l 40 hisobot.txt | lpr`.',
        'Oʻquv tizimida: **office** printeri (odatiy) bosma ishlarni navbatda ushlab turadi, **pdf** printeri esa darhol ~/PDF katalogiga «chop etadi».',
      ],
      syntax: { synopsis: 'lpr [-P printer] [-# nusxa] [-T sarlavha] [fayl…]   lp [-d printer] [-n nusxa] [fayl…]', options: [['lpr f', 'odatiy printerga', 'oddiy chop etish'], ['lpr -P pdf f', 'aniq bir printerga', 'PDF ga chop etish'], ['lpr -# 3 f', 'uch nusxa', 'tarqatma material'], ['lp f', 'xuddi shu, bosma ish raqami bilan', 'keyin bekor qilish uchun'], ['… | lpr', 'buyruq natijasini chop etish', 'konveyerlar']] },
      examples: [
        { title: 'Topshiriq raqami', cmd: 'lp Documents/notes.txt', out: 'request id is office-1 (1 file(s))', note: 'lp raqamni xabar qiladi, u bekor qilishda kerak boʻladi.' },
        { title: 'PDF ga chop etish', cmd: 'lpr -P pdf Documents/todo.txt; ls PDF', out: 'todo-job1.pdf', note: 'Virtual printer faylni ~/PDF ga qoʻyadi.' },
      ],
      confuse: [
        { a: ['lpr', 'BSD, jim turadi'], b: ['lp', 'System V, bosma ish raqamini chiqaradi'], rule: 'Printer: lpr -P, lp -d.' },
        { a: ['lpr -P pdf', 'printerni tanlash'], b: ['lpr -p', 'boshqa kalit (formatlash)'], rule: 'Printer — bosh P.' },
      ],
      errors: [{ msg: 'lpr: Error - The printer or class does not exist.', why: 'Bunday nomli printer yoʻq. lpstat -p ni koʻring.' }, { msg: 'lpr: Error - unable to access "x" - No such file or directory', why: 'Fayl nomi xato yozilgan.' }],
      quiz: [{ q: 'Printer sekin boʻlsa ham, lpr nega darhol tugaydi?', options: ['U hech narsa chop etmaydi', 'U faqat bosma ishni CUPS navbatiga qoʻyadi', 'Printer allaqachon chop etib boʻlgan', 'lpr fonda ishlaydi'], answer: 1, why: 'Topshiriqni keyin xizmat bajaradi.' }],
      tasks: [
        term('s22-1-1', 'repeat', 'invoice.txt ni lp buyrugʻi bilan chop etishga yuboring va bosma ish raqamini eslab qoling.', { files: PX, checks: [{ cmd: '^\\s*lp\\s+invoice\\.txt' }, { out: '^request id is office-1' }], hints: ['lp invoice.txt'], solution: ['lp invoice.txt'] }),
        term('s22-1-2', 'do', 'invoice.txt ni lpr buyrugʻi bilan pdf virtual printeriga chop eting.', { files: PX, checks: [{ cmd: 'lpr\\s+.*-P\\s*pdf' }, { file: '/home/learner/PDF/invoice-job1.pdf', has: 'Jami 420' }], hints: ['lpr -P pdf invoice.txt'], solution: ['lpr -P pdf invoice.txt'] }),
        term('s22-1-3', 'do', 'Documents/report.txt ni lp buyrugʻi bilan ikki nusxada PDF ga chop eting.', { files: PX, checks: [{ cmd: 'lp\\s+.*-d\\s*pdf' }, { cmd: '-n\\s*2' }, { file: '/home/learner/PDF/report-job1.pdf', has: 'copies: 2' }], hints: ['lp -d pdf -n 2 Documents/report.txt'], solution: ['lp -d pdf -n 2 Documents/report.txt'] }),
        pick('s22-1-4', 'predict', 'lpr invoice.txt muvaffaqiyatli boʻlsa, nima chiqaradi?', ['request id is office-1', 'Hech narsa', 'printing…', 'Fayl mazmuni'], 1, 'lpr jim turadi, raqamni lp xabar qiladi.'),
        term('s22-1-5', 'do', 'Uy katalogidagi fayllar roʻyxatini (ls -l natijasini) konveyer orqali PDF ga chop eting, bosma ish sarlavhasi listing boʻlsin.', { files: PX, checks: [{ cmd: 'ls\\s+-l.*\\|\\s*lpr' }, { cmd: '-T\\s*listing' }, { file: '/home/learner/PDF/listing-job1.pdf', has: 'invoice.txt' }], hints: ['ls -l | lpr -P pdf -T listing'], solution: ['ls -l | lpr -P pdf -T listing'] }),
        term('s22-1-6', 'fix', 'Buyruq pdf printeriga chop etishi kerak, lekin xato beryapti. Tuzating.', { files: PX, broken: 'lpr -P PDF invoice.txt', checks: [{ cmd: '-P\\s*pdf' }, { file: '/home/learner/PDF/invoice-job1.pdf', exists: true }], hints: ['Printer nomlarida harf registri muhim.'], solution: ['lpr -P pdf invoice.txt'] }),
        pick('s22-1-7', 'choose', 'lp buyrugʻida printerni qanday tanlash mumkin?', ['-P', '-d', '-p', '-n'], 1, 'lp -d (destination); lpr da esa — -P.'),
        term('s22-1-8', 'do', 'invoice.txt ni «Faktura» sarlavhali pr sahifasi qilib tayyorlang va natijani bitta konveyer bilan PDF ga yuboring.', { files: PX, checks: [{ cmd: 'pr\\s+.*-h.*\\|\\s*(lpr|lp)\\b' }, { file: '/home/learner/PDF/invoice-job1.pdf', has: 'Faktura' }], hints: ['pr -h Faktura invoice.txt | lpr -P pdf -T invoice'], solution: ['pr -h Faktura invoice.txt | lpr -P pdf -T invoice'] }),
      ],
    },
    {
      id: 'print-queue',
      title: 'Navbat: lpq, lpstat, cancel',
      lead: 'Printer qogʻozni qisib qoʻydi, siz esa 50 sahifani notoʻgʻri joyga yubordingizmi? Navbatni koʻra olish va undan keraksizini olib tashlay olish kerak.',
      model: [
        '`lpq` odatiy printer navbatini koʻrsatadi: tartib raqami (active — hozir chop etilyapti), egasi, **bosma ish raqami**, fayl nomi va hajmi. `lpq -P pdf` — boshqa printerniki, `lpq -a` — hammasiniki.',
        '`lpstat` — chop etish tizimining holati: `-p` — printerlar va ularning holati, `-d` — odatiy printer, `-o` — bosma ishlar, `-t` — hammasi birdaniga.',
        '`cancel raqam` (yoki `cancel office-3`) bosma ishni navbatdan oʻchiradi; `cancel -a` — sizning barcha bosma ishlaringizni. BSD dagi analogi: `lprm raqam`, `lprm -` — sizning hammasi.',
        'Boshqalarning bosma ishlarini faqat root bekor qila oladi. Printerga butunlay ketib boʻlgan bosma ishni bekor qilish ham kech.',
      ],
      syntax: { synopsis: 'lpq [-P printer | -a]   lpstat [-p] [-d] [-o] [-t]   cancel [raqam | -a]   lprm [raqam | -]', options: [['lpq', 'navbat', 'nima chop etilishini kutyapti'], ['lpstat -p -d', 'printerlar va odatiysi', 'qayerga chop etish'], ['lpstat -o', 'barcha bosma ishlar', 'bekor qilish uchun raqamlar'], ['cancel 3', '3-bosma ishni bekor qilish', 'xato chop etish'], ['cancel -a', 'oʻzingiznikilarni bekor qilish', 'navbatni tozalash']] },
      examples: [
        { title: 'Qanday printerlar bor', cmd: 'lpstat -p -d', out: 'system default destination: office', note: 'Odatiy printer va har birining holati.' },
        { title: 'Boʻsh navbat', cmd: 'lpq', out: 'office is ready', note: 'no entries — chop etiladigan narsa yoʻq.' },
      ],
      confuse: [
        { a: ['cancel', 'System V'], b: ['lprm', 'BSD'], rule: 'Bir xil ish qiladi.' },
        { a: ['lpq', 'bitta printer navbati'], b: ['lpstat -o', 'barcha printerlarning bosma ishlari'], rule: 'Umumiy koʻrinish — lpstat.' },
      ],
      errors: [{ msg: 'cancel: Job #9: does not exist.', why: 'Raqam notoʻgʻri. lpq ni koʻring.' }, { msg: 'cancel: Forbidden', why: 'Topshiriq boshqaniki.' }],
      quiz: [{ q: 'Bekor qilish uchun bosma ish raqamini qanday bilish mumkin?', options: ['lpq', 'lpr', 'ps', 'jobs'], answer: 0, why: 'lpq dagi Job ustuni (yoki lpstat -o).' }],
      tasks: [
        term('s22-2-1', 'repeat', 'Tizimda qanday printerlar borligini va ulardan qaysi biri odatiy ekanini koʻring.', { files: PX, checks: [{ cmd: 'lpstat' }, { out: 'system default destination: office' }, { out: '^printer pdf' }], hints: ['lpstat -p -d'], solution: ['lpstat -p -d'] }),
        term('s22-2-2', 'do', 'invoice.txt ni office printeriga yuboring va navbatga qarab, bosma ish oʻsha yerda ekaniga ishonch hosil qiling.', { files: PX, checks: [{ cmd: 'lpr|lp\\b' }, { last: 'active\\s+learner\\s+1\\s+invoice\\.txt' }], hints: ['lpr invoice.txt; lpq'], solution: ['lpr invoice.txt', 'lpq'] }),
        term('s22-2-3', 'do', 'office ga ikki faylni yuboring: avval Documents/notes.txt, keyin invoice.txt. Birinchisini bekor qiling va navbatni koʻrsating.', { files: PX, checks: [{ cmd: 'cancel\\s+(office-)?1|lprm\\s+1' }, { last: 'invoice\\.txt' }, { last: '^(?![\\s\\S]*notes\\.txt)' }], hints: ['lpr Documents/notes.txt; lpr invoice.txt', 'cancel 1; lpq'], solution: ['lpr Documents/notes.txt', 'lpr invoice.txt', 'cancel 1', 'lpq'] }),
        pick('s22-2-4', 'predict', 'Navbatda 4 va 5-bosma ishlar bor (sizniki). cancel -a dan keyin nima qoladi?', ['5-bosma ish', '4-bosma ish', 'Hech narsa', 'Xato'], 2, '-a — sizning barcha bosma ishlaringiz.'),
        term('s22-2-5', 'do', 'office navbatiga Documents/report.txt ning uch nusxasini qoʻying (lpr bilan), keyin lprm buyrugʻi bilan navbatdagi barcha oʻz bosma ishlaringizni oʻchiring va lpq ni tekshiring.', { files: PX, checks: [{ cmd: 'lprm\\s+-' }, { last: 'no entries' }], hints: ['lpr -# 3 Documents/report.txt', 'lprm -; lpq'], solution: ['lpr -# 3 Documents/report.txt', 'lprm -', 'lpq'] }),
        term('s22-2-6', 'do', 'invoice.txt ni office ga yuboring va lpstat orqali barcha navbatlardagi bosma ishlar roʻyxatini koʻrsating.', { files: PX, checks: [{ cmd: 'lpstat\\s+-o' }, { last: '^office-1\\s+learner' }], hints: ['lpr invoice.txt; lpstat -o'], solution: ['lpr invoice.txt', 'lpstat -o'] }),
        pick('s22-2-7', 'choose', 'Qaysi buyruq chop etish tizimi haqidagi hamma narsani birdaniga koʻrsatadi?', ['lpq -a', 'lpstat -t', 'lpr -l', 'cancel -a'], 1, '-t — total.'),
        term('s22-2-8', 'fix', 'office-2 bosma ishini bekor qilish kerak, lekin buyruq xato qilyapti. Tuzating.', { files: PX, broken: 'lpr a; cancel 9', checks: [{ cmd: 'cancel\\s+(office-)?2' }], hints: ['Avval ikkita bosma ish yarating: lpr Documents/notes.txt; lpr invoice.txt', 'Ikkinchi bosma ish raqami — 2.'], solution: ['lpr Documents/notes.txt', 'lpr invoice.txt', 'cancel office-2'] }),
      ],
    },
  ],
  scenario: {
    title: 'Hujjatlar toʻplami',
    intro: 'Hisob-faktura va hisobotni chop etish kerak, lekin bitta hujjat xato yuborilgan.',
    files: PX,
    steps: [
      { goal: 'Odatiy sifatida qaysi printer ishlatilishini bilib oling.', checks: [{ cmd: 'lpstat\\s+.*-d|lpstat\\s+-t' }], hint: 'lpstat -d', solution: ['lpstat -d'] },
      { goal: 'office ga invoice.txt va Documents/notes.txt ni yuboring (ikkita lp buyrugʻi bilan).', checks: [{ cmd: 'lp\\s+.*notes\\.txt' }, { out: 'request id is office-2' }], hint: 'lp invoice.txt; lp Documents/notes.txt', solution: ['lp invoice.txt', 'lp Documents/notes.txt'] },
      { goal: 'notes.txt xato yuborilgan: shu bosma ishni bekor qiling va navbatni koʻrsating.', checks: [{ cmd: 'cancel\\s+(office-)?2' }, { last: 'invoice\\.txt' }], hint: 'cancel 2; lpq', solution: ['cancel 2', 'lpq'] },
      { goal: 'Documents/report.txt hisobotining nusxasini PDF ga saqlang.', checks: [{ file: '/home/learner/PDF/report-job3.pdf', exists: true }], hint: 'lpr -P pdf Documents/report.txt', solution: ['lpr -P pdf Documents/report.txt'] },
    ],
  },
}
