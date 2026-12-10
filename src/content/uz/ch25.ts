import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HEAD = '#!/bin/bash\n# sys_info_page: tizim haqida maʼlumot sahifasi\n'
const V1 = HEAD + 'echo "<html>\n\t<head>\n\t\t<title>Tizim holati</title>\n\t</head>\n\t<body>\n\t\t<h1>Tizim holati</h1>\n\t</body>\n</html>"\n'
const V2 = HEAD + 'TITLE="Tizim holati $HOSTNAME"\n\necho "<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t</body>\n</html>"\n'
const V3 = HEAD + 'TITLE="Tizim holati $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Yaratilgan: $CURRENT_TIME, foydalanuvchi: $USER"\n\necho "<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t</body>\n</html>"\n'
const V4 = HEAD + 'TITLE="Tizim holati $HOSTNAME"\nCURRENT_TIME="$(date +"%x %r %Z")"\nTIMESTAMP="Yaratilgan: $CURRENT_TIME, foydalanuvchi: $USER"\n\ncat << _EOF_\n<html>\n\t<head>\n\t\t<title>$TITLE</title>\n\t</head>\n\t<body>\n\t\t<h1>$TITLE</h1>\n\t\t<p>$TIMESTAMP</p>\n\t</body>\n</html>\n_EOF_\n'
const BIN = '/home/learner/bin/sys_info_page'
const PX = (v: string): FsSpec => ({ ...SANDBOX, [BIN]: { c: v, x: true } })
const STAMP = 'Yaratilgan: \\d\\d/\\d\\d/\\d{4} \\d\\d:\\d\\d:\\d\\d [AP]M UTC, foydalanuvchi: learner'

const VX: FsSpec = {
  ...SANDBOX,
  '/home/learner/letter.sh': { c: '#!/bin/bash\nNAME="Aziza"\ncat <<EOF\nAssalomu alaykum, $NAME!\nBuyurtmangiz tayyor.\nTUGADI\n', x: true },
}

export const ch25: Chapter = {
  id: 25, book: 'shotts', title: 'Loyihani boshlash', ref: { url: BOOK },
  summary: 'Birinchi haqiqiy skriptni yozamiz: tizim haqida maʼlumotli HTML sahifa generatori. Yoʻl-yoʻlakay: oʻzgaruvchilar va konstantalar, buyruqni oʻzgaruvchiga almashtirish va here-hujjatlar.',
  polygon: { files: PX(V4) },
  topics: [
    {
      id: 'vars-consts',
      title: 'Oʻzgaruvchilar va konstantalar',
      lead: 'Skriptda bir xil qiymat uch marta uchrasa, uni bir marta oʻzgaruvchiga qoʻygan yaxshi. Keyin uni bitta joyda oʻzgartirish mumkin boʻladi.',
      model: [
        'Qiymat berish: `nom=qiymat`, `=` atrofida **probelsiz**. `TITLE = x` ni shell TITLE buyrugʻi va «=» hamda «x» argumentlari deb tushunadi.',
        'Oʻzgaruvchi birinchi qiymat berilganda yaratiladi, turi bitta — satr. Murojaat — `$nom`. Mavjud boʻlmagan oʻzgaruvchi xatosiz, boʻsh satrga kengayadi: nomdagi yozishda xato jimgina boʻsh natija beradi.',
        'Nomdan keyin darhol harflar kelsa, nomni figurali qavslar bilan ajrating: `${file}_old.txt`. Aks holda `$file_old` — boshqa, boʻsh oʻzgaruvchi.',
        'Qiymat buyruq yoki arifmetika natijasi boʻlishi mumkin: `NOW="$(date +%F)"`, `N=$((5 * 7))`. Probelli qiymatni tirnoqqa oling.',
        '**Konstantalar** — oʻzgarmaydigan oʻzgaruvchilar. Kelishuvga koʻra ularning nomlari KATTA harflar bilan, oddiy oʻzgaruvchilarniki kichik harflar bilan yoziladi. Haqiqiy himoyani `declare -r NOM=…` (yoki `readonly`) beradi: oʻzgartirishga urinish «readonly variable» xatosini chiqaradi.',
      ],
      syntax: { synopsis: 'nom=qiymat   $nom  ${nom}   declare -r NOM=qiymat', options: [['a=5', 'qiymat berish', 'probelsiz!'], ['a="x y"', 'probelli qiymat', 'tirnoq'], ['d=$(cmd)', 'buyruq natijasi', 'sana, hisoblagichlar'], ['n=$((2+3))', 'arifmetika', 'hisoblashlar'], ['${a}_x', 'nomni ajratish', 'nom + matn'], ['declare -r A=1', 'konstanta', 'oʻzgartirishdan himoya']] },
      examples: [
        { title: 'Buyruq almashtirish', cmd: 'COUNT=$(ls data | wc -l); echo "data dagi fayllar: $COUNT"', out: 'data dagi fayllar: 3', note: 'Oʻzgaruvchiga konveyer natijasi tushdi.' },
        { title: 'Figurali qavslar', cmd: 'file=report; echo "$file_old / ${file}_old"', out: ' / report_old', note: 'Qavslarsiz — file_old oʻzgaruvchisi, u esa yoʻq.' },
        { title: 'Konstanta', cmd: 'declare -r MAX=10; MAX=20', out: 'bash: MAX: readonly variable', note: 'Qiymat oʻzgarmadi.' },
      ],
      confuse: [
        { a: ['a=5', 'qiymat berish'], b: ['a = 5', '«a» buyrugʻi argumentlar bilan'], rule: '= atrofida hech qachon probel boʻlmaydi.' },
        { a: ['$file_old', 'file_old oʻzgaruvchisi'], b: ['${file}_old', 'file + «_old»'], rule: 'Shubhalansangiz — qavs qoʻying.' },
      ],
      errors: [{ msg: 'bash: TITLE: command not found', why: '= atrofida probellar bor: TITLE = "…".' }, { msg: 'bash: MAX: readonly variable', why: 'Konstantani oʻzgartirib boʻlmaydi.' }],
      quiz: [{ q: 'echo $nosuchvar nima chiqaradi?', options: ['Xatoni', 'Boʻsh satrni', 'nosuchvar', '$nosuchvar'], answer: 1, why: 'Nomaʼlum oʻzgaruvchi boʻshlikka kengayadi.' }],
      tasks: [
        term('s25-1-1', 'repeat', 'TITLE oʻzgaruvchisiga «Tizim holati $HOSTNAME» satrini bering (xost nomi qoʻyilsin) va uni chiqaring.', { files: VX, checks: [{ var: 'TITLE', eq: 'Tizim holati linux' }, { last: '^Tizim holati linux$' }], hints: ['TITLE="Tizim holati $HOSTNAME"', 'echo $TITLE'], solution: ['TITLE="Tizim holati $HOSTNAME"', 'echo $TITLE'] }),
        pick('s25-1-2', 'predict', 'name = Aziza satri nima chiqaradi?', ['Hech narsa, qiymat beradi', 'bash: name: command not found', 'Aziza', '='], 1, 'Probellar bilan bu name buyrugʻini ishga tushirish.'),
        term('s25-1-3', 'fix', 'Buyruq salomlashuvni greeting oʻzgaruvchisida saqlashi kerak. Tuzating.', { files: VX, broken: 'greeting = "salom"', checks: [{ var: 'greeting', eq: 'salom' }], hints: ['= atrofidagi probellarni olib tashlang.'], solution: ['greeting="salom"'] }),
        term('s25-1-4', 'do', 'file=report deb bering va touch buyrugʻi bilan report_old.txt faylini yarating, oʻzgaruvchidan foydalaning (touch ga «report» deb yozmang).', { files: VX, checks: [{ cmd: 'touch\\s+"?\\$\\{file\\}_old\\.txt' }, { file: '/home/learner/report_old.txt', exists: true }], hints: ['file=report; touch ${file}_old.txt'], solution: ['file=report', 'touch ${file}_old.txt'] }),
        pick('s25-1-5', 'predict', "file=data; echo $file_name — nima chiqadi?", ['data_name', 'Boʻsh satr', 'data', 'Xato'], 1, 'file_name oʻzgaruvchisi qidiriladi.'),
        term('s25-1-6', 'do', 'CURRENT_TIME ga hozirgi sana va vaqtni date +"%x %r %Z" formatida saqlang va «Yaratilgan: …» ni chiqaring.', { files: VX, checks: [{ cmd: 'CURRENT_TIME="?\\$\\(date' }, { last: '^Yaratilgan: \\d\\d/\\d\\d/\\d{4} \\d\\d:\\d\\d:\\d\\d [AP]M UTC$' }], hints: ['CURRENT_TIME="$(date +"%x %r %Z")"', 'echo "Yaratilgan: $CURRENT_TIME"'], solution: ['CURRENT_TIME="$(date +"%x %r %Z")"', 'echo "Yaratilgan: $CURRENT_TIME"'] }),
        term('s25-1-7', 'do', 'declare -r orqali MAX_USERS=10 konstantasini eʼlon qiling va uni 20 ga oʻzgartirib boʻlmasligiga ishonch hosil qiling.', { files: VX, checks: [{ cmd: 'declare\\s+-r\\s+MAX_USERS=10' }, { out: 'MAX_USERS: readonly variable' }, { var: 'MAX_USERS', eq: '10' }], hints: ['declare -r MAX_USERS=10', 'MAX_USERS=20'], solution: ['declare -r MAX_USERS=10', 'MAX_USERS=20'] }),
        term('s25-1-8', 'do', 'logs/app.log satrlari sonini LINES_N oʻzgaruvchisiga hisoblang va «Satrlar: N» ni chiqaring.', { files: VX, checks: [{ cmd: 'LINES_N=\\$\\(' }, { last: '^Satrlar: 6$' }], hints: ['LINES_N=$(wc -l < logs/app.log)', 'echo "Satrlar: $LINES_N"'], solution: ['LINES_N=$(wc -l < logs/app.log)', 'echo "Satrlar: $LINES_N"'] }),
        pick('s25-1-9', 'choose', 'Skriptlarda konstantalar kelishuvga koʻra qanday nomlanadi?', ['kichik harflar bilan', 'KATTA harflar bilan', 'boshida $ bilan', 'boshida pastki chiziq bilan'], 1, 'KATTA harflar — konstantalar va muhit oʻzgaruvchilari.'),
      ],
    },
    {
      id: 'heredoc',
      title: 'Here-hujjatlar',
      lead: 'Yigirma satr matnni qanday chiqarish mumkin? Yigirmata echo — noqulay, tirnoq ichidagi bitta satr — ham noqulay. Buning uchun here-hujjat bor: matn skriptning oʻzida turadi.',
      model: [
        '`buyruq << MARKER` — faqat MARKER dan iborat satrgacha boʻlgan hamma narsa buyruqqa **standart kirishga** beriladi. Marker — istalgan soʻz; koʻpincha EOF yoki _EOF_.',
        'Ichida almashtirishlar ishlaydi: `$TITLE`, `$(date)`. Tirnoqlar esa oddiy belgilar, ularni ekranlash shart emas. HTML, xatlar, konfiguratsiyalar uchun qulay.',
        'Markerni tirnoqqa olsangiz — `<< \'EOF\'` — almashtirishlar **oʻchadi**, matn aynan chiqadi.',
        '`<<-` (minus bilan) satr boshidagi **tabulyatsiyalarni** olib tashlaydi: skriptda chekinish qilish mumkin. Probellar olib tashlanmaydi!',
        'Yopuvchi marker — butun satrda faqat bitta soʻz, probelsiz. bash uni topmasa, ogohlantiradi: «here-document … delimited by end-of-file (wanted `EOF\')» va matnni fayl oxirigacha oʻqiydi.',
      ],
      syntax: { synopsis: 'buyruq << MARKER … MARKER   ·   << \'M\' (almashtirishsiz)   ·   <<- M (tabsiz)', options: [['cat << EOF', 'matnni chiqarish', 'sahifalar, xatlar'], ["cat << 'EOF'", 'aynan', '$ va ` bor matn'], ['<<- EOF', 'tabulyatsiyalarni kesish', 'skriptda chekinishlar'], ['cat > f << EOF', 'matnni faylga', 'konfiguratsiya yaratish'], ['sort << EOF', 'istalgan buyruq kirishiga', 'skriptdagi maʼlumotlar']] },
      examples: [
        { title: 'Almashtirish bilan', cmd: 'cat << EOF\nFoydalanuvchi: $USER\nKatalog: $HOME\nEOF', out: 'Foydalanuvchi: learner', note: 'Oʻzgaruvchilar kengaydi.' },
        { title: 'Aynan', cmd: "cat << 'EOF'\nNarx: $5\nEOF", out: 'Narx: $5', note: 'Tirnoqli marker — almashtirishsiz.' },
      ],
      confuse: [
        { a: ['<< EOF', 'almashtirishlar ishlaydi'], b: ["<< 'EOF'", 'matn oʻz holicha'], rule: 'Markerdagi tirnoq kengaytirishni oʻchiradi.' },
        { a: ['<<- EOF', 'tabulyatsiyalarni kesadi'], b: ['<< EOF', 'hammasini qoldiradi'], rule: 'Faqat tabulyatsiyalar, probellar emas.' },
      ],
      errors: [{ msg: "warning: here-document at line 3 delimited by end-of-file (wanted `EOF')", why: 'Yopuvchi marker topilmadi: yozishda xato yoki uning oldida yoki keyinida probel bor.' }],
      quiz: [{ q: "cat << 'EOF' cat << EOF dan nimasi bilan farq qiladi?", options: ['Hech nimasi bilan', 'Oʻzgaruvchilar va buyruqlarni almashtirishni oʻchiradi', 'Tabulyatsiyalarni olib tashlaydi', 'EOF faylga yozadi'], answer: 1, why: 'Markerdagi tirnoq — aynan matn.' }],
      tasks: [
        term('s25-2-1', 'repeat', 'Here-hujjat bilan ikki satr chiqaring: «Foydalanuvchi: <ismingiz>» va «Katalog: <uy katalogi>» ($USER va $HOME orqali).', { files: VX, checks: [{ cmd: '<<' }, { last: '^Foydalanuvchi: learner\\nKatalog: /home/learner$' }], hints: ['cat << EOF\nFoydalanuvchi: $USER\nKatalog: $HOME\nEOF'], solution: ['cat << EOF\nFoydalanuvchi: $USER\nKatalog: $HOME\nEOF'] }),
        term('s25-2-2', 'do', 'Here-hujjat bilan price.txt faylini «Jami: $100» satri bilan yarating: dollar belgisi faylga aynan tushsin.', { files: VX, checks: [{ file: '/home/learner/price.txt', eq: 'Jami: $100\n' }], hints: ["cat > price.txt << 'EOF'\nJami: $100\nEOF"], solution: ["cat > price.txt << 'EOF'\nJami: $100\nEOF"] }),
        term('s25-2-3', 'fix', 'letter.sh ortiqcha «TUGADI» satrini chop etyapti va here-hujjatdan shikoyat qilyapti. Yopuvchi markerni tuzating va skriptni ishga tushiring.', { files: VX, broken: './letter.sh', checks: [{ file: '/home/learner/letter.sh', re: '\\nEOF\\n?$' }, { last: '^Assalomu alaykum, Aziza!\\nBuyurtmangiz tayyor\\.$' }], hints: ['Marker EOF deb ochilgan, TUGADI deb yopilgan.', "sed -i 's/^TUGADI$/EOF/' letter.sh"], solution: ["sed -i 's/^TUGADI$/EOF/' letter.sh", './letter.sh'] }),
        pick('s25-2-4', 'predict', "Nima chiqadi: cat << 'X' / $HOME / X ?", ['/home/learner', '$HOME', 'Hech narsa', 'Xato'], 1, 'Tirnoqli marker — almashtirishsiz.'),
        term('s25-2-5', 'do', 'Uch soʻzni (olcha, anor, banan) sort kirishiga berib, here-hujjat bilan saralang.', { files: VX, checks: [{ cmd: 'sort\\s*<<' }, { last: '^anor\\nbanan\\nolcha$' }], hints: ['sort << EOF\nolcha\nanor\nbanan\nEOF'], solution: ['sort << EOF\nolcha\nanor\nbanan\nEOF'] }),
        term('s25-2-6', 'do', 'Here-hujjat bilan ikki satrdan iborat app.conf faylini yarating: host=$HOSTNAME (kengaygan holda) va created=<date +%F sanasi>.', { files: VX, checks: [{ file: '/home/learner/app.conf', re: '^host=linux\\ncreated=\\d{4}-\\d\\d-\\d\\d\\n$' }], hints: ['cat > app.conf << EOF\nhost=$HOSTNAME\ncreated=$(date +%F)\nEOF'], solution: ['cat > app.conf << EOF\nhost=$HOSTNAME\ncreated=$(date +%F)\nEOF'] }),
        pick('s25-2-7', 'choose', 'Skriptdagi here-hujjat tabulyatsiya bilan chekingan. Bu chekinishlarni natijadan qanday olib tashlash mumkin?', ['<<- EOF', "<< 'EOF'", '<<< EOF', 'cat -T'], 0, '<<- boshidagi tabulyatsiyalarni kesadi.'),
        pick('s25-2-8', 'predict', 'Yopuvchi marker «  EOF» (probellar bilan) deb yozilgan. Nima boʻladi?', ['Hammasi ishlaydi', 'bash markerni topmaydi va matnni fayl oxirigacha oʻqiydi', 'Darhol sintaksis xatosi', 'Probellar kesiladi'], 1, 'Marker satrda yolgʻiz turishi kerak.'),
      ],
    },
    {
      id: 'sys-info-page',
      title: 'Loyiha: tizim haqida sahifa',
      lead: 'Hammasini bir joyga yigʻamiz. sys_info_page skripti HTML sahifa chiqaradi; Shotts kitobidagidek, uni qadam-baqadam moslashuvchan qilamiz.',
      model: [
        '1-versiya HTML ni tirnoq ichidagi koʻp satrli satr bilan bitta echo orqali chiqaradi. «Tizim holati» sarlavhasi ikki marta takrorlanadi: uni oʻzgartirmoqchi boʻlsak, ikki joyni tuzatishga toʻgʻri keladi.',
        '2-versiya: sarlavha **TITLE** oʻzgaruvchisida (va xost nomi bilan). 3-versiya: **CURRENT_TIME** va **TIMESTAMP** qoʻshamiz: yaratilgan vaqt va muallif; qiymatlar har gal ishga tushganda hisoblanadi.',
        '4-versiya: echo oʻrniga **here-hujjat** `cat << _EOF_`. Ichida tirnoqlar haqida oʻylash shart emas, matn haqiqiy HTML ga oʻxshaydi.',
        'Natijani faylga yoʻnaltiradilar: `sys_info_page > ~/public_html/index.html` — va sahifani brauzerda ochish mumkin.',
        'Loyiha qoidasi: avval ishlaydigan qilish; keyin kichik qadamlar bilan yaxshilash, har safar skriptni ishga tushirib koʻrish.',
      ],
      syntax: { synopsis: 'sys_info_page > sahifa.html', options: [['TITLE=…', 'sarlavha', 'bitta joyda'], ['CURRENT_TIME=$(date …)', 'ishga tushirilgan vaqt', 'yangi sahifa'], ['cat << _EOF_', 'HTML shabloni', 'tirnoqlar bilan ovora boʻlmasdan'], ['> fayl.html', 'sahifani saqlash', 'brauzerda ochish']] },
      examples: [
        { title: 'Ishga tushirish', cmd: 'sys_info_page | head -3', out: '<html>', note: 'Skript ~/bin da turibdi va bajariladigan.' },
      ],
      confuse: [{ a: ['echo "koʻp satrli…"', 'ichidagi tirnoqlarni ekranlash kerak'], b: ['cat << _EOF_', 'ichidagi tirnoqlar — oddiy belgilar'], rule: 'Katta matn — here-hujjat.' }],
      errors: [{ msg: '<title></title> — boʻsh', why: 'Oʻzgaruvchi nomida yozishda xato: $TITEL boʻshlikka kengaygan.' }],
      quiz: [{ q: 'Sarlavhani nega TITLE oʻzgaruvchisiga chiqarish kerak?', options: ['Shunda tezroq ishlaydi', 'Hamma joyda emas, bitta joyda oʻzgartirish uchun', 'Oʻzgaruvchisiz HTML ishlamaydi', 'Bu bash talabi'], answer: 1, why: 'Bitta qiymat — bitta joy.' }],
      tasks: [
        term('s25-3-1', 'repeat', 'sys_info_page ni ishga tushiring va sahifani ~/report.html ga saqlang.', { files: PX(V1), checks: [{ file: '/home/learner/report.html', has: '<h1>Tizim holati</h1>' }], hints: ['sys_info_page > ~/report.html'], solution: ['sys_info_page > ~/report.html'] }),
        term('s25-3-2', 'do', '~/bin/sys_info_page ni muharrirda oching. Izohdan keyin TITLE="Tizim holati $HOSTNAME" ni qoʻshing, HTML dagi sarlavhaning ikkala joyini $TITLE ga almashtiring. Saqlang va ishga tushiring.', { files: PX(V1), editResult: V2, checks: [{ file: BIN, re: '\\nTITLE="Tizim holati \\$HOSTNAME"\\n' }, { file: BIN, has: '<h1>$TITLE</h1>' }, { out: '<h1>Tizim holati linux</h1>' }], hints: ['nano ~/bin/sys_info_page', 'Tuzatgandan keyin: sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s25-3-3', 'do', 'Skriptga CURRENT_TIME="$(date +"%x %r %Z")" va TIMESTAMP="Yaratilgan: $CURRENT_TIME, foydalanuvchi: $USER" ni, <body> ga esa <p>$TIMESTAMP</p> satrini qoʻshing. Ishga tushiring.', { files: PX(V2), editResult: V3, checks: [{ file: BIN, has: 'TIMESTAMP="Yaratilgan: $CURRENT_TIME, foydalanuvchi: $USER"' }, { out: '<p>' + STAMP + '</p>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        term('s25-3-4', 'do', 'echo "…" ni here-hujjat cat << _EOF_ … _EOF_ ga almashtiring (HTML shu). Ishga tushiring va natija oʻzgarmaganiga ishonch hosil qiling.', { files: PX(V3), editResult: V4, checks: [{ file: BIN, has: 'cat << _EOF_' }, { file: BIN, re: '\\n_EOF_\\n?$' }, { out: '<h1>Tizim holati linux</h1>' }], hints: ['nano ~/bin/sys_info_page', 'sys_info_page'], solution: ['nano ~/bin/sys_info_page', 'sys_info_page'] }),
        pick('s25-3-5', 'predict', '4-versiyada markerni << \'_EOF_\' ga almashtirishdi. <h1> ichida nima chiqadi?', ['Tizim holati linux', '$TITLE', 'Boʻsh', 'Xato'], 1, 'Markerdagi tirnoq almashtirishlarni oʻchiradi.'),
        term('s25-3-6', 'do', '~/public_html katalogini yarating va sahifani u yerga index.html nomi bilan saqlang.', { files: PX(V4), checks: [{ file: '/home/learner/public_html/index.html', re: '<p>' + STAMP + '</p>' }], hints: ['mkdir -p ~/public_html', 'sys_info_page > ~/public_html/index.html'], solution: ['mkdir -p ~/public_html', 'sys_info_page > ~/public_html/index.html'] }),
        term('s25-3-7', 'fix', 'Tuzatishdan keyin sahifa «command not found» deb yozyapti va sarlavhasi boʻsh. Skriptdagi xatoni toping va tuzating.', { files: PX(V4.replace('TITLE="', 'TITLE = "')), broken: 'sys_info_page', checks: [{ file: BIN, has: 'TITLE="Tizim' }, { last: '<h1>Tizim holati linux</h1>' }], hints: ['TITLE bor satrni koʻring: grep TITLE ~/bin/sys_info_page', "sed -i 's/TITLE = /TITLE=/' ~/bin/sys_info_page"], solution: ["sed -i 's/TITLE = /TITLE=/' ~/bin/sys_info_page", 'sys_info_page'] }),
        term('s25-3-8', 'do', 'Skript sintaksisini ishga tushirmasdan tekshiring, keyin trassirovkani koʻring: TIMESTAMP qaysi qiymatga kengaydi.', { files: PX(V4), checks: [{ cmd: 'bash\\s+-n' }, { cmd: 'bash\\s+-x' }, { out: '^\\+ TIMESTAMP=' }], hints: ['bash -n ~/bin/sys_info_page', 'bash -x ~/bin/sys_info_page'], solution: ['bash -n ~/bin/sys_info_page', 'bash -x ~/bin/sys_info_page'] }),
      ],
    },
  ],
  scenario: {
    title: 'Server eshigidagi lavha',
    intro: 'Serverga kirayotganlar uchun salom chop etadigan banner skriptini yarating: xost nomi, rol, yadro va sana.',
    files: SANDBOX,
    steps: [
      { goal: '~/bin/banner ni yarating: shebang, ROLE="test" konstantasi (declare -r) va uch satrli here-hujjat: «Server: $HOSTNAME ($ROLE)», «Yadro: $(uname -r)», «Sana: $(date +%F)».', checks: [{ file: '/home/learner/bin/banner', has: 'declare -r ROLE=' }, { file: '/home/learner/bin/banner', re: 'cat <<-? ?[\'"]?(\\w+)' }], hint: "mkdir -p ~/bin; cat > ~/bin/banner <<'END' … END — ichida boshqa marker bilan oʻzingizning here-hujjatingiz", solution: ["mkdir -p ~/bin", "cat > ~/bin/banner <<'END'\n#!/bin/bash\n# banner — server lavhasi\ndeclare -r ROLE=\"test\"\ncat << EOF\nServer: $HOSTNAME ($ROLE)\nYadro: $(uname -r)\nSana: $(date +%F)\nEOF\nEND"] },
      { goal: 'Uni bajariladigan qiling va nomi bilan ishga tushiring.', checks: [{ last: '^Server: linux \\(test\\)\\nYadro: 6\\.8\\.0-45-generic\\nSana: \\d{4}-\\d\\d-\\d\\d$' }], hint: 'chmod +x ~/bin/banner; banner', solution: ['chmod +x ~/bin/banner', 'banner'] },
      { goal: 'Lavhani ~/motd.txt ga saqlang.', checks: [{ file: '/home/learner/motd.txt', has: 'Server: linux (test)' }], hint: 'banner > ~/motd.txt', solution: ['banner > ~/motd.txt'] },
    ],
  },
}
