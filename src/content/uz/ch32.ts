import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const POSIT = '#!/bin/bash\n# posit-param: pozitsion parametrlarni chiqarish\necho "\nArgumentlar soni: $#\n\\$0 = $0\n\\$1 = $1\n\\$2 = $2\n\\$3 = $3\n"\n'
const FILE_INFO = `#!/bin/bash
# file_info: fayl haqida qisqacha maʼlumot
PROGNAME="$(basename "$0")"

if [[ -e "$1" ]]; then
    echo -e "\\nFayl turi:"
    file "$1"
    echo -e "\\nFayl holati:"
    stat "$1"
else
    echo "$PROGNAME: foydalanish: $PROGNAME fayl" >&2
    exit 1
fi
`
const LISTARGS = '#!/bin/bash\n# listargs: argumentlarni shift orqali birma-bir koʻrib chiqish\ncount=1\nwhile [[ $# -gt 0 ]]; do\n    echo "Argument $count = $1"\n    count=$((count + 1))\n    shift\ndone\n'
const GREETOPT = `#!/bin/bash
# greetopt: kalitlarni getopts buyrugʻi bilan tahlil qilish
name="dunyo"
upper=
while getopts "n:uh" opt; do
    case $opt in
        n) name=$OPTARG ;;
        u) upper=1 ;;
        h) echo "Foydalanish: greetopt [-n nom] [-u]"; exit 0 ;;
        *) exit 1 ;;
    esac
done
msg="Salom, $name!"
[[ -n $upper ]] && msg=\${msg^^}
echo "$msg"
`

const PAGE = `#!/bin/bash
# sys_info_page: tizim haqida maʼlumotli sahifa
PROGNAME="$(basename "$0")"
TITLE="$HOSTNAME tizimi haqida maʼlumot"
CURRENT_TIME="$(date +"%x %r %Z")"
TIMESTAMP="$USER foydalanuvchisi tomonidan $CURRENT_TIME da yaratilgan"

report_uptime () {
\tcat <<- _EOF_
\t\t<h2>Tizimning ishlash vaqti</h2>
\t\t<pre>$(uptime)</pre>
\t\t_EOF_
\treturn
}

report_disk_space () {
\tcat <<- _EOF_
\t\t<h2>Disklardagi joy</h2>
\t\t<pre>$(df -h)</pre>
\t\t_EOF_
\treturn
}

report_home_space () {
\tcat <<- _EOF_
\t\t<h2>Uy katalogidagi joy</h2>
\t\t<pre>$(du -sh "$HOME")</pre>
\t\t_EOF_
\treturn
}

usage () {
\techo "$PROGNAME: foydalanish: $PROGNAME [-f fayl | -i]"
\treturn
}

write_html_page () {
\tcat <<- _EOF_
\t<html>
\t\t<head>
\t\t\t<title>$TITLE</title>
\t\t</head>
\t\t<body>
\t\t\t<h1>$TITLE</h1>
\t\t\t<p>$TIMESTAMP</p>
\t\t\t$(report_uptime)
\t\t\t$(report_disk_space)
\t\t\t$(report_home_space)
\t\t</body>
\t</html>
\t_EOF_
\treturn
}

# buyruqlar satri parametrlarini qayta ishlash
interactive=
filename=

while [[ -n "$1" ]]; do
\tcase "$1" in
\t\t-f | --file)        shift
\t\t                    filename="$1"
\t\t                    ;;
\t\t-i | --interactive) interactive=1
\t\t                    ;;
\t\t-h | --help)        usage
\t\t                    exit
\t\t                    ;;
\t\t*)                  usage >&2
\t\t                    exit 1
\t\t                    ;;
\tesac
\tshift
done

# interaktiv rejim
if [[ -n "$interactive" ]]; then
\tread -p "Chiqish fayli nomini kiriting: " filename
fi

# sahifani chiqarish
if [[ -n "$filename" ]]; then
\tif touch "$filename" && [[ -f "$filename" ]]; then
\t\twrite_html_page > "$filename"
\telse
\t\techo "$PROGNAME: '$filename' faylini yozib boʻlmadi" >&2
\t\texit 1
\tfi
else
\twrite_html_page
fi
`
const PAGE_BROKEN = PAGE.replace('-f | --file)        shift\n\t\t                    filename="$1"', '-f | --file)        filename="$1"')
const BIN = '/home/learner/bin/'
const PX: FsSpec = {
  ...SANDBOX,
  [BIN + 'posit-param']: { c: POSIT, x: true },
  [BIN + 'file_info']: { c: FILE_INFO, x: true },
  [BIN + 'listargs']: { c: LISTARGS, x: true },
  [BIN + 'tenth']: { c: '#!/bin/bash\n# tenth: oninchi argument\necho "$10"\n', x: true },
  [BIN + 'mk']: { c: '#!/bin/bash\n# mk: argumentlardan fayllar yaratish\ntouch $*\n', x: true },
  [BIN + 'greetopt']: { c: GREETOPT, x: true },
  [BIN + 'sys_info_page']: { c: PAGE, x: true },
}

export const ch32: Chapter = {
  id: 32, book: 'shotts', title: 'Pozitsion parametrlar', ref: { url: BOOK },
  summary: 'Skript buyruqlar satri argumentlarini oladi: $1…$9 va ${10}, $#, shift, "$@" va "$*" farqi, -f fayl koʻrinishidagi kalitlarni tahlil qilish va getopts. sys_info_page -f, -i, -h kalitlarini oladi.',
  polygon: { files: PX },
  topics: [
    {
      id: 'params',
      title: 'Argumentlarga murojaat',
      lead: 'ls -l /etc, cp a b — buyruqlar argument oladi. Bizning skriptlarimiz ham shunday qila oladi: skript nomidan keyin yozilgan hamma narsa pozitsion parametrlarga tushadi.',
      model: [
        '`$1`, `$2` … `$9` — argumentlar tartib bilan. Oninchisidan boshlab faqat figurali qavslarda yoziladi: `${10}`, `${11}`. (`$10` — bu `$1` va «0» belgisi.)',
        '`$0` — skript ishga tushirilgan nom (odatda toʻliq yoʻl). `$(basename "$0")` toza nomni beradi, xabarlar uchun qulay: «file_info: foydalanish: …».',
        '`$#` — argumentlar **soni**. Skript boshida tekshiriladi: argumentlar kerakli sondan boshqacha boʻlsa, stderr ga yordam xabari chiqariladi va `exit 1` qilinadi.',
        'Boʻshliqli argument tirnoqda uzatiladi: `posit-param "a b" c` — bu ikkita argument.',
        'Funksiyaning oʻz pozitsion parametrlari bor: uning ichida `$1` — skriptning emas, **funksiyaning** birinchi argumenti. `$0` esa skript nomicha qoladi.',
      ],
      syntax: { synopsis: '$0  $1 … $9  ${10}  $#', options: [['$1 $2 …', 'argumentlar', 'tartib bilan'], ['${10}', 'oninchi va keyingilari', 'faqat qavslarda'], ['$0', 'skript nomi', 'xabarlar'], ['$#', 'soni', 'tekshirish'], ['basename "$0"', 'yoʻlsiz nom', 'PROGNAME']] },
      examples: [
        { title: 'Pozitsion parametrlar', cmd: 'posit-param a b c', out: 'Argumentlar soni: 3', note: '$0 — skriptga yoʻl.' },
        { title: 'Argumentni tekshirish', cmd: 'file_info', out: 'file_info: foydalanish: file_info fayl', note: 'Argumentsiz — yordam xabari.' },
      ],
      confuse: [{ a: ['$10', '$1 va 0 belgisi'], b: ['${10}', 'oninchi argument'], rule: '9 dan koʻp boʻlsa — figurali qavslar.' }],
      errors: [{ msg: 'file_info: foydalanish: file_info fayl', why: 'Skript argument — fayl nomini kutyapti.' }],
      quiz: [{ q: 'posit-param "a b" c ishga tushirilganda $# da nima bor?', options: ['3', '2', '1', '0'], answer: 1, why: 'Tirnoq «a b» ni bitta argument qiladi.' }],
      tasks: [
        term('s32-1-1', 'repeat', 'posit-param ni uchta a b c argument bilan ishga tushiring.', { files: PX, checks: [{ out: '^Argumentlar soni: 3$' }, { out: '^\\$2 = b$' }], hints: ['posit-param a b c'], solution: ['posit-param a b c'] }),
        term('s32-1-2', 'do', 'posit-param ni argumentsiz ishga tushiring va $1 da nima borligini koʻring.', { files: PX, checks: [{ cmd: '^posit-param\\s*$' }, { out: '^Argumentlar soni: 0$' }], hints: ['posit-param'], solution: ['posit-param'] }),
        pick('s32-1-3', 'predict', 'posit-param "a b" c — $1 da nima boʻladi?', ['a', 'a b', '"a b"', 'c'], 1, 'Tirnoq soʻzlarni bitta argumentga birlashtiradi.'),
        term('s32-1-4', 'do', 'file_info skripti bilan data/names.txt fayli haqida maʼlumot oling.', { files: PX, checks: [{ cmd: '^file_info\\s' }, { out: '^Fayl turi:$' }, { out: 'Size: 35' }], hints: ['file_info data/names.txt'], solution: ['file_info data/names.txt'] }),
        term('s32-1-5', 'do', 'file_info ni argumentsiz ishga tushiring va tugash kodini chiqaring.', { files: PX, checks: [{ out: '^file_info: foydalanish: file_info fayl$' }, { last: '^1$' }], hints: ['file_info; echo $?'], solution: ['file_info; echo $?'] }),
        term('s32-1-6', 'do', '~/bin/hello2 skriptini yarating: «Salom, $1! Siz $2 yoshdasiz.» Uni Aziza uchun 25 yosh bilan ishga tushiring.', { files: PX, checks: [{ file: BIN + 'hello2', has: '$2' }, { last: '^Salom, Aziza! Siz 25 yoshdasiz\\.$' }], hints: ["cat > ~/bin/hello2 <<'EOF'\n#!/bin/bash\necho \"Salom, $1! Siz $2 yoshdasiz.\"\nEOF", 'chmod +x ~/bin/hello2; hello2 Aziza 25'], solution: ["cat > ~/bin/hello2 <<'EOF'\n#!/bin/bash\n# hello2 — ism va yosh boʻyicha salomlashish\necho \"Salom, $1! Siz $2 yoshdasiz.\"\nEOF", 'chmod +x ~/bin/hello2', 'hello2 Aziza 25'] }),
        term('s32-1-7', 'fix', 'tenth oninchi argumentni chiqarishi kerak, lekin «a0» chiqaryapti. Skriptni tuzating va a b c d e f g h i j argumentlari bilan ishga tushiring.', { files: PX, broken: 'tenth a b c d e f g h i j', checks: [{ file: BIN + 'tenth', has: '${10}' }, { last: '^j$' }], hints: [`sed -i 's/\\$10/\${10}/' ~/bin/tenth`], solution: [`sed -i 's/\\$10/\${10}/' ~/bin/tenth`, 'tenth a b c d e f g h i j'] }),
        pick('s32-1-8', 'choose', 'Xato xabarida skript nomini yoʻlsiz qanday olish mumkin?', ['$0', '$(basename "$0")', '$1', '$PROGNAME'], 1, 'basename kataloglarni olib tashlaydi.'),
        term('s32-1-9', 'do', 'need2 funksiyasi roppa-rosa 2 ta argument berilsa «ok» chiqaradi, aks holda stderr ga «2 ta argument kerak» deb yozadi va 1 kodini qaytaradi. Uni bitta argument bilan chaqiring.', { files: PX, checks: [{ cmd: '\\$#' }, { out: '^2 ta argument kerak$' }], hints: ['need2 () { if (( $# != 2 )); then echo "2 ta argument kerak" >&2; return 1; fi; echo ok; }', 'need2 x'], solution: ['need2 () { if (( $# != 2 )); then echo "2 ta argument kerak" >&2; return 1; fi; echo ok; }', 'need2 x'] }),
      ],
    },
    {
      id: 'shift-all',
      title: 'shift, "$@" va "$*"',
      lead: 'Nechta argument berilishi oldindan nomaʼlum. Ularni shift buyrugʻi bilan birma-bir koʻrib chiqishadi yoki "$@" orqali hammasini birdan keyingisiga uzatishadi.',
      model: [
        '`shift` parametrlarni suradi: $2 oʻrniga $1, $3 oʻrniga $2 va hokazo boʻladi; $# 1 taga kamayadi. `shift N` — birdaniga N taga. `while [[ $# -gt 0 ]]; do …; shift; done` sikli barcha argumentlarni koʻrib chiqadi.',
        '`$*` va `$@` — barcha argumentlar birdan. Ular **tirnoq ichida** farq qiladi: `"$*"` — barcha argumentlardan boʻshliq bilan tuzilgan bitta satr, `"$@"` — har bir argument berilganidek alohida soʻz.',
        'Tirnoqsiz ikkalasi ham soʻzlarga boʻlinadi: «words with spaces» uchta argumentga aylanadi. Shuning uchun argumentlarni keyingisiga `"$@"` shaklida uzatish kerak: bu deyarli doim toʻgʻri tanlov.',
        '`set -- a b c` joriy shellning pozitsion parametrlarini belgilaydi: terminalda tajriba qilish uchun qulay.',
      ],
      syntax: { synopsis: 'shift [N]   ·   "$@"   ·   "$*"   ·   set -- argumentlar', options: [['shift', '1 taga surish', 'koʻrib chiqish'], ['shift 2', 'ikkitasini tashlab yuborish', 'kalitlarni oʻtkazish'], ['"$@"', 'hammasi, har biri alohida', 'keyingisiga uzatish'], ['"$*"', 'hammasi bitta satrda', 'xabarlar'], ['set -- …', 'parametrlarni belgilash', 'tajribalar']] },
      examples: [
        { title: 'Koʻrib chiqish', cmd: 'listargs bir ikki uch', out: 'Argument 3 = uch', note: 'Siklda shift.' },
        { title: 'set --', cmd: 'set -- x y z; echo $#; shift; echo $1', out: 'y', note: 'shift dan keyin birinchi y boʻldi.' },
      ],
      confuse: [
        { a: ['"$@"', 'argumentlar berilganidek'], b: ['"$*"', 'bitta satr'], rule: 'Uzatsangiz — "$@", chiqarsangiz — "$*".' },
        { a: ['tirnoqsiz $@', 'soʻzlarga boʻlinadi'], b: ['"$@"', 'boʻlinmaydi'], rule: 'Doim tirnoqda.' },
      ],
      errors: [{ msg: '«my file.txt» oʻrniga uchta fayl yaratildi', why: 'Argumentlar tirnoqsiz $* shaklida uzatilgan.' }],
      quiz: [{ q: 'Skriptga "a b" va c berildi. "$*" nechta soʻz beradi?', options: ['1', '2', '3', '0'], answer: 0, why: '"$*" — «a b c» degan bitta satr.' }],
      tasks: [
        term('s32-2-1', 'repeat', 'listargs skripti bilan argumentlarni koʻrib chiqing: bir ikki uch.', { files: PX, checks: [{ cmd: '^listargs\\s' }, { last: '^Argument 1 = bir\\nArgument 2 = ikki\\nArgument 3 = uch$' }], hints: ['listargs bir ikki uch'], solution: ['listargs bir ikki uch'] }),
        term('s32-2-2', 'do', 'set -- x y z bilan parametrlarni belgilang, ularning sonini chiqaring, keyin 1 taga suring va $1 ni chiqaring.', { files: PX, checks: [{ cmd: 'set\\s+--' }, { out: '^3$' }, { last: '^y$' }], hints: ['set -- x y z', 'echo $#', 'shift; echo $1'], solution: ['set -- x y z', 'echo $#', 'shift; echo $1'] }),
        pick('s32-2-3', 'predict', 'set -- "word" "words with spaces"; f () { echo $#; }; f $* — nima chiqadi?', ['1', '2', '4', '0'], 2, 'Tirnoqsiz — 4 ta soʻzga boʻlinadi.'),
        term('s32-2-4', 'do', 'set -- "word" "words with spaces". cnt funksiyasi $# ni chiqaradi. Uni "$@" bilan 2 chiqadigan qilib chaqiring.', { files: PX, checks: [{ cmd: 'cnt\\s+"\\$@"' }, { last: '^2$' }], hints: ['set -- "word" "words with spaces"', 'cnt () { echo $#; }', 'cnt "$@"'], solution: ['set -- "word" "words with spaces"', 'cnt () { echo $#; }', 'cnt "$@"'] }),
        term('s32-2-5', 'fix', 'mk "my file.txt" ikkita fayl yaratadi: my va file.txt. mk skriptini tuzating va faylni qaytadan yarating.', { files: PX, broken: 'mk "my file.txt"', checks: [{ file: BIN + 'mk', has: 'touch "$@"' }, { file: '/home/learner/my file.txt', exists: true }], hints: [`sed -i 's/touch \\$\\*/touch "$@"/' ~/bin/mk`, 'mk "my file.txt"'], solution: [`sed -i 's/touch \\$\\*/touch "$@"/' ~/bin/mk`, 'mk "my file.txt"'] }),
        term('s32-2-6', 'do', 'set -- -v -q data.txt. Ikkita kalitni bitta shift buyrugʻi bilan tashlab yuboring va qolgan argumentni chiqaring.', { files: PX, checks: [{ cmd: 'shift\\s+2' }, { last: '^data\\.txt$' }], hints: ['set -- -v -q data.txt', 'shift 2; echo $1'], solution: ['set -- -v -q data.txt', 'shift 2; echo $1'] }),
        term('s32-2-7', 'do', 'Barcha argumentlarni qoʻshadigan ~/bin/sumall skriptini yarating (shift li sikl) va sumall 5 10 15 ni bajaring.', { files: PX, checks: [{ file: BIN + 'sumall', has: 'shift' }, { last: '^30$' }], hints: ["cat > ~/bin/sumall <<'EOF'\n#!/bin/bash\ntotal=0\nwhile (( $# > 0 )); do\n    (( total += $1 ))\n    shift\ndone\necho $total\nEOF", 'chmod +x ~/bin/sumall; sumall 5 10 15'], solution: ["cat > ~/bin/sumall <<'EOF'\n#!/bin/bash\n# sumall — argumentlar yigʻindisi\ntotal=0\nwhile (( $# > 0 )); do\n    (( total += $1 ))\n    shift\ndone\necho $total\nEOF", 'chmod +x ~/bin/sumall', 'sumall 5 10 15'] }),
        term('s32-2-8', 'do', 'Documents/todo.txt dagi soʻzlarni pozitsion parametrlarga aylantiring (set -- $(cat …)) va ularning sonini chiqaring.', { files: PX, checks: [{ cmd: 'set\\s+--\\s+\\$\\(' }, { last: '^5$' }], hints: ['set -- $(cat Documents/todo.txt)', 'echo $#'], solution: ['set -- $(cat Documents/todo.txt)', 'echo $#'] }),
        pick('s32-2-9', 'choose', 'Oʻram-skript oʻzining barcha argumentlarini cp buyrugʻiga oʻzgarishsiz uzatishi kerak. Qanday?', ['cp $*', 'cp "$*"', 'cp "$@"', 'cp $@'], 2, '"$@" har bir argumentni saqlaydi.'),
      ],
    },
    {
      id: 'options',
      title: 'Kalitlar: -f, -i, -h',
      lead: 'Haqiqiy utilitalar kalitlarni tushunadi: -h maʼlumotnoma uchun, -f fayl chiqish uchun. Buni sys_info_page ga oʻrgatamiz: kalitlarni tahlil qilish while, case va shift dan tuziladi.',
      model: [
        '`while [[ -n "$1" ]]; do case "$1" in … esac; shift; done` sikli birinchi argumentga qaraydi, uni qayta ishlaydi va suradi.',
        '**Qiymatli** kalit (`-f fayl`) tarmoq ichida yana bitta `shift` qiladi, shunda keyingi soʻzni olish mumkin: `-f | --file) shift; filename="$1" ;;`.',
        'Nomaʼlum kalit — `*)` tarmogʻi: `usage >&2` yordam xabari va `exit 1`. `-h` — yordam xabari stdout ga va `exit` (muvaffaqiyat).',
        'Tahlildan keyin oddiy mantiq boshlanadi: interaktiv rejim fayl nomini soʻraydi, soʻng sahifa faylga yoki ekranga yoziladi. Yozishdan oldin faylni yaratish mumkinligini tekshiramiz.',
        'Standart yordamchi — ichki **getopts** `"n:uh"`: harfdan keyingi ikki nuqta kalitning qiymati borligini bildiradi (`$OPTARG` da). U `-un Aziza` kabi yopishtirilgan kalitlarni ham tushunadi.',
      ],
      syntax: { synopsis: 'while [[ -n "$1" ]]; do case "$1" in -f) shift; f="$1" ;; … esac; shift; done', options: [['-f | --file)', 'qisqa va uzun kalit', 'sinonimlar'], ['tarmoq ichida shift', 'kalit qiymatini olish', '-f fayl'], ['usage >&2; exit 1', 'nomaʼlum kalit', 'xato'], ['getopts "n:u" opt', 'ichki tahlil', '$OPTARG']] },
      examples: [
        { title: 'Maʼlumotnoma', cmd: 'sys_info_page -h', out: 'sys_info_page: foydalanish: sys_info_page [-f fayl | -i]', note: '-h kaliti.' },
        { title: 'getopts', cmd: 'greetopt -u -n Aziza', out: 'SALOM, AZIZA!', note: 'n: — qiymatli kalit.' },
      ],
      confuse: [{ a: ['-h → exit (0)', 'maʼlumotnoma soʻraldi — muvaffaqiyat'], b: ['nomaʼlum kalit → exit 1', 'xato'], rule: 'Maʼlumotnoma — xato emas.' }],
      errors: [{ msg: "sys_info_page: '/etc/page.html' faylini yozib boʻlmadi", why: 'Katalogga huquq yoʻq yoki yoʻl mavjud emas.' }],
      quiz: [{ q: '-f | --file) tarmogʻi ichida shift nima uchun kerak?', options: ['Kalitni oʻtkazib yuborish uchun', 'Kalit qiymatiga — fayl nomiga oʻtish uchun', 'Sikldan chiqish uchun', 'Keraksiz'], answer: 1, why: 'Qiymat — keyingi soʻz.' }],
      tasks: [
        term('s32-3-1', 'repeat', 'sys_info_page maʼlumotnomasini koʻring.', { files: PX, checks: [{ cmd: 'sys_info_page\\s+(-h|--help)' }, { last: '^sys_info_page: foydalanish: sys_info_page \\[-f fayl \\| -i\\]$' }], hints: ['sys_info_page -h'], solution: ['sys_info_page -h'] }),
        term('s32-3-2', 'do', 'Sahifani -f kaliti bilan ~/page.html ga yozing.', { files: PX, checks: [{ cmd: 'sys_info_page\\s+(-f|--file)' }, { file: '/home/learner/page.html', has: '<h1>linux tizimi haqida maʼlumot</h1>' }], hints: ['sys_info_page -f ~/page.html'], solution: ['sys_info_page -f ~/page.html'] }),
        term('s32-3-3', 'do', 'sys_info_page ni nomaʼlum -x kaliti bilan ishga tushiring va tugash kodini chiqaring.', { files: PX, checks: [{ out: 'foydalanish: sys_info_page' }, { last: '^1$' }], hints: ['sys_info_page -x; echo $?'], solution: ['sys_info_page -x; echo $?'] }),
        term('s32-3-4', 'do', 'Interaktiv rejimda (-i) ishga tushiring va fayl nomi sifatida inter.html ni kiriting.', { files: PX, answers: ['inter.html'], checks: [{ cmd: 'sys_info_page\\s+(-i|--interactive)' }, { file: '/home/learner/inter.html', has: '<html>' }], hints: ['sys_info_page -i, soʻng inter.html'], solution: ['sys_info_page -i'] }),
        term('s32-3-5', 'do', 'Sahifani /etc/page.html ga yozib koʻring va xatodan himoyani kuzating.', { files: PX, checks: [{ out: "'/etc/page\\.html' faylini yozib boʻlmadi" }], hints: ['sys_info_page -f /etc/page.html'], solution: ['sys_info_page -f /etc/page.html'] }),
        term('s32-3-6', 'fix', 'sys_info_page ning bu versiyasida -f kaliti ishlamayapti: «-f out.html» foydalanish haqida yordam xabarini beradi. -f tarmogʻida filename="$1" dan oldin shift yetishmayapti. Muharrirda tuzating va sahifani out.html ga yozing.', { files: { ...PX, [BIN + 'sys_info_page']: { c: PAGE_BROKEN, x: true } }, broken: 'sys_info_page -f out.html', editResult: PAGE, checks: [{ file: BIN + 'sys_info_page', has: '--file)        shift' }, { file: '/home/learner/out.html', has: '<html>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page -f out.html'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page -f out.html'] }),
        term('s32-3-7', 'do', 'greetopt ni -u va -n Aziza kalitlari bilan ishga tushiring.', { files: PX, checks: [{ cmd: 'greetopt' }, { last: '^SALOM, AZIZA!$' }], hints: ['greetopt -u -n Aziza'], solution: ['greetopt -u -n Aziza'] }),
        pick('s32-3-8', 'choose', 'getopts "n:uh" dagi ikki nuqta nimani bildiradi?', ['n kaliti majburiy', 'n kalitining qiymati bor ($OPTARG)', 'n va u kalitlari bir-birini inkor etadi', 'Ajratuvchi'], 1, 'Ikki nuqtali harf argument kutadi.'),
        pick('s32-3-9', 'predict', 'sys_info_page -h; echo $? — qanday kod?', ['0', '1', '2', '127'], 0, '-h — raqamsiz exit, usage kodi — 0.'),
      ],
    },
  ],
  scenario: {
    title: 'Kalitli qadoqlagich',
    intro: 'pack utilitasini yarating: pack [-o arxiv] katalog… kataloglarni .tar.gz ga joylaydi. Kataloglarsiz yoki nomaʼlum kalit bilan — yordam xabari va 1 kodi.',
    files: SANDBOX,
    steps: [
      { goal: '~/bin/pack ni yarating: PROGNAME, usage funksiyasi (stderr ga), sukut boʻyicha arxiv backup.tar.gz; -o (qiymatli) va -h uchun case li while [[ $1 == -* ]] sikli; kalitlardan keyin $# = 0 boʻlsa — usage va exit 1; soʻng tar czf "$out" "$@" va «Qadoqlandi: $out, kataloglar: $#».', checks: [{ file: '/home/learner/bin/pack', has: '"$@"' }, { file: '/home/learner/bin/pack', has: 'usage' }], hint: "cat > ~/bin/pack <<'EOF' … EOF; chmod +x ~/bin/pack", solution: ['mkdir -p ~/bin', "cat > ~/bin/pack <<'EOF'\n#!/bin/bash\n# pack — kataloglarni arxivga joylash\nPROGNAME=$(basename \"$0\")\nusage () {\n    echo \"$PROGNAME: foydalanish: $PROGNAME [-o arxiv] katalog...\" >&2\n}\nout=backup.tar.gz\nwhile [[ $1 == -* ]]; do\n    case $1 in\n        -o) shift; out=$1 ;;\n        -h) usage; exit 0 ;;\n        *)  usage; exit 1 ;;\n    esac\n    shift\ndone\nif (( $# == 0 )); then\n    usage\n    exit 1\nfi\ntar czf \"$out\" \"$@\" && echo \"Qadoqlandi: $out, kataloglar: $#\"\nEOF", 'chmod +x ~/bin/pack'] },
      { goal: 'Documents va data ni docs.tar.gz ga joylang.', checks: [{ last: '^Qadoqlandi: docs\\.tar\\.gz, kataloglar: 2$' }, { file: '/home/learner/docs.tar.gz', exists: true }], hint: 'pack -o docs.tar.gz Documents data', solution: ['pack -o docs.tar.gz Documents data'] },
      { goal: 'Himoyani tekshiring: pack ni kataloglarsiz ishga tushiring va tugash kodini chiqaring.', checks: [{ out: 'pack: foydalanish: pack' }, { last: '^1$' }], hint: 'pack; echo $?', solution: ['pack; echo $?'] },
    ],
  },
}
