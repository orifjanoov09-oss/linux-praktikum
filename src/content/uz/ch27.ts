import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HEAD = '#!/bin/bash\n# sys_info_page: tizim haqidagi maʼlumotlar sahifasi\nTITLE="Tizim haqida maʼlumot: $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Yaratilgan vaqt: $CURRENT_TIME, foydalanuvchi: $USER"\n\n'
const UP = 'report_uptime () {\n\tcat <<- _EOF_\n\t\t<h2>Tizimning ishlash vaqti</h2>\n\t\t<pre>$(uptime)</pre>\n\t\t_EOF_\n\treturn\n}\n\n'
const DISK = 'report_disk_space () {\n\tcat <<- _EOF_\n\t\t<h2>Disklardagi joy</h2>\n\t\t<pre>$(df -h)</pre>\n\t\t_EOF_\n\treturn\n}\n\n'
const HOME_OLD = 'report_home_space () {\n\tcat <<- _EOF_\n\t\t<h2>Uy katalogidagi joy</h2>\n\t\t<pre>$(du -sh $HOME)</pre>\n\t\t_EOF_\n\treturn\n}\n\n'
const HOME_NEW = 'report_home_space () {\n\tif [ "$(id -u)" -eq 0 ]; then\n\t\tcat <<- _EOF_\n\t\t\t<h2>Uy kataloglaridagi joy</h2>\n\t\t\t<pre>$(du -sh /home/*)</pre>\n\t\t\t_EOF_\n\telse\n\t\tcat <<- _EOF_\n\t\t\t<h2>Uy katalogidagi joy</h2>\n\t\t\t<pre>$(du -sh $HOME)</pre>\n\t\t\t_EOF_\n\tfi\n\treturn\n}\n\n'
const PAGE = 'cat << _EOF_\n<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t\t$(report_uptime)\n\t\t$(report_disk_space)\n\t\t$(report_home_space)\n\t</body>\n</html>\n_EOF_\n'
const V6 = HEAD + UP + DISK + HOME_OLD + PAGE
const V7 = HEAD + UP + DISK + HOME_NEW + PAGE
const V7_BROKEN = V7.replace('\tfi\n', '')
const BIN = '/home/learner/bin/sys_info_page'
const PX = (v: string): FsSpec => ({ ...SANDBOX, [BIN]: { c: v, x: true } })

const IX: FsSpec = {
  ...SANDBOX,
  '/home/learner/backup': { dir: true },
  '/home/learner/logs/empty.log': { c: '' },
  '/home/learner/checklog.sh': { c: '#!/bin/bash\n# checklog: jurnalda xato boʻlsa, kod 1\nif grep -q ERROR logs/app.log; then\n    exit 1\nfi\nexit 0\n', x: true },
}

export const ch27: Chapter = {
  id: 27, book: 'shotts', title: 'Tarmoqlanish: if', ref: { url: BOOK },
  summary: 'Skript qaror qabul qila boshlaydi: tugash kodi, if/elif/else, test buyrugʻi va uning ifodalari, zamonaviy [[ ]] va (( )), mantiqiy operatorlar. Loyihada root va oddiy foydalanuvchi uchun turlicha hisobot.',
  polygon: { files: { ...IX, [BIN]: { c: V7, x: true } } },
  topics: [
    {
      id: 'if-status',
      title: 'if va tugash kodi',
      lead: 'bash dagi if «ifodani» emas, buyruq nima bilan tugaganini tekshiradi. Buni tushunsangiz, tarmoqlanishlarning butun sintaksisini tushunasiz.',
      model: [
        'Har bir buyruq tugaganda tizimga **tugash kodi** (exit status) beradi: 0–255 oraligʻidagi son. **0 — muvaffaqiyat**, qolgani — qandaydir muvaffaqiyatsizlik. Oxirgi buyruqning kodi `$?` da saqlanadi.',
        '`true` doim 0 qaytaradi, `false` — 1. Masalan, `ls yoq_bunaqasi` 2 qaytaradi, mos kelmagan `grep` esa 1.',
        '`if buyruqlar; then …; elif buyruqlar; then …; else …; fi` — if dan keyingi **oxirgi** buyruq 0 qaytarsa, then tarmogʻi bajariladi. Aks holda elif tekshiriladi, undan keyin else.',
        'Shuning uchun if dan keyin istalgan buyruqni qoʻyish mumkin: `if grep -q ERROR app.log`, `if mkdir backup`, `if id alice`. grep ning `-q` kaliti natijani yashiradi: faqat kod kerak.',
        'Skript oʻz kodini `exit N` buyrugʻi bilan tanlaydi, funksiya esa `return N` bilan. Ularsiz kod oxirgi bajarilgan buyruqdan olinadi.',
      ],
      syntax: { synopsis: 'if buyruqlar; then buyruqlar; [elif buyruqlar; then buyruqlar;] [else buyruqlar;] fi', options: [['$?', 'oxirgi buyruqning kodi', 'natijani tekshirish'], ['true / false', 'doim 0 / doim 1', 'sinov va sikllar uchun'], ['if cmd; then', '0 kodida tarmoq', 'istalgan buyruqlar'], ['elif', 'yana bir shart', 'zanjirlar'], ['exit N', 'skriptning kodi', 'chaqiruvchiga signal']] },
      examples: [
        { title: 'Tugash kodi', cmd: 'ls data > /dev/null; echo $?; ls nope; echo $?', out: '0', note: 'Muvaffaqiyat — 0, ls xatosi — 2.' },
        { title: 'Buyruq boʻyicha if', cmd: 'if grep -q ERROR logs/app.log; then echo "Xatolar bor"; fi', out: 'Xatolar bor', note: 'grep ning kodi tekshiriladi.' },
      ],
      confuse: [
        { a: ['0', 'muvaffaqiyat / if uchun «rost»'], b: ['1, 2, …', 'muvaffaqiyatsizlik / «yolgʻon»'], rule: 'Koʻp tillardagining aksi.' },
        { a: ['exit', 'skriptdan chiqish'], b: ['return', 'funksiyadan chiqish'], rule: 'Ikkalasi ham tugash kodini beradi.' },
      ],
      errors: [{ msg: "syntax error near unexpected token `fi'", why: 'then yoki then/fi oldidagi ; unutilgan.' }, { msg: "syntax error: unexpected end of file", why: 'Yopuvchi fi yoʻq.' }],
      quiz: [{ q: 'bash dagi if nimani tekshiradi?', options: ['Ifodaning qiymatini', 'Shartdagi oxirgi buyruqning tugash kodini', 'Buyruqning natijasini', 'Oʻzgaruvchining borligini'], answer: 1, why: '0 boʻlsa then, boʻlmasa else.' }],
      tasks: [
        term('s27-1-1', 'repeat', 'ls data ni, keyin ls nope ni bajaring va har birining ortidan tugash kodini chiqaring.', { files: IX, checks: [{ cmd: '^ls\\s+data' }, { out: '^0$' }, { last: '^2$' }], hints: ['ls data; echo $?', 'ls nope; echo $?'], solution: ['ls data; echo $?', 'ls nope; echo $?'] }),
        pick('s27-1-2', 'predict', 'false; echo $? — nima chiqadi?', ['0', '1', 'false', 'Hech narsa'], 1, 'false doim 1 qaytaradi.'),
        term('s27-1-3', 'do', 'Agar logs/app.log da ERROR bor satr boʻlsa, «Xatolar bor» deb chiqaring. Jurnal satrlarining oʻzi chop etilmasligi kerak.', { files: IX, checks: [{ cmd: '^if\\s+grep\\s+-q' }, { last: '^Xatolar bor$' }], hints: ['if grep -q ERROR logs/app.log; then echo "Xatolar bor"; fi'], solution: ['if grep -q ERROR logs/app.log; then echo "Xatolar bor"; fi'] }),
        term('s27-1-4', 'fix', 'Buyruq faqat «Xatolar bor» deb chop etishi kerak, lekin jurnal satrlarini ham chop etyapti. Tuzating.', { files: IX, broken: 'if grep ERROR logs/app.log; then echo "Xatolar bor"; fi', checks: [{ cmd: 'grep\\s+-q' }, { last: '^Xatolar bor$' }], hints: ['grep ning -q (quiet) kaliti.'], solution: ['if grep -q ERROR logs/app.log; then echo "Xatolar bor"; fi'] }),
        term('s27-1-5', 'do', 'backup katalogini if orqali yaratib koʻring: muvaffaqiyatli boʻlsa «Yaratildi», xato boʻlsa «Allaqachon bor» deb chiqaring.', { files: IX, checks: [{ cmd: '^if\\s+mkdir\\s+backup' }, { last: '^Allaqachon bor$' }], hints: ['if mkdir backup; then echo "Yaratildi"; else echo "Allaqachon bor"; fi'], solution: ['if mkdir backup; then echo "Yaratildi"; else echo "Allaqachon bor"; fi'] }),
        term('s27-1-6', 'do', 'if id orqali bob foydalanuvchisi mavjudligini tekshiring: «bob bor» yoki «bob yoʻq» deb chiqaring. id ning oʻz natijasini /dev/null ga yashiring.', { files: IX, checks: [{ cmd: '^if\\s+id\\s+bob\\s*>\\s*/dev/null' }, { last: '^bob bor$' }], hints: ['if id bob > /dev/null 2>&1; then echo "bob bor"; else echo "bob yoʻq"; fi'], solution: ['if id bob > /dev/null 2>&1; then echo "bob bor"; else echo "bob yoʻq"; fi'] }),
        term('s27-1-7', 'do', 'checklog.sh ni ishga tushiring va uning tugash kodini chiqaring. Skriptdan kod nega shunday ekanini koʻring.', { files: IX, checks: [{ cmd: 'checklog' }, { last: '^1$' }], hints: ['./checklog.sh; echo $?', 'cat checklog.sh'], solution: ['./checklog.sh; echo $?'] }),
        term('s27-1-8', 'do', 'checklog.sh ning kodini if da ishlating: muvaffaqiyatda «Jurnal toza», aks holda «Tahlil kerak» deb chiqaring.', { files: IX, checks: [{ cmd: '^if\\s+\\./checklog' }, { last: '^Tahlil kerak$' }], hints: ['if ./checklog.sh; then echo "Jurnal toza"; else echo "Tahlil kerak"; fi'], solution: ['if ./checklog.sh; then echo "Jurnal toza"; else echo "Tahlil kerak"; fi'] }),
        pick('s27-1-9', 'choose', 'Skript chaqiruvchiga faylni topa olmaganini bildirishi kerak. Qanday qilish toʻgʻri?', ['echo "xato"', 'exit 1', 'return "fayl yoʻq"', 'skript boshida false'], 1, 'Nolga teng boʻlmagan kod exit orqali beriladi.'),
      ],
    },
    {
      id: 'test-expr',
      title: 'test buyrugʻi va [ ]',
      lead: '«Fayl bormi?», «satr boʻshmi?», «son kattaroqmi?» kabi tekshiruvlar uchun test buyrugʻi bor. Uning ikkinchi shakli — hamma ishlatadigan kvadrat qavslar.',
      model: [
        '`test ifoda` va `[ ifoda ]` — bir xil narsa. `[` — **buyruq**, `]` esa uning oxirgi argumenti. Shuning uchun boʻshliqlar shart: `[ -f x ]`, `[-f x]` emas.',
        'Fayllar: `-e` mavjud, `-f` oddiy fayl, `-d` katalog, `-s` boʻsh emas, `-r -w -x` oʻqish/yozish/ishga tushirish mumkin, `-L` havola, `a -nt b` yangiroq.',
        'Satrlar: `-z s` boʻsh, `-n s` boʻsh emas, `a = b` teng, `a != b` teng emas. Sonlar: `-eq -ne -lt -le -gt -ge` (teng, teng emas, kichik, ≤, katta, ≥).',
        '**Oʻzgaruvchilarni doim qoʻshtirnoqqa oling**: `[ "$v" = yes ]`. Qoʻshtirnoqsiz boʻsh `$v` yoʻqolib ketadi va test `[ = yes ]` ni koʻradi — «unary operator expected». Boʻshliqli qiymat esa «too many arguments» beradi.',
        '`[ ]` ichidagi `>` va `<` — bu **yoʻnaltirish**! `[ 10 > 9 ]` nomi 9 boʻlgan fayl yaratadi. Sonlar uchun `-gt`, satrlar uchun `\\>` yoki `[[ ]]` ishlatiladi.',
        'Birlashtirish: `!` — emas, `-a` — va, `-o` — yoki (bitta qavs ichida), yoki bir nechta `[ ]` ni `&&` va `||` orqali.',
      ],
      syntax: { synopsis: '[ -f fayl ]   [ "$s" = matn ]   [ "$n" -gt 5 ]   [ ! -e fayl ]', options: [['-e -f -d', 'bor / fayl / katalog', 'yoʻllarni tekshirish'], ['-s', 'fayl boʻsh emas', 'jurnallar'], ['-r -w -x', 'huquqlar', 'ishga tushirishdan oldin'], ['-z -n', 'satr boʻsh / boʻsh emas', 'oʻzgaruvchilar'], ['= !=', 'satrlar', 'matnni solishtirish'], ['-eq -lt -gt …', 'sonlar', 'sonlarni solishtirish'], ['! -a -o', 'emas / va / yoki', 'murakkab shartlar']] },
      examples: [
        { title: 'Katalogni tekshirish', cmd: 'if [ -d projects ]; then echo "Katalog bor"; fi', out: 'Katalog bor', note: '[ — buyruq, boʻshliqlar kerak.' },
        { title: 'Qoʻshtirnoqsiz', cmd: 'e=; [ $e = x ]', out: 'unary operator expected', note: 'Boʻsh oʻzgaruvchi buyruqdan yoʻqolib qoldi.' },
      ],
      confuse: [
        { a: ['[ "$a" = "$b" ]', 'satrlar'], b: ['[ "$a" -eq "$b" ]', 'sonlar'], rule: 'Matn uchun =, sonlar uchun -eq.' },
        { a: ['[ 10 > 9 ]', '9 faylga yoʻnaltirish!'], b: ['[ 10 -gt 9 ]', 'sonlarni solishtirish'], rule: '[ ] ichida > < ishlatmang.' },
      ],
      errors: [{ msg: 'bash: [: =: unary operator expected', why: 'Qoʻshtirnoqsiz boʻsh oʻzgaruvchi.' }, { msg: 'bash: [: too many arguments', why: 'Boʻshliqli qiymat qoʻshtirnoqsiz yozilgan.' }, { msg: "bash: [: missing `]'", why: '] oldida boʻshliq yoʻq yoki ] umuman yoʻq.' }, { msg: 'bash: [: abc: integer expression expected', why: '-gt/-eq ga son boʻlmagan qiymat berilgan.' }],
      quiz: [{ q: '[ "$v" = yes ] ni nega qoʻshtirnoq bilan yozishadi?', options: ['Chiroyli boʻlishi uchun', 'Boʻsh yoki koʻp soʻzli qiymat bitta argument boʻlib qolishi uchun', 'Shunda tezroq', 'Aks holda $v kengaytirilmaydi'], answer: 1, why: 'Qoʻshtirnoqsiz soʻz yoʻqoladi yoki boʻlinib ketadi.' }],
      tasks: [
        term('s27-2-1', 'repeat', 'Agar projects katalog boʻlsa, «Katalog bor» deb chiqaring.', { files: IX, checks: [{ cmd: '\\[\\s+-d\\s+projects\\s+\\]' }, { last: '^Katalog bor$' }], hints: ['if [ -d projects ]; then echo "Katalog bor"; fi'], solution: ['if [ -d projects ]; then echo "Katalog bor"; fi'] }),
        term('s27-2-2', 'do', '/etc/shadow ni oʻqiy olasizmi, tekshiring: agar yoʻq boʻlsa, «Ruxsat yoʻq» deb chiqaring ([ ] va || orqali).', { files: IX, checks: [{ cmd: '\\[\\s+-r\\s+/etc/shadow\\s+\\]\\s*\\|\\|' }, { last: '^Ruxsat yoʻq$' }], hints: ['[ -r /etc/shadow ] || echo "Ruxsat yoʻq"'], solution: ['[ -r /etc/shadow ] || echo "Ruxsat yoʻq"'] }),
        term('s27-2-3', 'do', 'Agar logs/empty.log jurnali boʻsh boʻlsa (-s emas), «Jurnal boʻsh» deb chiqaring.', { files: IX, checks: [{ cmd: '!\\s+-s|-s.*\\|\\|' }, { last: '^Jurnal boʻsh$' }], hints: ['if [ ! -s logs/empty.log ]; then echo "Jurnal boʻsh"; fi'], solution: ['if [ ! -s logs/empty.log ]; then echo "Jurnal boʻsh"; fi'] }),
        term('s27-2-4', 'fix', 'Tekshiruv «too many arguments» deb xato beryapti. «ha» chiqishi uchun tuzating.', { files: IX, broken: 'v="a b"; [ $v = "a b" ] && echo ha', checks: [{ cmd: '\\[\\s+"\\$v"' }, { last: '^ha$' }], hints: ['$v ni qoʻshtirnoqqa oling.'], solution: ['v="a b"; [ "$v" = "a b" ] && echo ha'] }),
        term('s27-2-5', 'fix', 'answer oʻzgaruvchisi boʻsh, tekshiruv esa «unary operator expected» xatosi bilan yiqilyapti. «yoʻq» chiqishi uchun tuzating.', { files: IX, broken: 'answer=; [ $answer = yes ] && echo ha || echo yoʻq', checks: [{ cmd: '"\\$answer"' }, { last: '^yoʻq$' }], hints: ['[ "$answer" = yes ]'], solution: ['answer=; [ "$answer" = yes ] && echo ha || echo yoʻq'] }),
        term('s27-2-6', 'do', 'data/names.txt dagi satrlar sonini n ga saqlang va n 5 dan katta boʻlsa «Beshdan koʻp», aks holda «Beshdan koʻp emas» deb chiqaring.', { files: IX, checks: [{ cmd: '-gt\\s+5' }, { last: '^Beshdan koʻp$' }], hints: ['n=$(wc -l < data/names.txt)', 'if [ "$n" -gt 5 ]; then echo "Beshdan koʻp"; else echo "Beshdan koʻp emas"; fi'], solution: ['n=$(wc -l < data/names.txt)', 'if [ "$n" -gt 5 ]; then echo "Beshdan koʻp"; else echo "Beshdan koʻp emas"; fi'] }),
        pick('s27-2-7', 'predict', '[ 10 > 9 ] buyrugʻi nima qiladi?', ['10 9 dan katta boʻlgani uchun 0 qaytaradi', '«9» faylini yaratadi va 0 qaytaradi', 'Sintaksis xatosini beradi', '1 qaytaradi'], 1, '> — [ ning natijasini 9 fayliga yoʻnaltirish.'),
        term('s27-2-8', 'do', 'BACKUP_DIR oʻzgaruvchisi boʻsh boʻlsa (-z), «Oʻzgaruvchi berilmagan» deb chiqaring.', { files: IX, checks: [{ cmd: '-z\\s+"\\$BACKUP_DIR"' }, { last: '^Oʻzgaruvchi berilmagan$' }], hints: ['[ -z "$BACKUP_DIR" ] && echo "Oʻzgaruvchi berilmagan"'], solution: ['[ -z "$BACKUP_DIR" ] && echo "Oʻzgaruvchi berilmagan"'] }),
        term('s27-2-9', 'do', 'Bitta test buyrugʻi bilan ([ ] siz) 3 soni 10 dan kichikligini tekshiring va «kichik» deb chiqaring.', { files: IX, checks: [{ cmd: '^test\\s+3\\s+-lt\\s+10' }, { last: '^kichik$' }], hints: ['test 3 -lt 10 && echo kichik'], solution: ['test 3 -lt 10 && echo kichik'] }),
      ],
    },
    {
      id: 'modern-tests',
      title: '[[ ]], (( )) va mantiq',
      lead: 'bash da tekshiruvlarning ikkita yaxshilangan shakli bor: satrlar va fayllar uchun [[ ]], sonlar uchun (( )). Ular bilan tuzoqlar kam, imkoniyatlar koʻp.',
      model: [
        '`[[ ifoda ]]` test biladigan hamma narsani tushunadi, ustiga: `satr =~ muntazam ifoda` (muntazam ifodaga moslik; guruhlar `BASH_REMATCH` massivida) va `satr == shablon` (shablon belgilar: `[[ $f == *.txt ]]`).',
        '`[[ ]]` ichida oʻzgaruvchilar soʻzlarga boʻlinmaydi, shuning uchun ularni qoʻshtirnoqqa olish shart emas. `<` va `>` satrlarni solishtiradi, yoʻnaltirmaydi. `&&` va `||` toʻgʻridan-toʻgʻri ichida yoziladi.',
        '`(( ifoda ))` — arifmetik tekshiruv: agar ifoda **nolga teng boʻlmasa**, kod 0. Ichida oddiy matematika: `(( n > 5 ))`, `(( n % 2 == 0 ))`, nomlar oldida `$` kerak emas.',
        'Buyruqlar orasidagi mantiq: `cmd1 && cmd2` — cmd2 faqat cmd1 muvaffaqiyatli boʻlsa; `cmd1 || cmd2` — faqat muvaffaqiyatsiz boʻlsa; `!` — kodni teskarisiga aylantiradi. Klassika: `mkdir -p temp && cd temp`, `[ -d archive ] || mkdir archive`.',
        '[[ ]] va (( )) — bash ning xususiyatlari; /bin/sh uchun yozilgan skriptlarda test ishlating.',
      ],
      syntax: { synopsis: '[[ $s =~ ifoda ]]   [[ $f == *.txt ]]   (( n > 5 ))   cmd1 && cmd2 || cmd3', options: [['=~', 'muntazam ifoda', 'formatni tekshirish'], ['== *.txt', 'shablon', 'fayl kengaytmalari'], ['BASH_REMATCH', 'moslik guruhlari', 'qismlarni ajratib olish'], ['(( a > b ))', 'sonlar', 'arifmetika'], ['&&', 'va / muvaffaqiyatda', 'zanjirlar'], ['||', 'yoki / muvaffaqiyatsizlikda', 'zaxira variant'], ['!', 'emas', 'teskari qilish']] },
      examples: [
        { title: 'Formatni tekshirish', cmd: 'x=42; [[ $x =~ ^[0-9]+$ ]] && echo "Son"', out: 'Son', note: 'Muntazam ifoda qoʻshtirnoqsiz.' },
        { title: 'Juft-toq', cmd: 'n=7; if (( n % 2 == 0 )); then echo juft; else echo toq; fi', out: 'toq', note: '(( )) ichida $ kerak emas.' },
      ],
      confuse: [
        { a: ['[[ $s =~ ^a.c$ ]]', 'muntazam ifoda'], b: ["[[ $s =~ '^a.c$' ]]", 'aynan «^a.c$» matni'], rule: 'Muntazam ifoda qoʻshtirnoqqa olinmaydi.' },
        { a: ['(( n > 5 ))', 'sonlar'], b: ['[[ $n > 5 ]]', 'satrlar: "10" < "5"!'], rule: 'Sonlar uchun (( )).' },
      ],
      errors: [{ msg: 'bash: [[: syntax error in conditional expression', why: '[[ ]] ichida ortiqcha soʻz bor, masalan, operator unutilgan.' }],
      quiz: [{ q: '(( 0 )) (( 5 )) dan nimasi bilan farq qiladi?', options: ['Hech nimasi bilan', '(( 0 )) 1 kodini, (( 5 )) 0 kodini qaytaradi', 'Ikkalasi ham 0 qaytaradi', 'Bu xato'], answer: 1, why: 'Noldan farqli qiymat — «rost» (kod 0).' }],
      tasks: [
        term('s27-3-1', 'repeat', 'x=42 ni bering va [[ =~ ]] orqali x faqat raqamlardan iboratligini tekshiring: «Son» deb chiqaring.', { files: IX, checks: [{ cmd: '\\[\\[.*=~' }, { last: '^Son$' }], hints: ['x=42; [[ $x =~ ^[0-9]+$ ]] && echo "Son"'], solution: ['x=42; [[ $x =~ ^[0-9]+$ ]] && echo "Son"'] }),
        term('s27-3-2', 'do', 'f=report.txt. [[ == ]] bilan shablon orqali bu .txt fayl ekanini tekshiring va «Matnli» deb chiqaring.', { files: IX, checks: [{ cmd: '==\\s*\\*\\.txt' }, { last: '^Matnli$' }], hints: ['f=report.txt; [[ $f == *.txt ]] && echo "Matnli"'], solution: ['f=report.txt; [[ $f == *.txt ]] && echo "Matnli"'] }),
        term('s27-3-3', 'do', 'n=7. (( )) orqali «juft» yoki «toq» deb chiqaring.', { files: IX, checks: [{ cmd: '\\(\\(\\s*n\\s*%\\s*2' }, { last: '^toq$' }], hints: ['if (( n % 2 == 0 )); then echo juft; else echo toq; fi'], solution: ['n=7', 'if (( n % 2 == 0 )); then echo juft; else echo toq; fi'] }),
        term('s27-3-4', 'do', 'n=15. && bilan bitta (( )) orqali n 10 dan 20 gacha (chegaralari bilan) ekanini tekshiring va «Oraliqda» deb chiqaring.', { files: IX, checks: [{ cmd: '\\(\\(.*&&.*\\)\\)' }, { last: '^Oraliqda$' }], hints: ['n=15; (( n >= 10 && n <= 20 )) && echo "Oraliqda"'], solution: ['n=15; (( n >= 10 && n <= 20 )) && echo "Oraliqda"'] }),
        term('s27-3-5', 'do', 'Bitta satrda: temp katalogini (-p) yarating va faqat bu muvaffaqiyatli boʻlsa, unga oʻting.', { files: IX, checks: [{ cmd: 'mkdir\\s+-p\\s+temp\\s*&&\\s*cd\\s+temp' }, { cwd: '/home/learner/temp' }], hints: ['mkdir -p temp && cd temp'], solution: ['mkdir -p temp && cd temp'] }),
        term('s27-3-6', 'do', 'archive katalogini faqat u hali yoʻq boʻlsagina yarating: [ -d ] tekshiruvi va ||.', { files: IX, checks: [{ cmd: '\\[\\s+-d\\s+archive\\s+\\]\\s*\\|\\|\\s*mkdir' }, { file: '/home/learner/archive', is: 'dir' }], hints: ['[ -d archive ] || mkdir archive'], solution: ['[ -d archive ] || mkdir archive'] }),
        term('s27-3-7', 'do', 'v="v2.15". ([0-9]+)\\.([0-9]+) guruhli muntazam ifoda bilan versiya raqamini ajratib oling va ikkinchi guruhni (15) chiqaring.', { files: IX, checks: [{ cmd: 'BASH_REMATCH\\[2\\]' }, { last: '^15$' }], hints: ['v="v2.15"; [[ $v =~ ([0-9]+)\\.([0-9]+) ]] && echo "${BASH_REMATCH[2]}"'], solution: ['v="v2.15"; [[ $v =~ ([0-9]+)\\.([0-9]+) ]] && echo "${BASH_REMATCH[2]}"'] }),
        pick('s27-3-8', 'predict', 'Nima chiqadi: [[ 10 > 9 ]] && echo ha || echo yoʻq ?', ['ha', 'yoʻq', 'Xato', '9 faylini yaratadi'], 1, '[[ ]] da > satrlarni solishtiradi: «1» < «9».'),
        pick('s27-3-9', 'choose', 'bash da sonlarni qaysi tekshiruv toʻgʻri solishtiradi?', ['[[ $a > $b ]]', '(( a > b ))', '[ $a > $b ]', '[ "$a" > "$b" ]'], 1, 'Sonlar uchun — (( )) yoki -gt.'),
      ],
    },
    {
      id: 'sys-info-root',
      title: 'Loyiha: root uchun hisobot',
      lead: 'Oddiy foydalanuvchi faqat oʻz uy katalogini koʻradi, root esa hammasini koʻra oladi. report_home_space ga tanlashni oʻrgatamiz.',
      model: [
        '`id -u` raqamli UID ni chop etadi; root da u **0**. Tekshiruv: `if [ "$(id -u)" -eq 0 ]; then …`.',
        'Root uchun funksiya `du -sh /home/*` ni chiqaradi — barcha uy kataloglari; boshqalar uchun `du -sh $HOME`.',
        '`$(id -u)` almashtirishini qoʻshtirnoqqa olamiz: buyruq hech narsa chiqarmasa, test yoʻqolib qolgan argumentni emas, boʻsh satrni koʻradi.',
        'Natijani tekshirish oson: oʻzingizdan va `sudo` orqali ishga tushiring. Katta tuzatishni ishga tushirishdan oldin `bash -n` foydali: sintaksisni bajarmasdan tekshiradi.',
      ],
      syntax: { synopsis: 'if [ "$(id -u)" -eq 0 ]; then … else … fi', options: [['id -u', 'foydalanuvchining UID si', 'root da 0'], ['du -sh /home/*', 'barcha uy kataloglari', 'root uchun'], ['sudo skript', 'root sifatida ishga tushirish', 'tarmoqni tekshirish'], ['bash -n', 'sintaksisni tekshirish', 'ishga tushirishdan oldin']] },
      examples: [
        { title: 'Ikki tarmoq', cmd: 'sys_info_page | grep -A1 "<h2>Uy katalog"', out: '<h2>Uy katalogidagi joy</h2>', note: 'sudo orqali sarlavha boshqacha boʻladi.' },
      ],
      confuse: [{ a: ['$USER = root', 'nomni almashtirib qoʻyish mumkin'], b: ['$(id -u) -eq 0', 'ishonchli tekshiruv'], rule: 'Huquqlarni UID belgilaydi.' }],
      errors: [{ msg: "syntax error near unexpected token `}'", why: 'if yopilmagan: bash fi ga yetmasdan funksiyaning } iga duch keldi.' }],
      quiz: [{ q: 'root ning UID si nechta?', options: ['1', '0', '1000', '65534'], answer: 1, why: 'root — doim UID 0.' }],
      tasks: [
        term('s27-4-1', 'repeat', 'Oʻz UID ingizni, keyin sudo orqali UID ni chiqaring.', { files: PX(V6), checks: [{ out: '^1000$' }, { cmd: '^sudo\\s+id\\s+-u' }, { last: '^0$' }], hints: ['id -u', 'sudo id -u'], solution: ['id -u', 'sudo id -u'] }),
        term('s27-4-2', 'do', 'report_home_space ni qayta yozing: UID 0 boʻlsa — du -sh /home/* bilan «Uy kataloglaridagi joy» boʻlimi, aks holda du -sh $HOME bilan avvalgi boʻlim. Ishga tushiring.', { files: PX(V6), editResult: V7, checks: [{ file: BIN, has: 'if [ "$(id -u)" -eq 0 ]; then' }, { file: BIN, has: '$(du -sh /home/*)' }, { out: '<h2>Uy katalogidagi joy</h2>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s27-4-3', 'do', 'Sahifani root sifatida ishga tushiring va undan alice katalogini toping.', { files: PX(V7), checks: [{ cmd: '^sudo\\s' }, { out: '/home/alice' }], hints: ['sudo ~/bin/sys_info_page | grep alice'], solution: ['sudo ~/bin/sys_info_page | grep alice'] }),
        pick('s27-4-4', 'predict', 'learner yangi versiyani sudo siz ishga tushiradi. Uy kataloglari boʻlimining <pre> ichida nechta satr boʻladi?', ['Birortasi ham yoʻq', 'Bitta — uning katalogi', 'Uchta — barcha kataloglar', 'Huquq xatosi'], 1, 'else tarmogʻi ishlaydi.'),
        term('s27-4-5', 'do', 'Tuzatishdan keyin skript ishlamay qoldi. Uning sintaksisini ishga tushirmasdan tekshiring.', { files: PX(V7_BROKEN), checks: [{ cmd: '^bash\\s+-n' }, { out: "syntax error near unexpected token `}'" }], hints: ['bash -n ~/bin/sys_info_page'], solution: ['bash -n ~/bin/sys_info_page'] }),
        term('s27-4-6', 'fix', 'report_home_space da if yopilmagan. Skriptni muharrirda oching, return dan oldin fi qoʻshing va ishga tushiring.', { files: PX(V7_BROKEN), broken: 'sys_info_page', editResult: V7, checks: [{ file: BIN, has: '\tfi\n\treturn' }, { out: '<h2>Uy katalogidagi joy</h2>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s27-4-7', 'do', 'Sahifaning «root versiyasi»ni ~/public_html/index.html ga saqlang (katalogni yarating) va unda bob borligini tekshiring.', { files: PX(V7), checks: [{ file: '/home/learner/public_html/index.html', has: '/home/bob' }, { last: '/home/bob' }], hints: ['mkdir -p ~/public_html', 'sudo ~/bin/sys_info_page > ~/public_html/index.html', 'grep bob ~/public_html/index.html'], solution: ['mkdir -p ~/public_html', 'sudo ~/bin/sys_info_page > ~/public_html/index.html', 'grep bob ~/public_html/index.html'] }),
        pick('s27-4-8', 'choose', 'Nega [ "$USER" = root ] ni emas, UID ni tekshiramiz?', ['Shunday qisqaroq', 'USER oʻzgaruvchisini almashtirib qoʻyish oson, haqiqiy huquqlarni esa UID belgilaydi', '$USER mavjud emas', 'Farqi yoʻq'], 1, 'Huquqlar UID ga bogʻliq.'),
      ],
    },
  ],
  scenario: {
    title: 'Disk qorovuli',
    intro: 'Ildiz boʻlimning toʻlganligini tekshiradigan va xavf darajasini bildiradigan skript yozing: ham matn bilan, ham tugash kodi bilan.',
    files: SANDBOX,
    steps: [
      { goal: '~/bin/diskcheck yarating: used — df / dan foiz (oxirgi satrning 5-ustuni, % siz); agar used ≥ 90 boʻlsa — «XAVFLI: N%» va exit 2; elif ≥ 70 boʻlsa — «Diqqat: N%» va exit 1; aks holda «Meʼyorda: N%» va exit 0.', checks: [{ file: '/home/learner/bin/diskcheck', has: 'elif' }, { file: '/home/learner/bin/diskcheck', re: 'exit 2' }], hint: "cat > ~/bin/diskcheck <<'EOF' … EOF", solution: ['mkdir -p ~/bin', "cat > ~/bin/diskcheck <<'EOF'\n#!/bin/bash\n# diskcheck: ildiz boʻlimning toʻlganligi\nused=$(df / | tail -1 | awk '{print $5}' | tr -d %)\nif (( used >= 90 )); then\n    echo \"XAVFLI: $used%\"\n    exit 2\nelif (( used >= 70 )); then\n    echo \"Diqqat: $used%\"\n    exit 1\nelse\n    echo \"Meʼyorda: $used%\"\n    exit 0\nfi\nEOF"] },
      { goal: 'Skriptni bajariladigan qiling, ishga tushiring va uning tugash kodini chiqaring.', checks: [{ out: '^Meʼyorda: 26%$' }, { last: '^0$' }], hint: 'chmod +x ~/bin/diskcheck; diskcheck; echo $?', solution: ['chmod +x ~/bin/diskcheck', 'diskcheck; echo $?'] },
      { goal: 'Koddan foydalaning: agar hammasi meʼyorda boʻlsa, «Yangilanishlarni oʻrnatish mumkin» deb chiqaring (&& orqali, diskcheck natijasini yashiring).', checks: [{ cmd: 'diskcheck\\s*>\\s*/dev/null\\s*&&' }, { last: '^Yangilanishlarni oʻrnatish mumkin$' }], hint: 'diskcheck > /dev/null && echo "Yangilanishlarni oʻrnatish mumkin"', solution: ['diskcheck > /dev/null && echo "Yangilanishlarni oʻrnatish mumkin"'] },
    ],
  },
}
