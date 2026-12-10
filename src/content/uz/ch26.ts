import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HEAD = '#!/bin/bash\n# sys_info_page: tizim haqidagi maʼlumotlar sahifasi\nTITLE="Tizim haqida maʼlumot: $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Yaratilgan vaqt: $CURRENT_TIME, foydalanuvchi: $USER"\n\n'
const stub = (f: string) => `${f} () {\n\techo "${f} funksiyasi bajarildi."\n\treturn\n}\n\n`
const real = (f: string, h: string, cmd: string) => `${f} () {\n\tcat <<- _EOF_\n\t\t<h2>${h}</h2>\n\t\t<pre>${cmd}</pre>\n\t\t_EOF_\n\treturn\n}\n\n`
const UP = real('report_uptime', 'Tizimning ishlash vaqti', '$(uptime)')
const DISK = real('report_disk_space', 'Disklardagi joy', '$(df -h)')
const HOME = real('report_home_space', 'Uy katalogidagi joy', '$(du -sh $HOME)')
const PAGE = 'cat << _EOF_\n<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t\t$(report_uptime)\n\t\t$(report_disk_space)\n\t\t$(report_home_space)\n\t</body>\n</html>\n_EOF_\n'
const V5 = HEAD + stub('report_uptime') + stub('report_disk_space') + stub('report_home_space') + PAGE
const V6a = HEAD + UP + stub('report_disk_space') + stub('report_home_space') + PAGE
const V6b = HEAD + UP + DISK + stub('report_home_space') + PAGE
const V6 = HEAD + UP + DISK + HOME + PAGE
const BIN = '/home/learner/bin/sys_info_page'
const PX = (v: string): FsSpec => ({ ...SANDBOX, [BIN]: { c: v, x: true } })

const LOCALS = '#!/bin/bash\n# local-vars: lokal oʻzgaruvchilar namunasi\nfoo=0 # global oʻzgaruvchi foo\n\nfunct_1 () {\n    local foo # funct_1 uchun lokal foo\n    foo=1\n    echo "funct_1: foo = $foo"\n}\n\nfunct_2 () {\n    local foo # funct_2 uchun lokal foo\n    foo=2\n    echo "funct_2: foo = $foo"\n}\n\necho "global: foo = $foo"\nfunct_1\necho "global: foo = $foo"\nfunct_2\necho "global: foo = $foo"\n'
const RENAME = '#!/bin/bash\nname="hisobot"\n\nmake_title () {\n    name="$1"\n    echo "Sarlavha: $name"\n}\n\nmake_title "Savdo"\necho "Fayl: $name.txt"\n'
const ORDER = '#!/bin/bash\n# order: funksiyalarni aniqlash tartibi\nreport\n\nreport () {\n    echo "Hisobot tayyor"\n}\n'
const ORDER_OK = '#!/bin/bash\n# order: funksiyalarni aniqlash tartibi\nreport () {\n    echo "Hisobot tayyor"\n}\n\nreport\n'
const FX: FsSpec = {
  ...SANDBOX,
  '/home/learner/local_vars': { c: LOCALS, x: true },
  '/home/learner/rename.sh': { c: RENAME, x: true },
  '/home/learner/order.sh': { c: ORDER, x: true },
}

export const ch26: Chapter = {
  id: 26, book: 'shotts', title: 'Yuqoridan pastga loyihalash', ref: { url: BOOK },
  summary: 'Katta vazifani qadamlarga, qadamlarni funksiyalarga ajratamiz. Funksiyalarni eʼlon qilish va chaqirish, stublar, lokal oʻzgaruvchilar; sys_info_page loyihasini davom ettiramiz.',
  polygon: { files: { ...FX, [BIN]: { c: V6, x: true } } },
  topics: [
    {
      id: 'functions',
      title: 'Funksiyalar',
      lead: 'Doʻkonga qanday boriladi? Chiqish, yetib borish, sotib olish, qaytish. Har bir qadamni yana batafsil yozish mumkin. Skriptlar ham shunday yoziladi: yuqorida katta qadamlar, har bir qadam esa alohida funksiya.',
      model: [
        '**Yuqoridan pastga loyihalash**: avval vazifaning katta qadamlarini sanab chiqamiz, keyin har birini batafsil yozamiz. Skriptda qadam — bu **funksiya**: nomi bor kod boʻlagi, uni buyruq kabi nomi bilan chaqiriladi.',
        'Ikkita teng shakl bor: `nom () { buyruqlar; }` va `function nom { buyruqlar; }`. `{` dan keyin boʻshliq kerak, `}` oldidan nuqtali vergul yoki yangi satr kerak.',
        'Funksiyani chaqirishdan **oldin eʼlon qilish** kerak: bash skriptni yuqoridan pastga oʻqiydi, shuning uchun taʼrifdan oldingi chaqiruv «command not found» beradi. Shu sababli funksiyalar boshida, asosiy kod esa pastda yoziladi.',
        'Funksiya ichida uning argumentlari `$1`, `$2`… koʻrinishida, xuddi skriptdagidek. `return [N]` funksiyani N kodi bilan tugatadi (sukut boʻyicha oxirgi buyruqning kodi bilan). Matnli natijani funksiya chop etadi, chaqiruvchi uni `$(funksiya)` bilan oladi.',
        '**Stub** — hozircha faqat oʻzi chaqirilganini bildiradigan funksiya. Stublari bor skript allaqachon ishlaydi, uni funksiyalar boʻyicha birma-bir toʻldirib, har qadamdan keyin tekshirish mumkin.',
        '`declare -F` shell funksiyalarining roʻyxatini beradi, `declare -f nom` va `type nom` taʼrifni koʻrsatadi.',
      ],
      syntax: { synopsis: 'nom () { buyruqlar; return [N]; }   ·   function nom { … }   ·   nom arg1 arg2', options: [['f () { …; }', 'eʼlon qilish', 'skriptning boshida'], ['f arg', 'chaqirish', 'buyruq kabi'], ['$1 $# "$@"', 'funksiya argumentlari', 'funksiya ichida'], ['return 1', 'kod bilan chiqish', 'xato signali'], ['x=$(f)', 'natijani olish', 'funksiya natijasi'], ['declare -F', 'funksiyalar roʻyxati', 'nima eʼlon qilingan']] },
      examples: [
        { title: 'Argumentli funksiya', cmd: 'greet () { echo "Salom, $1!"; }; greet Aziza', out: 'Salom, Aziza!', note: '$1 — funksiyaning birinchi argumenti.' },
        { title: 'Funksiya taʼrifi', cmd: 'greet () { echo "Salom, $1!"; }; type greet', out: 'greet is a function', note: 'type funksiya tanasini ham koʻrsatadi.' },
      ],
      confuse: [
        { a: ['return N', 'tugash kodi (0–255)'], b: ['echo matn', 'matnli natija'], rule: 'Maʼlumotni funksiya chop etadi, muvaffaqiyatni esa kod bilan bildiradi.' },
        { a: ['exit', 'butun skriptni tugatadi'], b: ['return', 'funksiyani tugatadi'], rule: 'Funksiyada return ishlatiladi.' },
      ],
      errors: [{ msg: 'order.sh: line 3: report: command not found', why: 'Funksiya eʼlon qilinishidan oldin chaqirilgan.' }, { msg: "syntax error near unexpected token `}'", why: '} oldida ; yoʻq: f () { echo hi }.' }],
      quiz: [{ q: 'Funksiyalarning stublarini nega yozishadi?', options: ['Skript tezroq ishlashi uchun', 'Funksiyalar tayyor boʻlmaguncha skriptni qadamma-qadam tekshirish uchun', 'Buni bash talab qiladi', 'Izohlar uchun'], answer: 1, why: 'Karkas darhol ishlaydi, uni asta-sekin toʻldiramiz.' }],
      tasks: [
        term('s26-1-1', 'repeat', '«Funksiyadan salom» deb chop etadigan hello funksiyasini eʼlon qiling va uni chaqiring.', { files: FX, checks: [{ cmd: 'hello\\s*\\(\\)\\s*\\{|function\\s+hello' }, { last: '^Funksiyadan salom$' }], hints: ['hello () { echo "Funksiyadan salom"; }', 'hello'], solution: ['hello () { echo "Funksiyadan salom"; }', 'hello'] }),
        term('s26-1-2', 'do', 'today funksiyasini function kalit soʻzi bilan eʼlon qiling: u date +%F sanasini chop etadi. Uni chaqiring.', { files: FX, checks: [{ cmd: 'function\\s+today' }, { last: '^\\d{4}-\\d\\d-\\d\\d$' }], hints: ['function today { date +%F; }', 'today'], solution: ['function today { date +%F; }', 'today'] }),
        term('s26-1-3', 'do', 'Argumentli greet funksiyasini yozing: greet Aziza «Salom, Aziza!» deb chop etadi. Uni Bobur uchun chaqiring.', { files: FX, checks: [{ cmd: '\\$1' }, { last: '^Salom, Bobur!$' }], hints: ['greet () { echo "Salom, $1!"; }', 'greet Bobur'], solution: ['greet () { echo "Salom, $1!"; }', 'greet Bobur'] }),
        term('s26-1-4', 'fix', 'order.sh «command not found» xatosi bilan toʻxtayapti. Uni muharrirda oching va report chaqiruvini funksiya taʼrifidan keyinga koʻchiring.', { files: FX, broken: './order.sh', editResult: ORDER_OK, checks: [{ file: '/home/learner/order.sh', re: '\\}\\n\\nreport\\n$' }, { last: '^Hisobot tayyor$' }], hints: ['nano order.sh', './order.sh'], solution: ['nano order.sh', './order.sh'] }),
        pick('s26-1-5', 'predict', 'f () { echo a; return 3; echo b; }; f; echo $? — nima chiqadi?', ['a b 0', 'a 3', 'a b 3', '3'], 1, 'return funksiyani 3 kodi bilan tugatadi.'),
        term('s26-1-6', 'do', 'isroot funksiyasi faqat $USER root boʻlsagina muvaffaqiyat qaytaradi ([ ] orqali). Uni chaqiring va tugash kodini chiqaring.', { files: FX, checks: [{ cmd: 'isroot\\s*\\(\\)' }, { cmd: 'echo\\s+\\$\\?' }, { last: '^1$' }], hints: ['isroot () { [ "$USER" = root ]; }', 'isroot; echo $?'], solution: ['isroot () { [ "$USER" = root ]; }', 'isroot; echo $?'] }),
        term('s26-1-7', 'do', 'greet funksiyasini (istalgan) eʼlon qiling, shellning barcha funksiyalari roʻyxatini chiqaring, keyin greet taʼrifini koʻrsating.', { files: FX, checks: [{ cmd: 'declare\\s+-F' }, { out: '^declare -f greet$' }, { out: '^greet \\(\\) $' }], hints: ['greet () { echo hi; }', 'declare -F', 'declare -f greet (yoki type greet)'], solution: ['greet () { echo hi; }', 'declare -F', 'declare -f greet'] }),
        pick('s26-1-8', 'choose', 'Funksiya chaqiruvchi kodga hisobot satrini qaytarishi kerak. Qanday qilish toʻgʻri?', ['return "hisobot"', 'echo "hisobot", chaqirish esa r=$(f)', 'exit "hisobot"', 'export hisobot'], 1, 'return faqat 0–255 oraligʻidagi sonni qabul qiladi.'),
        term('s26-1-9', 'do', 'Argumentning kvadratini ($(( )) orqali) chop etadigan square funksiyasini yozing va square 12 ni R oʻzgaruvchisiga saqlang. R ni chiqaring.', { files: FX, checks: [{ cmd: 'R=\\$\\(square' }, { var: 'R', eq: '144' }, { last: '^144$' }], hints: ['square () { echo $(( $1 * $1 )); }', 'R=$(square 12); echo $R'], solution: ['square () { echo $(( $1 * $1 )); }', 'R=$(square 12)', 'echo $R'] }),
      ],
    },
    {
      id: 'local-vars',
      title: 'Lokal oʻzgaruvchilar',
      lead: 'Funksiya asosiy koddagi bilan bir xil nomli oʻzgaruvchini oʻzgartirib yubordi, va qayerdadir uzoqda hamma narsa buzildi. Funksiyalar bir-biriga xalaqit bermasligi uchun ularning oʻz, lokal oʻzgaruvchilari bor.',
      model: [
        'Skriptning oʻzgaruvchilari **global**: funksiya ularni koʻradi va oʻzgartira oladi. Bu sozlamalar uchun qulay, lekin vaqtinchalik qiymatlar uchun xavfli.',
        'Funksiya ichidagi `local nom` (yoki `local nom=qiymat`) **lokal** oʻzgaruvchi yaratadi: u faqat funksiya ishlayotgan paytdagina mavjud boʻladi va bir xil nomli global oʻzgaruvchini **yopib turadi**. Funksiyadan chiqqach global oʻzgaruvchi yana koʻrinadi, qiymati oʻzgarmagan holda.',
        'Qoida: funksiyaga faqat ish paytida kerak boʻlgan hamma narsani `local` deb eʼlon qiling. Shunda funksiyani boshqa skriptlarga xotirjam koʻchirish mumkin.',
        '`local` funksiyadan tashqarida xato beradi: «local: can only be used in a function».',
      ],
      syntax: { synopsis: 'f () { local x; local y=qiymat; … }', options: [['local x', 'lokal oʻzgaruvchini eʼlon qilish', 'vaqtinchalik qiymatlar'], ['local x=5', 'eʼlon qilish va qiymat berish', 'bir vaqtda'], ['x=5 (funksiyada)', 'globalni oʻzgartirish', 'ataylab qiling!'], ['local funksiyadan tashqarida', 'xato', '—']] },
      examples: [
        { title: 'Namuna', cmd: './local_vars', out: 'global: foo = 0', note: 'Funksiyalar oʻzlarining foo sini oʻzgartirdi, global foo 0 boʻlib qoldi.' },
      ],
      confuse: [{ a: ['funksiyadagi x=1', 'global x ni oʻzgartiradi'], b: ['local x=1', 'oʻzining x i, global tegilmagan'], rule: 'Sukut boʻyicha local ishlating.' }],
      errors: [{ msg: 'bash: local: can only be used in a function', why: 'local faqat funksiyalar ichida ishlaydi.' }],
      quiz: [{ q: 'Global x=0. Funksiya f () { x=5; }. f chaqirilgandan keyin x nimaga teng?', options: ['0', '5', 'Boʻsh', 'Xato'], answer: 1, why: 'local boʻlmagani uchun funksiya global x ni oʻzgartirdi.' }],
      tasks: [
        term('s26-2-1', 'repeat', 'local_vars ni ishga tushiring va global foo oʻzgaradimi, koʻring.', { files: FX, checks: [{ cmd: 'local_vars' }, { last: '^global: foo = 0\\nfunct_1: foo = 1\\nglobal: foo = 0\\nfunct_2: foo = 2\\nglobal: foo = 0$' }], hints: ['./local_vars'], solution: ['./local_vars'] }),
        pick('s26-2-2', 'predict', 'funct_1 dan local foo satri olib tashlansa, ikkinchi «global: foo = …» satri nimani chiqaradi?', ['0', '1', '2', 'Boʻsh'], 1, 'funct_1 global foo ni 1 ga oʻzgartiradi.'),
        term('s26-2-3', 'fix', 'rename.sh «Fayl: hisobot.txt» deb chop etishi kerak, lekin funksiya name oʻzgaruvchisini buzyapti. Funksiya ichidagi name ni lokal qiling va ishga tushiring.', { files: FX, broken: './rename.sh', checks: [{ file: '/home/learner/rename.sh', has: 'local name=' }, { last: '^Sarlavha: Savdo\\nFayl: hisobot\\.txt$' }], hints: ["sed -i 's/^    name=/    local name=/' rename.sh", './rename.sh'], solution: ["sed -i 's/^    name=/    local name=/' rename.sh", './rename.sh'] }),
        term('s26-2-4', 'do', 'Hisoblagich yarating: global COUNT=0 va uni 1 ga oshiradigan inc funksiyasi (local siz). inc ni ikki marta chaqiring va COUNT ni chiqaring.', { files: FX, checks: [{ cmd: 'inc\\s*\\(\\)' }, { var: 'COUNT', eq: '2' }, { last: '^2$' }], hints: ['COUNT=0', 'inc () { COUNT=$((COUNT + 1)); }', 'inc; inc; echo $COUNT'], solution: ['COUNT=0', 'inc () { COUNT=$((COUNT + 1)); }', 'inc; inc; echo $COUNT'] }),
        term('s26-2-5', 'do', 'sum funksiyasi ikki argumentni lokal s oʻzgaruvchisida qoʻshib, uni chop etadi. sum 2 3 ni chiqaring, keyin s oʻzgaruvchisi tashqarida yoʻqligiga ishonch hosil qiling (echo "[$s]").', { files: FX, checks: [{ cmd: 'local\\s+s=' }, { out: '^5$' }, { last: '^\\[\\]$' }], hints: ['sum () { local s=$(( $1 + $2 )); echo $s; }', 'sum 2 3', 'echo "[$s]"'], solution: ['sum () { local s=$(( $1 + $2 )); echo $s; }', 'sum 2 3', 'echo "[$s]"'] }),
        pick('s26-2-6', 'predict', 'Terminalning oʻzida yozilgan local x=1 buyrugʻi nimani chiqaradi?', ['Hech narsa', 'bash: local: can only be used in a function', 'x=1', '1'], 1, 'local faqat funksiyalarda ishlaydi.'),
        pick('s26-2-7', 'choose', 'Funksiya sikl uchun vaqtinchalik i oʻzgaruvchisidan foydalanadi. Uni qanday eʼlon qilasiz?', ['i=0', 'local i=0', 'export i=0', 'declare -r i=0'], 1, 'Vaqtinchalik qiymat — local.'),
        term('s26-2-8', 'do', 'Global msg=global oʻzgaruvchisini va show funksiyasini yarating: uning ichida local msg=lokal va echo $msg. show ni chaqiring, keyin echo $msg ni bajaring.', { files: FX, checks: [{ cmd: 'local\\s+msg=' }, { out: '^lokal$' }, { last: '^global$' }], hints: ['msg=global', 'show () { local msg=lokal; echo $msg; }', 'show; echo $msg'], solution: ['msg=global', 'show () { local msg=lokal; echo $msg; }', 'show; echo $msg'] }),
      ],
    },
    {
      id: 'sys-info-funcs',
      title: 'Loyiha: sys_info_page dagi funksiyalar',
      lead: 'Sahifaga uchta boʻlim qoʻshamiz: tizimning ishlash vaqti, disklardagi joy va uy katalogidagi joy. Avval stublar bilan, keyin ularni toʻldiramiz.',
      model: [
        '1-qadam: sahifa tanasiga `$(report_uptime)`, `$(report_disk_space)`, `$(report_home_space)` chaqiruvlarini, here-hujjat ustiga esa uchta **stub** qoʻshamiz. Skript ishlaydi va barcha funksiyalar chaqirilayotganini koʻrsatadi.',
        '2-qadam: birma-bir toʻldiramiz. Har bir funksiya HTML ning bir boʻlagini oʻzining `cat <<- _EOF_` here-hujjati bilan chop etadi. `<<-` funksiya ichida matnni tabulyatsiya bilan surib yozishga imkon beradi.',
        'report_uptime — `$(uptime)`, report_disk_space — `$(df -h)`, report_home_space — `$(du -sh $HOME)`. Buyruqlar natijasini tekislash saqlanishi uchun `<pre>` ichiga joylaymiz.',
        'Har qadamdan keyin skriptni ishga tushiring. Bitta funksiyadagi xato oʻnta oʻzgarish ichida yoʻqolib ketmaydi.',
      ],
      syntax: { synopsis: 'f () { cat <<- _EOF_ … _EOF_; return; }   ·   $(f) sahifa ichida', options: [['$(report_uptime)', 'funksiya natijasini qoʻyish', 'shablonga'], ['<<- _EOF_', 'tabulyatsiyali here-hujjat', 'funksiyalar ichida'], ['<pre>$(cmd)</pre>', 'buyruq natijasi oʻz holicha', 'df jadvallari']] },
      examples: [
        { title: 'Tayyor sahifa', cmd: 'sys_info_page | grep "<h2>"', out: '<h2>Tizimning ishlash vaqti</h2>', note: 'Uchta boʻlim — uchta funksiya.' },
      ],
      confuse: [{ a: ['$(report_uptime)', 'natijani qoʻyadi'], b: ['report_uptime', 'shunchaki chaqirish (here-hujjat ichida bu matn!)'], rule: 'Sahifa matnida faqat $(…) ishlatiladi.' }],
      errors: [{ msg: 'line 39: report_uptim: command not found', why: 'Funksiyani chaqirishda nomi xato yozilgan.' }],
      quiz: [{ q: 'df -h natijasini nega <pre> ichiga qoʻyishadi?', options: ['Shunday qisqaroq', 'Brauzer boʻshliqlar va satr uzilishlarini saqlashi uchun', 'Aks holda df ishlamaydi', 'Rang uchun'], answer: 1, why: '<pre> — preformatted text, yaʼni oldindan formatlangan matn.' }],
      tasks: [
        term('s26-3-1', 'repeat', 'sys_info_page ni stublar bilan ishga tushiring va uchala funksiya chaqirilayotganiga ishonch hosil qiling.', { files: PX(V5), checks: [{ out: 'report_uptime funksiyasi bajarildi\\.' }, { out: 'report_home_space funksiyasi bajarildi\\.' }], hints: ['sys_info_page'], solution: ['sys_info_page'] }),
        term('s26-3-2', 'do', 'report_uptime ni toʻldiring: <<- here-hujjati ichida <h2>Tizimning ishlash vaqti</h2> va <pre>$(uptime)</pre>. Ishga tushiring.', { files: PX(V5), editResult: V6a, checks: [{ file: BIN, has: '<pre>$(uptime)</pre>' }, { out: '<h2>Tizimning ishlash vaqti</h2>' }, { out: '<pre> \\d\\d:\\d\\d:\\d\\d up' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s26-3-3', 'do', 'report_disk_space ni toʻldiring: <h2>Disklardagi joy</h2> va <pre>$(df -h)</pre>. Ishga tushiring.', { files: PX(V6a), editResult: V6b, checks: [{ file: BIN, has: '$(df -h)' }, { out: '<pre>Filesystem' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s26-3-4', 'do', 'report_home_space ni toʻldiring: <h2>Uy katalogidagi joy</h2> va <pre>$(du -sh $HOME)</pre>. Ishga tushiring.', { files: PX(V6b), editResult: V6, checks: [{ file: BIN, has: '$(du -sh $HOME)' }, { out: '<pre>\\d+K\\s+/home/learner</pre>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        pick('s26-3-5', 'predict', 'Sahifa shablonida report_uptime $( ) siz yozildi. Sahifada nima paydo boʻladi?', ['Ishlash vaqti', '«report_uptime» matni', 'Xato', 'Boʻsh'], 1, 'Here-hujjat ichida bu shunchaki matn.'),
        term('s26-3-6', 'fix', 'Sahifa disklar boʻlimi oʻrniga «command not found» deb yozyapti. Chaqiruvdagi xato yozilgan nomni toping va tuzating.', { files: PX(V6.replace('$(report_disk_space)', '$(report_disk_spase)')), broken: 'sys_info_page', checks: [{ file: BIN, has: '$(report_disk_space)' }, { out: '<h2>Disklardagi joy</h2>' }], hints: ['grep -n report_disk ~/bin/sys_info_page', "sed -i 's/report_disk_spase/report_disk_space/' ~/bin/sys_info_page"], solution: ["sed -i 's/report_disk_spase/report_disk_space/' ~/bin/sys_info_page", 'sys_info_page'] }),
        term('s26-3-7', 'do', 'Skriptda nechta funksiya eʼlon qilinganini sanang: «nom () {» koʻrinishidagi satrlarni toping (grep -c).', { files: PX(V6), checks: [{ cmd: 'grep\\s+-c' }, { last: '^3$' }], hints: ["grep -c '() {' ~/bin/sys_info_page"], solution: ["grep -c '() {' ~/bin/sys_info_page"] }),
        term('s26-3-8', 'do', 'Tayyor sahifani ~/public_html/index.html ga saqlang va undagi <h2> boʻlimlarini sanang.', { files: PX(V6), checks: [{ file: '/home/learner/public_html/index.html', has: '<h2>Uy katalogidagi joy</h2>' }, { last: '^3$' }], hints: ['mkdir -p ~/public_html; sys_info_page > ~/public_html/index.html', 'grep -c "<h2>" ~/public_html/index.html'], solution: ['mkdir -p ~/public_html', 'sys_info_page > ~/public_html/index.html', 'grep -c "<h2>" ~/public_html/index.html'] }),
      ],
    },
  ],
  scenario: {
    title: 'Ertalabki xulosa',
    intro: 'Administrator har kuni ertalab sanani, diskning bandligini va vazifalar roʻyxatini koʻradi. Buni funksiyalardan iborat bitta skript bilan qiling.',
    files: SANDBOX,
    steps: [
      { goal: 'Uchta funksiyali ~/bin/morning yarating: show_date («Bugun: $(date +%F)» chop etadi), show_disk (local used ichida df -h / | tail -1 | awk \'{print $5}\' dan foizni oladi, «Disk band: $used» chop etadi), show_tasks («Vazifalar: $(wc -l < ~/Documents/todo.txt)»). Pastda uchalasining chaqiruvi bor.', checks: [{ file: '/home/learner/bin/morning', re: 'show_disk ?\\(\\) ?\\{' }, { file: '/home/learner/bin/morning', has: 'local used' }, { file: '/home/learner/bin/morning', re: '\\nshow_date\\nshow_disk\\nshow_tasks\\n' }], hint: "mkdir -p ~/bin; cat > ~/bin/morning <<'EOF' … EOF", solution: ["mkdir -p ~/bin", "cat > ~/bin/morning <<'EOF'\n#!/bin/bash\n# morning: ertalabki xulosa\nshow_date () {\n    echo \"Bugun: $(date +%F)\"\n}\n\nshow_disk () {\n    local used\n    used=$(df -h / | tail -1 | awk '{print $5}')\n    echo \"Disk band: $used\"\n}\n\nshow_tasks () {\n    echo \"Vazifalar: $(wc -l < ~/Documents/todo.txt)\"\n}\n\nshow_date\nshow_disk\nshow_tasks\nEOF"] },
      { goal: 'Skriptni bajariladigan qiling va nomi bilan ishga tushiring.', checks: [{ last: '^Bugun: \\d{4}-\\d\\d-\\d\\d\\nDisk band: 26%\\nVazifalar: 2$' }], hint: 'chmod +x ~/bin/morning; morning', solution: ['chmod +x ~/bin/morning', 'morning'] },
      { goal: 'used oʻzgaruvchisi funksiyadan «sizib chiqmaganiga» ishonch hosil qiling: skriptni source orqali bajaring va "[$used]" ni chiqaring.', checks: [{ cmd: '^\\s*(source|\\.)\\s' }, { last: '^\\[\\]$' }], hint: 'source ~/bin/morning; echo "[$used]"', solution: ['source ~/bin/morning', 'echo "[$used]"'] },
    ],
  },
}
