import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const DISTROS = [
  ['SUSE', '10.2', '12/07/2006'], ['Fedora', '10', '11/25/2008'], ['SUSE', '11.0', '06/19/2008'], ['Ubuntu', '8.04', '04/24/2008'],
  ['Fedora', '8', '11/08/2007'], ['SUSE', '10.3', '10/04/2007'], ['Ubuntu', '6.10', '10/26/2006'], ['Fedora', '7', '05/31/2007'],
  ['Ubuntu', '7.10', '10/18/2007'], ['Ubuntu', '7.04', '04/19/2007'], ['SUSE', '10.1', '05/11/2006'], ['Fedora', '6', '10/24/2006'],
  ['Fedora', '9', '05/13/2008'], ['Ubuntu', '6.06', '06/01/2006'], ['Ubuntu', '8.10', '10/30/2008'], ['Fedora', '5', '03/20/2006'],
].map(r => r.join('\t')).join('\n') + '\n'

const MENU = `#!/bin/bash
# while-menu: «0» tanlanguncha takrorlanadigan menyu
DELAY=1 # natijani oʻqib ulgurish uchun pauza

while [[ "$REPLY" != 0 ]]; do
    echo "
Tanlang:
1. Tizim haqida maʼlumot
2. Disklardagi joy
3. Uy katalogidagi joy
0. Chiqish
"
    read -p "Tanlovni kiriting [0-3] > "

    if [[ "$REPLY" =~ ^[0-3]$ ]]; then
        if [[ "$REPLY" == 1 ]]; then
            echo "Host nomi: $HOSTNAME"
            uptime
            sleep "$DELAY"
        fi
        if [[ "$REPLY" == 2 ]]; then
            df -h
            sleep "$DELAY"
        fi
        if [[ "$REPLY" == 3 ]]; then
            du -sh "$HOME"
            sleep "$DELAY"
        fi
    else
        echo "Notoʻgʻri kiritish."
        sleep "$DELAY"
    fi
done
echo "Dastur tugatildi."
`
const LX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/distros.txt': { c: DISTROS },
  '/home/learner/while-menu': { c: MENU, x: true },
}

export const ch29: Chapter = {
  id: 29, book: 'shotts', title: 'Sikllar: while va until', ref: { url: BOOK },
  summary: 'Shart bajarilguncha harakatlarni takrorlaymiz: while va until, hisoblagichlar, break va continue, siklda menyu va fayllarni satrma-satr oʻqish.',
  polygon: { files: LX },
  topics: [
    {
      id: 'while',
      title: 'while sikli',
      lead: 'Harakatni besh marta takrorlash kerak, yoki fayl paydo boʻlguncha, yoki foydalanuvchi «chiqish» ni tanlaguncha. Buning uchun while sikli bor.',
      model: [
        '`while buyruqlar; do tana; done` — shartning oxirgi buyrugʻi **0** qaytarguncha tana bajariladi, keyin shart yana tekshiriladi. if kabi, faqat aylanib.',
        'Odatiy hisoblagich: boshlangʻich qiymat sikldan oldin, tekshiruv shartda, oʻzgartirish tanada: `count=1; while (( count <= 5 )); do …; (( count++ )); done`.',
        'Agar tana shartga bogʻliq narsani oʻzgartirmasa, sikl **cheksiz** boʻlib qoladi. Uni Ctrl+C bilan uzish mumkin. Ataylab cheksiz sikl — `while true` (va chiqish break orqali).',
        'Sikllarda arifmetika: `(( i++ ))`, `(( sum += i ))`, `(( p *= 2 ))` — `i=$((i + 1))` dan qisqaroq.',
        'Takrorlar orasidagi pauza — `sleep N`.',
      ],
      syntax: { synopsis: 'while buyruqlar; do buyruqlar; done', options: [['while (( i <= 5 ))', 'shart rost boʻlguncha', 'hisoblagichlar'], ['while [[ … ]]', 'satr/fayl tekshiruvlari', 'kutish'], ['while true', 'cheksiz', 'ichida break bilan'], ['(( i++ ))', '1 ga oshirish', 'hisoblagich'], ['(( s += i ))', 'qoʻshish', 'yigʻindi'], ['sleep 1', 'pauza', 'tekshirib turish']] },
      examples: [
        { title: 'Beshgacha sanash', cmd: 'count=1; while (( count <= 5 )); do echo $count; (( count++ )); done; echo Tayyor', out: 'Tayyor', note: 'Tana besh marta bajariladi.' },
      ],
      confuse: [{ a: ['(( i++ ))', 'i ni oshiradi'], b: ['echo $i++', '«1++» chop etadi'], rule: 'Arifmetika faqat (( )) yoki $(( )) ichida.' }],
      errors: [{ msg: 'natija toʻxtamaydi', why: 'Tanada shartdagi oʻzgaruvchi oʻzgarmayapti: sikl cheksiz. Ctrl+C.' }],
      quiz: [{ q: 'while qachon tugaydi?', options: ['10 takrordan keyin', 'Shart nolga teng boʻlmagan kod qaytarganda', 'Tana xato qaytarganda', 'Hech qachon'], answer: 1, why: 'Shartning nolga teng boʻlmagan kodi — siklning oxiri.' }],
      tasks: [
        term('s29-1-1', 'repeat', 'while siklida count hisoblagichi bilan 1 dan 5 gacha sonlarni chiqaring.', { files: LX, checks: [{ cmd: '\\bwhile\\b' }, { last: '^1\\n2\\n3\\n4\\n5\\n?(?![\\s\\S])' }], hints: ['count=1; while (( count <= 5 )); do echo $count; (( count++ )); done'], solution: ['count=1; while (( count <= 5 )); do echo $count; (( count++ )); done'] }),
        term('s29-1-2', 'do', 'Teskari sanash: sikl bilan 3, 2, 1 ni, keyingi buyruq bilan «Boshladik!» ni chiqaring.', { files: LX, checks: [{ cmd: '\\bwhile\\b' }, { out: '^3\\n2\\n1\\n?(?![\\s\\S])' }, { last: '^Boshladik!$' }], hints: ['n=3; while (( n > 0 )); do echo $n; (( n-- )); done', 'echo "Boshladik!"'], solution: ['n=3; while (( n > 0 )); do echo $n; (( n-- )); done', 'echo "Boshladik!"'] }),
        pick('s29-1-3', 'predict', 'n=0; while (( n < 3 )); do (( n++ )); done; echo $n — nima chiqadi?', ['2', '3', '4', '0'], 1, 'n 3 boʻlganda sikl toʻxtaydi.'),
        term('s29-1-4', 'do', '1 dan 100 gacha sonlar yigʻindisini while sikli bilan sum oʻzgaruvchisida hisoblang va uni chiqaring.', { files: LX, checks: [{ cmd: '\\bwhile\\b' }, { var: 'sum', eq: '5050' }, { last: '^5050$' }], hints: ['sum=0; i=1', 'while (( i <= 100 )); do (( sum += i )); (( i++ )); done', 'echo $sum'], solution: ['sum=0; i=1', 'while (( i <= 100 )); do (( sum += i )); (( i++ )); done', 'echo $sum'] }),
        term('s29-1-5', 'fix', 'Sikl 1, 2, 3 ni chiqarishi kerak, lekin faqat 1 va 2 ni chiqaryapti. Shartni tuzating.', { files: LX, broken: 'i=1; while (( i < 3 )); do echo $i; (( i++ )); done', checks: [{ cmd: '<=\\s*3' }, { last: '^1\\n2\\n3\\n?(?![\\s\\S])' }], hints: ['«Kichik yoki teng» kerak.'], solution: ['i=1; while (( i <= 3 )); do echo $i; (( i++ )); done'] }),
        term('s29-1-6', 'do', 'p ni siklda 2 ga koʻpaytirib, 100 dan kichik ikkining darajalarini (1, 2, 4 … 64) chiqaring.', { files: LX, checks: [{ cmd: '\\*=\\s*2|\\*\\s*2' }, { last: '^1\\n2\\n4\\n8\\n16\\n32\\n64\\n?(?![\\s\\S])' }], hints: ['p=1; while (( p < 100 )); do echo $p; (( p *= 2 )); done'], solution: ['p=1; while (( p < 100 )); do echo $p; (( p *= 2 )); done'] }),
        term('s29-1-7', 'do', '1 soniyalik pauza bilan uchta «tekshiruv» qiling: «Tekshiruv 0», «Tekshiruv 1», «Tekshiruv 2».', { files: LX, checks: [{ cmd: 'sleep\\s+1' }, { last: '^Tekshiruv 0\\nTekshiruv 1\\nTekshiruv 2$' }], hints: ['n=0; while (( n < 3 )); do echo "Tekshiruv $n"; sleep 1; (( n++ )); done'], solution: ['n=0; while (( n < 3 )); do echo "Tekshiruv $n"; sleep 1; (( n++ )); done'] }),
        pick('s29-1-8', 'choose', 'count hisoblagichini 1 ga qanday oshirish mumkin?', ['count++', '(( count++ ))', '$count++', 'count=+1'], 1, 'Arifmetika (( )) ichida.'),
        term('s29-1-9', 'do', '~/bin/countdown skriptini yarating: $1 dagi sondan 1 gacha sanash va keyin «Boshladik!». Uni bajariladigan qiling va countdown 3 ni ishga tushiring.', { files: LX, checks: [{ file: '/home/learner/bin/countdown', has: '$1' }, { last: '^3\\n2\\n1\\nBoshladik!$' }], hints: ["cat > ~/bin/countdown <<'EOF'\n#!/bin/bash\nn=$1\nwhile (( n > 0 )); do\n    echo $n\n    (( n-- ))\ndone\necho \"Boshladik!\"\nEOF", 'chmod +x ~/bin/countdown; countdown 3'], solution: ['mkdir -p ~/bin', "cat > ~/bin/countdown <<'EOF'\n#!/bin/bash\n# countdown: teskari sanash\nn=$1\nwhile (( n > 0 )); do\n    echo $n\n    (( n-- ))\ndone\necho \"Boshladik!\"\nEOF", 'chmod +x ~/bin/countdown', 'countdown 3'] }),
      ],
    },
    {
      id: 'break-until',
      title: 'break, continue va until',
      lead: 'Baʼzan siklni tana oʻrtasida toʻxtatish yoki bitta takrorni oʻtkazib yuborish kerak. Baʼzan esa «takrorlash, to… boʻlmaguncha» deb oʻylash qulayroq: buning uchun until bor.',
      model: [
        '`break` — sikldan darhol chiqish; bajarilish done dan keyin davom etadi. `continue` — tananing qolgan qismini oʻtkazib, shartning keyingi tekshiruviga oʻtish.',
        'Klassika: `while true; do …; [[ chiqish sharti ]] && break; done` — chiqish tekshiruvi tana oʻrtasida.',
        '`until buyruqlar; do …; done` — while ning teskarisi: tana **shart yolgʻon boʻlguncha** (kod 0 emas) bajariladi. `until (( n > 5 ))` = `while (( n <= 5 ))`.',
        'Siklda menyu: roʻyxatni koʻrsatish, tanlovni oʻqish, bajarish va yana — 0 tanlanguncha. while-menu shunday ishlaydi.',
      ],
      syntax: { synopsis: 'until buyruqlar; do buyruqlar; done   ·   break   ·   continue', options: [['break', 'sikldan chiqish', 'kerakli narsa topildi'], ['continue', 'keyingi takrorga', 'elementni oʻtkazib yuborish'], ['until …', 'shart yolgʻon boʻlguncha', '«… boʻlguncha kutish»'], ['while true … break', 'oʻrtasidan chiqish', 'menyu, tekshirib turish']] },
      examples: [
        { title: 'until', cmd: 'n=1; until (( n > 3 )); do echo $n; (( n++ )); done', out: '3', note: 'n 3 dan katta BOʻLMAGUNCHA.' },
        { title: 'Siklda menyu', cmd: "grep -nE 'while|done|read' while-menu", out: 'while [[', note: 'REPLY 0 boʻlmaguncha sikl aylanadi. ./while-menu ni oʻzingiz ishga tushiring.' },
      ],
      confuse: [
        { a: ['break', 'siklning oxiri'], b: ['continue', 'joriy takrorning oxiri'], rule: 'continue sikldan chiqmaydi.' },
        { a: ['while (( n <= 5 ))', 'rost boʻlguncha'], b: ['until (( n > 5 ))', 'yolgʻon boʻlguncha'], rule: 'Bir xil narsa, boshqacha yozilishi.' },
      ],
      errors: [{ msg: 'sikl kerakli qiymatdan «sakrab oʻtib ketadi»', why: 'until sharti == yoki <= oʻrniga < bilan yozilgan.' }],
      quiz: [{ q: 'continue while ichida nima qiladi?', options: ['Sikldan chiqadi', 'Tananing qolgan qismini oʻtkazib, shart tekshiruviga oʻtadi', 'Skriptni tugatadi', 'Hech narsa'], answer: 1, why: 'Keyingi takror.' }],
      tasks: [
        term('s29-2-1', 'repeat', 'until sikli bilan 1–5 ni chiqaring.', { files: LX, checks: [{ cmd: '\\buntil\\b' }, { last: '^1\\n2\\n3\\n4\\n5\\n?(?![\\s\\S])' }], hints: ['count=1; until (( count > 5 )); do echo $count; (( count++ )); done'], solution: ['count=1; until (( count > 5 )); do echo $count; (( count++ )); done'] }),
        term('s29-2-2', 'do', 'while true cheksiz sikli bilan i = 1, 2, 3… ni chiqaring va 3 ni chop etib, break orqali chiqing.', { files: LX, checks: [{ cmd: 'while\\s+true' }, { cmd: '\\bbreak\\b' }, { last: '^1\\n2\\n3\\n?(?![\\s\\S])' }], hints: ['i=0; while true; do (( i++ )); echo $i; (( i == 3 )) && break; done'], solution: ['i=0; while true; do (( i++ )); echo $i; (( i == 3 )) && break; done'] }),
        term('s29-2-3', 'do', '1 dan 9 gacha toq sonlarni chiqaring: hammasini aylanib chiqing, juftlarini continue bilan oʻtkazib yuboring.', { files: LX, checks: [{ cmd: '\\bcontinue\\b' }, { last: '^1\\n3\\n5\\n7\\n9\\n?(?![\\s\\S])' }], hints: ['i=0; while (( i < 9 )); do (( i++ )); (( i % 2 == 0 )) && continue; echo $i; done'], solution: ['i=0; while (( i < 9 )); do (( i++ )); (( i % 2 == 0 )) && continue; echo $i; done'] }),
        pick('s29-2-4', 'predict', 'n=5; until (( n > 0 )); do echo x; done — x necha marta chiqadi?', ['0', '1', '5', 'Cheksiz'], 0, 'Shart darhol rost: until tanani bajarmaydi.'),
        term('s29-2-5', 'do', 'while-menu ni ishga tushiring: 1 ni (tizim haqida maʼlumot), keyin 0 ni tanlang.', { files: LX, answers: ['1', '0'], checks: [{ out: '^Host nomi: linux$' }, { last: 'Dastur tugatildi\\.' }], hints: ['./while-menu'], solution: ['./while-menu'] }),
        term('s29-2-6', 'do', 'while-menu ni ishga tushiring, notoʻgʻri tanlov 9 ni, keyin 3 ni, keyin 0 ni kiriting.', { files: LX, answers: ['9', '3', '0'], checks: [{ out: '^Notoʻgʻri kiritish\\.$' }, { out: '/home/learner$' }, { last: 'Dastur tugatildi\\.' }], hints: ['./while-menu'], solution: ['./while-menu'] }),
        term('s29-2-7', 'fix', 'Sanash 1 da tugashi kerak, lekin 0 ni ham chiqaryapti. until shartini tuzating.', { files: LX, broken: 'n=3; until (( n < 0 )); do echo $n; (( n-- )); done', checks: [{ cmd: 'until\\s+\\(\\(\\s*n\\s*(==|<=|<)\\s*[01]\\s*\\)\\)' }, { last: '^3\\n2\\n1\\n?(?![\\s\\S])' }], hints: ['n 0 boʻlganda toʻxtash kerak.', 'until (( n == 0 ))'], solution: ['n=3; until (( n == 0 )); do echo $n; (( n-- )); done'] }),
        term('s29-2-8', 'do', '1 dan katta, ham 6 ga, ham 8 ga boʻlinadigan birinchi sonni toping: n ni 2 dan boshlab aylanib chiqing va uni chiqarib, break bilan toʻxtang.', { files: LX, checks: [{ cmd: '\\bbreak\\b' }, { last: '^24$' }], hints: ['n=1; while true; do (( n++ )); if (( n % 6 == 0 && n % 8 == 0 )); then echo $n; break; fi; done'], solution: ['n=1; while true; do (( n++ )); if (( n % 6 == 0 && n % 8 == 0 )); then echo $n; break; fi; done'] }),
        pick('s29-2-9', 'choose', 'Qaysi sikl shart YOLGʻON boʻlguncha tanani bajaradi?', ['while', 'until', 'for', 'case'], 1, 'until — «to… boʻlmaguncha».'),
      ],
    },
    {
      id: 'read-loop',
      title: 'Fayllarni siklda oʻqish',
      lead: 'Administratorlikda eng koʻp uchraydigan sikl — faylni satrma-satr aylanib chiqish: foydalanuvchilar roʻyxati, jurnal, jadval.',
      model: [
        '`while read a b c; do …; done < fayl` — yoʻnaltirish **done dan keyin** turadi va butun siklga tegishli. read har bir tekshiruvda keyingi satrni oʻqiydi; fayl oxirida 1 qaytaradi va sikl tugaydi.',
        'Maydonlar IFS boʻyicha boʻlinadi: CSV uchun — `while IFS=, read …`, /etc/passwd uchun — `IFS=:`. \\ yoʻqolmasligi uchun `read -r` yozing.',
        'Siklni konveyerdan ham berish mumkin: `sort fayl | while read …`. Lekin unda sikl **bola shellda** ketadi: ichida oʻzgargan oʻzgaruvchilar (hisoblagichlar!) done dan keyin yoʻqoladi.',
        'Hisoblagich kerak boʻlsa — `done < fayl` yoki `done < <(buyruq)` (jarayon almashtirish) ishlating.',
        'Sarlavhani yoki boʻsh satrlarni oʻtkazib yuborish — tana boshida tekshiruv bilan `continue`.',
      ],
      syntax: { synopsis: 'while read -r maydonlar; do …; done < fayl   ·   buyruq | while read …', options: [['done < fayl', 'fayl boʻyicha sikl', 'oʻzgaruvchilar saqlanadi'], ['IFS=, read', 'CSV', 'jadvallar'], ['IFS=: read', '/etc/passwd', 'tizim fayllari'], ['| while read', 'konveyerdan', 'bola shell!'], ['done < <(cmd)', 'buyruq natijasi, bola shellsiz', 'hisoblagichlar']] },
      examples: [
        { title: 'Satrlar boʻyicha', cmd: 'while read distro version release; do echo "$distro $version"; done < data/distros.txt | head -3', out: 'SUSE 10.2', note: 'Tabulyatsiyalar ham ajratgich.' },
        { title: 'Hisoblagich va konveyer', cmd: 'cnt=0; cat data/names.txt | while read x; do (( cnt++ )); done; echo $cnt', out: '0', note: 'Bola shell cnt ni yoʻqotdi.' },
      ],
      confuse: [{ a: ['cat f | while read …', 'oʻzgaruvchilar yoʻqoladi'], b: ['while read …; done < f', 'oʻzgaruvchilar qoladi'], rule: 'Sanasangiz, yoʻnaltiring.' }],
      errors: [{ msg: 'sikldan keyin hisoblagich 0 ga teng', why: 'Sikl konveyerda, yaʼni bola shellda edi.' }],
      quiz: [{ q: 'while read sikli uchun < fayl yoʻnaltirishi qayerga qoʻyiladi?', options: ['while dan keyin', 'read dan keyin', 'done dan keyin', 'while dan oldin'], answer: 2, why: 'U butun siklga tegishli.' }],
      tasks: [
        term('s29-3-1', 'repeat', 'data/distros.txt ni sikl bilan aylanib chiqing va har bir satr uchun «distributiv versiya» deb chiqaring.', { files: LX, checks: [{ cmd: 'done\\s*<\\s*data/distros\\.txt' }, { last: '^SUSE 10\\.2\\nFedora 10\\nSUSE 11\\.0' }], hints: ['while read distro version release; do echo "$distro $version"; done < data/distros.txt'], solution: ['while read distro version release; do echo "$distro $version"; done < data/distros.txt'] }),
        term('s29-3-2', 'do', 'distros.txt ni nomi va versiyasi boʻyicha saralang (sort -k1,1 -k2n) va sikl bilan faqat Ubuntu uchun versiya va sanalarni chiqaring.', { files: LX, checks: [{ cmd: 'sort.*\\|\\s*while' }, { last: '^6\\.06 06/01/2006\\n6\\.10 10/26/2006' }], hints: ['sort -k1,1 -k2n data/distros.txt | while read d v r; do [[ $d == Ubuntu ]] && echo "$v $r"; done'], solution: ['sort -k1,1 -k2n data/distros.txt | while read d v r; do [[ $d == Ubuntu ]] && echo "$v $r"; done'] }),
        pick('s29-3-3', 'predict', 'cnt=0; cat data/distros.txt | while read l; do (( cnt++ )); done; echo $cnt', ['16', '0', '15', 'Xato'], 1, 'Sikl konveyerning bola shellida.'),
        term('s29-3-4', 'fix', 'Satrlar hisoblagichi 0 ni koʻrsatyapti. 16 chiqishi uchun konveyersiz qayta yozing.', { files: LX, broken: 'cnt=0; cat data/distros.txt | while read d v r; do (( cnt++ )); done; echo $cnt', checks: [{ cmd: 'done\\s*<\\s*data/distros\\.txt' }, { last: '^16$' }], hints: ['cnt=0; while read d v r; do (( cnt++ )); done < data/distros.txt; echo $cnt'], solution: ['cnt=0; while read d v r; do (( cnt++ )); done < data/distros.txt; echo $cnt'] }),
        term('s29-3-5', 'do', 'data/people.csv ni (IFS=,) aylanib chiqing, sarlavhani continue bilan oʻtkazib yuboring va «ism (shahar)» deb chiqaring.', { files: LX, checks: [{ cmd: 'IFS=,' }, { cmd: '\\bcontinue\\b' }, { last: '^Aziza \\(Toshkent\\)\\nBobur \\(Samarqand\\)\\nVali \\(Xiva\\)$' }], hints: ['while IFS=, read name city age; do [[ $name == ism ]] && continue; echo "$name ($city)"; done < data/people.csv'], solution: ['while IFS=, read name city age; do [[ $name == ism ]] && continue; echo "$name ($city)"; done < data/people.csv'] }),
        term('s29-3-6', 'do', 'people.csv dagi barcha odamlarning yoshini total ga qoʻshing (sarlavhani son ekanini tekshirib oʻtkazib yuboring) va yigʻindini chiqaring.', { files: LX, checks: [{ var: 'total', eq: '103' }, { last: '^103$' }], hints: ['total=0', 'while IFS=, read n c a; do [[ $a =~ ^[0-9]+$ ]] && (( total += a )); done < data/people.csv', 'echo $total'], solution: ['total=0', 'while IFS=, read n c a; do [[ $a =~ ^[0-9]+$ ]] && (( total += a )); done < data/people.csv', 'echo $total'] }),
        term('s29-3-7', 'do', 'Documents/todo.txt satrlarini oʻz siklingiz bilan raqamlang: «1: …», «2: …».', { files: LX, checks: [{ cmd: 'while\\s+read' }, { last: '^1: zaxira nusxa olish\\n2: tizimni yangilash$' }], hints: ['n=0; while read -r line; do (( n++ )); echo "$n: $line"; done < Documents/todo.txt'], solution: ['n=0; while read -r line; do (( n++ )); echo "$n: $line"; done < Documents/todo.txt'] }),
        term('s29-3-8', 'do', '/etc/passwd ni (IFS=:) aylanib chiqing va UID si 1000 va undan katta foydalanuvchilar nomlarini chiqaring.', { files: LX, checks: [{ cmd: 'IFS=:' }, { last: '^learner\\nalice\\nbob$' }], hints: ['while IFS=: read user pw uid rest; do (( uid >= 1000 )) && echo "$user"; done < /etc/passwd'], solution: ['while IFS=: read user pw uid rest; do (( uid >= 1000 )) && echo "$user"; done < /etc/passwd'] }),
        pick('s29-3-9', 'choose', 'while read da nega -r kaliti yoziladi?', ['Tezroq oʻqish uchun', 'Satrlardagi teskari slesh yoʻqolmasligi uchun', 'Oxiridan oʻqish uchun', 'Boʻsh satrlarni oʻtkazib yuborish uchun'], 1, '-r siz \\ ekranlash sifatida qayta ishlanadi.'),
      ],
    },
  ],
  scenario: {
    title: 'Ishlar navbati',
    intro: '~/queue.txt faylida ishlar bor, har satrda bittadan. Izohlarni (#) oʻtkazib yuborish, STOP satrida esa toʻxtash kerak. Bajarilgan ishlar jurnalga yoziladi.',
    files: { ...SANDBOX, '/home/learner/queue.txt': { c: '# bugungi navbat\nbaza zaxirasi\n/tmp ni tozalash\n# buni oʻtkazib yuborish\nhaftalik hisobot\nSTOP\nyadroni yangilash\n' } },
    steps: [
      { goal: '~/bin/runqueue yarating: ~/queue.txt ustida while read -r sikli; # bilan boshlanadigan satrlar — continue; STOP satri — break; aks holda ~/done.log ga «bajarildi: <ish>» qoʻshib yozing. Oxirida «Qayta ishlandi: N» deb chiqaring.', checks: [{ file: '/home/learner/bin/runqueue', has: 'continue' }, { file: '/home/learner/bin/runqueue', has: 'break' }], hint: "cat > ~/bin/runqueue <<'EOF' … EOF; chmod +x ~/bin/runqueue", solution: ['mkdir -p ~/bin', "cat > ~/bin/runqueue <<'EOF'\n#!/bin/bash\n# runqueue: ishlar navbatini qayta ishlash\ncount=0\nwhile read -r task; do\n    [[ $task == \\#* ]] && continue\n    [[ $task == STOP ]] && break\n    echo \"bajarildi: $task\" >> ~/done.log\n    (( count++ ))\ndone < ~/queue.txt\necho \"Qayta ishlandi: $count\"\nEOF", 'chmod +x ~/bin/runqueue'] },
      { goal: 'runqueue ni ishga tushiring.', checks: [{ last: '^Qayta ishlandi: 3$' }, { file: '/home/learner/done.log', eq: 'bajarildi: baza zaxirasi\nbajarildi: /tmp ni tozalash\nbajarildi: haftalik hisobot\n' }], hint: 'runqueue', solution: ['runqueue'] },
      { goal: 'STOP dan keyingi ish bajarilmaganini tekshiring: done.log dan «yadro» ni qidiring va grep ning kodini chiqaring.', checks: [{ cmd: 'grep.*done\\.log' }, { last: '^1$' }], hint: 'grep -q yadro ~/done.log; echo $?', solution: ['grep -q yadro ~/done.log; echo $?'] },
    ],
  },
}
