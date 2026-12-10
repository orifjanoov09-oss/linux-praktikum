import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const MENU = `#!/bin/bash
# case-menu: case asosidagi menyu
echo "
Tanlang:
1. Tizim haqida maʼlumot
2. Disklardagi joy
3. Uy katalogidagi joy
0. Chiqish
"
read -p "Tanlovingizni kiriting [0-3] > "

case "$REPLY" in
    0)  echo "Dastur tugadi."
        exit
        ;;
    1)  echo "Host nomi: $HOSTNAME"
        uptime
        ;;
    2)  df -h
        ;;
    3)  if [[ "$(id -u)" -eq 0 ]]; then
            echo "Uy kataloglaridagi joy (barcha foydalanuvchilar)"
            du -sh /home/*
        else
            echo "Uy katalogidagi joy ($USER)"
            du -sh "$HOME"
        fi
        ;;
    *)  echo "Notoʻgʻri kiritildi" >&2
        exit 1
        ;;
esac
`
const KIND = `#!/bin/bash
# kind: fayl turini kengaytmasiga qarab aniqlaydi
f=$(basename "$1")
case "$f" in
    *.txt|*.md)          echo "$f: matn" ;;
    *.jpg|*.jpeg)        echo "$f: rasm" ;;
    *.tar.gz|*.tgz|*.zip) echo "$f: arxiv" ;;
    *.sh)                echo "$f: skript" ;;
    *)                   echo "$f: nomaʼlum tur" ;;
esac
`
const SVC = `#!/bin/bash
# svc: oʻquv «xizmati»ni boshqaradi
state=~/.svc_state

case "$1" in
    start)   echo running > "$state"
             echo "Xizmat ishga tushdi" ;;
    stop)    echo stopped > "$state"
             echo "Xizmat toʻxtadi" ;;
    restart) "$0" stop
             "$0" start ;;
    status)  if [[ "$(cat "$state" 2>/dev/null)" == running ]]; then
                 echo "Xizmat ishlayapti"
             else
                 echo "Xizmat toʻxtagan"
             fi ;;
    *)       echo "Foydalanish: svc {start|stop|restart|status}" >&2
             exit 1 ;;
esac
`
const CX: FsSpec = {
  ...SANDBOX,
  '/home/learner/case-menu': { c: MENU, x: true },
  '/home/learner/bin/kind': { c: KIND, x: true },
  '/home/learner/bin/svc': { c: SVC, x: true },
  '/home/learner/inbox/notes.txt': { c: 'qaydlar\n' },
  '/home/learner/inbox/photo.png': { c: 'PNG\n' },
  '/home/learner/inbox/archive.tar.gz': { c: 'GZ1\n' },
  '/home/learner/inbox/run.sh': { c: '#!/bin/bash\n' },
}

export const ch31: Chapter = {
  id: 31, book: 'shotts', title: 'Tarmoqlanish: case', ref: { url: BOOK },
  summary: 'Variantlar koʻp boʻlsa, elif zanjiri ixcham boʻlmay qoladi. case shablon boʻyicha tarmoqni tanlaydi: menyu, fayl kengaytmalari, start/stop buyruqlari.',
  polygon: { files: CX },
  topics: [
    {
      id: 'case-basics',
      title: 'case buyrugʻi',
      lead: 'Oldingi boblardagi menyu — ketma-ket beshta if, har biri REPLY ni bitta son bilan solishtiradi. case xuddi shuni qisqaroq va aniqroq qiladi.',
      model: [
        '`case soʻz in shablon) buyruqlar ;; … esac` — soʻz shablonlar bilan **tartib bilan** solishtiriladi; **birinchi** mos kelgan tarmoq bajariladi, qolganlari oʻtkazib yuboriladi.',
        'Har bir tarmoq `;;` bilan tugaydi. Bir tarmoq uchun bir nechta shablon `|` bilan yoziladi: `y|Y|yes)`.',
        '`*)` shabloni hamma narsaga mos keladi, shuning uchun uni **oxirgi** qilib, «aks holda» tarmogʻi sifatida qoʻyishadi. Hech narsa mos kelmasa va `*)` boʻlmasa, case hech narsa qilmaydi (kod 0).',
        'Soʻz kengaytiriladi (oʻzgaruvchilar, buyruq almashtirish), shablonlar esa **tirnoqsiz** yoziladi, aks holda `*` va `?` oddiy belgiga aylanadi.',
      ],
      syntax: { synopsis: 'case soʻz in shablon1) buyruqlar ;; shablon2|shablon3) buyruqlar ;; *) buyruqlar ;; esac', options: [['shablon)', 'tarmoqning boshlanishi', 'qiymat'], [';;', 'tarmoqning oxiri', 'majburiy'], ['a|b)', 'shablonlardan istalgani', 'sinonimlar'], ['*)', 'qolgan hamma narsa', 'oxirgi tarmoq'], ['esac', 'case ning oxiri', 'case teskarisiga']] },
      examples: [
        { title: 'Oddiy case', cmd: 'x=2; case $x in 1) echo bir ;; 2) echo ikki ;; *) echo koʻp ;; esac', out: 'ikki', note: 'Ikkinchi tarmoq ishladi.' },
        { title: 'Sinonimlar', cmd: 'a=Y; case $a in y|Y|yes) echo Roziman ;; *) echo Yoʻq ;; esac', out: 'Roziman', note: '| — «yoki» degani.' },
      ],
      confuse: [{ a: ['case: birinchi moslik', 'keyingisini tekshirmaydi'], b: ['if/elif: birinchi chin shart', 'xuddi shunday'], rule: 'Tarmoqlar tartibi muhim.' }],
      errors: [{ msg: "syntax error near unexpected token `)'", why: 'Oldingi tarmoqning oxirida ;; qoldirilgan.' }],
      quiz: [{ q: 'Soʻz ikkita shablonga mos keldi. Qaysi tarmoqlar bajariladi?', options: ['Ikkalasi ham', 'Faqat tartib boʻyicha birinchisi', 'Faqat oxirgisi', 'Hech biri'], answer: 1, why: 'case birinchi moslikda toʻxtaydi (;;& boʻlmasa).' }],
      tasks: [
        term('s31-1-1', 'repeat', 'x=2. case yordamida «bir», «ikki» yoki «koʻp» deb chiqaring.', { files: CX, checks: [{ cmd: '^\\s*x=2|case' }, { cmd: '\\besac\\b' }, { last: '^ikki$' }], hints: ['x=2; case $x in 1) echo bir ;; 2) echo ikki ;; *) echo koʻp ;; esac'], solution: ['x=2; case $x in 1) echo bir ;; 2) echo ikki ;; *) echo koʻp ;; esac'] }),
        term('s31-1-2', 'do', '«Davom etamizmi?» deb soʻrang va case orqali y/Y/yes uchun «Roziman», n/N/no uchun «Rad etildi», qolgan hamma narsa uchun «Tushunmadim» deb chiqaring.', { files: CX, answers: ['Y'], checks: [{ cmd: 'y\\|Y|Y\\|y' }, { last: '^(Roziman|Rad etildi|Tushunmadim)$' }], hints: ['read -p "Davom etamizmi? " answer', 'case $answer in y|Y|yes) echo Roziman ;; n|N|no) echo "Rad etildi" ;; *) echo Tushunmadim ;; esac'], solution: ['read -p "Davom etamizmi? " answer', 'case $answer in y|Y|yes) echo Roziman ;; n|N|no) echo "Rad etildi" ;; *) echo Tushunmadim ;; esac'] }),
        pick('s31-1-3', 'predict', 'case abc in a*) echo 1 ;; ab*) echo 2 ;; esac — nima chiqadi?', ['1', '2', '1 va 2', 'Hech narsa'], 0, 'Birinchi moslik — a*.'),
        term('s31-1-4', 'do', 'case-menu ni ishga tushiring va 1 ni tanlang.', { files: CX, answers: ['1'], checks: [{ cmd: 'case-menu' }, { out: '^Host nomi: linux$' }], hints: ['./case-menu'], solution: ['./case-menu'] }),
        term('s31-1-5', 'do', 'case-menu ni ishga tushiring, 5 ni kiriting va tugash kodini chiqaring.', { files: CX, answers: ['5'], checks: [{ out: '^Notoʻgʻri kiritildi$' }, { last: '^1$' }], hints: ['./case-menu; echo $?'], solution: ['./case-menu; echo $?'] }),
        term('s31-1-6', 'fix', 'case da ;; qoldirilgan, bash xato haqida xabar beryapti. «bir» chiqadigan qilib tuzating.', { files: CX, broken: 'x=1; case $x in 1) echo bir 2) echo ikki ;; esac', checks: [{ cmd: 'bir\\s*;;' }, { last: '^bir$' }], hints: ['1) tarmogʻi ;; bilan tugashi kerak'], solution: ['x=1; case $x in 1) echo bir ;; 2) echo ikki ;; esac'] }),
        term('s31-1-7', 'do', 'Hafta kunining raqami (date +%u): 6 va 7 — «Dam olish kuni», qolgani — «Ish kuni».', { files: CX, checks: [{ cmd: 'date\\s+\\+%u' }, { cmd: '6\\|7\\)' }, { last: '^(Dam olish kuni|Ish kuni)$' }], hints: ['case $(date +%u) in 6|7) echo "Dam olish kuni" ;; *) echo "Ish kuni" ;; esac'], solution: ['case $(date +%u) in 6|7) echo "Dam olish kuni" ;; *) echo "Ish kuni" ;; esac'] }),
        pick('s31-1-8', 'predict', 'case q in a) echo a ;; esac; echo $? — nima chiqadi?', ['a', '1', '0', 'Xato'], 2, 'Hech narsa mos kelmadi, case shunchaki 0 kodi bilan tugaydi.'),
        pick('s31-1-9', 'choose', 'Bir tarmoqni bir nechta qiymat uchun qanday belgilash mumkin?', ['a,b)', 'a|b)', 'a b)', 'a;b)'], 1, 'Shablonlar | bilan ajratiladi.'),
      ],
    },
    {
      id: 'case-patterns',
      title: 'case dagi shablonlar',
      lead: 'case da fayl nomlari uchun ishlatiladigan shablon belgilari ishlaydi: *, ?, [ ] va belgilar sinflari. Ular yordamida son, soʻz yoki kengaytmani oson aniqlash mumkin.',
      model: [
        '`*` — istalgan satr, `?` — roppa-rosa bitta belgi, `[abc]` — sanalganlardan biri, `[0-9]` — oraliq, `[!0-9]` — raqamdan boshqa istalgan belgi.',
        'Sinflar: `[[:alpha:]]` — harf, `[[:digit:]]` — raqam, `[[:upper:]]`, `[[:lower:]]`, `[[:alnum:]]`, `[[:space:]]`. Har biri **bitta** belgi.',
        'Misollar: `???)` — roppa-rosa uchta belgi, `*.txt)` — .txt bilan tugaydi, `[[:digit:]]*)` — raqam bilan boshlanadi.',
        'Harf registrini hisobga olmaslik uchun `${soʻz,,}` ni (hammasi kichik harf bilan) solishtiring: `case ${ans,,} in yes|y) …`.',
        '`;;` oʻrniga `;;&` — **keyingi** shablonlarni ham tekshirish (bash 4+): bitta soʻz bir nechta tarmoqdan oʻtishi mumkin.',
      ],
      syntax: { synopsis: 'case $x in [[:digit:]]) … ;; ???) … ;; *.txt) … ;;& *) … ;; esac', options: [['a)', 'aynan «a»', 'qiymat'], ['[[:alpha:]])', 'bitta harf', 'belgi'], ['???)', 'uchta belgi', 'uzunlik'], ['*.txt)', 'kengaytma', 'fayllar'], ['[0-9]*)', 'raqam bilan boshlanadi', 'format'], [';;&', 'tekshirishda davom etish', 'bir nechta tarmoq'], ['${x,,}', 'kichik harflarda', 'registrsiz']] },
      examples: [
        { title: 'Sinflar', cmd: 'c=7; case $c in [[:digit:]]) echo raqam ;; [[:alpha:]]) echo harf ;; *) echo boshqa ;; esac', out: 'raqam', note: 'Bitta belgi — bitta raqam.' },
        { title: ';;&', cmd: 'ch=a; case $ch in [[:lower:]]) echo kichik ;;& [[:alpha:]]) echo harf ;;& *) echo belgi ;; esac', out: 'belgi', note: 'Uchala tarmoq ham ishladi.' },
      ],
      confuse: [
        { a: ['*.txt)', 'shablon'], b: ['"*.txt")', 'aynan «*.txt»'], rule: 'Shablonlar tirnoqqa olinmaydi.' },
        { a: [';;', 'tarmoqdan keyin toʻxtash'], b: [';;&', 'tekshirishda davom etish'], rule: ';;& kam uchraydi, ammo foydali.' },
      ],
      errors: [{ msg: '*.txt) oʻrniga *) tarmogʻi ishladi', why: 'Shablon tirnoqqa olingan.' }],
      quiz: [{ q: '10 soni [0-9] shabloniga mos keladimi?', options: ['Ha', 'Yoʻq: [0-9] — roppa-rosa bitta belgi', 'Faqat bash 5 da', 'Ha, tirnoqsiz boʻlsa'], answer: 1, why: 'Kvadrat qavslar bitta belgini bildiradi.' }],
      tasks: [
        term('s31-2-1', 'repeat', 'c=7. case va sinflar yordamida «raqam», «harf» yoki «boshqa» ekanini aniqlang.', { files: CX, checks: [{ cmd: '\\[\\[:digit:\\]\\]' }, { last: '^raqam$' }], hints: ['c=7; case $c in [[:digit:]]) echo raqam ;; [[:alpha:]]) echo harf ;; *) echo boshqa ;; esac'], solution: ['c=7; case $c in [[:digit:]]) echo raqam ;; [[:alpha:]]) echo harf ;; *) echo boshqa ;; esac'] }),
        term('s31-2-2', 'do', 'f=report.txt. Kengaytmasiga qarab «matn» (*.txt), «rasm» (*.jpg yoki *.png) yoki «nomaʼlum» deb chiqaring.', { files: CX, checks: [{ cmd: '\\*\\.txt\\)' }, { cmd: '\\*\\.jpg\\|\\*\\.png|\\*\\.png\\|\\*\\.jpg' }, { last: '^matn$' }], hints: ['f=report.txt; case $f in *.txt) echo matn ;; *.jpg|*.png) echo rasm ;; *) echo nomaʼlum ;; esac'], solution: ['f=report.txt; case $f in *.txt) echo matn ;; *.jpg|*.png) echo rasm ;; *) echo nomaʼlum ;; esac'] }),
        term('s31-2-3', 'do', 'code=AB12. «Ikkita bosh harf va ikkita raqam» shabloni bilan tekshiring va «Kod toʻgʻri» yoki «Kod notoʻgʻri» deb chiqaring.', { files: CX, checks: [{ cmd: '\\[\\[:upper:\\]\\]\\[\\[:upper:\\]\\]' }, { last: '^Kod toʻgʻri$' }], hints: ['case $code in [[:upper:]][[:upper:]][0-9][0-9]) echo "Kod toʻgʻri" ;; *) echo "Kod notoʻgʻri" ;; esac'], solution: ['code=AB12', 'case $code in [[:upper:]][[:upper:]][0-9][0-9]) echo "Kod toʻgʻri" ;; *) echo "Kod notoʻgʻri" ;; esac'] }),
        term('s31-2-4', 'do', 'w=non. Soʻroq belgilaridan iborat shablon bilan soʻz uchta belgidan iboratligini tekshiring va «Uch harf» deb chiqaring.', { files: CX, checks: [{ cmd: '\\?\\?\\?\\)' }, { last: '^Uch harf$' }], hints: ['w=non; case $w in ???) echo "Uch harf" ;; esac'], solution: ['w=non; case $w in ???) echo "Uch harf" ;; esac'] }),
        term('s31-2-5', 'do', 'ch=a. ;;& yordamida mos keladigan barcha tavsiflarni chiqaring: «kichik», «harf», «belgi».', { files: CX, checks: [{ cmd: ';;&' }, { last: '^kichik\\nharf\\nbelgi$' }], hints: ['ch=a; case $ch in [[:lower:]]) echo kichik ;;& [[:alpha:]]) echo harf ;;& *) echo belgi ;; esac'], solution: ['ch=a; case $ch in [[:lower:]]) echo kichik ;;& [[:alpha:]]) echo harf ;;& *) echo belgi ;; esac'] }),
        term('s31-2-6', 'do', 'ans=YES. Harf registrini hisobga olmay (${ans,,} orqali) yes yoki y uchun «ha» deb chiqaring.', { files: CX, checks: [{ cmd: '\\$\\{ans,,\\}' }, { last: '^ha$' }], hints: ['ans=YES; case ${ans,,} in yes|y) echo ha ;; esac'], solution: ['ans=YES; case ${ans,,} in yes|y) echo ha ;; esac'] }),
        pick('s31-2-7', 'predict', 'case 10 in [0-9]) echo raqam ;; *) echo boshqa ;; esac — nima chiqadi?', ['raqam', 'boshqa', 'Hech narsa', 'Xato'], 1, '[0-9] — roppa-rosa bitta belgi, «10» esa ikkita.'),
        term('s31-2-8', 'fix', 'a.txt uchun «matn» oʻrniga «boshqa» chiqyapti. Shablondagi xatoni toping.', { files: CX, broken: 'f=a.txt; case $f in "*.txt") echo matn ;; *) echo boshqa ;; esac', checks: [{ cmd: 'in\\s+\\*\\.txt\\)' }, { last: '^matn$' }], hints: ['Shablon atrofidagi tirnoqlarni olib tashlang.'], solution: ['f=a.txt; case $f in *.txt) echo matn ;; *) echo boshqa ;; esac'] }),
        pick('s31-2-9', 'choose', 'Tarmoq oxiridagi ;;& nima qiladi?', ['case ni tugatadi', 'Keyingi shablonlarni tekshirishda davom etadi', 'Tarmoqni takrorlaydi', 'Skriptdan chiqadi'], 1, 'Soʻz bir nechta tarmoqdan oʻtishi mumkin.'),
      ],
    },
    {
      id: 'case-scripts',
      title: 'Skriptlarda case',
      lead: 'case ning ikkita klassik qoʻllanilishi: fayl turiga qarab amal tanlash va svc start / stop / status kabi quyi buyruqli skript yozish.',
      model: [
        '**kind** skripti fayl turini kengaytmasiga qarab aniqlaydi: `case "$f" in *.txt|*.md) …`. Yangi tur qoʻshish uchun shablonni qoʻshib yozish kifoya.',
        '**svc** skripti buyruqni birinchi argument `$1` sifatida oladi (argumentlar haqida batafsil — keyingi bobda) va tarmoqni tanlaydi: start, stop, restart, status.',
        'Bunday skriptdagi `*)` tarmogʻi stderr ga **Foydalanish: …** yordamini chiqaradi va 1 kodi bilan chiqadi: haqiqiy tizim utilitalari ham shunday ishlaydi.',
        '`"$0"` — skriptning oʻz yoʻli: restart kodni takrorlamaslik uchun skriptning oʻzini stop va start bilan chaqiradi.',
      ],
      syntax: { synopsis: 'case "$1" in start) … ;; stop) … ;; *) echo "Foydalanish: …" >&2; exit 1 ;; esac', options: [['case "$1"', 'argument boʻyicha tanlash', 'quyi buyruqlar'], ['*) … exit 1', 'nomaʼlum buyruq', 'yordam'], ['"$0"', 'skriptning oʻzi', 'oʻzini chaqirish'], ['basename "$1"', 'katalogsiz nom', 'fayl turi']] },
      examples: [
        { title: 'Fayl turi', cmd: 'kind inbox/notes.txt', out: 'notes.txt: matn', note: 'Skript ~/bin da turibdi.' },
        { title: 'Quyi buyruqlar', cmd: 'svc status', out: 'Xizmat toʻxtagan', note: 'start, stop, restart, status.' },
      ],
      confuse: [{ a: ['*) dagi exit 1', 'notoʻgʻri foydalanish xatosi'], b: ['exit 0', 'muvaffaqiyat'], rule: 'Nomaʼlum buyruq — xato.' }],
      errors: [{ msg: 'Foydalanish: svc {start|stop|restart|status}', why: 'Skript argumentsiz yoki nomaʼlum argument bilan chaqirilgan.' }],
      quiz: [{ q: 'Quyi buyruqli skriptda *) tarmogʻi nima uchun kerak?', options: ['Chiroyli koʻrinishi uchun', 'Nomaʼlum yoki boʻsh buyruq boʻlsa xato haqida xabar berish uchun', 'U bashda majburiy', 'Hamma tarmoqlarni bajarish uchun'], answer: 1, why: 'Aks holda skript jimgina hech narsa qilmaydi.' }],
      tasks: [
        term('s31-3-1', 'repeat', 'kind skripti bilan inbox/notes.txt faylining turini aniqlang.', { files: CX, checks: [{ cmd: '^kind\\s' }, { last: '^notes\\.txt: matn$' }], hints: ['kind inbox/notes.txt'], solution: ['kind inbox/notes.txt'] }),
        term('s31-3-2', 'do', 'inbox/archive.tar.gz va inbox/run.sh turlarini aniqlang.', { files: CX, checks: [{ out: '^archive\\.tar\\.gz: arxiv$' }, { out: '^run\\.sh: skript$' }], hints: ['kind inbox/archive.tar.gz', 'kind inbox/run.sh'], solution: ['kind inbox/archive.tar.gz', 'kind inbox/run.sh'] }),
        term('s31-3-3', 'fix', 'kind .png ni bilmaydi: photo.png — «nomaʼlum tur». Rasm shablonlariga *.png ni qoʻshing va tekshiring.', { files: CX, broken: 'kind inbox/photo.png', checks: [{ file: '/home/learner/bin/kind', has: '*.png' }, { last: '^photo\\.png: rasm$' }], hints: [`sed -i 's/\\*\\.jpg|\\*\\.jpeg)/*.jpg|*.jpeg|*.png)/' ~/bin/kind`, 'kind inbox/photo.png'], solution: [`sed -i 's/\\*\\.jpg|\\*\\.jpeg)/*.jpg|*.jpeg|*.png)/' ~/bin/kind`, 'kind inbox/photo.png'] }),
        term('s31-3-4', 'do', 'svc status buyrugʻi bilan xizmat holatini bilib oling.', { files: CX, checks: [{ cmd: '^svc\\s+status' }, { last: '^Xizmat toʻxtagan$' }], hints: ['svc status'], solution: ['svc status'] }),
        term('s31-3-5', 'do', 'Xizmatni ishga tushiring va holatini tekshiring.', { files: CX, checks: [{ cmd: '^svc\\s+start' }, { last: '^Xizmat ishlayapti$' }], hints: ['svc start', 'svc status'], solution: ['svc start', 'svc status'] }),
        term('s31-3-6', 'do', 'svc ni argumentsiz chaqiring va tugash kodini chiqaring.', { files: CX, checks: [{ out: '^Foydalanish: svc' }, { last: '^1$' }], hints: ['svc; echo $?'], solution: ['svc; echo $?'] }),
        term('s31-3-7', 'do', 'Xizmatni qayta ishga tushiring (restart) va skript oʻzini qanday chaqirganini koʻring.', { files: CX, checks: [{ cmd: '^svc\\s+restart' }, { last: '^Xizmat toʻxtadi\\nXizmat ishga tushdi$' }], hints: ['svc restart'], solution: ['svc restart'] }),
        pick('s31-3-8', 'predict', 'svc start buyrugʻi bilan ishga tushirilgan svc ichida $0 nimaga teng boʻladi?', ['svc', 'start', '/home/learner/bin/svc', 'bash'], 2, '$0 — PATH dan topilgan skriptning yoʻli.'),
        term('s31-3-9', 'do', 'Oy raqamiga (date +%m) qarab yil faslini chiqaring: 12, 01, 02 — «Qish», 03–05 — «Bahor», 06–08 — «Yoz», qolgani — «Kuz».', { files: CX, checks: [{ cmd: 'date\\s+\\+%m' }, { cmd: '12\\|01\\|02' }, { last: '^(Qish|Bahor|Yoz|Kuz)$' }], hints: ['case $(date +%m) in 12|01|02) echo Qish ;; 03|04|05) echo Bahor ;; 06|07|08) echo Yoz ;; *) echo Kuz ;; esac'], solution: ['case $(date +%m) in 12|01|02) echo Qish ;; 03|04|05) echo Bahor ;; 06|07|08) echo Yoz ;; *) echo Kuz ;; esac'] }),
      ],
    },
  ],
  scenario: {
    title: 'Yuklamalarni saralash',
    intro: '~/Downloads ga hamma narsa aralash-quralash yigʻilib qolgan. Fayllarni turiga qarab joylaydigan skript yozing: rasmlar — Pictures ga, hujjatlar — Documents ga, arxivlar — Archives ga.',
    files: {
      ...SANDBOX,
      '/home/learner/Downloads/cat.jpg': { c: 'JPG\n' },
      '/home/learner/Downloads/scan.png': { c: 'PNG\n' },
      '/home/learner/Downloads/contract.pdf': { c: 'PDF\n' },
      '/home/learner/Downloads/readme.txt': { c: 'text\n' },
      '/home/learner/Downloads/photos.zip': { c: 'ZIP1\n' },
      '/home/learner/Downloads/setup.bin': { c: 'BIN\n' },
    },
    steps: [
      { goal: '~/bin/sortdl ni yarating: ~/Archives ni yarating, soʻng ls ~/Downloads | while read -r f va case: *.jpg|*.png — ~/Pictures ga, *.pdf|*.txt — ~/Documents ga, *.zip|*.tar.gz — ~/Archives ga, aks holda «Oʻtkazib yuborildi: nom».', checks: [{ file: '/home/learner/bin/sortdl', has: 'case' }, { file: '/home/learner/bin/sortdl', has: 'Oʻtkazib yuborildi' }], hint: "cat > ~/bin/sortdl <<'EOF' … EOF; chmod +x ~/bin/sortdl", solution: ['mkdir -p ~/bin', "cat > ~/bin/sortdl <<'EOF'\n#!/bin/bash\n# sortdl — yuklamalar katalogini saralash\nmkdir -p ~/Archives\nls ~/Downloads | while read -r f; do\n    case \"$f\" in\n        *.jpg|*.png)   mv ~/Downloads/\"$f\" ~/Pictures/ ;;\n        *.pdf|*.txt)   mv ~/Downloads/\"$f\" ~/Documents/ ;;\n        *.zip|*.tar.gz) mv ~/Downloads/\"$f\" ~/Archives/ ;;\n        *)             echo \"Oʻtkazib yuborildi: $f\" ;;\n    esac\ndone\nEOF", 'chmod +x ~/bin/sortdl'] },
      { goal: 'sortdl ni ishga tushiring.', checks: [{ last: '^Oʻtkazib yuborildi: setup\\.bin$' }, { file: '/home/learner/Pictures/cat.jpg', exists: true }, { file: '/home/learner/Documents/contract.pdf', exists: true }, { file: '/home/learner/Archives/photos.zip', exists: true }], hint: 'sortdl', solution: ['sortdl'] },
      { goal: 'Downloads da faqat nomaʼlum fayl qolganiga ishonch hosil qiling.', checks: [{ cmd: '^ls\\s+(~|/home/learner)/Downloads' }, { last: '^setup\\.bin$' }], hint: 'ls ~/Downloads', solution: ['ls ~/Downloads'] },
    ],
  },
}
