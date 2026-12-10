import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const LONGEST = `#!/bin/bash
# longest-word: har bir fayldagi eng uzun soʻz
for i; do
    if [[ -r "$i" ]]; then
        max_word=
        max_len=0
        for j in $(cat "$i"); do
            len=\${#j}
            if (( len > max_len )); then
                max_len=$len
                max_word=$j
            fi
        done
        echo "$i: '$max_word' ($max_len belgi)"
    fi
done
`
const HOMESPACE = `#!/bin/bash
# homespace: uy kataloglaridagi joy
format="%10s%8s%8s\\n"

if [[ "$(id -u)" -eq 0 ]]; then
    dir_list=/home/*
    user_name="barcha foydalanuvchilar"
else
    dir_list="$HOME"
    user_name="$USER"
fi

echo "<h2>Uy kataloglaridagi joy ($user_name)</h2>"
for i in $dir_list; do
    total_files="$(find "$i" -type f | wc -l)"
    total_dirs="$(find "$i" -type d | wc -l)"
    total_size="$(du -sh "$i" | cut -f 1)"
    echo "<h3>$i</h3>"
    echo "<pre>"
    printf "$format" "Kataloglar" "Fayllar" "Hajm"
    printf "$format" "$total_dirs" "$total_files" "$total_size"
    echo "</pre>"
done
`
const FX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/story.txt': { c: 'Buyruqlar satri kundalik vazifalarni avtomatlashtirish imkonini beradi\n' },
  '/home/learner/inbox/my notes.txt': { c: 'qaydlar\n' },
  '/home/learner/inbox/plan.txt': { c: 'reja\n' },
  '/home/learner/inbox/list.txt': { c: 'roʻyxat\n' },
  '/home/learner/bin/longest-word': { c: LONGEST, x: true },
  '/home/learner/bin/homespace': { c: HOMESPACE, x: true },
}

export const ch33: Chapter = {
  id: 33, book: 'shotts', title: 'Sikllar: for', ref: { url: BOOK },
  summary: 'for tayyor roʻyxatni — soʻzlar, shablon boʻyicha fayllar, buyruq natijasini — aylanib chiqadi yoki C tilidagi kabi sanaydi. Fayllarni ommaviy qayta ishlash va uy kataloglari haqida hisobot.',
  polygon: { files: FX },
  topics: [
    {
      id: 'for-list',
      title: 'Roʻyxat boʻyicha for',
      lead: 'while shart chin boʻlguncha aylanadi. Roʻyxat boʻylab oddiygina oʻtib chiqish kerak boʻlsa — fayllar, foydalanuvchilar, sonlar — for qulayroq: u keyingi elementni oʻzi oladi.',
      model: [
        '`for oʻzgaruvchi in soʻzlar; do buyruqlar; done` — oʻzgaruvchi roʻyxatdagi har bir soʻzni navbat bilan oladi va tana har biri uchun bajariladi.',
        'Roʻyxatni istalgan kengaytirish bilan olish mumkin: `{1..5}` yoki `{A..D}` — ketma-ketliklar; `*.txt` — shablon boʻyicha fayllar; `$(buyruq)` — buyruq natijasidagi soʻzlar.',
        'Hech narsa topmagan shablon **oʻz holicha** qoladi: `for f in *.zzz` bir marta f="*.zzz" bilan bajariladi. Ishlashdan oldin `[[ -e $f ]]` ni tekshirgan maʼqul.',
        '`for f in $(ls)` boʻshliqli nomlarda buziladi: natija soʻzlarga boʻlinib ketadi. Fayllarni shablon bilan aylaning: `for f in katalog/*`, shunda har bir nom butun qoladi. Tanadagi oʻzgaruvchini tirnoqqa oling: `"$f"`.',
        '`in …` siz (`for a; do`) sikl pozitsion parametrlarni aylanib chiqadi, bu `for a in "$@"` bilan bir xil.',
      ],
      syntax: { synopsis: 'for nom [in soʻzlar]; do buyruqlar; done', options: [['in A B C', 'aniq roʻyxat', 'bir nechta qiymat'], ['in {1..10}', 'ketma-ketlik', 'raqamlash'], ['in *.txt', 'shablon boʻyicha fayllar', 'ommaviy qayta ishlash'], ['in $(cmd)', 'natijadagi soʻzlar', 'foydalanuvchilar, hostlar'], ['for a; do', '"$@" argumentlari', 'skriptlar va funksiyalar']] },
      examples: [
        { title: 'Roʻyxat', cmd: 'for i in A B C D; do echo $i; done', out: 'D', note: '4 ta oʻtish.' },
        { title: 'Fayllar', cmd: 'for f in data/*.txt; do echo "$f: $(wc -l < "$f")"; done', out: 'data/names.txt: 6', note: 'Shablon boʻyicha har bir fayl.' },
      ],
      confuse: [{ a: ['for f in $(ls)', 'boʻshliqli nomlar buziladi'], b: ['for f in *', 'har bir nom butunligicha'], rule: 'Fayllar — shablon bilan, ls orqali emas.' }],
      errors: [{ msg: 'cp: cannot stat \'*.zzz\'', why: 'Shablon hech narsa topmagan va oʻzgaruvchida oʻz holicha qolgan.' }],
      quiz: [{ q: 'for i in {1..3} {a..b} ning tanasi necha marta bajariladi?', options: ['3', '5', '2', '6'], answer: 1, why: '1 2 3 a b — beshta soʻz.' }],
      tasks: [
        term('s33-1-1', 'repeat', 'for sikli bilan aniq roʻyxat boʻyicha A, B, C, D harflarini chiqaring.', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+A\\s+B' }, { last: '^A\\nB\\nC\\nD$' }], hints: ['for i in A B C D; do echo $i; done'], solution: ['for i in A B C D; do echo $i; done'] }),
        term('s33-1-2', 'do', '«Qadam 1» … «Qadam 5» ni chiqaring, roʻyxatni figurali qavslar bilan oling.', { files: FX, checks: [{ cmd: '\\{1\\.\\.5\\}' }, { last: '^Qadam 1\\nQadam 2\\nQadam 3\\nQadam 4\\nQadam 5$' }], hints: ['for i in {1..5}; do echo "Qadam $i"; done'], solution: ['for i in {1..5}; do echo "Qadam $i"; done'] }),
        term('s33-1-3', 'do', 'data dagi har bir .txt uchun «nom: satrlar soni» ni chiqaring.', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+data/\\*\\.txt' }, { last: '^data/names\\.txt: 6\\ndata/numbers\\.txt: 4\\ndata/story\\.txt: 1$' }], hints: ['for f in data/*.txt; do echo "$f: $(wc -l < "$f")"; done'], solution: ['for f in data/*.txt; do echo "$f: $(wc -l < "$f")"; done'] }),
        term('s33-1-4', 'do', '/etc/passwd dagi foydalanuvchi nomlarini (cut -d: -f1) aylanib chiqing va «Foydalanuvchi: nom» deb chiqaring.', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+\\$\\(cut' }, { out: '^Foydalanuvchi: bob$' }, { out: '^Foydalanuvchi: root$' }], hints: ['for u in $(cut -d: -f1 /etc/passwd); do echo "Foydalanuvchi: $u"; done'], solution: ['for u in $(cut -d: -f1 /etc/passwd); do echo "Foydalanuvchi: $u"; done'] }),
        pick('s33-1-5', 'predict', 'for f in *.zzz; do echo "[$f]"; done — .zzz fayllari yoʻq. Nima chiqadi?', ['Hech narsa', '[*.zzz]', '[]', 'Xato'], 1, 'Ishlamagan shablon oʻz holicha qoladi.'),
        term('s33-1-6', 'fix', 'Sikl inbox dagi har bir faylni qavs ichida chiqarishi kerak, lekin «my notes.txt» ikkita soʻzga boʻlinib ketyapti. Shablon orqali qayta yozing.', { files: FX, broken: 'for f in $(ls inbox); do echo "[$f]"; done', checks: [{ cmd: 'for\\s+f\\s+in\\s+inbox/\\*' }, { out: '^\\[inbox/my notes\\.txt\\]$' }], hints: ['for f in inbox/*; do echo "[$f]"; done'], solution: ['for f in inbox/*; do echo "[$f]"; done'] }),
        term('s33-1-7', 'do', 'show funksiyasi oʻz argumentlarini in siz for sikli bilan aylanib chiqadi va har birini <burchakli qavs> ichida chiqaradi. show x "y z" ni chaqiring.', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s*;\\s*do' }, { last: '^<x>\\n<y z>$' }], hints: ['show () { for a; do echo "<$a>"; done; }', 'show x "y z"'], solution: ['show () { for a; do echo "<$a>"; done; }', 'show x "y z"'] }),
        term('s33-1-8', 'do', 'Documents dagi har bir .txt ning zaxira nusxasini oling: fayl.txt → fayl.txt.bak.', { files: FX, checks: [{ cmd: '\\bfor\\b' }, { file: '/home/learner/Documents/notes.txt.bak', exists: true }, { file: '/home/learner/Documents/todo.txt.bak', exists: true }], hints: ['for f in Documents/*.txt; do cp "$f" "$f.bak"; done'], solution: ['for f in Documents/*.txt; do cp "$f" "$f.bak"; done'] }),
        pick('s33-1-9', 'choose', 'Nomida boʻshliq boʻlgan fayllarni toʻgʻri aylanib chiqish uchun nima yoziladi?', ['for f in $(ls dir)', 'for f in dir/*', 'for f in "$(ls dir)"', 'for f in $(find dir)'], 1, 'Shablon nomlarni soʻzlarga boʻlmaydi.'),
      ],
    },
    {
      id: 'for-c',
      title: 'C uslubidagi for',
      lead: 'Oddiygina sanash kerak boʻlganda — 0 dan 9 gacha, 2 qadam bilan, teskari tomonga — C tilidan kelgan for ning ikkinchi shakli qulay.',
      model: [
        '`for (( boshlanish; shart; qadam )); do …; done`. Boshlanish bir marta bajariladi, shart har bir oʻtishdan oldin tekshiriladi, qadam undan keyin bajariladi. Ichida arifmetika, `$` kerak emas.',
        '`for (( i=0; i<5; i++ ))` — 0, 1, 2, 3, 4. Qadam istalgancha boʻlishi mumkin: `i+=2`, `i--`, `i-=3`.',
        'Sonlar uchun muqobil — `seq` buyrugʻi: `seq 5`, `seq 2 2 10`, `seq 5 -1 1`; `for i in $(seq …)`.',
        'Sikllar ichma-ich joylashadi: tashqi sikl satrlar, ichki sikl ustunlar boʻyicha. `break` va `continue` for da ham while dagidek ishlaydi.',
      ],
      syntax: { synopsis: 'for (( i=0; i<N; i++ )); do buyruqlar; done', options: [['i=0', 'boshlangʻich qiymat', 'bir marta'], ['i<N', 'davom etish sharti', 'oʻtishdan oldin'], ['i++ / i+=2', 'qadam', 'oʻtishdan keyin'], ['seq A B', 'A dan B gacha sonlar', 'roʻyxat kabi'], ['seq A qadam B', 'qadam bilan', 'manfiy ham boʻlishi mumkin']] },
      examples: [
        { title: 'Sanash', cmd: 'for (( i=0; i<5; i++ )); do echo -n "$i "; done; echo', out: '0 1 2 3 4', note: 'Beshta oʻtish.' },
        { title: 'seq', cmd: 'for i in $(seq 5 -1 1); do echo -n "$i "; done; echo', out: '5 4 3 2 1', note: 'Manfiy qadam.' },
      ],
      confuse: [{ a: ['for i in {1..5}', 'roʻyxat oldindan maʼlum'], b: ['for (( i=1; i<=5; i++ ))', 'hisoblagich'], rule: 'Chegaralar oʻzgaruvchilarda boʻlsa — faqat (( )) yoki seq.' }],
      errors: [{ msg: '{1..$n} kengaytirilmaydi', why: 'Figurali qavslar oʻzgaruvchilardan oldin kengaytiriladi. for (( )) yoki seq dan foydalaning.' }],
      quiz: [{ q: 'for (( i=10; i>0; i-=3 )) necha marta bajariladi?', options: ['3', '4', '10', '0'], answer: 1, why: '10, 7, 4, 1.' }],
      tasks: [
        term('s33-2-1', 'repeat', 'C uslubidagi for bilan 0–4 sonlarini chiqaring.', { files: FX, checks: [{ cmd: 'for\\s*\\(\\(' }, { last: '^0\\n1\\n2\\n3\\n4$' }], hints: ['for (( i=0; i<5; i++ )); do echo $i; done'], solution: ['for (( i=0; i<5; i++ )); do echo $i; done'] }),
        term('s33-2-2', 'do', '0 dan 10 gacha juft sonlarni i+=2 qadami bilan chiqaring.', { files: FX, checks: [{ cmd: 'i\\s*\\+=\\s*2' }, { last: '^0\\n2\\n4\\n6\\n8\\n10$' }], hints: ['for (( i=0; i<=10; i+=2 )); do echo $i; done'], solution: ['for (( i=0; i<=10; i+=2 )); do echo $i; done'] }),
        term('s33-2-3', 'do', 'seq natijasi boʻyicha for sikli bilan 5…1 teskari sanashni bajaring.', { files: FX, checks: [{ cmd: 'seq\\s+5\\s+-1\\s+1' }, { last: '^5\\n4\\n3\\n2\\n1$' }], hints: ['for i in $(seq 5 -1 1); do echo $i; done'], solution: ['for i in $(seq 5 -1 1); do echo $i; done'] }),
        term('s33-2-4', 'do', '1 dan 5 gacha 7 ga koʻpaytirish jadvalini chiqaring: «7 x 1 = 7» …', { files: FX, checks: [{ cmd: 'for' }, { last: '^7 x 1 = 7\\n7 x 2 = 14\\n7 x 3 = 21\\n7 x 4 = 28\\n7 x 5 = 35$' }], hints: ['for (( i=1; i<=5; i++ )); do echo "7 x $i = $(( 7 * i ))"; done'], solution: ['for (( i=1; i<=5; i++ )); do echo "7 x $i = $(( 7 * i ))"; done'] }),
        term('s33-2-5', 'do', 'Ichma-ich sikllar bilan 1 2 va a b ning barcha birikmalarini chiqaring: 1a, 1b, 2a, 2b.', { files: FX, checks: [{ cmd: 'for.*for' }, { last: '^1a\\n1b\\n2a\\n2b$' }], hints: ['for i in 1 2; do for j in a b; do echo "$i$j"; done; done'], solution: ['for i in 1 2; do for j in a b; do echo "$i$j"; done; done'] }),
        term('s33-2-6', 'fix', 'Sikl 1–5 ni chiqarishi kerak, lekin 1–4 ni chiqaryapti. Shartni tuzating.', { files: FX, broken: 'for (( i=1; i<5; i++ )); do echo $i; done', checks: [{ cmd: 'i\\s*<=\\s*5' }, { last: '^1\\n2\\n3\\n4\\n5$' }], hints: ['i<=5'], solution: ['for (( i=1; i<=5; i++ )); do echo $i; done'] }),
        pick('s33-2-7', 'predict', 'n=3; for i in {1..$n}; do echo $i; done — nima chiqadi?', ['1 2 3 qatorma-qator', '{1..3}', '{1..3} — satr sifatida, oʻz holicha', 'Xato'], 2, 'Qavslar $n qoʻyilishidan oldin kengaytiriladi.'),
        term('s33-2-8', 'do', '4 8 15 16 23 42 sonlarini aylanib chiqing va birinchi toq sonda toʻxtang: «Birinchi toq son: N».', { files: FX, checks: [{ cmd: '\\bbreak\\b' }, { last: '^Birinchi toq son: 15$' }], hints: ['for n in 4 8 15 16 23 42; do if (( n % 2 )); then echo "Birinchi toq son: $n"; break; fi; done'], solution: ['for n in 4 8 15 16 23 42; do if (( n % 2 )); then echo "Birinchi toq son: $n"; break; fi; done'] }),
        pick('s33-2-9', 'choose', 'Qaysi yozuv for i in {1..5} ga teng?', ['for (( i=1; i<5; i++ ))', 'for (( i=1; i<=5; i++ ))', 'for (( i=0; i<=5; i++ ))', 'for i in (1..5)'], 1, '1 dan 5 gacha, 5 ham kiradi.'),
      ],
    },
    {
      id: 'for-scripts',
      title: 'Skriptlarda for',
      lead: 'for ning haqiqiy kuchi — ommaviy qayta ishlashda: bir xil amallar toʻplami har bir fayl, har bir foydalanuvchi, har bir argument uchun bajariladi.',
      model: [
        '**longest-word** argument-fayllarni aylanadi (`for i`), ichida esa fayl soʻzlarini (`for j in $(cat "$i")`) aylanib, eng uzunini eslab qoladi. Bu yerda soʻzlarga boʻlinish aynan kerakli narsa.',
        '**Ommaviy nomini oʻzgartirish**: `for f in *.txt; do mv "$f" "$(basename "$f" .txt).md"; done`. `basename nom qoʻshimcha` kengaytmani kesib tashlaydi.',
        '**homespace** — uy kataloglari haqida hisobot: root hamma `/home/*` ni koʻradi, oddiy foydalanuvchi — faqat oʻzinikini. `dir_list=/home/*` oʻzgaruvchisi roʻyxatga faqat siklda **tirnoqsiz** boʻlsagina kengayadi.',
        'Ommaviy amaldan oldin — quruq yurgizish: `mv …` oʻrniga `echo mv …`.',
      ],
      syntax: { synopsis: 'for f in *.txt; do buyruq "$f"; done', options: [['for i; do', 'argumentlar boʻyicha', 'utilitalar'], ['for j in $(cat f)', 'fayl soʻzlari boʻyicha', 'matn tahlili'], ['basename f .txt', 'kengaytmasiz nom', 'nomini oʻzgartirish'], ['for d in /home/*', 'kataloglar boʻyicha', 'hisobotlar'], ['echo mv …', 'quruq yurgizish', 'oʻzgartirishdan oldin']] },
      examples: [
        { title: 'Eng uzun soʻz', cmd: 'longest-word data/story.txt', out: "data/story.txt: 'avtomatlashtirish' (17 belgi)", note: 'Fayl soʻzlarini aylanib chiqish.' },
        { title: 'Hisobot', cmd: 'homespace', out: '<h3>/home/learner</h3>', note: 'sudo orqali — barcha kataloglar.' },
      ],
      confuse: [{ a: ['for i in $dir_list', 'shablon kengayadi'], b: ['for i in "$dir_list"', 'bitta soʻz «/home/*»'], rule: 'Shablondan olingan roʻyxat — tirnoqsiz.' }],
      errors: [{ msg: "find: '/home/*': No such file or directory", why: 'Shablonli oʻzgaruvchi for da tirnoqqa olingan.' }],
      quiz: [{ q: 'basename report.txt .txt nima qiladi?', options: ['txt ni chiqaradi', 'report ni chiqaradi', 'Faylni oʻchiradi', 'report.txt ni chiqaradi'], answer: 1, why: 'Katalogni va koʻrsatilgan qoʻshimchani kesib tashlaydi.' }],
      tasks: [
        term('s33-3-1', 'repeat', 'longest-word skripti bilan data/story.txt dagi eng uzun soʻzni toping.', { files: FX, checks: [{ cmd: '^longest-word\\s' }, { last: "^data/story\\.txt: 'avtomatlashtirish' \\(17 belgi\\)$" }], hints: ['longest-word data/story.txt'], solution: ['longest-word data/story.txt'] }),
        term('s33-3-2', 'do', 'longest-word ni data/story.txt va Documents/todo.txt uchun birdaniga ishga tushiring.', { files: FX, checks: [{ out: "^Documents/todo\\.txt: 'yangilash' \\(9 belgi\\)$" }, { out: '^data/story\\.txt' }], hints: ['longest-word data/story.txt Documents/todo.txt'], solution: ['longest-word data/story.txt Documents/todo.txt'] }),
        term('s33-3-3', 'do', 'inbox dagi barcha .txt fayllarning nomini .md ga oʻzgartiring (basename orqali).', { files: FX, checks: [{ cmd: 'basename' }, { file: '/home/learner/inbox/plan.md', exists: true }, { file: '/home/learner/inbox/my notes.md', exists: true }, { file: '/home/learner/inbox/plan.txt', exists: false }], hints: ['for f in inbox/*.txt; do mv "$f" "inbox/$(basename "$f" .txt).md"; done'], solution: ['for f in inbox/*.txt; do mv "$f" "inbox/$(basename "$f" .txt).md"; done'] }),
        term('s33-3-4', 'do', 'Xuddi shu nomni oʻzgartirishni quruq yurgizing: mv buyruqlarini bajarmasdan, chiqaring.', { files: FX, checks: [{ cmd: 'echo\\s+mv' }, { out: '^mv inbox/plan\\.txt inbox/plan\\.md$' }, { file: '/home/learner/inbox/plan.txt', exists: true }], hints: ['for f in inbox/*.txt; do echo mv "$f" "inbox/$(basename "$f" .txt).md"; done'], solution: ['for f in inbox/*.txt; do echo mv "$f" "inbox/$(basename "$f" .txt).md"; done'] }),
        term('s33-3-5', 'do', 'homespace ni avval oʻzingizdan, soʻng sudo orqali ishga tushiring.', { files: FX, checks: [{ out: '^<h2>Uy kataloglaridagi joy \\(learner\\)</h2>$' }, { cmd: '^sudo\\s' }, { out: '^<h3>/home/alice</h3>$' }], hints: ['homespace', 'sudo ~/bin/homespace'], solution: ['homespace', 'sudo ~/bin/homespace'] }),
        term('s33-3-6', 'fix', 'homespace ning bu versiyasida root find xatosini koʻradi. Siklda shablonli oʻzgaruvchi tirnoqqa olingan: tuzating va sudo orqali ishga tushiring.', { files: { ...FX, '/home/learner/bin/homespace': { c: HOMESPACE.replace('for i in $dir_list', 'for i in "$dir_list"'), x: true } }, broken: 'sudo ~/bin/homespace', checks: [{ file: '/home/learner/bin/homespace', has: 'for i in $dir_list; do' }, { out: '^<h3>/home/bob</h3>$' }], hints: [`sed -i 's/"\\$dir_list"/$dir_list/' ~/bin/homespace`, 'sudo ~/bin/homespace'], solution: [`sed -i 's/"\\$dir_list"/$dir_list/' ~/bin/homespace`, 'sudo ~/bin/homespace'] }),
        term('s33-3-7', 'do', 'Sikl bilan project/part1, project/part2, project/part3 kataloglarini yarating.', { files: FX, checks: [{ cmd: '\\bfor\\b' }, { file: '/home/learner/project/part3', is: 'dir' }, { file: '/home/learner/project/part1', is: 'dir' }], hints: ['for i in {1..3}; do mkdir -p "project/part$i"; done'], solution: ['for i in {1..3}; do mkdir -p "project/part$i"; done'] }),
        pick('s33-3-8', 'predict', 'longest-word da for j in $(cat "$i") sikli nega satrlarni emas, soʻzlarni aylanadi?', ['cat shunday ishlaydi', 'Tirnoqsiz $(…) natijasi IFS boʻyicha — boʻshliqlar va qator oʻtishlari boʻyicha — boʻlinadi', 'for doim harflarga boʻladi', '-r tufayli'], 1, 'IFS boʻyicha soʻzlarga boʻlinish.'),
        term('s33-3-9', 'do', 'Uy katalogidagi har bir katalog uchun (*/ shabloni) «nom/ elementlar_soni» ni chiqaring.', { files: FX, checks: [{ cmd: 'for\\s+\\w+\\s+in\\s+\\*/' }, { out: '^data/ 4$' }, { out: '^inbox/ 3$' }], hints: ['for d in */; do echo "$d $(ls "$d" | wc -l)"; done'], solution: ['for d in */; do echo "$d $(ls "$d" | wc -l)"; done'] }),
      ],
    },
  ],
  scenario: {
    title: 'Suratlarni ommaviy qayta ishlash',
    intro: 'Fotoapparat suratlarni IMG_001.JPG kabi nomlar bilan saqlagan. Kengaytmalarni kichik harfga keltiring, roʻyxat tuzing va zaxira nusxa oling.',
    files: {
      ...SANDBOX,
      '/home/learner/photos/IMG_001.JPG': { c: 'JPG1\n' },
      '/home/learner/photos/IMG_002.JPG': { c: 'JPG2\n' },
      '/home/learner/photos/IMG_003.JPG': { c: 'JPG3\n' },
      '/home/learner/photos/IMG_004.JPG': { c: 'JPG4\n' },
    },
    steps: [
      { goal: 'for sikli bilan barcha ~/photos/*.JPG ning nomini *.jpg ga oʻzgartiring (basename orqali).', checks: [{ cmd: '\\bfor\\b' }, { file: '/home/learner/photos/IMG_001.jpg', exists: true }, { file: '/home/learner/photos/IMG_004.JPG', exists: false }], hint: 'for f in ~/photos/*.JPG; do mv "$f" ~/photos/"$(basename "$f" .JPG)".jpg; done', solution: ['for f in ~/photos/*.JPG; do mv "$f" ~/photos/"$(basename "$f" .JPG)".jpg; done'] },
      { goal: '~/photos/index.txt roʻyxatini tuzing: «1. IMG_001.jpg» … satrlari, siklda hisoblagich bilan.', checks: [{ file: '/home/learner/photos/index.txt', eq: '1. IMG_001.jpg\n2. IMG_002.jpg\n3. IMG_003.jpg\n4. IMG_004.jpg\n' }], hint: 'n=0; for f in ~/photos/*.jpg; do (( n++ )); echo "$n. $(basename "$f")"; done > ~/photos/index.txt', solution: ['n=0; for f in ~/photos/*.jpg; do (( n++ )); echo "$n. $(basename "$f")"; done > ~/photos/index.txt'] },
      { goal: 'Har bir suratni ~/backup/photos ga nusxalang va nusxalar sonini sanang.', checks: [{ file: '/home/learner/backup/photos/IMG_003.jpg', exists: true }, { last: '^4$' }], hint: 'mkdir -p ~/backup/photos; for f in ~/photos/*.jpg; do cp "$f" ~/backup/photos/; done; ls ~/backup/photos | wc -l', solution: ['mkdir -p ~/backup/photos', 'for f in ~/photos/*.jpg; do cp "$f" ~/backup/photos/; done', 'ls ~/backup/photos | wc -l'] },
    ],
  },
}
