import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const LONG = 'Buyruqlar satri kompyuter bilan soʻz orqali gaplashish usulidir. Siz buyruq yozasiz, shell dasturni topib ishga tushiradi, natija esa ekranda paydo boʻladi. Kerakli soʻzlarni bilsangiz, bu sichqonchadan tezroq.\n\nIkkinchi xatboshi qisqaroq.\n'
const FX: FsSpec = { ...SANDBOX, '/home/learner/essay.txt': LONG, '/home/learner/data/prices.txt': 'choy 120\nqahva 300.5\nshakar 45\n' }

export const ch21: Chapter = {
  id: 21, book: 'shotts', title: 'Natijani formatlash', ref: { url: BOOK },
  summary: 'Matnni formatlashning oddiy vositalari: nl (raqamlash), fold va fmt (satrlarni boʻlish), pr (sahifalar va ustunlar), printf (sonlar va satrlarning aniq formati).',
  topics: [
    {
      id: 'nl-fold-fmt',
      title: 'nl, fold, fmt: raqamlash va boʻlish',
      lead: 'Matnni chop etishdan yoki yuborishdan oldin uni koʻpincha raqamlash yoki kerakli kenglikka sigʻdirish kerak boʻladi. Buning uchun uchta kichik utilita bor.',
      model: [
        '`nl fayl` satrlarni raqamlaydi (`cat -n` kabi, lekin moslashuvchanroq): odatda **boʻsh satrlar raqamlanmaydi**; `-ba` — hammasini raqamlash, `-s \'. \'` — raqamdan keyingi oʻz ajratgichingiz, `-w 2` — raqam kengligi.',
        '`fold -w N` satrlarni N belgidan qilib boʻladi: aynan kenglik boʻyicha, soʻzning oʻrtasida ham. `-s` — soʻzlarni uzmay, boʻshliqlar boʻyicha boʻladi.',
        '`fmt -w N` **xatboshilarni qayta formatlaydi**: qisqa satrlarni yopishtiradi, uzunlarini kengligi N dan oshmaydigan qilib boʻladi. Xatboshilar (boʻsh satr bilan ajratilgan) saqlanadi.',
        'Farqi: fold faqat boʻladi, fmt esa yopishtiradi ham. Chiroyli matn uchun — fmt, qatʼiy kenglik uchun (masalan, eski terminal uchun 80 belgi) — fold.',
      ],
      syntax: { synopsis: "nl [-ba] [-s ajratgich] f   fold [-s] -w N f   fmt -w N f", options: [['nl', 'boʻsh boʻlmagan satrlar raqamlari', 'satrlarga havola qilish'], ['nl -ba', 'barcha satrlar raqamlari', 'cat -n kabi'], ['fold -w 40', '40 belgidan boʻlish', 'qatʼiy kenglik'], ['fold -s', 'soʻz chegarasi boʻyicha', 'soʻzlarni uzmaslik'], ['fmt -w 60', 'xatboshilarni qayta formatlash', 'chiroyli matn']] },
      examples: [
        { title: 'Raqamlash', cmd: "nl -s': ' Documents/notes.txt", out: '1: non sotib olish', note: 'Raqam, ajratgich, satr.' },
        { title: 'Qatʼiy boʻlish', cmd: "echo 'The quick brown fox jumps over the lazy dog' | fold -w 12", out: 'The quick br', note: 'Soʻzlar uzilgan.' },
        { title: 'Soʻzlar boʻyicha', cmd: "echo 'The quick brown fox jumps over the lazy dog' | fold -w 12 -s", out: 'The quick', note: 'Boʻshliqlar boʻyicha boʻlish.' },
      ],
      confuse: [
        { a: ['fold', 'faqat uzun satrlarni boʻladi'], b: ['fmt', 'boʻladi ham, yopishtiradi ham, xatboshini tekislaydi'], rule: 'Xatboshilar — fmt.' },
        { a: ['nl', 'boʻsh satrlar raqamsiz'], b: ['cat -n', 'hammasini raqamlaydi'], rule: 'nl -ba = cat -n.' },
      ],
      errors: [{ msg: 'fold soʻzlarni uzib yubordi', why: '-s ni qoʻshing.' }],
      quiz: [{ q: 'Qaysi buyruq xatboshining qisqa satrlarini uzun satrlarga yopishtiradi?', options: ['fold', 'fmt', 'nl', 'cut'], answer: 1, why: 'fmt xatboshini butunlay qayta formatlaydi.' }],
      tasks: [
        term('s21-1-1', 'repeat', 'Documents/notes.txt satrlarini nl buyrugʻi bilan raqamlang.', { files: FX, checks: [{ cmd: '^\\s*nl\\b' }, { out: '^\\s+1\\s+non sotib olish' }], hints: ['nl Documents/notes.txt'], solution: ['nl Documents/notes.txt'] }),
        term('s21-1-2', 'do', 'essay.txt ning barcha satrlarini (boʻshlarini ham) «. » ajratgichi bilan raqamlang.', { files: FX, checks: [{ cmd: '-ba|-b\\s*a' }, { cmd: "-s\\s*['\"]\\. ['\"]" }, { out: '^\\s+2\\. $|^\\s+2\\.\\s*$' }], hints: ["nl -ba -s'. ' essay.txt"], solution: ["nl -ba -s'. ' essay.txt"] }),
        term('s21-1-3', 'do', 'essay.txt ni uzunligi 30 belgidan oshmaydigan satrlarga boʻling, soʻzlarni uzmang.', { files: FX, checks: [{ cmd: 'fold\\s+.*-s|fold\\s+-s|fmt\\s+-w\\s*30' }, { out: '^Buyruqlar satri kompyuter' }], hints: ['fold -s -w 30 essay.txt'], solution: ['fold -s -w 30 essay.txt'] }),
        pick('s21-1-4', 'predict', "echo abcdef | fold -w 4 nima chiqaradi?", ['abcd\\nef', 'abcdef', 'ab\\ncd\\nef', 'abc\\ndef'], 0, '4 belgidan boʻlaklar.'),
        term('s21-1-5', 'do', 'Documents/report.txt ni satrlari 25 belgidan oshmaydigan qilib qayta formatlang va report.fmt ga saqlang.', { files: FX, checks: [{ cmd: 'fmt\\s+-w\\s*25' }, { file: '/home/learner/report.fmt', exists: true }], hints: ['fmt -w 25 Documents/report.txt > report.fmt'], solution: ['fmt -w 25 Documents/report.txt > report.fmt'] }),
        pick('s21-1-6', 'choose', 'Matn uzunligi har xil qisqa satrlar bilan terilgan. Uni 60 belgilik tekis satrlarga qanday aylantirish mumkin?', ['fold -w 60', 'fmt -w 60', 'nl -w 60', 'cut -c1-60'], 1, 'fmt qisqa satrlarni yopishtiradi.'),
        term('s21-1-7', 'do', 'app.log satrlarini kengligi 2 belgi boʻlgan raqamlar bilan raqamlang.', { files: FX, checks: [{ cmd: '-w\\s*2' }, { out: '^ 1\\tINFO|^ 1\\s+INFO' }], hints: ['nl -w2 logs/app.log'], solution: ['nl -w2 logs/app.log'] }),
        term('s21-1-8', 'do', 'essay.txt ni 20 belgi kenglikka sigʻdirsangiz, necha satr chiqishini sanang (fmt + wc).', { files: FX, checks: [{ cmd: 'fmt\\s+-w\\s*20.*\\|\\s*wc\\s+-l' }, { last: '^\\d+$' }], hints: ['fmt -w 20 essay.txt | wc -l'], solution: ['fmt -w 20 essay.txt | wc -l'] }),
      ],
    },
    {
      id: 'pr',
      title: 'pr: sahifalar va ustunlar',
      lead: 'pr matnni chop etishga tayyorlaydi: sarlavhali sahifalarga boʻladi va uzun roʻyxatlarni bir necha ustunga joylay oladi. Bu ekranda ham qulay.',
      model: [
        '`pr fayl` matnni 66 satrlik sahifalarga boʻladi: tepada sarlavha (sana, fayl nomi, sahifa raqami), pastda chekkalar. `-l N` — sahifa uzunligi, `-h \'matn\'` — oʻz sarlavhangiz.',
        '`-t` sarlavhalar va chekkalarni olib tashlaydi, faqat joylashuv qoladi. Sahifa 11 satrdan qisqa boʻlsa, sarlavhalar ham chop etilmaydi.',
        '`pr -2`, `-3` … matnni ustunlarga joylaydi (avval pastga, keyin oʻngga). `-w N` — satrning umumiy kengligi. Uzun roʻyxatlar uchun qulay: `ls /usr/bin | pr -4 -t`.',
        '`-d` — ikkilangan interval. pr koʻpincha chop etish konveyerida `lpr` dan oldin turadi (keyingi bob).',
      ],
      syntax: { synopsis: "pr [-t] [-N] [-l satr] [-w kenglik] [-h sarlavha] f", options: [['pr f', 'sarlavhali sahifalar', 'chop etish'], ['pr -t', 'sarlavhasiz', 'faqat joylashuv'], ['pr -3 -t', 'uch ustun', 'uzun roʻyxat'], ['-h Hisobot', 'oʻz sarlavhangiz', 'fayl nomi oʻrniga'], ['-d', 'ikkilangan interval', 'izohlar uchun joy']] },
      examples: [
        { title: 'Ikki ustun', cmd: 'seq 6 | pr -2 -t', out: '1 4', note: 'Sonlar birinchi ustun boʻylab pastga, keyin ikkinchi ustun boʻylab ketadi.' },
        { title: 'Sarlavhali sahifa', cmd: 'pr -l 15 -h Eslatmalar Documents/notes.txt', out: '2026-11-23 12:00 Eslatmalar Page 1', note: 'Sarlavha, matn va chekkalar.' },
      ],
      confuse: [{ a: ['pr -2', 'ustunlar: avval pastga'], b: ['paste', 'turli fayllarni satrma-satr yopishtiradi'], rule: 'Bitta uzun roʻyxat — pr, ikki fayl — paste.' }],
      errors: [{ msg: 'Ustunlar kesilib qolgan', why: 'Kenglik yetmayapti: -w ni oshiring yoki ustunlar sonini kamaytiring.' }],
      quiz: [{ q: 'pr sahifa sarlavhalarini qanday olib tashlash mumkin?', options: ['-h', '-t', '-d', '-l 0'], answer: 1, why: '-t — omit header and trailer.' }],
      tasks: [
        term('s21-2-1', 'repeat', '1 dan 9 gacha sonlarni sarlavhasiz uch ustunga joylang.', { files: FX, checks: [{ cmd: 'seq\\s+9.*pr\\s+.*-3' }, { out: '^1\\s+4\\s+7$' }], hints: ['seq 9 | pr -3 -t'], solution: ['seq 9 | pr -3 -t'] }),
        term('s21-2-2', 'do', 'data/names.txt ni sarlavhasiz ikki ustunda chiqaring.', { files: FX, checks: [{ cmd: 'pr\\s+.*-2' }, { cmd: '-t' }, { out: '^Bobur\\s+Aziza$' }], hints: ['pr -2 -t data/names.txt'], solution: ['pr -2 -t data/names.txt'] }),
        term('s21-2-3', 'do', 'app.log ni chop etishga tayyorlang: 20 satrlik sahifalar va «Jurnal» sarlavhasi.', { files: FX, checks: [{ cmd: '-l\\s*20' }, { cmd: "-h\\s+['\"]?Jurnal" }, { out: 'Jurnal\\s+Page 1' }], hints: ['pr -l 20 -h Jurnal logs/app.log'], solution: ['pr -l 20 -h Jurnal logs/app.log'] }),
        pick('s21-2-4', 'predict', 'pr -2 -t 1..4 satrlarni qanday tartibda joylaydi?', ['1 2 / 3 4', '1 3 / 2 4', '1 4 / 2 3', '4 3 / 2 1'], 1, 'Avval birinchi ustun boʻylab pastga.'),
        term('s21-2-5', 'do', '/usr/bin dagi dastlabki 12 ta faylni kengligi 60 belgi boʻlgan toʻrt ustunda koʻrsating.', { files: FX, checks: [{ cmd: 'ls\\s+/usr/bin.*head.*pr\\s+.*-4' }, { cmd: '-w\\s*60' }], hints: ['ls /usr/bin | head -12 | pr -4 -t -w 60'], solution: ['ls /usr/bin | head -12 | pr -4 -t -w 60'] }),
        pick('s21-2-6', 'choose', 'Qoʻlda izoh yozish uchun ikkilangan intervalli natija kerak. pr ning qaysi kaliti kerak?', ['-2', '-d', '-t', '-w'], 1, '-d — double space.'),
        pick('s21-2-8', 'predict', 'pr -l 8 fayl nechta sarlavha va chekka satrini chiqaradi?', ['Tepada 5 ta, pastda 5 ta', 'Birortasini ham: sahifa 11 satrdan qisqa', 'Faqat sarlavhani', 'Xato'], 1, 'Qisqa sahifalarda pr sarlavhalarni chop etmaydi.'),
        term('s21-2-7', 'do', 'Documents/todo.txt ni pr orqali ikkilangan intervalli va sarlavhasiz chiqaring.', { files: FX, checks: [{ cmd: 'pr\\s+.*-d' }, { last: '^zaxira nusxa olish\\n\\ntizimni yangilash' }], hints: ['pr -d -t Documents/todo.txt'], solution: ['pr -d -t Documents/todo.txt'] }),
      ],
    },
    {
      id: 'printf',
      title: 'printf: aniq format',
      lead: 'echo hamma narsani «oʻz holicha» chop etadi. Jadvalni tekislash, nuqtadan keyin ikki xona qoldirish yoki raqamni nollar bilan toʻldirish kerak boʻlsa, printf ishlatiladi.',
      model: [
        '`printf \'format\' argumentlar…`: formatda oddiy matn va **spetsifikatorlar** boʻladi, ular argumentlar bilan navbat bilan almashtiriladi: `%s` — satr, `%d` — butun son, `%f` — kasr son, `%x` — oʻn oltilik son, `%%` — foiz belgisi.',
        'printf **satr oxirini oʻzi qoʻshmaydi**, formatga `\\n` yozing. Argumentlar spetsifikatorlardan koʻp boʻlsa, format qayta qoʻllanadi: `printf \'%s\\n\' a b c` — uchta satr.',
        'Kenglik va tekislash: `%10s` — 10 belgi, oʻngga tekislash; `%-10s` — chapga; `%05d` — nollar bilan toʻldirish; `%.2f` — nuqtadan keyin ikki xona; `%8.3f` — kengligi 8, uch xona.',
        'Skriptlarda tekis jadvallar shunday quriladi: `printf \'%-10s %6.2f\\n\' choy 120`.',
      ],
      syntax: { synopsis: "printf 'format' arg…", options: [['%s', 'satr', 'ismlar'], ['%d', 'butun son', 'hisoblagichlar'], ['%.2f', 'nuqtadan keyin 2 xona', 'pul'], ['%-10s', '10 lik maydonda chapga', 'jadval ustunlari'], ['%05d', 'chapdan nollar', '00042 raqamlari'], ['\\n', 'satr oxiri', 'unutmang!']] },
      examples: [
        { title: 'Jadval', cmd: "printf '%-10s|%5d|\\n' Aziza 31", out: 'Aziza |  31|', note: 'Ism chapga 10 belgilik maydonda, son oʻngga 5 belgilik maydonda.' },
        { title: 'Ikki xona', cmd: "printf '%.2f\\n' 3.14159", out: '3.14', note: 'Ikki xonagacha yaxlitlash.' },
        { title: 'Formatni takrorlash', cmd: "printf '%s\\n' a b", out: 'a', note: 'Format har bir argumentga qoʻllandi.' },
      ],
      confuse: [
        { a: ['echo', '\\n ni oʻzi qoʻshadi'], b: ['printf', '\\n ni yozish kerak'], rule: '\\n ni unutsangiz, taklif satri matnga yopishib qoladi.' },
        { a: ['%5d', 'chapdan probellar'], b: ['%05d', 'chapdan nollar'], rule: 'Kenglik oldidagi 0 — nollar.' },
      ],
      errors: [{ msg: 'printf: 3.5: invalid number', why: '%d faqat butun sonlar uchun; kasr sonlar uchun — %f.' }],
      quiz: [
        { q: "printf '%03d' 7 nima chiqaradi?", options: ['7', '007', '  7', '700'], answer: 1, why: 'Kenglik 3, chapdan nollar.' },
        { q: 'printf da foiz belgisini qanday chiqarish mumkin?', options: ['%', '\\%', '%%', '%p'], answer: 2, why: '%% — oddiy foiz belgisi.' },
      ],
      tasks: [
        term('s21-3-1', 'repeat', '42 sonini 5 xonagacha yetakchi nollar bilan (va satr oxiri bilan) chiqaring.', { files: FX, checks: [{ cmd: 'printf' }, { last: '^00042$' }], hints: ["printf '%05d\\n' 42"], solution: ["printf '%05d\\n' 42"] }),
        term('s21-3-2', 'do', 'Pi sonini 3.14159 nuqtadan keyin ikki xona bilan chiqaring.', { files: FX, checks: [{ cmd: 'printf' }, { last: '^3\\.14$' }], hints: ["printf '%.2f\\n' 3.14159"], solution: ["printf '%.2f\\n' 3.14159"] }),
        term('s21-3-3', 'do', '«Bajarildi: 75%» satrini son bilan %d orqali chiqaring.', { files: FX, checks: [{ cmd: '%d%%' }, { last: '^Bajarildi: 75%$' }], hints: ["printf 'Bajarildi: %d%%\\n' 75"], solution: ["printf 'Bajarildi: %d%%\\n' 75"] }),
        term('s21-3-4', 'fix', 'Chiqishdan keyin taklif satri matnga yopishib qolyapti. Formatni saqlagan holda tuzating.', { files: FX, broken: "printf 'Salom, %s' dunyo", checks: [{ cmd: "printf\\s+'Salom, %s\\\\n'" }, { last: '^Salom, dunyo$' }], hints: ['printf satr oxirini oʻzi qoʻshmaydi.'], solution: ["printf 'Salom, %s\\n' dunyo"] }),
        pick('s21-3-5', 'predict', "printf '%s-' a b c; echo nima chiqaradi?", ['a-', 'a-b-c-', 'a b c-', 'Xato'], 1, 'Format har bir argument uchun takrorlanadi.'),
        term('s21-3-6', 'do', "data/prices.txt dagi mahsulotlarni tekis jadval qilib chiqaring: nomi chapga 10 belgilik maydonda, narxi ikki xona bilan 8 belgilik maydonda (while read + printf).", { files: FX, checks: [{ cmd: 'printf' }, { cmd: 'while\\s+read' }, { out: '^qahva\\s+300\\.50$' }], hints: ["while read n p; do printf '%-10s%8.2f\\n' \"$n\" \"$p\"; done < data/prices.txt"], solution: ["while read n p; do printf '%-10s%8.2f\\n' \"$n\" \"$p\"; done < data/prices.txt"] }),
        pick('s21-3-7', 'choose', '255 ni oʻn oltilik koʻrinishda qanday chiqarish mumkin?', ["printf '%d\\n' 255", "printf '%x\\n' 255", "printf '%o\\n' 255", "echo 0x255"], 1, '%x — hex, ff.'),
        term('s21-3-8', 'do', '1 dan 3 gacha sonlarni file001.txt, file002.txt, file003.txt koʻrinishida chiqaring (seq + printf yoki bir nechta argumentli printf).', { files: FX, checks: [{ cmd: '%03d' }, { out: '^file003\\.txt$' }], hints: ["printf 'file%03d.txt\\n' $(seq 3)"], solution: ["printf 'file%03d.txt\\n' $(seq 3)"] }),
      ],
    },
  ],
  scenario: {
    title: 'Chop etish uchun narxnoma',
    intro: 'Xom maʼlumotlardan ozoda narxnoma tayyorlash kerak.',
    files: FX,
    steps: [
      { goal: 'data/prices.txt dan «nomi (chapga, 10) narxi (8.2)» jadvalini tuzing va price.txt ga saqlang.', checks: [{ file: '/home/learner/price.txt', has: 'shakar       45.00' }], hint: "while read n p; do printf '%-10s%8.2f\\n' \"$n\" \"$p\"; done < data/prices.txt > price.txt", solution: ["while read n p; do printf '%-10s%8.2f\\n' \"$n\" \"$p\"; done < data/prices.txt > price.txt"] },
      { goal: 'price.txt satrlarini «. » ajratgichi bilan raqamlang va price-num.txt ga saqlang.', checks: [{ file: '/home/learner/price-num.txt', re: '^\\s+1\\. choy' }], hint: "nl -s'. ' price.txt > price-num.txt", solution: ["nl -s'. ' price.txt > price-num.txt"] },
      { goal: 'price-num.txt ni uzunligi 15 satr boʻlgan, «Narxnoma» sarlavhali sahifa koʻrinishida koʻrsating.', checks: [{ cmd: 'pr\\s+.*-h' }, { out: 'Narxnoma\\s+Page 1' }], hint: 'pr -l 15 -h Narxnoma price-num.txt', solution: ['pr -l 15 -h Narxnoma price-num.txt'] },
    ],
  },
}
