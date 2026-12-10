import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const CLEANUP = `#!/bin/bash
# cleanup-demo: vaqtinchalik fayl har qanday chiqishda tozalanadi
tmp=$(mktemp)
trap 'rm -f "$tmp"; echo "tozalandi"' EXIT
echo "oraliq maʼlumotlar" > "$tmp"
echo "$tmp bilan ishlayapman"
exit 2
`
const WORKER = `#!/bin/bash
# worker: INT ga ham, TERM ga ham toʻgʻri javob berishi kerak
trap 'echo "signal olindi, chiqyapman"; exit 1' INT
echo "start"
kill -TERM $$
echo "bu satr chiqmasligi kerak"
`
const PARENT = `#!/bin/bash
# async-parent: fonda bola jarayonni ishga tushirish va kutish
echo "Ota: bola jarayon ishga tushirilmoqda..."
async-child &
pid=$!
echo "Ota: bola jarayon (PID= $pid) ishga tushdi."
echo "Ota: bola jarayon tugashini kutyapman..."
wait "$pid"
echo "Ota: bola jarayon $? kodi bilan tugadi."
`
const CHILD = `#!/bin/bash
# async-child
echo "Bola: ishlayapman..."
sleep 1
echo "Bola: tayyor."
exit 5
`
const EX: FsSpec = {
  ...SANDBOX,
  '/home/learner/bin/cleanup-demo': { c: CLEANUP, x: true },
  '/home/learner/bin/worker': { c: WORKER, x: true },
  '/home/learner/bin/async-parent': { c: PARENT, x: true },
  '/home/learner/bin/async-child': { c: CHILD, x: true },
}

export const ch36: Chapter = {
  id: 36, book: 'shotts', title: 'Ekzotika', ref: { url: BOOK },
  summary: 'Buyruqlar guruhi va pastki shell, jarayon almashtirish, signal tuzoqlari trap, wait bilan fonda bajarish va mkfifo nomli kanallar.',
  polygon: { files: EX },
  topics: [
    {
      id: 'groups-subshells',
      title: 'Guruhlar, pastki shell, jarayon almashtirish',
      lead: 'Bir nechta buyruq natijasini bitta strelka bilan bitta faylga qanday yoʻnaltirish mumkin? Konveyerda belgilangan oʻzgaruvchi nega «yoʻqolib qoladi»? Javoblar buyruqlar guruhi va pastki shell da.',
      model: [
        '**Guruh** `{ cmd1; cmd2; }` buyruqlarni joriy shellda bajaradi; butun guruh natijasini birdaniga yoʻnaltirish mumkin: `{ ls; date; } > hisobot`. `{` dan keyingi boʻshliq va `}` dan oldingi `;` majburiy.',
        '**Pastki shell** `( cmd1; cmd2 )` — shellning nusxasi: ichidagi `cd`, oʻzgaruvchilar va boshqa oʻzgarishlar tashqariga chiqmaydi. Vaqtinchalik `cd` uchun qulay.',
        'Konveyerning har bir qismi ham pastki shellda bajariladi, shuning uchun `echo foo | read v` joriy shellda v ni belgilamaydi, `cat f | while read …` sikli esa hisoblagichlarini yoʻqotadi.',
        '**Jarayon almashtirish** `<(buyruq)` buyruq natijasini «fayl»ga (/dev/fd/63 koʻrinishida) aylantiradi. Shu sababli `while read …; done < <(buyruq)` — pastki shellsiz sikl va `diff <(sort a) <(sort b)` ishlaydi.',
        '`$BASHPID` — shellning joriy jarayon raqami; pastki shellda u boshqacha, `$$` esa doim asl shellni koʻrsatadi.',
      ],
      syntax: { synopsis: '{ cmd; cmd; }   ( cmd; cmd )   cmd < <(cmd)   diff <(cmd) <(cmd)', options: [['{ …; }', 'joriy shelldagi guruh', 'umumiy yoʻnaltirish'], ['( … )', 'pastki shell', 'cd va oʻzgaruvchilarni ajratish'], ['<(cmd)', 'natija fayl sifatida', 'diff, while read'], ['>(cmd)', 'kirish fayl sifatida', 'tee bir nechta buyruqqa'], ['$BASHPID', '(pastki) shellning PID i', 'nosozlikni tuzatish']] },
      examples: [
        { title: 'Pastki shell', cmd: '(cd data; ls | wc -l); pwd', out: '/home/learner', note: 'cd tashqariga chiqmadi.' },
        { title: 'Jarayon almashtirish', cmd: 'diff <(sort data/names.txt) <(sort -u data/names.txt)', out: '< Aziza', note: 'Ikkita buyruq vaqtinchalik fayllarsiz solishtiriladi.' },
      ],
      confuse: [
        { a: ['{ cd /tmp; }', 'cd keyin ham amal qiladi'], b: ['( cd /tmp )', 'cd faqat ichida'], rule: 'Qavslar — ajratish.' },
        { a: ['cat f | while read', 'oʻzgaruvchilar yoʻqoladi'], b: ['while read …; done < <(cat f)', 'oʻzgaruvchilar qoladi'], rule: 'Konveyer = pastki shell.' },
      ],
      errors: [{ msg: "syntax error near unexpected token `}'", why: 'Guruhda } dan oldin ; yoʻq: { echo a }.' }],
      quiz: [{ q: 'x=1; (x=2); echo $x — nima chiqadi?', options: ['2', '1', 'boʻsh', 'Xato'], answer: 1, why: 'Tayinlash pastki shellda qoldi.' }],
      tasks: [
        term('s36-1-1', 'repeat', 'Bitta strelka bilan report.txt ga ham «Hisobot» qatorini, ham data dagi fayllar roʻyxatini yoʻnaltiring (buyruqlar guruhi bilan).', { files: EX, checks: [{ cmd: '^\\{\\s' }, { file: '/home/learner/report.txt', has: 'Hisobot\nnames.txt' }], hints: ['{ echo "Hisobot"; ls data; } > report.txt'], solution: ['{ echo "Hisobot"; ls data; } > report.txt'] }),
        term('s36-1-2', 'do', 'Pastki shellda data ga oʻting va fayllarni sanang, soʻng joriy katalog oʻzgarmaganini koʻrsating.', { files: EX, checks: [{ cmd: '\\(\\s*cd\\s+data' }, { out: '^3$' }, { last: '^/home/learner$' }], hints: ['(cd data; ls | wc -l); pwd'], solution: ['(cd data; ls | wc -l); pwd'] }),
        pick('s36-1-3', 'predict', 'echo foo | read v; echo "[$v]" — nima chiqadi?', ['[foo]', '[]', 'foo', 'Xato'], 1, 'read konveyerning pastki shellida bajarildi.'),
        term('s36-1-4', 'do', 'echo foo natijasini v oʻzgaruvchisiga saqlanib qoladigan qilib (jarayon almashtirish orqali) oʻqing va uni chiqaring.', { files: EX, checks: [{ cmd: '<\\s*<\\(' }, { var: 'v', eq: 'foo' }, { last: '^foo$' }], hints: ['read v < <(echo foo); echo $v'], solution: ['read v < <(echo foo); echo $v'] }),
        term('s36-1-5', 'fix', 'Satr hisoblagichi doim 0 chiqaryapti: konveyerdagi sikl pastki shellda ishlaydi. 6 chiqishi uchun < <(…) orqali qayta yozing.', { files: EX, broken: 'count=0; cat data/names.txt | while read -r l; do (( count++ )); done; echo $count', checks: [{ cmd: 'done\\s*<\\s*<\\(' }, { var: 'count', eq: '6' }, { last: '^6$' }], hints: ['count=0; while read -r l; do (( count++ )); done < <(cat data/names.txt); echo $count'], solution: ['count=0; while read -r l; do (( count++ )); done < <(cat data/names.txt); echo $count'] }),
        term('s36-1-6', 'do', 'Saralangan data/names.txt ni uning noyob versiyasi bilan diff va jarayon almashtirish orqali solishtiring va takrorlangan satrlarni (< bilan boshlanganlarini) sanang.', { files: EX, checks: [{ cmd: 'diff\\s+<\\(' }, { last: '^3$' }], hints: ["diff <(sort data/names.txt) <(sort -u data/names.txt) | grep -c '^<'"], solution: ["diff <(sort data/names.txt) <(sort -u data/names.txt) | grep -c '^<'"] }),
        term('s36-1-7', 'do', '{ echo olma; echo anor; } guruhi natijasini bitta sort buyrugʻi bilan saralang.', { files: EX, checks: [{ cmd: '\\}\\s*\\|\\s*sort' }, { last: '^anor\\nolma$' }], hints: ['{ echo olma; echo anor; } | sort'], solution: ['{ echo olma; echo anor; } | sort'] }),
        term('s36-1-8', 'do', '$BASHPID ni joriy shellda va pastki shellda ( ) chiqaring: sonlar har xil boʻladi.', { files: EX, checks: [{ cmd: '\\(\\s*echo\\s+\\$BASHPID' }, { last: '^\\d+$' }], hints: ['echo $BASHPID; (echo $BASHPID)'], solution: ['echo $BASHPID; (echo $BASHPID)'] }),
        pick('s36-1-9', 'choose', 'Buyruqlar guruhining qaysi yozuvi toʻgʻri?', ['{echo a; echo b}', '{ echo a; echo b; }', '{ echo a; echo b }', '{(echo a; echo b)}'], 1, '{ dan keyin boʻshliq va } dan oldin ;.'),
      ],
    },
    {
      id: 'traps',
      title: 'Tuzoqlar: trap',
      lead: 'Skript vaqtinchalik fayl yaratdi, foydalanuvchi esa Ctrl-C bosdi. Axlatni kim tozalaydi? trap buyrugʻi signallarga va skriptdan chiqishga amallar belgilaydi.',
      model: [
        '`trap \'buyruqlar\' SIGNAL…` — signal olinganda buyruqlarni bajarish. Koʻp uchraydiganlari: `INT` (Ctrl-C), `TERM` (mulohazali tugatish, kill ning sukut signali), `HUP` (terminal yopildi) va soxta signal `EXIT` — skriptdan har qanday chiqish.',
        'Odatiy usul: `tmp=$(mktemp)` va darrov `trap \'rm -f "$tmp"\' EXIT` — fayl oddiy chiqishda ham, xatoda ham oʻchadi. Skriptning qaytarish kodi saqlanadi.',
        'Tuzoq buyruqlari **bitta tirnoqda** yoziladi, shunda oʻzgaruvchilar tayinlash paytida emas, ishga tushgan paytda kengayadi.',
        'Ishlov beruvchi sifatida funksiya qulay: `on_int () { echo "Toʻxtatildi"; exit 130; }; trap on_int INT`. `exit` siz skript ishlov beruvchidan keyin ishini davom ettiradi.',
        '`trap "" INT` — signalni eʼtiborsiz qoldirish; `trap - INT` — sukut xatti-harakatni qaytarish; `trap -p` — tuzoqlarni koʻrsatish. SIGKILL (9) va SIGSTOP ni tutib boʻlmaydi. `kill -l 15` → TERM.',
      ],
      syntax: { synopsis: "trap 'buyruqlar' INT TERM EXIT   trap '' INT   trap - INT   trap -p", options: [['INT', 'Ctrl-C', '2'], ['TERM', 'kill ning sukut signali', '15'], ['HUP', 'terminal yopildi', '1'], ['EXIT', 'har qanday chiqish', 'tozalash'], ["trap ''", 'eʼtiborsiz qoldirish', ''], ['trap -', 'bekor qilish', ''], ['trap -p', 'koʻrsatish', '']] },
      examples: [
        { title: 'Chiqishda tozalash', cmd: 'cleanup-demo; echo "kod $?"', out: 'tozalandi', note: 'Tuzoq ishladi, 2 kodi saqlanib qoldi.' },
        { title: 'Signal raqami', cmd: 'kill -l 15; kill -l INT', out: 'TERM', note: 'Nom ↔ raqam.' },
      ],
      confuse: [
        { a: ["trap 'rm \"$tmp\"' EXIT", '$tmp chiqishda kengayadi'], b: ['trap "rm $tmp" EXIT', 'darrov kengayadi'], rule: 'Bitta tirnoq — ishga tushgan paytdagi qiymat.' },
        { a: ["trap '' INT", 'eʼtiborsiz qoldirish'], b: ['trap - INT', 'sukut holatiga qaytarish'], rule: 'Boʻsh — eʼtiborsiz, minus — bekor qilish.' },
      ],
      errors: [{ msg: 'vaqtinchalik fayllar /tmp da yigʻilib qoldi', why: 'trap … EXIT yoʻq, skript esa toʻxtatilmoqda.' }],
      quiz: [{ q: 'Qaysi signalni trap bilan tutib boʻlmaydi?', options: ['INT', 'TERM', 'KILL', 'HUP'], answer: 2, why: 'SIGKILL va SIGSTOP tutilmaydi.' }],
      tasks: [
        term('s36-2-1', 'repeat', 'Chiqishga tuzoq belgilang: echo Xayr. Uni trap -p EXIT orqali koʻrsating.', { files: EX, checks: [{ cmd: 'trap\\s+.*EXIT' }, { last: "^trap -- 'echo Xayr' EXIT$" }], hints: ["trap 'echo Xayr' EXIT; trap -p EXIT"], solution: ["trap 'echo Xayr' EXIT; trap -p EXIT"] }),
        term('s36-2-2', 'do', 'cleanup-demo ni ishga tushiring va tugash kodini chiqaring. Vaqtinchalik fayl oʻchirilganiga ishonch hosil qiling (/tmp katalogi boʻsh).', { files: EX, checks: [{ out: '^tozalandi$' }, { out: '^2$' }, { last: '^0$' }], hints: ['cleanup-demo; echo $?', 'ls /tmp | wc -l'], solution: ['cleanup-demo; echo $?', 'ls /tmp | wc -l'] }),
        term('s36-2-3', 'fix', 'worker faqat INT ni tutadi, uni esa TERM signali bilan tugatishmoqda, shuning uchun xabar chiqmayapti. Tuzoqqa TERM ni qoʻshing va ishga tushiring.', { files: EX, broken: 'worker', checks: [{ file: '/home/learner/bin/worker', has: 'INT TERM' }, { out: '^signal olindi, chiqyapman$' }], hints: ["sed -i 's/ INT$/ INT TERM/' ~/bin/worker", 'worker'], solution: ["sed -i 's/ INT$/ INT TERM/' ~/bin/worker", 'worker'] }),
        term('s36-2-4', 'do', 'Joriy shellda INT ga «Ctrl-C yordam bermaydi» deb chiqaradigan tuzoq qoʻying va oʻzingizga kill -INT $$ signalini yuboring.', { files: EX, checks: [{ cmd: 'kill\\s+-(INT|2|SIGINT)\\s+\\$\\$' }, { out: '^Ctrl-C yordam bermaydi$' }], hints: ["trap 'echo \"Ctrl-C yordam bermaydi\"' INT", 'kill -INT $$'], solution: ["trap 'echo \"Ctrl-C yordam bermaydi\"' INT", 'kill -INT $$'] }),
        term('s36-2-5', 'do', 'INT eʼtiborsiz qoldiriladigan qiling, tuzoqni koʻrsating, soʻng uni bekor qiling va qolgan tuzoqlar sonini chiqaring: «tuzoqlar: 0».', { files: EX, checks: [{ cmd: 'trap\\s+(""|\'\')\\s+INT' }, { cmd: 'trap\\s+-\\s+INT' }, { last: '^tuzoqlar: 0$' }], hints: ['trap "" INT; trap -p INT', 'trap - INT; echo "tuzoqlar: $(trap -p | wc -l)"'], solution: ['trap "" INT; trap -p INT', 'trap - INT; echo "tuzoqlar: $(trap -p | wc -l)"'] }),
        term('s36-2-6', 'do', '15 raqamli signalning nomini va HUP signalining raqamini bilib oling.', { files: EX, checks: [{ out: '^TERM$' }, { last: '^1$' }], hints: ['kill -l 15; kill -l HUP'], solution: ['kill -l 15; kill -l HUP'] }),
        pick('s36-2-7', 'predict', 'Skript: trap \'echo bye\' EXIT; exit 2. Nima chiqadi va u qaysi kod bilan tugaydi?', ['bye, kod 0', 'bye, kod 2', 'hech narsa, kod 2', 'bye, kod 1'], 1, 'EXIT tuzogʻi qaytarish kodini oʻzgartirmaydi.'),
        pick('s36-2-8', 'choose', 'tmp=$(mktemp) DAN OLDIN yozilgan trap "rm -f $tmp" EXIT nega faylni oʻchirmaydi?', ['Qoʻshtirnoq tayinlash paytida boʻsh $tmp ni kengaytirdi', 'EXIT ishlamaydi', 'rm -f oʻchirmaydi', 'sudo kerak'], 0, 'Bitta tirnoq kerak.'),
        pick('s36-2-9', 'predict', 'INT ishlov beruvchisi exit siz funksiya. Ctrl-C dan keyin nima boʻladi?', ['Skript tugaydi', 'Ishlov beruvchi bajariladi va skript ishini davom ettiradi', 'Hech narsa', 'Terminal yopiladi'], 1, 'Tugash — faqat aniq exit bilan.'),
      ],
    },
    {
      id: 'async-fifo',
      title: 'Fon ishlari, wait va nomli kanallar',
      lead: 'Skript uzoq ishni fonda ishga tushirib, oʻz ishi bilan band boʻlishi va uni kutishi mumkin. Ikki jarayon esa fayl tizimidagi «nomli quvur» orqali maʼlumot almashishi mumkin.',
      model: [
        '`cmd &` — fonda ishga tushirish; `$!` — oxirgi fon jarayonining PID i (shellning oʻz PID i boʻlgan `$$` bilan adashtirmang).',
        '`wait` — barcha fon ishlarini kutish, `wait $pid` — aniq birini; `wait $pid` ning qaytarish kodi — oʻsha jarayonning tugash kodi.',
        'Odatiy shablon: `uzoq_ish & pid=$!; …oʻz ishi…; wait "$pid" || echo "nosozlik"`.',
        '**Nomli kanal** `mkfifo pipe1` bilan yaratiladi; `ls -l` da u `p` harfi bilan belgilanadi. Bir jarayon `ls -l > pipe1` bilan yozadi, ikkinchisi `cat < pipe1` bilan oʻqiydi. Yozish oʻquvchi paydo boʻlguncha kutadi, aksincha ham shunday, shuning uchun yozuvchini odatda fonda yoki boshqa terminalda ishga tushirishadi.',
        'Kanaldan maʼlumot **bir marta** oʻqiladi: oʻqilgani yoʻqoladi. `[[ -p f ]]` f kanal ekanini tekshiradi.',
      ],
      syntax: { synopsis: 'cmd & pid=$!; wait $pid   ·   mkfifo pipe; writer > pipe & reader < pipe', options: [['&', 'fon', ''], ['$!', 'fon jarayonining PID i', ''], ['wait', 'hammasini kutish', ''], ['wait $pid', 'bittasini kutish, uning kodi', ''], ['mkfifo', 'kanal yaratish', 'p turi'], ['[[ -p f ]]', 'bu kanalmi?', '']] },
      examples: [
        { title: 'wait orqali kod', cmd: '(exit 3) & wait $!; echo $?', out: '3', note: 'wait fon jarayonining kodini qaytardi.' },
        { title: 'Kanal', cmd: 'mkfifo pipe1; ls -l pipe1', out: 'prw-r--r--', note: 'p turi.' },
      ],
      confuse: [
        { a: ['$!', 'oxirgi fon jarayoni'], b: ['$$', 'shellning oʻzi'], rule: '! — «qoʻyib yuborilgani».' },
        { a: ['|', 'nomsiz kanal, buyruqning bitta satrida'], b: ['mkfifo', 'nomli kanal, istalgan jarayonlar oʻrtasida'], rule: 'Nomli kanal fayl tizimida yashaydi.' },
      ],
      errors: [{ msg: 'bash: wait: pid 9999 is not a child of this shell', why: 'Faqat oʻzining fon avlodlarini kutish mumkin.' }],
      quiz: [{ q: 'wait $pid nimani qaytaradi?', options: ['Doim 0', 'pid jarayonining tugash kodini', 'PID ni', 'Topshiriqlar sonini'], answer: 1, why: 'Fondagi ish muvaffaqiyatli oʻtganini shunday bilishadi.' }],
      tasks: [
        term('s36-3-1', 'repeat', 'sleep 2 ni fonda ishga tushiring va uning PID ini chiqaring.', { files: EX, checks: [{ cmd: 'sleep\\s+2\\s*&' }, { cmd: '\\$!' }, { last: '^\\d+$' }], hints: ['sleep 2 & echo $!'], solution: ['sleep 2 & echo $!'] }),
        term('s36-3-2', 'do', 'sleep 1 ni fonda ishga tushiring, wait bilan kuting va «tayyor» deb chiqaring.', { files: EX, checks: [{ cmd: '\\bwait\\b' }, { last: '^tayyor$' }], hints: ['sleep 1 & wait; echo tayyor'], solution: ['sleep 1 & wait; echo tayyor'] }),
        term('s36-3-3', 'do', 'Fonda (exit 3) pastki shellini ishga tushiring, uni PID orqali kuting va kodni chiqaring.', { files: EX, checks: [{ cmd: 'wait\\s+("?\\$!|"?\\$\\w+)' }, { last: '^3$' }], hints: ['(exit 3) & wait $!; echo $?'], solution: ['(exit 3) & wait $!; echo $?'] }),
        term('s36-3-4', 'do', 'async-parent ni ishga tushiring: u fonda async-child ni boshlaydi va uni kutadi. Bola jarayon qaysi kodni qaytardi?', { files: EX, checks: [{ cmd: '^async-parent' }, { last: '5 kodi bilan tugadi\\.$' }], hints: ['async-parent'], solution: ['async-parent'] }),
        pick('s36-3-5', 'predict', 'Haqiqiy tizimda async-parent «Ota: … kutyapman» qatorini «Bola: tayyor.» dan oldinroq chiqaradi. Nega?', ['Bola jarayon parallel ishlaydi va 1 s uxlaydi, ota jarayon esa darrov davom etadi', 'Ota muhimroq', 'wait oldinroq chiqaradi', 'Tasodif'], 0, 'Fon — parallel degani.'),
        term('s36-3-6', 'do', 'pipe1 nomli kanalini yarating va uni ls -l da koʻrsating.', { files: EX, checks: [{ cmd: 'mkfifo\\s+pipe1' }, { last: '^prw' }], hints: ['mkfifo pipe1; ls -l pipe1'], solution: ['mkfifo pipe1; ls -l pipe1'] }),
        term('s36-3-7', 'do', 'pipe1 kanali orqali: fonda unga ls -l data ni yozing, soʻng cat < pipe1 bilan oʻqing.', { files: EX, checks: [{ cmd: '>\\s*pipe1\\s*&' }, { last: 'people\\.csv' }], hints: ['mkfifo pipe1', 'ls -l data > pipe1 &', 'cat < pipe1'], solution: ['mkfifo pipe1', 'ls -l data > pipe1 &', 'cat < pipe1'] }),
        term('s36-3-8', 'do', 'pipe2 ni yarating va [[ -p ]] bilan bu kanal ekanini tekshiring: «kanal» deb chiqaring.', { files: EX, checks: [{ cmd: '-p\\s+pipe2' }, { last: '^kanal$' }], hints: ['mkfifo pipe2; [[ -p pipe2 ]] && echo kanal'], solution: ['mkfifo pipe2; [[ -p pipe2 ]] && echo kanal'] }),
        pick('s36-3-9', 'predict', 'Bitta terminalda & siz ls -l > pipe1 bajarildi. Nima boʻladi?', ['Taklif satri darrov qaytadi', 'Kimdir pipe1 ni oʻqiy boshlamaguncha buyruq «qotib qoladi»', 'Xato', 'Maʼlumotlar faylga yoziladi'], 1, 'Kanalga yozish oʻquvchini kutadi.'),
      ],
    },
  ],
  scenario: {
    title: 'Tungi hisobot',
    intro: 'Ishonchli skript tuzing: vaqtinchalik fayl tuzoq bilan tozalanadi, saralash fonda ketadi, yakun esa wait dan keyin chiqariladi.',
    files: { ...SANDBOX },
    steps: [
      { goal: '~/bin/nightly ni yarating: tmp=$(mktemp) va uni oʻchiradigan EXIT ga trap; fonda sort -u ~/data/names.txt > ~/sorted.txt (pid ni eslab qoling); { } guruhi bilan $tmp ga «== Tungi hisobot ==» va «data dagi fayllar: N» ni yozing; pid ni kuting va «Unikal ismlar: N» ni qoʻshib yozing; $tmp ni chiqaring.', checks: [{ file: '/home/learner/bin/nightly', has: 'trap' }, { file: '/home/learner/bin/nightly', has: 'mktemp' }, { file: '/home/learner/bin/nightly', has: 'wait' }], hint: "cat > ~/bin/nightly <<'EOF' … EOF; chmod +x ~/bin/nightly", solution: ['mkdir -p ~/bin', "cat > ~/bin/nightly <<'EOF'\n#!/bin/bash\n# nightly — vaqtinchalik fayl va fonda saralashli hisobot\ntmp=$(mktemp)\ntrap 'rm -f \"$tmp\"' EXIT\nsort -u ~/data/names.txt > ~/sorted.txt &\npid=$!\n{\n    echo \"== Tungi hisobot ==\"\n    echo \"data dagi fayllar: $(ls ~/data | wc -l)\"\n} > \"$tmp\"\nwait \"$pid\"\necho \"Unikal ismlar: $(wc -l < ~/sorted.txt)\" >> \"$tmp\"\ncat \"$tmp\"\nEOF", 'chmod +x ~/bin/nightly'] },
      { goal: 'nightly ni ishga tushiring.', checks: [{ last: '^== Tungi hisobot ==\\ndata dagi fayllar: 3\\nUnikal ismlar: 3$' }], hint: 'nightly', solution: ['nightly'] },
      { goal: 'Vaqtinchalik fayl tozalanganiga ishonch hosil qiling: /tmp dagi fayllar sonini chiqaring (0 boʻlishi kerak).', checks: [{ cmd: 'ls\\s+/tmp' }, { last: '^0$' }], hint: 'ls /tmp | wc -l', solution: ['ls /tmp | wc -l'] },
    ],
  },
}
