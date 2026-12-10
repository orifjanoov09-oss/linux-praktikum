import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const LOAN = `#!/bin/bash
# loan-calc: kreditning oylik toʻlovi
PROGNAME="\${0##*/}"
usage () {
    cat <<- EOF
\tFoydalanish: $PROGNAME SUMMA FOIZ OYLAR
\tMisol: $PROGNAME 100000 .05 360  (100 000, yillik 5%, 30 yilga)
\tEOF
}
if (( $# != 3 )); then
    usage >&2
    exit 1
fi
principal=$1
interest=$2
months=$3

payment=$(bc <<- EOF
\tscale = 10
\ti = $interest / 12
\tp = $principal
\tn = $months
\tp * ((i * ((1 + i) ^ n)) / (((1 + i) ^ n) - 1))
\tEOF
)
printf "Oylik toʻlov: %.2f\\n" "$payment"
`
const BACKUP_TO = '#!/bin/bash\n# backup_to: nusxa katalogi — birinchi argument yoki ~/backup\ndest=${1:+$HOME/backup}\necho "Nusxa katalogi: $dest"\n'
const NX: FsSpec = {
  ...SANDBOX,
  '/home/learner/bin/loan-calc': { c: LOAN, x: true },
  '/home/learner/bin/backup_to': { c: BACKUP_TO, x: true },
  '/home/learner/inbox/plan.txt': { c: 'reja\n' },
  '/home/learner/inbox/list.txt': { c: 'roʻyxat\n' },
}
const B = ['bc']

export const ch34: Chapter = {
  id: 34, book: 'shotts', title: 'Satrlar va sonlar', ref: { url: BOOK },
  summary: 'Parametrlarni kengaytirish vosita sifatida: sukut qiymatlar, uzunlik, qismsatrlar, shablon boʻyicha kesish, almashtirish, harf registri. bash ning butun sonli arifmetikasi va bc dagi kasr hisoblar.',
  polygon: { files: NX, pkgs: B },
  topics: [
    {
      id: 'param-defaults',
      title: 'Boʻsh oʻzgaruvchilar va sukut qiymatlar',
      lead: 'Foydalanuvchi argument bermadi, muhit oʻzgaruvchisi belgilanmagan… Har bir holat uchun if yozish oʻrniga bash kengaytirishning qisqa shakllarini taklif qiladi.',
      model: [
        '`${a:-soʻz}` — a boʻsh yoki belgilanmagan boʻlsa, «soʻz» qoʻyiladi (a ning oʻzi oʻzgarmaydi). Klassika: `dest=${1:-$HOME/backup}` — argument yoki sukut qiymat.',
        '`${a:=soʻz}` — xuddi shu, lekin «soʻz» a oʻzgaruvchisiga **tayinlanadi** ham. (Pozitsion parametrlar uchun ishlamaydi.)',
        '`${a:?xabar}` — a boʻsh boʻlsa, xabarni stderr ga chiqaradi va ishni toʻxtatadi: skript xato bilan tugaydi.',
        '`${a:+soʻz}` — teskarisi: «soʻz» faqat a boʻsh **boʻlmasa** qoʻyiladi, aks holda boʻsh. Majburiy boʻlmagan kalitlar uchun qulay: `${verbose:+-v}`.',
        'Ikki nuqtasiz (`${a-soʻz}`) faqat «belgilanmagan» tekshiriladi: boʻsh, lekin belgilangan oʻzgaruvchi qiymat hisoblanadi.',
        '`${!prefiks*}` — prefiks bilan boshlanadigan barcha oʻzgaruvchilarning nomlari.',
      ],
      syntax: { synopsis: '${a:-sukut}  ${a:=tayinlash}  ${a:?xato}  ${a:+agar_bor_boʻlsa}', options: [[':-', 'sukut qiymatni qoʻyish', 'argumentlar'], [':=', 'qoʻyish va tayinlash', 'sozlamalar'], [':?', 'boʻsh boʻlsa xato', 'majburiylar'], [':+', 'boʻsh boʻlmasa muqobil', 'majburiy boʻlmagan kalitlar'], ['- = ? + ikki nuqtasiz', 'faqat «belgilanmagan»', 'boʻsh ham qiymat'], ['${!BASH*}', 'prefiks boʻyicha nomlar', 'oʻzgaruvchilarni qidirish']] },
      examples: [
        { title: 'Sukut boʻyicha', cmd: 'echo "Salom, ${name:-mehmon}"', out: 'Salom, mehmon', note: 'name belgilanmagan.' },
        { title: 'Tayinlash', cmd: 'echo ${DIR:=/tmp}; echo $DIR', out: '/tmp', note: 'Endi DIR belgilangan.' },
      ],
      confuse: [
        { a: ['${a:-x}', 'a oʻzgarmaydi'], b: ['${a:=x}', 'a x ga aylanadi'], rule: '= — tayinlash degani.' },
        { a: ['${a:-x}', 'a boʻsh boʻlsa x'], b: ['${a:+x}', 'a boʻsh BOʻLMASA x'], rule: 'Minus — qiymat yoʻq, plyus — qiymat bor.' },
      ],
      errors: [{ msg: 'bash: dest: katalog berilmagan', why: '${dest:?…} tekshiruvi ishladi.' }],
      quiz: [{ q: 'a=; echo "[${a-x}] [${a:-x}]" — nima chiqadi?', options: ['[x] [x]', '[] [x]', '[] []', '[x] []'], answer: 1, why: 'Ikki nuqtasiz boʻsh a belgilangan hisoblanadi.' }],
      tasks: [
        term('s34-1-1', 'repeat', 'name bilan salomlashing, agar u boʻlmasa — «mehmon»: «Salom, mehmon».', { files: NX, checks: [{ cmd: '\\$\\{name:-' }, { last: '^Salom, mehmon$' }], hints: ['echo "Salom, ${name:-mehmon}"'], solution: ['echo "Salom, ${name:-mehmon}"'] }),
        term('s34-1-2', 'do', '${DIR:=/tmp} ni chiqaring, soʻng DIR haqiqatan /tmp boʻlib qolganiga ishonch hosil qiling.', { files: NX, checks: [{ cmd: '\\$\\{DIR:=' }, { var: 'DIR', eq: '/tmp' }, { last: '^/tmp$' }], hints: ['echo ${DIR:=/tmp}', 'echo $DIR'], solution: ['echo ${DIR:=/tmp}', 'echo $DIR'] }),
        term('s34-1-3', 'do', 'debug=1. ${debug:+…} yordamida faqat debug boʻsh boʻlmasa «Debug rejimi» deb chiqaring.', { files: NX, checks: [{ cmd: '\\$\\{debug:\\+' }, { last: '^Debug rejimi$' }], hints: ['debug=1', 'echo "${debug:+Debug rejimi}"'], solution: ['debug=1', 'echo "${debug:+Debug rejimi}"'] }),
        term('s34-1-4', 'do', '«Nusxa olinadigan joy: $dest» deb chiqaring, dest boʻsh boʻlsa «katalog berilmagan» xabari bilan toʻxtang.', { files: NX, checks: [{ cmd: '\\$\\{dest:\\?' }, { out: 'dest: katalog berilmagan' }], hints: ['echo "Nusxa olinadigan joy: ${dest:?katalog berilmagan}"'], solution: ['echo "Nusxa olinadigan joy: ${dest:?katalog berilmagan}"'] }),
        pick('s34-1-5', 'predict', 'name=""; echo "[${name-mehmon}]" — nima chiqadi?', ['[mehmon]', '[]', '[name]', 'Xato'], 1, 'Ikki nuqtasiz boʻsh, lekin belgilangan oʻzgaruvchi — qiymat.'),
        term('s34-1-6', 'do', 'BASH bilan boshlanadigan barcha oʻzgaruvchilarning nomlarini chiqaring.', { files: NX, checks: [{ cmd: '\\$\\{!BASH\\*\\}|\\$\\{!BASH@\\}' }, { last: 'BASH_VERSION' }], hints: ['echo ${!BASH*}'], solution: ['echo ${!BASH*}'] }),
        term('s34-1-7', 'fix', 'backup_to argumentsiz ~/backup ga nusxalashi kerak, lekin boʻsh chiqaryapti. Skriptda operator almashib ketgan. Tuzating va argumentsiz ishga tushiring.', { files: NX, broken: 'backup_to', checks: [{ file: '/home/learner/bin/backup_to', has: '${1:-$HOME/backup}' }, { last: '^Nusxa katalogi: /home/learner/backup$' }], hints: ["sed -i 's/:+/:-/' ~/bin/backup_to", 'backup_to'], solution: ["sed -i 's/:+/:-/' ~/bin/backup_to", 'backup_to'] }),
        pick('s34-1-8', 'choose', 'Sozlama uchun oʻzgaruvchi kerak: belgilanmagan boʻlsa — 10 ni tayinlash. Qaysi shakl?', ['${N:-10}', '${N:=10}', '${N:+10}', '${N:?10}'], 1, ':= qoʻyadi va tayinlaydi.'),
        pick('s34-1-9', 'predict', 'Skriptda dest boʻsh paytda cp file "${dest:?dest yoʻq}" bajariladi. Nima boʻladi?', ['cp boʻsh argument oladi', '«dest: dest yoʻq» xabari chiqadi va skript xato bilan tugaydi', 'Joriy katalogga nusxalaydi', 'Hech narsa'], 1, ':? bajarilishni toʻxtatadi.'),
      ],
    },
    {
      id: 'string-ops',
      title: 'Satrlar ustida amallar',
      lead: 'Kengaytmani kesib olish, yoʻldan fayl nomini ajratish, qismsatrni almashtirish, bosh harf qilish: bularning hammasini bash oʻzi qila oladi, sed va cut siz.',
      model: [
        '`${#a}` — satr uzunligi (belgilarda: oʻ va gʻ dagi ʻ ham bitta belgi hisoblanadi). `${a:siljish:uzunlik}` — qismsatr; sanoq 0 dan; `${a: -3}` — oxirgi 3 ta (minusdan oldin boʻshliq!).',
        'Shablon boʻyicha **boshidan** kesish: `${a#shablon}` — eng qisqa moslik, `${a##shablon}` — eng uzun moslik. **Oxiridan**: `${a%shablon}` va `${a%%shablon}`.',
        'Fayllar uchun yodnoma: `${f##*/}` — kataloglarsiz nom, `${f%/*}` — katalog, `${f##*.}` — kengaytma, `${f%.*}` — kengaytmasiz nom.',
        'Almashtirish: `${a/nima/nimaga}` — birinchi uchragan joyni, `${a//nima/nimaga}` — hammasini, `${a/#nima/…}` — faqat boshida, `${a/%nima/…}` — faqat oxirida.',
        'Registr: `${a^}` — birinchi harf bosh harf, `${a^^}` — hammasi bosh harf, `${a,,}` — hammasi kichik harf.',
      ],
      syntax: { synopsis: '${#a}  ${a:N:L}  ${a#p} ${a##p}  ${a%p} ${a%%p}  ${a/p/r} ${a//p/r}  ${a^^} ${a,,}', options: [['${#a}', 'uzunlik', 'tekshiruvlar'], ['${a:0:4}', 'qismsatr', 'sanalar, kodlar'], ['${f##*/}', 'fayl nomi', 'basename kabi'], ['${f%/*}', 'katalog', 'dirname kabi'], ['${f%.*}', 'kengaytmasiz', 'nomini oʻzgartirish'], ['${a//x/y}', 'hammasini almashtirish', 'matnni tozalash'], ['${a^^} ${a,,}', 'registr', 'registrsiz solishtirish']] },
      examples: [
        { title: 'Nom qismlari', cmd: 'f=report.txt.bak; echo ${f##*.} ${f%.*} ${f%%.*}', out: 'bak report.txt report', note: '## va %% — ochkoʻz.' },
        { title: 'Yoʻl', cmd: 'p=/usr/local/bin/script.sh; echo ${p##*/} ${p%/*}', out: 'script.sh /usr/local/bin', note: 'basename va dirname siz.' },
      ],
      confuse: [
        { a: ['# va ##', 'boshidan kesadi'], b: ['% va %%', 'oxiridan kesadi'], rule: '# satr boshidan, % satr oxiridan kesadi.' },
        { a: ['${a/x/y}', 'birinchi uchragani'], b: ['${a//x/y}', 'hamma uchragani'], rule: 'Ikkita slesh — hammasi.' },
      ],
      errors: [{ msg: '${a:-3} butun satrni qaytardi', why: 'Boʻshliqsiz :- — bu «sukut qiymat». ${a: -3} deb yozing.' }],
      quiz: [{ q: 'f=a.tar.gz. ${f%.*} nima beradi?', options: ['a', 'a.tar', 'gz', 'tar.gz'], answer: 1, why: 'Oxiridan .* ning eng qisqa mosligi — .gz.' }],
      tasks: [
        term('s34-2-1', 'repeat', 'f=report.txt.bak. Satr uzunligini chiqaring.', { files: NX, checks: [{ cmd: '\\$\\{#f\\}' }, { last: '^14$' }], hints: ['f=report.txt.bak; echo ${#f}'], solution: ['f=report.txt.bak; echo ${#f}'] }),
        term('s34-2-2', 'do', 'f=report.txt.bak uchun kengaytmani (bak), keyingi buyruq bilan esa oxirgi kengaytmasiz nomni (report.txt) chiqaring.', { files: NX, checks: [{ cmd: '\\$\\{f##\\*\\.\\}' }, { out: '^bak$' }, { last: '^report\\.txt$' }], hints: ['echo ${f##*.}', 'echo ${f%.*}'], solution: ['f=report.txt.bak', 'echo ${f##*.}', 'echo ${f%.*}'] }),
        term('s34-2-3', 'do', 'p=/usr/local/bin/script.sh. Parametrlarni kengaytirish orqali fayl nomini va katalogni chiqaring.', { files: NX, checks: [{ cmd: '\\$\\{p##\\*/\\}' }, { out: '^script\\.sh$' }, { last: '^/usr/local/bin$' }], hints: ['echo ${p##*/}', 'echo ${p%/*}'], solution: ['p=/usr/local/bin/script.sh', 'echo ${p##*/}', 'echo ${p%/*}'] }),
        term('s34-2-4', 'do', 'd=2026-12-09. Qismsatrlar bilan yil va oyni boʻshliq bilan chiqaring: «2026 12».', { files: NX, checks: [{ cmd: '\\$\\{d:0:4\\}' }, { last: '^2026 12$' }], hints: ['d=2026-12-09; echo ${d:0:4} ${d:5:2}'], solution: ['d=2026-12-09; echo ${d:0:4} ${d:5:2}'] }),
        term('s34-2-5', 'do', 's="aaa bbb aaa". Barcha aaa ni X ga almashtiring.', { files: NX, checks: [{ cmd: '\\$\\{s//aaa/X\\}' }, { last: '^X bbb X$' }], hints: ['s="aaa bbb aaa"; echo ${s//aaa/X}'], solution: ['s="aaa bbb aaa"; echo ${s//aaa/X}'] }),
        term('s34-2-6', 'do', 'name=aziza. Ismni bosh harf bilan, soʻng hammasini katta harflarda chiqaring.', { files: NX, checks: [{ cmd: '\\$\\{name\\^\\}' }, { out: '^Aziza$' }, { last: '^AZIZA$' }], hints: ['echo ${name^}', 'echo ${name^^}'], solution: ['name=aziza', 'echo ${name^}', 'echo ${name^^}'] }),
        term('s34-2-7', 'fix', 'Sikl inbox/*.txt ni .md ga oʻzgartirishi kerak, lekin plan.txt.md yaratyapti. Kesish operatorini tuzating.', { files: NX, broken: 'for f in inbox/*.txt; do mv "$f" "${f#.txt}.md"; done', checks: [{ cmd: '\\$\\{f%\\.txt\\}' }, { file: '/home/learner/inbox/plan.md', exists: true }, { file: '/home/learner/inbox/plan.txt.md', exists: false }], hints: ['Kengaytma oxiridan kesiladi — %.'], solution: ['for f in inbox/*.txt; do mv "$f" "${f%.txt}.md"; done'] }),
        pick('s34-2-8', 'predict', 'f=a.tar.gz; echo ${f%%.*} — nima chiqadi?', ['a.tar', 'a', 'gz', 'tar.gz'], 1, '%% — oxiridan eng uzun moslik: .tar.gz.'),
        pick('s34-2-9', 'predict', 's=oʻzbek; echo ${#s}', ['7', '6', '5', '0'], 1, 'UTF-8 da bash baytlarni emas, belgilarni sanaydi: ʻ ham bitta belgi.'),
      ],
    },
    {
      id: 'arithmetic',
      title: 'Arifmetika va bc',
      lead: 'bash faqat butun sonlarni hisoblaydi, ammo tez va amallari koʻp. Kasrlar uchun bc kalkulyatori bor.',
      model: [
        '`$(( ifoda ))` — butun sonli arifmetika: `+ - * / %` va `**` (daraja). Boʻlish **butun**: `7/2` = 3, qoldiq `7%2` = 1. Kasrlar (`3.0`) — sintaksis xatosi.',
        'Sanoq sistemalari: `0xff` — oʻn oltilik, `017` yoki `8#17` — sakkizlik, `2#1010` — ikkilik.',
        'Tayinlashlar: `(( a += 3 ))`, `-= *= /= %=`; `a++`, `++a` (farqi: qiymat oshirishdan oldin yoki keyin olinadi). Solishtirish va mantiq: `< <= == != && ||`; shart: `a > b ? a : b`. Bitlar: `<< >> & | ^ ~`.',
        '**bc** — ixtiyoriy aniqlikdagi kalkulyator: `echo "scale=2; 10/3" | bc` → 3.33. `scale` — nuqtadan keyingi raqamlar soni (bc ortiqchasini yaxlitlamasdan **tashlab yuboradi**). bc oʻzgaruvchilarni va here-hujjatlarni tushunadi: loan-calc shunday tuzilgan.',
        'Oʻquv tizimida bc paket sifatida oʻrnatiladi: `sudo apt install bc` (bu yerda allaqachon oʻrnatilgan).',
      ],
      syntax: { synopsis: '$(( a + b ))   (( a += 1 ))   echo "scale=2; ifoda" | bc', options: [['/ %', 'butun boʻlish, qoldiq', '7/2=3'], ['**', 'daraja', '2**10'], ['0x 8# 2#', 'sanoq sistemalari', 'hex, bin'], ['a++ ++a', 'inkrement', 'oldin/keyin'], ['c ? x : y', 'shart', 'max, min'], ['bc scale=N', 'kasrlar', 'pul, oʻrtachalar']] },
      examples: [
        { title: 'Butun boʻlish', cmd: 'echo $(( 7 / 2 )) $(( 7 % 2 )) $(( 2**10 ))', out: '3 1 1024', note: 'Kasr qismi tashlab yuboriladi.' },
        { title: 'bc', cmd: 'echo "scale=2; 10/3" | bc', out: '3.33', note: 'Nuqtadan keyin ikkita raqam.' },
      ],
      confuse: [
        { a: ['$(( 7/2 ))', '3'], b: ['echo "scale=1; 7/2" | bc', '3.5'], rule: 'Kasrlar — faqat bc.' },
        { a: ['a++', 'qaytarib, soʻng oshiradi'], b: ['++a', 'oshirib, soʻng qaytaradi'], rule: 'Faqat ifoda ichida ahamiyatli.' },
      ],
      errors: [{ msg: 'syntax error: invalid arithmetic operator (error token is ".0 ")', why: '$(( )) da kasr son.' }, { msg: 'division by 0', why: 'Nolga boʻlish.' }],
      quiz: [{ q: 'echo "scale=2; 2/3" | bc — nima chiqadi?', options: ['0.67', '.66', '0', '.67'], answer: 1, why: 'bc raqamlarni tashlab yuboradi va boshidagi nolsiz yozadi.' }],
      tasks: [
        term('s34-3-1', 'repeat', '7 ni 2 ga boʻlishning butun boʻlinmasi va qoldigʻini chiqaring.', { files: NX, checks: [{ cmd: '\\$\\(\\(\\s*7\\s*/\\s*2' }, { last: '^3 1$' }], hints: ['echo $(( 7 / 2 )) $(( 7 % 2 ))'], solution: ['echo $(( 7 / 2 )) $(( 7 % 2 ))'] }),
        term('s34-3-2', 'do', 'Oʻnlik sistemaga oʻtkazing: 0xff, ikkilik 1010 va sakkizlik 17 — bitta echo buyrugʻi bilan.', { files: NX, checks: [{ cmd: '0xff' }, { cmd: '2#1010' }, { last: '^255 10 15$' }], hints: ['echo $((0xff)) $((2#1010)) $((8#17))'], solution: ['echo $((0xff)) $((2#1010)) $((8#17))'] }),
        term('s34-3-3', 'do', 'a=5. Tayinlash operatorlari bilan 3 qoʻshing, soʻng 2 ga koʻpaytiring va a ni chiqaring.', { files: NX, checks: [{ cmd: '\\+=\\s*3' }, { cmd: '\\*=\\s*2' }, { var: 'a', eq: '16' }, { last: '^16$' }], hints: ['a=5; (( a += 3 )); (( a *= 2 )); echo $a'], solution: ['a=5; (( a += 3 )); (( a *= 2 )); echo $a'] }),
        pick('s34-3-4', 'predict', 'a=5; echo $(( a++ )) $a — nima chiqadi?', ['6 6', '5 6', '5 5', '6 5'], 1, 'a++ eski qiymatni qaytaradi.'),
        term('s34-3-5', 'do', 'a=12, b=30. Uchlik operator bilan ikkitasidan kattasini chiqaring.', { files: NX, checks: [{ cmd: '\\?.*:' }, { last: '^30$' }], hints: ['a=12; b=30; echo $(( a > b ? a : b ))'], solution: ['a=12; b=30; echo $(( a > b ? a : b ))'] }),
        term('s34-3-6', 'do', 'bc da 10/3 ni nuqtadan keyin ikki raqam bilan hisoblang.', { files: NX, pkgs: B, checks: [{ cmd: 'scale=2' }, { last: '^3\\.33$' }], hints: ['echo "scale=2; 10/3" | bc'], solution: ['echo "scale=2; 10/3" | bc'] }),
        term('s34-3-7', 'do', 'people.csv dagi odamlarning oʻrtacha yoshi — 31, 27 va 45. Uni bc da ikki raqam bilan hisoblang.', { files: NX, pkgs: B, checks: [{ cmd: '\\|\\s*bc' }, { last: '^34\\.33$' }], hints: ['echo "scale=2; (31+27+45)/3" | bc'], solution: ['echo "scale=2; (31+27+45)/3" | bc'] }),
        term('s34-3-8', 'do', 'loan-calc skripti bilan 100 000 kreditning yillik 5% bilan 30 yilga (360 oy) oylik toʻlovini hisoblang.', { files: NX, pkgs: B, checks: [{ cmd: '^loan-calc\\s' }, { last: '^Oylik toʻlov: 536\\.82$' }], hints: ['loan-calc 100000 .05 360'], solution: ['loan-calc 100000 .05 360'] }),
        term('s34-3-9', 'do', 'loan-calc ni argumentsiz ishga tushiring va yordam xabarini koʻring; tugash kodini chiqaring.', { files: NX, pkgs: B, checks: [{ out: '^Foydalanish: loan-calc SUMMA FOIZ OYLAR$' }, { last: '^1$' }], hints: ['loan-calc; echo $?'], solution: ['loan-calc; echo $?'] }),
      ],
    },
  ],
  scenario: {
    title: 'Savdo statistikasi',
    intro: '~/sales.txt faylida besh kunlik savdo summalari bor, har satrda bitta. Sonini, yigʻindisini, oʻrtachasini (kasr bilan) va maksimumini chiqaradigan skript yozing.',
    files: { ...SANDBOX, '/home/learner/sales.txt': { c: '120\n340\n500\n74\n200\n' } },
    pkgs: B,
    steps: [
      { goal: '~/bin/stats ni yarating: $1 fayldan sonlarni oʻqiydi (while read), count, sum va max ni (( )) da hisoblaydi, oʻrtachani bc orqali scale=2 bilan. Natija — 4 qator: «Soni: N», «Yigʻindi: N», «Oʻrtacha: N», «Maksimum: N». Birinchi qatorda — «Fayl: <kataloglarsiz nom>» (${1##*/} orqali).', checks: [{ file: '/home/learner/bin/stats', has: 'bc' }, { file: '/home/learner/bin/stats', has: '${1##*/}' }], hint: "cat > ~/bin/stats <<'EOF' … EOF; chmod +x ~/bin/stats", solution: ['mkdir -p ~/bin', "cat > ~/bin/stats <<'EOF'\n#!/bin/bash\n# stats — fayldagi sonlar boʻyicha oddiy statistika\ncount=0\nsum=0\nmax=0\nwhile read -r n; do\n    (( count++ ))\n    (( sum += n ))\n    (( n > max )) && max=$n\ndone < \"$1\"\navg=$(echo \"scale=2; $sum / $count\" | bc)\necho \"Fayl: ${1##*/}\"\necho \"Soni: $count\"\necho \"Yigʻindi: $sum\"\necho \"Oʻrtacha: $avg\"\necho \"Maksimum: $max\"\nEOF", 'chmod +x ~/bin/stats'] },
      { goal: 'stats ni ~/sales.txt uchun ishga tushiring.', checks: [{ last: '^Fayl: sales\\.txt\\nSoni: 5\\nYigʻindi: 1234\\nOʻrtacha: 246\\.80\\nMaksimum: 500$' }], hint: 'stats ~/sales.txt', solution: ['stats ~/sales.txt'] },
      { goal: 'Skriptni boshqa faylda — data/numbers.txt da tekshiring.', checks: [{ out: '^Oʻrtacha: 12\\.25$' }, { out: '^Maksimum: 33$' }], hint: 'stats data/numbers.txt', solution: ['stats data/numbers.txt'] },
    ],
  },
}
