import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'
import { DOWNLOADS } from '../../engine/commands/sources'

const HELLO = '#include <stdio.h>\n\nint main(void)\n{\n    printf("Salom, dunyo!\\n");\n    return 0;\n}\n'
const BROKEN = '#include <stdio.h>\n\nint main(void)\n{\n    printf("Jami: %d\\n", 2 + 3)\n    return 0;\n}\n'
const NOINC = 'int main(void)\n{\n    printf("Sarlavhasiz\\n");\n    return 0;\n}\n'
const EXIT = '#include <stdio.h>\n\nint main(void)\n{\n    printf("Disk tekshirilmoqda...\\n");\n    return 2;\n}\n'
const MAIN = '#include <stdio.h>\n\nvoid header(void);\nvoid footer(void);\n\nint main(void)\n{\n    header();\n    printf("Bajarilgan ishlar: %d\\n", 7);\n    footer();\n    return 0;\n}\n'
const UTIL = '#include <stdio.h>\n\nvoid header(void)\n{\n    printf("=== Hisobot ===\\n");\n}\n\nvoid footer(void)\n{\n    printf("=== Tugadi ===\\n");\n}\n'
const MK = 'CC = gcc\n\nreport: main.o util.o\n\t$(CC) -o report main.o util.o\n\nmain.o: main.c\n\t$(CC) -c main.c\n\nutil.o: util.c\n\t$(CC) -c util.c\n\nclean:\n\trm -f *.o report\n'
const TGZ = DOWNLOADS['ftp.example.org/pub/greet/greet-1.0.tar.gz']
const REPORT_OUT = '^=== Hisobot ===\\nBajarilgan ishlar: 7\\n=== Tugadi ===$'

const CX: FsSpec = {
  ...SANDBOX,
  '/home/learner/c/hello.c': HELLO,
  '/home/learner/c/broken.c': BROKEN,
  '/home/learner/c/noinc.c': NOINC,
  '/home/learner/c/exit.c': EXIT,
  '/home/learner/c/check.sh': { c: '#!/bin/bash\necho "Men skriptman: meni bash oʻqiydi"\n', m: 0o755 },
  '/home/learner/report/main.c': MAIN,
  '/home/learner/report/util.c': UTIL,
}
const RX: FsSpec = { ...CX, '/home/learner/report/Makefile': MK }
const B = ['build-essential']

export const ch23: Chapter = {
  id: 23, book: 'shotts', title: 'Dasturlarni kompilyatsiya qilish', ref: { url: BOOK },
  polygon: { files: RX, pkgs: B },
  summary: 'Manba matni qanday dasturga aylanadi: gcc kompilyatori, obyekt fayllar va bogʻlash, make yordamida yigʻishni avtomatlashtirish hamda dasturlarni manbadan oʻrnatish (./configure, make, make install).',
  topics: [
    {
      id: 'compile-model',
      title: 'Kompilyatsiya nima',
      lead: 'Protsessor C tilidagi matnni tushunmaydi, u mashina kodlarini bajaradi. Kompilyator bir tilni boshqasiga oldindan, bir marta tarjima qiladi, natijani esa istalgancha ishga tushirish mumkin.',
      model: [
        '**Manba kodi** (source) — dastur matni: `hello.c`. **Kompilyator** (`gcc`) uni mashina kodiga tarjima qiladi va **bajariladigan faylni** saqlaydi: u ikkilik, ELF formatida boʻladi.',
        'Yigʻish ikki bosqichda boʻladi: har bir `.c` ni **obyekt faylga** `.o` kompilyatsiya qilish (mashina kodi, lekin hali dastur emas) va **bogʻlash** (linking) — obyekt fayllar va kutubxonalarni bitta dasturga birlashtirish. Bogʻlovchi — `ld`, gcc uni oʻzi chaqiradi.',
        '**Skriptlar** bilan solishtiring: bash skriptni har safar satrma-satr oʻqib bajaradi (interpretatsiya). Kompilyatsiya qilingan dasturga manba kerak emas va u tezroq ishlaydi.',
        'Ubuntu da yigʻish vositalari — **build-essential** paketi (gcc, make va standart sarlavha fayllari). `file` manbani dasturdan ajratadi: «C source» va «ELF 64-bit … executable».',
        'apt bor ekan, nega oʻzimiz kompilyatsiya qilamiz? Repozitoriyda hali yoʻq yangi versiya kerak boʻlsa, nostandart yigʻish parametrlari kerak boʻlsa yoki oʻz dasturingiz boʻlsa.',
      ],
      syntax: { synopsis: 'sudo apt install build-essential   gcc --version   file dastur', options: [['build-essential', 'gcc + make + sarlavhalar', 'yigʻish uchun bitta paket'], ['gcc --version', 'kompilyator versiyasi', 'oʻrnatilganini tekshirish'], ['file x', 'fayl turi', 'manba yoki ELF'], ['.c', 'manba kodi', 'odam oʻqiydi'], ['.o', 'obyekt fayl', 'yarim tayyor mahsulot'], ['a.out', 'odatiy dastur nomi', '-o koʻrsatilmasa']] },
      examples: [
        { title: '/usr/bin da nima bor', cmd: 'file /usr/bin/ls', out: '/usr/bin/ls: ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked', note: 'Tizim buyruqlari — kompilyatsiya qilingan dasturlar.' },
        { title: 'Manba va skript', cmd: 'file c/hello.c c/check.sh', out: 'c/hello.c: C source, ASCII text', note: 'Manba — matn, skript ham matn, lekin bajariladigan.' },
      ],
      confuse: [
        { a: ['skript (bash)', 'interpretator har ishga tushirilganda oʻqiydi'], b: ['dastur (gcc)', 'oldindan mashina kodiga tarjima qilingan'], rule: 'Skript bash siz ishlamaydi; dastur manba siz ishlaydi.' },
        { a: ['.o', 'obyekt fayl, ishga tushirib boʻlmaydi'], b: ['bajariladigan fayl', 'bogʻlash natijasi'], rule: 'Faqat bogʻlangan fayl ishga tushiriladi.' },
      ],
      errors: [{ msg: "Command 'gcc' not found, but can be installed with: sudo apt install build-essential", why: 'Yigʻish vositalari oʻrnatilmagan.' }],
      quiz: [{ q: 'Bogʻlovchi nima qiladi?', options: ['Imloni tekshiradi', 'Obyekt fayllar va kutubxonalarni dasturga birlashtiradi', 'Dasturni siqadi', 'Dasturni ishga tushiradi'], answer: 1, why: 'Linking — qismlarni yaxlit qilib yigʻish.' }],
      tasks: [
        term('s23-1-1', 'repeat', 'Yigʻish vositalarini — build-essential paketini oʻrnating.', { files: CX, checks: [{ pkg: 'build-essential' }], hints: ['sudo apt install build-essential'], solution: ['sudo apt install build-essential'] }),
        term('s23-1-2', 'do', 'gcc ning qaysi versiyasi oʻrnatilganini tekshiring.', { files: CX, pkgs: B, checks: [{ cmd: 'gcc\\s+(--version|-v)' }, { out: '^gcc \\(Ubuntu' }], hints: ['gcc --version'], solution: ['gcc --version'] }),
        term('s23-1-3', 'do', 'make dasturi qayerda turganini bilib oling.', { files: CX, pkgs: B, checks: [{ cmd: 'which\\s+make|type\\s+make|command\\s+-v\\s+make' }, { out: '/usr/bin/make' }], hints: ['which make'], solution: ['which make'] }),
        term('s23-1-4', 'do', 'c/hello.c va c/check.sh fayllarining turini bitta buyruq bilan aniqlang.', { files: CX, checks: [{ cmd: '^\\s*file\\s' }, { out: 'hello\\.c: C source' }, { out: 'check\\.sh: Bourne-Again shell script' }], hints: ['file c/hello.c c/check.sh'], solution: ['file c/hello.c c/check.sh'] }),
        pick('s23-1-5', 'predict', 'c/hello.c ni dastur sifatida ishga tushirish mumkinmi: ./c/hello.c?', ['Ha, bu dastur', 'Yoʻq: bu matn, avval uni kompilyatsiya qilish kerak', 'Ha, gcc bor boʻlsa', 'Faqat sudo orqali'], 1, 'Manba — kompilyator uchun matn.'),
        pick('s23-1-6', 'choose', 'gcc -c util.c dan keyin qanday fayl hosil boʻladi?', ['util', 'a.out', 'util.o', 'util.so'], 2, '-c — faqat kompilyatsiya, natija — obyekt fayl.'),
        term('s23-1-7', 'do', 'cp buyrugʻi skript emas, kompilyatsiya qilingan dastur ekaniga ishonch hosil qiling (u joylashgan faylning turini aniqlang).', { files: CX, checks: [{ cmd: 'file\\s+(/usr)?/bin/cp|file\\s+\\$\\(which\\s+cp\\)' }, { out: 'ELF 64-bit' }], hints: ['file /usr/bin/cp', 'yoki file $(which cp)'], solution: ['file $(which cp)'] }),
        pick('s23-1-8', 'predict', 'Kompilyatsiyadan keyin hello.c ni oʻchirdingiz. ./hello ishlaydimi?', ['Yoʻq', 'Ha: dasturda mashina kodi allaqachon bor', 'Faqat make dan keyin', 'Faqat root da'], 1, 'Manba yigʻish uchun kerak, ishga tushirish uchun emas.'),
      ],
    },
    {
      id: 'gcc',
      title: 'gcc: yigʻish va ishga tushirish',
      lead: 'Bitta buyruq — va matn dasturga aylanadi. Lekin kompilyator qattiqqoʻl: bitta tashlab ketilgan nuqta-vergul bilan dastur hosil boʻlmaydi. Uning xabarlarini oʻqishni oʻrganamiz.',
      model: [
        '`gcc hello.c` dasturni **a.out** nomi bilan yigʻadi. `gcc -o hello hello.c` — tushunarli nom bilan. Ishga tushirish — yoʻl bilan: `./hello` (joriy katalog PATH ga kirmaydi).',
        'Bir necha fayldan iborat dastur: `gcc -o report main.c util.c` yoki bosqichma-bosqich: `gcc -c main.c` va `gcc -c util.c` (.o fayllar hosil boʻladi), keyin `gcc -o report main.o util.o` (bogʻlash).',
        '**Xato** (error) — dastur yigʻilmadi. Format: `fayl:satr:ustun: error: tavsif`. Birinchi xatoni oʻqing: qolganlari koʻpincha uning oqibati boʻladi. «expected \';\' before \'return\'» — koʻrsatilgan satrda nuqta-vergul yetishmayapti.',
        '**Ogohlantirish** (warning) — dastur yigʻildi, lekin nimadir shubhali: masalan, «implicit declaration of function \'printf\'» — `#include <stdio.h>` unutilgan. Ogohlantirishlarni tuzatgan maʼqul.',
        'Bogʻlovchining «undefined reference to `footer\'» xatosi — funksiya eʼlon qilingan, lekin uning kodi yigʻishga kirmagan: ikkinchi fayl unutilgan.',
        'Dasturning tugash kodi — main dagi `return` ning soni: `./prog; echo $?`.',
      ],
      syntax: { synopsis: 'gcc [-c] [-o nom] fayllar.c|fayllar.o [-Wall]', options: [['gcc f.c', 'a.out ni yigʻish', 'tez tekshirish'], ['gcc -o prog f.c', 'prog ni yigʻish', 'odatda shunday'], ['gcc -c f.c', 'faqat f.o', 'katta loyihalar'], ['gcc -o p a.o b.o', 'bogʻlash', 'obyekt fayllardan'], ['-Wall', 'barcha ogohlantirishlar', 'xatolarni oldindan topish']] },
      examples: [
        { title: 'Yigʻish va ishga tushirish', cmd: 'gcc -o c/hello c/hello.c && ./c/hello', out: 'Salom, dunyo!', note: '&& — faqat yigʻish muvaffaqiyatli boʻlsa ishga tushiradi.' },
        { title: 'Kompilyatsiya xatosi', cmd: 'gcc c/broken.c', out: "c/broken.c:5:32: error: expected ';' before 'return'", note: '5-satr, 31-ustundan keyin «;» yetishmayapti.' },
      ],
      confuse: [
        { a: ['error', 'dastur YIGʻILMADI'], b: ['warning', 'yigʻildi, lekin shubha bor'], rule: 'error dan keyin tuzatish majburiy.' },
        { a: ['gcc f.c', 'natija a.out'], b: ['gcc -o f f.c', 'natija f'], rule: '-o chiqish nomini belgilaydi.' },
        { a: ["expected ';'", 'sintaksis, kompilyator'], b: ['undefined reference', 'bogʻlovchi: dastur qismi yetishmayapti'], rule: 'Xabardagi collect2/ld — bogʻlash muammosi.' },
      ],
      errors: [
        { msg: "error: expected ';' before 'return'", why: 'Oldingi satr oxirida nuqta-vergul yetishmayapti.' },
        { msg: "undefined reference to `footer'", why: 'Funksiya kodi boshqa faylda. Uni yigʻish buyrugʻiga qoʻshing.' },
        { msg: 'bash: hello: command not found', why: 'Yoʻl bilan ishga tushiring: ./hello.' },
      ],
      quiz: [
        { q: 'gcc faqat warning chiqardi. Bajariladigan fayl yaratildimi?', options: ['Yoʻq', 'Ha', 'Faqat .o', 'Faqat -Wall bilan'], answer: 1, why: 'Ogohlantirishlar yigʻishni toʻxtatmaydi.' },
        { q: 'Dastur ishga tushgandan keyin uning tugash kodini qanday olish mumkin?', options: ['echo $?', 'echo $0', 'echo $!', 'gcc -v'], answer: 0, why: '$? — oxirgi buyruqning kodi.' },
      ],
      tasks: [
        term('s23-2-1', 'repeat', 'c/hello.c ni c/hello dasturiga yigʻing va ishga tushiring.', { files: CX, pkgs: B, checks: [{ file: '/home/learner/c/hello', has: 'Salom, dunyo!' }, { last: '^Salom, dunyo!$' }], hints: ['gcc -o c/hello c/hello.c', './c/hello'], solution: ['gcc -o c/hello c/hello.c', './c/hello'] }),
        term('s23-2-2', 'do', 'c katalogiga oʻting va hello.c ni -o kalitisiz yigʻing. Hosil boʻlgan faylni ishga tushiring.', { files: CX, pkgs: B, checks: [{ file: '/home/learner/c/a.out', exists: true }, { cmd: '\\./a\\.out' }, { last: '^Salom, dunyo!$' }], hints: ['cd c; gcc hello.c; ./a.out'], solution: ['cd c', 'gcc hello.c', './a.out'] }),
        term('s23-2-3', 'fix', 'c/broken.c kompilyatsiya boʻlmayapti. Xatoni oʻqing, faylni tuzating (sed yoki muharrir bilan) va c/sum dasturini yigʻing.', { files: CX, pkgs: B, broken: 'gcc -o c/sum c/broken.c', checks: [{ file: '/home/learner/c/sum', has: 'Jami: 5' }], hints: ['gcc c/broken.c — satr raqamiga qarang.', "sed -i 's/2 + 3)$/2 + 3);/' c/broken.c"], solution: ["sed -i 's/2 + 3)$/2 + 3);/' c/broken.c", 'gcc -o c/sum c/broken.c'] }),
        pick('s23-2-4', 'predict', "gcc xabar berdi: «noinc.c:3:5: warning: implicit declaration of function 'printf'». Nima qilish kerak?", ['Hech narsa, bu kompilyator xatosi', 'Fayl boshiga #include <stdio.h> qoʻshish', 'printf nomini oʻzgartirish', 'sudo bilan ishga tushirish'], 1, 'printf stdio.h da eʼlon qilingan.'),
        term('s23-2-5', 'fix', 'c/noinc.c ogohlantirish bilan yigʻilyapti. Birinchi satr qilib #include <stdio.h> qoʻshing va c/noinc ni ogohlantirishsiz yigʻing.', { files: CX, pkgs: B, broken: 'gcc -o c/noinc c/noinc.c', checks: [{ file: '/home/learner/c/noinc.c', re: '^#include <stdio\\.h>' }, { file: '/home/learner/c/noinc', has: 'Sarlavhasiz' }, { cmd: 'gcc' }], hints: ["sed -i '1i #include <stdio.h>' c/noinc.c"], solution: ["sed -i '1i #include <stdio.h>' c/noinc.c", 'gcc -o c/noinc c/noinc.c'] }),
        term('s23-2-6', 'do', 'report/main.c va report/util.c ikki fayldan report dasturini bitta buyruq bilan yigʻing va ishga tushiring.', { files: CX, pkgs: B, checks: [{ file: '/home/learner/report/report', exists: true }, { last: REPORT_OUT }], hints: ['cd report; gcc -o report main.c util.c; ./report'], solution: ['cd report', 'gcc -o report main.c util.c', './report'] }),
        term('s23-2-7', 'fix', 'Yigʻish «undefined reference to `header\'» bilan toʻxtayapti. Buyruqni tuzating.', { files: CX, pkgs: B, cwd: '/home/learner/report', broken: 'gcc -o report main.c', checks: [{ cmd: 'util\\.(c|o)' }, { file: '/home/learner/report/report', exists: true }], hints: ['header va footer funksiyalari util.c da.'], solution: ['gcc -o report main.c util.c'] }),
        term('s23-2-8', 'do', 'report ni bosqichma-bosqich yigʻing: avval main.o va util.o obyekt fayllarini (-c), keyin ularni report ga bogʻlang.', { files: CX, pkgs: B, cwd: '/home/learner/report', checks: [{ file: '/home/learner/report/main.o', exists: true }, { file: '/home/learner/report/util.o', exists: true }, { cmd: 'gcc\\s+-o\\s+report\\s+(main\\.o\\s+util\\.o|util\\.o\\s+main\\.o)' }, { file: '/home/learner/report/report', exists: true }], hints: ['gcc -c main.c util.c', 'gcc -o report main.o util.o'], solution: ['gcc -c main.c util.c', 'gcc -o report main.o util.o'] }),
        term('s23-2-9', 'do', 'c/exit.c ni c/exit ga yigʻing, ishga tushiring va dasturning tugash kodini chiqaring.', { files: CX, pkgs: B, checks: [{ cmd: 'echo\\s+\\$\\?' }, { last: '^2$' }], hints: ['gcc -o c/exit c/exit.c', './c/exit; echo $?'], solution: ['gcc -o c/exit c/exit.c', './c/exit; echo $?'] }),
      ],
    },
    {
      id: 'make',
      title: 'make: qoidalar boʻyicha yigʻish',
      lead: 'Haqiqiy loyihada yuzlab fayl bor. Bittasi tuzatilgandan keyin hammasini qayta yigʻish uzoq, buyruqlarni eslab qolish esa qiyin. make qoidalarni Makefile dan oʻqiydi va faqat oʻzgargan narsani qayta yigʻadi.',
      model: [
        'Makefile **qoidalardan** iborat: `maqsad: bogʻliqliklar`, ularning ostida esa **buyruqlar**, har biri **tabulyatsiya** bilan chekinadi (probel bilan emas!). `report: main.o util.o` + `\\tgcc -o report main.o util.o`.',
        '`make` fayldagi birinchi maqsadni quradi; `make maqsad` — koʻrsatilganini. Har bir maqsad uchun make avval bogʻliqliklarni quradi, buyruqlarni esa faqat maqsad yoʻq boʻlsa yoki biror bogʻliqlik undan **yangiroq** boʻlsa bajaradi (oʻzgarish vaqtini solishtiradi).',
        'Shuning uchun takroriy `make` «\'report\' is up to date» deb javob beradi, util.c tuzatilgandan keyin esa faqat util.o va report ni qayta yigʻadi.',
        'Oʻzgaruvchilar: `CC = gcc`, ishlatilishi — `$(CC)`. **clean** maqsadi anʼanaga koʻra yigʻish natijalarini oʻchiradi: `make clean`. `make -n` buyruqlarni bajarmasdan koʻrsatadi.',
        'Tez-tez uchraydigan xato — tabulyatsiya oʻrniga probellar: «*** missing separator.  Stop.».',
      ],
      syntax: { synopsis: 'make [-n] [maqsad]', options: [['make', 'birinchi maqsad', 'loyihani yigʻish'], ['make clean', 'clean maqsadi', 'natijalarni olib tashlash'], ['make -n', 'buyruqlarni koʻrsatish', 'bajarmasdan tekshirish'], ['maqsad: bogʻ', 'qoida', 'nimadan nima'], ['<TAB>buyruq', 'retsept', 'qanday qurish'], ['$(CC)', 'oʻzgaruvchi', 'kompilyatorni bir joyda almashtirish']] },
      examples: [
        { title: 'Bajarmasdan koʻrish', cmd: 'cd report && make -n', out: 'gcc -c main.c', note: 'make barcha yigʻish buyruqlarini tartib bilan sanab chiqadi.' },
      ],
      confuse: [
        { a: ['buyruq boshida TAB', 'toʻgʻri'], b: ['probellar', 'missing separator'], rule: 'Muharrirda tabulyatsiyani tekshiring.' },
        { a: ['is up to date', 'hammasi yangi, qiladigan ish yoʻq'], b: ['No rule to make target', 'qoida ham, fayl ham yoʻq'], rule: 'Birinchisi — muvaffaqiyat, ikkinchisi — xato.' },
      ],
      errors: [{ msg: 'Makefile:4: *** missing separator.  Stop.', why: 'Buyruq tabulyatsiya oʻrniga probellar bilan boshlanyapti.' }, { msg: "make: *** No rule to make target 'x.c', needed by 'x.o'.  Stop.", why: 'Bogʻliqlik fayli yoʻq. Nomi xato yozilmaganmi?' }],
      quiz: [{ q: 'make maqsadni qayta yigʻish kerakligini qanday tushunadi?', options: ['Doim qayta yigʻadi', 'Maqsad va bogʻliqliklarning oʻzgarish vaqtini solishtiradi', 'Foydalanuvchidan soʻraydi', 'Fayl hajmiga qarab'], answer: 1, why: 'Bogʻliqlik maqsaddan yangiroq — qayta yigʻish.' }],
      tasks: [
        term('s23-3-1', 'repeat', 'report katalogida Makefile bor. Loyihani make buyrugʻi bilan yigʻing va report ni ishga tushiring.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: '^\\s*make\\s*$' }, { file: '/home/learner/report/report', exists: true }, { last: REPORT_OUT }], hints: ['make', './report'], solution: ['make', './report'] }),
        term('s23-3-2', 'do', 'make qanday buyruqlarni bajarishini, ularni bajarmasdan koʻring.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: 'make\\s+-n' }, { out: '^gcc -o report main\\.o util\\.o$' }, { file: '/home/learner/report/report', exists: false }], hints: ['make -n'], solution: ['make -n'] }),
        term('s23-3-3', 'do', 'Loyihani yigʻing, keyin util.c ni «oʻzgartiring» (touch) va make ni yana ishga tushiring: nima qayta yigʻilganini koʻring.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: 'touch\\s+util\\.c' }, { last: '^gcc -c util\\.c\\ngcc -o report main\\.o util\\.o$' }], hints: ['make; touch util.c; make'], solution: ['make', 'touch util.c', 'make'] }),
        pick('s23-3-4', 'predict', 'Loyiha yigʻilgan, hech narsa oʻzgarmagan. make nima javob beradi?', ["make: 'report' is up to date.", 'Hammasini qayta yigʻadi', 'Xato', '.o fayllarni oʻchiradi'], 0, 'Maqsad barcha bogʻliqliklardan yangi.'),
        term('s23-3-5', 'do', 'Loyihani yigʻing, keyin yigʻish natijalarini standart maqsad bilan oʻchiring.', { files: RX, pkgs: B, cwd: '/home/learner/report', checks: [{ cmd: 'make\\s+clean' }, { file: '/home/learner/report/main.o', exists: false }, { file: '/home/learner/report/report', exists: false }, { hist: '^\\s*make\\s*$' }], hints: ['make', 'make clean'], solution: ['make', 'make clean'] }),
        term('s23-3-6', 'do', "c/ katalogida bitta qoidali Makefile yarating: hello maqsadi hello.c ga bogʻliq, buyruq — gcc -o hello hello.c (printf orqali, \\t — tabulyatsiya). make bilan yigʻing.", { files: CX, pkgs: B, cwd: '/home/learner/c', checks: [{ file: '/home/learner/c/Makefile', re: '^hello:\\s*hello\\.c\\n\\tgcc' }, { file: '/home/learner/c/hello', exists: true }, { cmd: '^\\s*make' }], hints: ["printf 'hello: hello.c\\n\\tgcc -o hello hello.c\\n' > Makefile", 'make'], solution: ["printf 'hello: hello.c\\n\\tgcc -o hello hello.c\\n' > Makefile", 'make'] }),
        term('s23-3-7', 'fix', 'make «missing separator» deb xabar beryapti. Makefile ni tuzating (unda tabulyatsiya oʻrniga probellar bor) va yigʻing.', { files: { ...CX, '/home/learner/c/Makefile': 'hello: hello.c\n        gcc -o hello hello.c\n' }, pkgs: B, cwd: '/home/learner/c', broken: 'make', checks: [{ file: '/home/learner/c/Makefile', re: '\\n\\tgcc' }, { file: '/home/learner/c/hello', exists: true }], hints: ["sed -i 's/^ */\\t/' Makefile — satr boshidagi probellarni TAB ga almashtirish", 'lekin birinchi satr probelsiz boshlanadi, u oʻzgarmaydi'], solution: ["sed -i 's/^ \\+/\\t/' Makefile", 'make'] }),
        pick('s23-3-8', 'choose', 'Makefile da CC = gcc deb yozilgan. Faylni oʻzgartirmay, vaqtincha boshqa kompilyator bilan qanday yigʻish mumkin?', ['make CC=clang', 'make -CC clang', 'CC make', 'Faqat faylni tuzatib'], 0, 'Oʻzgaruvchilarni make buyruqlar satrida ham berish mumkin.'),
      ],
    },
    {
      id: 'from-source',
      title: 'Manbadan oʻrnatish',
      lead: 'Erkin dasturiy taʼminotning klassik marosimi: arxivni yuklab olish, ochish, ./configure, make, sudo make install. Endi har bir qadamni tushunasiz.',
      model: [
        'Manbalar `dastur-versiya.tar.gz` arxivi bilan tarqatiladi. Yuklab olish: `wget URL`, ochish: `tar xzf arxiv` — dastur-versiya katalogi paydo boʻladi. Birinchi navbatda **README** (va INSTALL) ni oʻqiydilar.',
        '`./configure` — tizimni tekshiradigan (kompilyator, kutubxonalar bormi) va unga moslab **Makefile yaratadigan** skript. Biror narsa yetishmasa, «configure: error: …» deb xabar beradi. `--prefix=katalog` kaliti oʻrnatish joyini oʻzgartiradi.',
        '`make` dasturni manba katalogi ichida yigʻadi. `sudo make install` uni tizimga koʻchiradi, odatda **/usr/local/bin** ga (bu apt dan tashqari, qoʻlda oʻrnatilgan dasturlar katalogi). root kerak: /usr/local egasi root.',
        'root huquqlarisiz dasturni oʻzingizga oʻrnatadilar: `./configure --prefix=$HOME/.local`, keyin sudo siz `make install`: dastur ~/.local/bin da boʻladi.',
        'Oʻrnatilgandan keyin dastur nomi bilan, ./ siz ishga tushadi, chunki /usr/local/bin PATH da bor.',
      ],
      syntax: { synopsis: 'tar xzf p-1.0.tar.gz; cd p-1.0; ./configure [--prefix=…]; make; sudo make install', options: [['wget URL', 'arxivni yuklab olish', '0-qadam'], ['tar xzf', 'ochish', '1-qadam'], ['./configure', 'tizimni tekshirish, Makefile yaratish', '2-qadam'], ['make', 'yigʻish', '3-qadam'], ['sudo make install', '/usr/local ga oʻrnatish', '4-qadam'], ['--prefix=$HOME/.local', 'oʻzingizga oʻrnatish', 'sudo siz']] },
      examples: [
        { title: 'Manbalarni yuklab olish', cmd: 'wget -q ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz && tar tzf greet-1.0.tar.gz', out: 'greet-1.0/configure', note: 'tar t — ochmasdan mazmunini koʻrish.' },
      ],
      confuse: [
        { a: ['make', 'manba katalogida yigʻadi'], b: ['make install', 'tizimga koʻchiradi'], rule: 'sudo faqat install uchun kerak.' },
        { a: ['/usr/bin', 'paketlardan (apt) dasturlar'], b: ['/usr/local/bin', 'qoʻlda oʻrnatilganlar'], rule: 'Aralashtirmang: apt make install haqida bilmaydi.' },
      ],
      errors: [
        { msg: 'configure: error: no acceptable C compiler found in $PATH', why: 'gcc oʻrnatilmagan: sudo apt install build-essential.' },
        { msg: "cp: cannot create regular file '/usr/local/bin/greet': Permission denied", why: 'make install sudo siz bajarilgan. Yoki --prefix=$HOME/.local dan foydalaning.' },
        { msg: 'make: *** No targets specified and no makefile found.  Stop.', why: './configure unutilgan: Makefile hali yaratilmagan.' },
      ],
      quiz: [{ q: './configure nimani yaratadi?', options: ['Dasturni', 'Tizimingizga mos Makefile ni', 'Arxivni', '.deb paketini'], answer: 1, why: 'Keyin Makefile boʻyicha make ishlaydi.' }],
      tasks: [
        term('s23-4-1', 'repeat', 'Manbalarni yuklab oling: ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz', { files: CX, checks: [{ cmd: 'wget|curl' }, { file: '/home/learner/greet-1.0.tar.gz', exists: true }], hints: ['wget ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz'], solution: ['wget ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz'] }),
        term('s23-4-2', 'do', 'greet-1.0.tar.gz ni oching, manba katalogiga oʻting va README ni oʻqing.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, checks: [{ cwd: '/home/learner/greet-1.0' }, { cmd: '(cat|less|more)\\s+README' }, { out: 'sudo make install' }], hints: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0; cat README'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', 'cat README'] }),
        term('s23-4-3', 'fix', 'configure kompilyator yoʻqligidan shikoyat qilyapti. Kerakli paketni oʻrnating va ./configure ni takrorlang.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, broken: 'tar xzf greet-1.0.tar.gz; cd greet-1.0; ./configure', checks: [{ pkg: 'build-essential' }, { file: '/home/learner/greet-1.0/Makefile', exists: true }], hints: ['sudo apt install build-essential', 'cd greet-1.0 (agar hali u yerda boʻlmasangiz) va ./configure'], solution: ['tar xzf greet-1.0.tar.gz', 'sudo apt install build-essential', 'cd greet-1.0', './configure'] }),
        term('s23-4-4', 'do', 'Arxivni oching, ./configure va make ni bajaring. Yigʻilgan dasturni manba katalogidan ishga tushiring.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, pkgs: B, checks: [{ file: '/home/learner/greet-1.0/greet', exists: true }, { last: '^\\*\\*\\* greet 1\\.0 \\*\\*\\*\\nWelcome to Linux!$' }], hints: ['tar xzf greet-1.0.tar.gz; cd greet-1.0', './configure; make; ./greet'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', './configure', 'make', './greet'] }),
        pick('s23-4-5', 'predict', 'sudo siz make install «Permission denied» dedi. Nega?', ['Dastur yigʻilmagan', '/usr/local/bin egasi root', 'Makefile yoʻq', 'Arxiv notoʻgʻri'], 1, 'Tizim kataloglariga faqat root yoza oladi.'),
        term('s23-4-6', 'do', 'greet ni tizimga (/usr/local/bin ga) oʻrnating va uni oddiygina nomi bilan ishga tushiring.', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, pkgs: B, checks: [{ file: '/usr/local/bin/greet', exists: true }, { cmd: '^\\s*greet\\s*$' }, { last: 'Welcome' }], hints: ['tar xzf greet-1.0.tar.gz; cd greet-1.0; ./configure; make', 'sudo make install', 'greet'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', './configure', 'make', 'sudo make install', 'greet'] }),
        term('s23-4-7', 'do', 'greet ni root huquqlarisiz, ~/.local ga oʻrnating (configure ning --prefix kaliti).', { files: { ...CX, '/home/learner/greet-1.0.tar.gz': TGZ }, pkgs: B, checks: [{ cmd: '--prefix=' }, { file: '/home/learner/.local/bin/greet', exists: true }, { file: '/usr/local/bin/greet', exists: false }], hints: ['./configure --prefix=$HOME/.local', 'make install (sudo siz)'], solution: ['tar xzf greet-1.0.tar.gz', 'cd greet-1.0', './configure --prefix=$HOME/.local', 'make install'] }),
        pick('s23-4-8', 'choose', 'Manbadan oʻrnatish qadamlari qaysi tartibda bajariladi?', ['make → ./configure → make install', './configure → make → sudo make install', 'sudo make install → make', 'tar → make install'], 1, 'Tizimni tekshirish → yigʻish → oʻrnatish.'),
      ],
    },
  ],
  scenario: {
    title: 'Oʻz yigʻishimiz',
    intro: 'Hamkasbingiz greet manbalariga havola yubordi. Dasturni yigʻing va oʻrnating, tizimda hech narsani buzmang.',
    files: CX,
    steps: [
      { goal: 'Yigʻish vositalarini oʻrnating.', checks: [{ pkg: 'build-essential' }], hint: 'sudo apt install build-essential', solution: ['sudo apt install build-essential'] },
      { goal: 'ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz ni yuklab oling va oching.', checks: [{ file: '/home/learner/greet-1.0/configure', exists: true }], hint: 'wget …; tar xzf greet-1.0.tar.gz', solution: ['wget ftp://ftp.example.org/pub/greet/greet-1.0.tar.gz', 'tar xzf greet-1.0.tar.gz'] },
      { goal: 'Yigʻishni ~/.local ga oʻrnatish uchun tayyorlang va dasturni yigʻing.', checks: [{ file: '/home/learner/greet-1.0/Makefile', has: 'PREFIX = /home/learner/.local' }, { file: '/home/learner/greet-1.0/greet', exists: true }], hint: 'cd greet-1.0; ./configure --prefix=$HOME/.local; make', solution: ['cd greet-1.0', './configure --prefix=$HOME/.local', 'make'] },
      { goal: '~/.local/bin/greet ni oʻrnating va ishga tushiring.', checks: [{ file: '/home/learner/.local/bin/greet', exists: true }, { last: 'Welcome to Linux!' }], hint: 'make install; ~/.local/bin/greet', solution: ['make install', '~/.local/bin/greet'] },
      { goal: 'Manba katalogidagi oraliq yigʻish fayllarini oʻzingizdan keyin tozalang.', checks: [{ cmd: 'make\\s+clean' }, { file: '/home/learner/greet-1.0/main.o', exists: false }], hint: 'make clean', solution: ['make clean'] },
    ],
  },
}
