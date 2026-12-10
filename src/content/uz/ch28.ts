import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const VALIDATE = `#!/bin/bash
# read-validate: kiritilgan qiymatni tekshirish
invalid_input () {
    echo "Notoʻgʻri kiritish: '$REPLY'" >&2
    exit 1
}

read -p "Bitta qiymat kiriting > "
[[ -z "$REPLY" ]] && invalid_input
[[ "$REPLY" == *" "* ]] && invalid_input

if [[ "$REPLY" =~ ^-?[[:digit:]]+$ ]]; then
    echo "'$REPLY' butun son."
else
    echo "'$REPLY' butun son emas."
fi
`
const MENU = `#!/bin/bash
# read-menu: menyu bilan boshqariladigan tizim maʼlumotlari dasturi
echo "
Tanlang:
1. Tizim haqida maʼlumot
2. Disklardagi joy
3. Uy katalogidagi joy
0. Chiqish
"
read -p "Tanlovni kiriting [0-3] > "

if [[ "$REPLY" =~ ^[0-3]$ ]]; then
    if [[ "$REPLY" == 0 ]]; then
        echo "Dastur tugatildi."
        exit
    fi
    if [[ "$REPLY" == 1 ]]; then
        echo "Host nomi: $HOSTNAME"
        uptime
        exit
    fi
    if [[ "$REPLY" == 2 ]]; then
        df -h
        exit
    fi
    if [[ "$REPLY" == 3 ]]; then
        if [[ "$(id -u)" -eq 0 ]]; then
            echo "Uy kataloglaridagi joy (barcha foydalanuvchilar)"
            du -sh /home/*
        else
            echo "Uy katalogidagi joy ($USER)"
            du -sh "$HOME"
        fi
        exit
    fi
else
    echo "Notoʻgʻri kiritish." >&2
    exit 1
fi
`
const RX: FsSpec = {
  ...SANDBOX,
  '/home/learner/read-validate': { c: VALIDATE, x: true },
  '/home/learner/read-menu': { c: MENU, x: true },
  '/home/learner/data/cities.csv': { c: 'Toshkent,2900000\nSamarqand,550000\nBuxoro,280000\n' },
}

export const ch28: Chapter = {
  id: 28, book: 'shotts', title: 'Klaviaturadan kiritish', ref: { url: BOOK },
  summary: 'Skript foydalanuvchidan soʻraydi: read buyrugʻi va uning kalitlari, IFS ajratgichi va here-satrlar, kiritilgan qiymatni tekshirish va menyu.',
  polygon: { files: RX },
  topics: [
    {
      id: 'read-basics',
      title: 'read buyrugʻi',
      lead: 'Hozircha skriptlar hamma narsani oldindan bilardi. read foydalanuvchidan soʻrashga imkon beradi: ismini, «ha/yoʻq» javobini, parolini, va uning javobi bilan davom etadi.',
      model: [
        '`read nom` standart kirishdan **bitta satr** oʻqiydi va uni oʻzgaruvchiga qoʻyadi. Skript foydalanuvchi Enter bosguncha kutadi.',
        'Bir nechta nom: `read a b c` — satr soʻzlarga boʻlinadi; a ga birinchisi, b ga ikkinchisi, **qolgan hammasi** esa oxirgi oʻzgaruvchiga tushadi. Soʻzlar kam boʻlsa, ortiqcha oʻzgaruvchilar boʻsh qoladi.',
        'Nomsiz javob **REPLY** oʻzgaruvchisiga tushadi.',
        'Kalitlar: `-p "matn"` — taklif; `-s` — kiritilganni koʻrsatmaslik (parollar); `-n N` — Enter ni kutmasdan roppa-rosa N belgi oʻqish; `-t son` — koʻpi bilan shuncha soniya kutish, aks holda 128 dan katta kod; `-a massiv` — soʻzlarni massivga; `-r` — teskari slesh oddiy belgi sifatida.',
        '`-r` siz read teskari sleshlarni «yeb qoʻyadi»: `C:\\new` `C:new` ga aylanadi. Shuning uchun `read -r` — yaxshi odat.',
      ],
      syntax: { synopsis: 'read [-p taklif] [-r] [-s] [-n N] [-t son] [-a massiv] [nom…]', options: [['read x', 'satr x ga', 'bitta javob'], ['read a b', 'soʻzlar boʻyicha', 'qolgani b ga'], ['-p "…"', 'taklif', 'savol'], ['-s', 'yashirin kiritish', 'parollar'], ['-n 1', 'bitta belgi', 'Enter siz y/n'], ['-t 10', 'kutish vaqti (timeout)', 'abadiy kutmaslik'], ['-a arr', 'massivga', 'soʻzlar roʻyxati'], ['-r', '\\ ni qayta ishlamaslik', 'yoʻllar, muntazam ifodalar']] },
      examples: [
        { title: 'Savol', cmd: 'read -p "Ismingiz nima? " name; echo "Salom, $name!"', out: 'Salom, ', note: 'Ismni kiriting va Enter bosing.' },
        { title: 'Soʻzlar boʻyicha', cmd: "read a b <<< 'bir ikki uch'; echo \"[$a] [$b]\"", out: '[bir] [ikki uch]', note: 'Qolgani oxirgi oʻzgaruvchiga tushadi.' },
      ],
      confuse: [
        { a: ['read -s', 'kiritilganni yashirish'], b: ['read -n 1', 'bitta belgi'], rule: 'Parol uchun -s, «istalgan tugmani bosing» uchun -n 1.' },
        { a: ['read', 'javob $REPLY da'], b: ['read x', 'javob $x da'], rule: 'Nomsiz — REPLY.' },
      ],
      errors: [{ msg: 'C:\\new → C:new', why: '-r siz read teskari sleshni qayta ishladi.' }],
      quiz: [{ q: 'read a b ga «bir ikki uch» kiritildi. b da nima bor?', options: ['ikki', 'ikki uch', 'uch', 'Boʻsh'], answer: 1, why: 'Oxirgi oʻzgaruvchi qolgan hammasini oladi.' }],
      tasks: [
        term('s28-1-1', 'repeat', 'Ismni soʻrang (read -p) va salom bering: «Salom, <ism>!».', { files: RX, answers: ['Aziza'], checks: [{ cmd: 'read\\s+-p' }, { last: '^Salom, .+!$' }], hints: ['read -p "Ismingiz nima? " name', 'echo "Salom, $name!"'], solution: ['read -p "Ismingiz nima? " name', 'echo "Salom, $name!"'] }),
        term('s28-1-2', 'do', 'Bitta read bilan ism va yoshni (boʻshliq orqali) name va age oʻzgaruvchilariga soʻrang va «<ism>, <yosh> yosh» deb chiqaring.', { files: RX, answers: ['Bobur 30'], checks: [{ cmd: 'read\\s.*name\\s+age' }, { last: '^\\S+, \\S+ yosh$' }], hints: ['read -p "Ism va yosh: " name age', 'echo "$name, $age yosh"'], solution: ['read -p "Ism va yosh: " name age', 'echo "$name, $age yosh"'] }),
        pick('s28-1-3', 'predict', 'read a b c; foydalanuvchi «x y» kiritdi. c da nima bor?', ['y', 'x y', 'Boʻsh satr', 'Xato'], 2, 'Soʻzlar oʻzgaruvchilardan kam boʻlsa, ortiqcha oʻzgaruvchilar boʻsh qoladi.'),
        term('s28-1-4', 'do', 'Oʻzgaruvchi nomisiz read orqali nimadir soʻrang va REPLY dan «Siz kiritdingiz: …» deb chiqaring.', { files: RX, answers: ['ha'], checks: [{ cmd: '\\$REPLY' }, { last: '^Siz kiritdingiz: .+$' }], hints: ['read -p "Javob: "', 'echo "Siz kiritdingiz: $REPLY"'], solution: ['read -p "Javob: "', 'echo "Siz kiritdingiz: $REPLY"'] }),
        term('s28-1-5', 'do', 'Parolni yashirin kiritish bilan pw ga soʻrang, keyin boʻsh satr va «Uzunligi: N» deb chiqaring.', { files: RX, answers: ['secret'], checks: [{ cmd: 'read\\s+(-\\w*s|.*\\s-s)' }, { last: '^Uzunligi: \\d+$' }], hints: ['read -s -p "Parol: " pw', 'echo; echo "Uzunligi: ${#pw}"'], solution: ['read -s -p "Parol: " pw', 'echo; echo "Uzunligi: ${#pw}"'] }),
        term('s28-1-6', 'do', '«Davom etamizmi (y/n)? » deb soʻrang, roppa-rosa bitta belgini ans ga oʻqing va «Javob: <belgi>» deb chiqaring.', { files: RX, answers: ['y'], checks: [{ cmd: 'read\\s.*-n\\s*1' }, { last: '^Javob: .$' }], hints: ['read -n 1 -p "Davom etamizmi (y/n)? " ans', 'echo; echo "Javob: $ans"'], solution: ['read -n 1 -p "Davom etamizmi (y/n)? " ans', 'echo; echo "Javob: $ans"'] }),
        term('s28-1-7', 'do', 'Sevimli ranglar roʻyxatini colors massiviga (-a) oʻqing va «Ranglar soni: N» deb chiqaring.', { files: RX, answers: ['qizil yashil koʻk'], checks: [{ cmd: 'read\\s.*-a\\s+colors' }, { last: '^Ranglar soni: \\d+$' }], hints: ['read -p "Ranglar: " -a colors', 'echo "Ranglar soni: ${#colors[@]}"'], solution: ['read -p "Ranglar: " -a colors', 'echo "Ranglar soni: ${#colors[@]}"'] }),
        term('s28-1-8', 'fix', 'C:\\new yoʻlini saqlash kerak, lekin teskari slesh yoʻqolyapti. read ni tuzating va C:\\new ni kiriting.', { files: RX, broken: 'read -p "Yoʻl: " path; echo "$path"', answers: ['C:\\new'], checks: [{ cmd: 'read\\s+(-\\w*r|.*\\s-r)' }, { last: '^C:\\\\new$' }], hints: ['-r kaliti.', 'read -r -p "Yoʻl: " path; echo "$path"'], solution: ['read -r -p "Yoʻl: " path; echo "$path"'] }),
        term('s28-1-9', 'do', 'Javobni 10 soniyalik kutish vaqti bilan soʻrang; vaqt tugasa «Vaqt tugadi», aks holda «Javob: …» deb chiqaring.', { files: RX, answers: ['42'], checks: [{ cmd: 'read\\s.*-t\\s*10' }, { last: '^(Vaqt tugadi|Javob: .*)$' }], hints: ['if read -t 10 -p "10 soniya ichida javob bering: " a; then echo "Javob: $a"; else echo "Vaqt tugadi"; fi'], solution: ['if read -t 10 -p "10 soniya ichida javob bering: " a; then echo "Javob: $a"; else echo "Vaqt tugadi"; fi'] }),
      ],
    },
    {
      id: 'ifs',
      title: 'IFS va here-satrlar',
      lead: 'read satrni soʻzlarga qanday ajratadi? IFS oʻzgaruvchisidagi belgilar boʻyicha. Uni oʻzgartirsangiz, read /etc/passwd satrini yoki CSV ni ikki nuqta yoki vergul boʻyicha tahlil qiladi.',
      model: [
        '**IFS** (Internal Field Separator) — maydonlarni ajratuvchi belgilar. Sukut boʻyicha boʻshliq, tabulyatsiya va yangi satr.',
        '`IFS=: read a b c` — **buyruq oldidagi** qiymat berish faqat shu buyruqqa taʼsir qiladi; global IFS oʻzgarmaydi.',
        '**Here-satr** `buyruq <<< "matn"` bitta satrni standart kirishga beradi. Qulay: `read a b <<< "$line"`.',
        '**read ga konveyer orqali maʼlumot berib boʻlmaydi**: `echo "x" | read v` — read alohida **bola shellda** bajariladi, v oʻzgaruvchisi u bilan birga yoʻqoladi. `<<<`, `< fayl` yoʻnaltirishi yoki jarayon almashtirishdan foydalaning.',
        'Fayldan yoʻnaltirilgan read **birinchi satrni** oʻqiydi: `read first < fayl`. Ketma-ket bir nechta satr — `{ read a; read b; } < fayl`.',
      ],
      syntax: { synopsis: 'IFS=ajratgichlar read a b c <<< "satr"   ·   read x < fayl', options: [['IFS=:', ': boʻyicha boʻlish', '/etc/passwd'], ['IFS=,', 'vergul boʻyicha boʻlish', 'CSV'], ['<<< "matn"', 'here-satr', 'kirishga bitta satr'], ['< fayl', 'faylning birinchi satri', 'konfiguratsiyalar'], ['{ read; read; } < f', 'bir nechta satr', 'tartib bilan']] },
      examples: [
        { title: 'passwd satri', cmd: 'IFS=: read user pw uid rest <<< "$(grep ^alice /etc/passwd)"; echo "$user: $uid"', out: 'alice: 1001', note: 'Maydonlar ikki nuqta bilan ajratilgan.' },
        { title: 'Konveyer ishlamaydi', cmd: 'echo "Aziza" | read name; echo "[$name]"', out: '[]', note: 'read bola shellda edi.' },
      ],
      confuse: [
        { a: ['echo x | read v', 'v yoʻqoladi (bola shell)'], b: ['read v <<< x', 'v saqlanadi'], rule: 'read — konveyersiz.' },
        { a: ['IFS=: read …', 'faqat shu buyruq uchun'], b: ['IFS=:', 'butun seans uchun!'], rule: 'IFS ni buyruq oldidan oʻzgartiring.' },
      ],
      errors: [{ msg: '… | read dan keyin oʻzgaruvchi boʻsh', why: 'read bola shellda bajarildi.' }],
      quiz: [{ q: 'IFS=: read a b <<< "x:y:z". b da nima bor?', options: ['y', 'y:z', 'z', 'x'], answer: 1, why: 'Ajratgichlari bilan qolgan qismi — oxirgi oʻzgaruvchiga.' }],
      tasks: [
        term('s28-2-1', 'repeat', '/etc/passwd dagi alice satrini ikki nuqta boʻyicha tahlil qiling va «alice: 1001» (nom va UID) deb chiqaring.', { files: RX, checks: [{ cmd: 'IFS=:' }, { last: '^alice: 1001$' }], hints: ['IFS=: read user pw uid rest <<< "$(grep ^alice /etc/passwd)"', 'echo "$user: $uid"'], solution: ['IFS=: read user pw uid rest <<< "$(grep ^alice /etc/passwd)"', 'echo "$user: $uid"'] }),
        term('s28-2-2', 'do', 'Here-satr bilan read ga «bir ikki uch» satrini first va rest oʻzgaruvchilariga bering va rest ni chiqaring.', { files: RX, checks: [{ cmd: '<<<' }, { last: '^ikki uch$' }], hints: ['read first rest <<< "bir ikki uch"', 'echo "$rest"'], solution: ['read first rest <<< "bir ikki uch"', 'echo "$rest"'] }),
        pick('s28-2-3', 'predict', 'echo "Aziza" | read name; echo "[$name]" — nima chiqadi?', ['[Aziza]', '[]', 'Xato', '[name]'], 1, 'read konveyerning bola shellida ishladi.'),
        term('s28-2-4', 'fix', 'name oʻzgaruvchisi boʻsh chiqyapti. «Aziza» chiqishi uchun konveyersiz qayta yozing.', { files: RX, broken: 'echo "Aziza 25" | read name age; echo "$name"', checks: [{ cmd: '<<<' }, { last: '^Aziza$' }], hints: ['read name age <<< "Aziza 25"; echo "$name"'], solution: ['read name age <<< "Aziza 25"; echo "$name"'] }),
        term('s28-2-5', 'do', '«Toshkent,2900000» CSV satrini (IFS=,) city va pop ga ajrating va «Toshkent: 2900000» deb chiqaring.', { files: RX, checks: [{ cmd: 'IFS=,' }, { last: '^Toshkent: 2900000$' }], hints: ['IFS=, read city pop <<< "Toshkent,2900000"', 'echo "$city: $pop"'], solution: ['IFS=, read city pop <<< "Toshkent,2900000"', 'echo "$city: $pop"'] }),
        term('s28-2-6', 'do', 'data/cities.csv ning birinchi satrini yoʻnaltirish bilan oʻqing, vergul boʻyicha ajrating va faqat shaharni chiqaring.', { files: RX, checks: [{ cmd: '<\\s*data/cities\\.csv' }, { last: '^Toshkent$' }], hints: ['IFS=, read city pop < data/cities.csv', 'echo "$city"'], solution: ['IFS=, read city pop < data/cities.csv', 'echo "$city"'] }),
        term('s28-2-7', 'do', 'data/names.txt ning dastlabki ikki satrini { } buyruqlar guruhi bilan l1 va l2 ga oʻqing va l2 ni chiqaring.', { files: RX, checks: [{ cmd: '\\{\\s*read.*;\\s*read.*\\}\\s*<' }, { last: '^Aziza$' }], hints: ['{ read l1; read l2; } < data/names.txt', 'echo "$l2"'], solution: ['{ read l1; read l2; } < data/names.txt', 'echo "$l2"'] }),
        pick('s28-2-8', 'choose', 'Satrni faqat bitta read buyrugʻi uchun boʻlish kerak. Qanday qilinadi?', ['IFS=: ; read a b', 'IFS=: read a b', 'export IFS=:', 'read -IFS : a b'], 1, 'Buyruq oldidagi qiymat berish faqat shu buyruq uchun.'),
        term('s28-2-9', 'do', 'read oldidagi IFS=: global IFS ni oʻzgartirmaganini tekshiring: IFS=: read a b <<< "x:y" ni bajaring, keyin IFS uzunligini (${#IFS}) chiqaring.', { files: RX, checks: [{ cmd: 'IFS=:\\s+read' }, { last: '^3$' }], hints: ['IFS=: read a b <<< "x:y"', 'echo ${#IFS}'], solution: ['IFS=: read a b <<< "x:y"', 'echo ${#IFS}'] }),
      ],
    },
    {
      id: 'validate-menu',
      title: 'Kiritilganni tekshirish va menyu',
      lead: 'Foydalanuvchi istalgan narsani kiritishi mumkin: boʻsh qiymat, son oʻrniga harflar, ortiqcha soʻzlar. Yaxshi skript kiritilganni tekshiradi, harakatlarni tanlash uchun esa menyu taklif qiladi.',
      model: [
        'Asosiy qoida: **kiritilganga ishonmang**. U boʻsh emasligini (`[[ -z $REPLY ]]`), kerakli formatda ekanini (`[[ $REPLY =~ ^[0-9]+$ ]]`), fayl mavjudligini (`[[ -e $f ]]`) tekshiring… va shundan keyingina ishlating.',
        'Xatoda — **stderr** ga xabar (`>&2`) va nolga teng boʻlmagan kod: `exit 1`. Buni `invalid_input` funksiyasiga chiqarish qulay.',
        'Avval formatni tekshiring, keyin sonlar sifatida solishtiring: `(( REPLY > 5 ))` «abc» matni bilan xato yoki kutilmagan natija beradi.',
        '**Menyu**: raqamlangan roʻyxatni chiqarish, `read -p "Tanlovni kiriting [0-3] > "`, javob oraliqda ekanini tekshirish va kerakli tarmoqni bajarish. 0-band — chiqish.',
      ],
      syntax: { synopsis: '[[ -z $REPLY ]] && invalid_input   ·   [[ $REPLY =~ ^[0-3]$ ]]', options: [['[[ -z $x ]]', 'boʻsh kiritilgan', 'majburiy maydon'], ['=~ ^-?[0-9]+$', 'butun son', 'yosh, raqam'], ['[[ -e $f ]]', 'fayl mavjud', 'foydalanuvchi bergan yoʻl'], ['echo … >&2', 'xato xabari', 'stderr ga'], ['exit 1', 'xato kodi', 'chaqiruvchi uchun']] },
      examples: [
        { title: 'Sonni tekshirish', cmd: 'x=abc; [[ $x =~ ^[0-9]+$ ]] && echo Son || echo "Son emas"', out: 'Son emas', note: 'Muntazam ifoda: boshidan oxirigacha faqat raqamlar.' },
        { title: 'Menyu', cmd: './read-menu', out: 'Tanlang:', note: '0–3 raqamini kiriting.' },
      ],
      confuse: [{ a: ['echo "xato"', 'stdout ga'], b: ['echo "xato" >&2', 'stderr ga'], rule: 'Xatolar stderr ga yoziladi, maʼlumotlarga aralashmasligi uchun.' }],
      errors: [{ msg: 'bash: ((: abc: …', why: 'Tekshirilmagan matn bilan arifmetika.' }],
      quiz: [{ q: 'Sonlar bilan solishtirishdan oldin nega [[ $REPLY =~ ^[0-3]$ ]] ni tekshirish kerak?', options: ['Shunda tezroq', 'Matn yoki boʻsh kiritilgan qiymat arifmetikani buzmasligi va barcha tarmoqlar yonidan oʻtib ketmasligi uchun', 'read talab qiladi', 'Keraksiz'], answer: 1, why: 'Avval format, keyin maʼno.' }],
      tasks: [
        term('s28-3-1', 'repeat', 'read-validate ni ishga tushiring va 42 ni kiriting.', { files: RX, answers: ['42'], checks: [{ cmd: 'read-validate' }, { last: "^'.*' butun son( emas)?\\.$" }], hints: ['./read-validate'], solution: ['./read-validate'] }),
        term('s28-3-2', 'do', 'read-validate ni boʻsh kiritish bilan (shunchaki Enter) ishga tushiring va tugash kodini chiqaring.', { files: RX, answers: [''], checks: [{ out: "Notoʻgʻri kiritish: ''" }, { last: '^1$' }], hints: ['./read-validate; echo $?', 'Taklifda shunchaki Enter bosing.'], solution: ['./read-validate; echo $?'] }),
        pick('s28-3-3', 'predict', 'read-validate ga «1 2» kiritildi. Nima boʻladi?', ["'1 2' butun son.", "Notoʻgʻri kiritish: '1 2' va kod 1", "'1 2' butun son emas.", 'bash xatosi'], 1, 'Boʻshliqni tekshirish invalid_input ni chaqiradi.'),
        term('s28-3-4', 'do', 'Yoshni age ga soʻrang va butun son boʻlsa «Qabul qilindi», aks holda «Son kerak» deb chiqaring.', { files: RX, answers: ['abc'], checks: [{ cmd: '=~' }, { last: '^(Qabul qilindi|Son kerak)$' }], hints: ['read -p "Yosh: " age', '[[ $age =~ ^[0-9]+$ ]] && echo "Qabul qilindi" || echo "Son kerak"'], solution: ['read -p "Yosh: " age', '[[ $age =~ ^[0-9]+$ ]] && echo "Qabul qilindi" || echo "Son kerak"'] }),
        term('s28-3-5', 'do', 'read-menu ni ishga tushiring va 1-bandni — tizim haqida maʼlumotni tanlang.', { files: RX, answers: ['1'], checks: [{ cmd: 'read-menu' }, { out: '^Host nomi: linux$' }], hints: ['./read-menu, keyin 1'], solution: ['./read-menu'] }),
        term('s28-3-6', 'do', 'read-menu ni ishga tushiring, notoʻgʻri tanlovni (masalan, 7) kiriting va tugash kodini chiqaring.', { files: RX, answers: ['7'], checks: [{ out: '^Notoʻgʻri kiritish\\.$' }, { last: '^1$' }], hints: ['./read-menu; echo $?'], solution: ['./read-menu; echo $?'] }),
        term('s28-3-7', 'fix', 'read-menu da 3-band notoʻgʻri kiritish hisoblanyapti: oraliq tekshiruvi ^[0-2]$ deb yozilgan. Uni ^[0-3]$ ga tuzating va 3 ni tanlang.', { files: { ...RX, '/home/learner/read-menu': { c: MENU.replace('^[0-3]$', '^[0-2]$'), x: true } }, broken: './read-menu', answers: ['3'], checks: [{ file: '/home/learner/read-menu', has: '=~ ^[0-3]$' }, { out: '^Uy katalogidagi joy \\(learner\\)$' }], hints: ["sed -i 's/\\^\\[0-2\\]/^[0-3]/' read-menu", './read-menu'], solution: ["sed -i 's/\\^\\[0-2\\]/^[0-3]/' read-menu", './read-menu'] }),
        term('s28-3-8', 'do', 'Fayl nomini f ga soʻrang va «Topildi» yoki «Bunday fayl yoʻq» deb chiqaring.', { files: RX, answers: ['data/names.txt'], checks: [{ cmd: '-e\\s+"?\\$f' }, { last: '^(Topildi|Bunday fayl yoʻq)$' }], hints: ['read -p "Fayl: " f', '[[ -e $f ]] && echo "Topildi" || echo "Bunday fayl yoʻq"'], solution: ['read -p "Fayl: " f', '[[ -e $f ]] && echo "Topildi" || echo "Bunday fayl yoʻq"'] }),
        pick('s28-3-9', 'choose', '«Notoʻgʻri kiritish» xabarini qayerga chiqarish kerak?', ['stdout ga', 'stderr ga: echo … >&2', 'Xatolar fayliga', 'Hech qayerga, exit 1 yetarli'], 1, 'Xatolar stderr ga, ustiga nolga teng boʻlmagan kod.'),
      ],
    },
  ],
  scenario: {
    title: 'Xodim anketasi',
    intro: 'Kadrlar boʻlimi yangi xodimning maʼlumotlarini soʻraydigan, tekshiradigan va jadvalga qator qoʻshadigan skript soʻraydi.',
    files: SANDBOX,
    steps: [
      { goal: '~/bin/hire yarating: read -p bilan ism (boʻsh boʻlsa stderr ga «Ism majburiy» va exit 1), yosh (son boʻlmasa stderr ga «Yosh — son» va exit 1) va boʻlimni soʻrang; keyin ~/staff.csv ga «ism,yosh,boʻlim» qatorini qoʻshib yozing va «Yozildi: ism» deb chiqaring.', checks: [{ file: '/home/learner/bin/hire', has: 'read -p' }, { file: '/home/learner/bin/hire', has: '>> ~/staff.csv' }], hint: "cat > ~/bin/hire <<'EOF' … EOF", solution: ['mkdir -p ~/bin', "cat > ~/bin/hire <<'EOF'\n#!/bin/bash\n# hire: yangi xodim anketasi\nread -p \"Ism: \" name\nif [[ -z $name ]]; then\n    echo \"Ism majburiy\" >&2\n    exit 1\nfi\nread -p \"Yosh: \" age\nif [[ ! $age =~ ^[0-9]+$ ]]; then\n    echo \"Yosh — son\" >&2\n    exit 1\nfi\nread -p \"Boʻlim: \" dept\necho \"$name,$age,$dept\" >> ~/staff.csv\necho \"Yozildi: $name\"\nEOF", 'chmod +x ~/bin/hire'] },
      { goal: 'hire ni ishga tushiring va kiriting: Dilnoza, 27, buxgalteriya.', answers: ['Dilnoza', '27', 'buxgalteriya'], checks: [{ last: '^Yozildi: Dilnoza$' }, { file: '/home/learner/staff.csv', eq: 'Dilnoza,27,buxgalteriya\n' }], hint: 'hire', solution: ['hire'] },
      { goal: 'Himoyani tekshiring: hire ni ishga tushiring, Sardor ismini va «oʻttiz» yoshini kiriting, keyin tugash kodini chiqaring.', answers: ['Sardor', 'oʻttiz'], checks: [{ out: '^Yosh — son$' }, { last: '^1$' }], hint: 'hire; echo $?', solution: ['hire; echo $?'] },
    ],
  },
}
