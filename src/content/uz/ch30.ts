import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const T_HEAD = '#!/bin/bash\n# trouble: xatolari bor skript\n'
const T1 = T_HEAD + 'number=1\nif [ $number = 1 ]; then\n    echo "Son 1 ga teng.\nelse\n    echo "Son 1 ga teng emas."\nfi\n'
const T2 = T_HEAD + 'number=1\nif [ $number = 1 ] then\n    echo "Son 1 ga teng."\nelse\n    echo "Son 1 ga teng emas."\nfi\n'
const T3 = T_HEAD + 'number=\nif [ $number = 1 ]; then\n    echo "Son 1 ga teng."\nelse\n    echo "Son 1 ga teng emas."\nfi\n'
const AVG = '#!/bin/bash\n# average: fayldagi sonlarning oʻrta arifmetigi\nfile=$1\nsum=0\nwhile read -r n; do\n    (( sum += n ))\ndone < "$file"\ncount=$(( $(wc -l < "$file") + 1 ))\necho "Oʻrtacha: $(( sum / count ))"\n'
const AVG_OK = AVG.replace('count=$(( $(wc -l < "$file") + 1 ))', 'count=$(wc -l < "$file")')
const AVG_DBG = AVG.replace('echo "Oʻrtacha:', 'echo "sum=$sum count=$count" >&2\necho "Oʻrtacha:')
const CLEAN = '#!/bin/bash\n# cleanup: vaqtinchalik fayllar va eski jurnallarni olib tashlash\nls *.tmp\nrm -f *.tmp\necho "Tayyor"\n'

const DX: FsSpec = {
  ...SANDBOX,
  '/home/learner/trouble1.sh': { c: T1, x: true },
  '/home/learner/trouble2.sh': { c: T2, x: true },
  '/home/learner/trouble3.sh': { c: T3, x: true },
  '/home/learner/keep.tmp': { c: 'muhim\n' },
  '/home/learner/draft.tmp': { c: 'qoralama\n' },
  '/home/learner/cleanup.sh': { c: CLEAN, x: true },
  '/home/learner/work/old.tmp': { c: 'x\n' },
  '/home/learner/bin/average': { c: AVG, x: true },
}

export const ch30: Chapter = {
  id: 30, book: 'shotts', title: 'Xatolarni qidirish va tuzatish', ref: { url: BOOK },
  summary: 'Skriptlar buziladi. Xato xabarlarini oʻqishni, himoyalangan kod yozishni va mantiqiy xatolarni bash -x trassirovka hamda nosozliklarni tuzatish uchun chiqarilgan qiymatlar bilan topishni oʻrganamiz.',
  polygon: { files: DX },
  topics: [
    {
      id: 'syntax-errors',
      title: 'Sintaksis xatolari',
      lead: 'Qoldirilgan tirnoq yoki nuqtali vergul — va bash skriptni bajarishni rad etadi. Xato xabari qayerdan qidirishni koʻrsatadi, lekin xato aslida turgan joydan emas.',
      model: [
        'Xabar `fayl: line N: nima notoʻgʻri` koʻrinishida boʻladi. **N — bash nimadir notoʻgʻriligini tushungan satr**, xatoning oʻzi esa koʻpincha yuqorida.',
        '**Yopilmagan tirnoq**: bash keyingi tirnoqqacha hamma narsani satr deb hisoblaydi, bir nechta satrni «yutib yuboradi» va `unexpected EOF while looking for matching \`"\'` deb xabar beradi — oxirgi juftsiz tirnoq ochilgan satr raqami bilan.',
        '**Qoldirilgan yoki ortiqcha token**: `if [ … ] then` da `;` yoʻq — bash uchun `then` `[` ning yana bir argumenti. Xatoni u faqat `else` yoki `fi` da koʻradi: `syntax error near unexpected token \`else\'`.',
        '**Kutilmagan kengaytirish**: boʻsh number bilan `[ $number = 1 ]` `[ = 1 ]` ga aylanadi — «unary operator expected». Davosi — qoʻshtirnoq: `[ "$number" = 1 ]`.',
        '`fi`, `done` yoki `}` yetishmasa — «syntax error: unexpected end of file». Sintaksisni ishga tushirmasdan tekshirish — `bash -n skript`.',
      ],
      syntax: { synopsis: 'bash -n skript   ·   fayl: line N: xabar', options: [['unexpected EOF … matching `"\'', 'juft tirnoq yoʻq', 'N satridan yuqoriga qarang'], ["unexpected token `else'", '; yoki then yoʻq', 'yuqoridagi if satri'], ['unexpected end of file', 'fi/done/} yoʻq', 'blokning oxiri'], ['unary operator expected', 'boʻsh oʻzgaruvchi', 'qoʻshtirnoq'], ['bash -n', 'sintaksisni tekshirish', 'ishga tushirmasdan']] },
      examples: [
        { title: 'Qoldirilgan tirnoq', cmd: './trouble1.sh', out: 'unexpected EOF while looking for matching', note: 'Xato 5-satrda, xabar esa 7-satr haqida.' },
        { title: 'Qoldirilgan ;', cmd: './trouble2.sh', out: "unexpected token `else'", note: 'then [ buyrugʻining argumenti boʻlib qoldi.' },
      ],
      confuse: [{ a: ['xabardagi satr raqami', 'bash qayerda sezdi'], b: ['haqiqiy xato', 'koʻpincha yuqorida'], rule: 'N satridan yuqoriga qarab izlang.' }],
      errors: [{ msg: "line 7: unexpected EOF while looking for matching `\"'", why: 'Juftsiz tirnoq qayerdadir yuqorida.' }, { msg: "syntax error near unexpected token `else'", why: 'then oldida ; yoʻq.' }],
      quiz: [{ q: 'bash 7-satrda xato borligini bildiryapti. Qayerdan qidirish kerak?', options: ['Faqat 7-satrdan', '7-satrdan va yuqoridan', 'Faqat pastdan', 'Birinchi satrdan'], answer: 1, why: 'Raqam — bash muammoni qayerda sezgani.' }],
      tasks: [
        term('s30-1-1', 'repeat', 'trouble1.sh ni ishga tushiring va xato xabarlarini oʻqing.', { files: DX, checks: [{ cmd: 'trouble1' }, { out: "line 7: unexpected EOF while looking for matching `\"'" }], hints: ['./trouble1.sh'], solution: ['./trouble1.sh'] }),
        pick('s30-1-2', 'predict', 'trouble1.sh da tirnoq 5-satrda qoldirilgan, bash esa «line 7» deb yozyapti. Nega?', ['bash xatosi', '5-satr 7-satrdagi tirnoq bilan yopildi, 7-satrning ikkinchi tirnogʻi esa juftsiz qoldi', 'Raqamlar noldan sanaladi', '5 va 6-satrlar boʻsh'], 1, 'Tirnoqlar bittaga «siljib» qoldi.'),
        term('s30-1-3', 'fix', 'trouble1.sh ning 5-satridagi tirnoqni yoping va skriptni ishga tushiring.', { files: DX, broken: './trouble1.sh', checks: [{ file: '/home/learner/trouble1.sh', has: 'echo "Son 1 ga teng."' }, { last: '^Son 1 ga teng\\.$' }], hints: ['nano trouble1.sh yoki sed', `sed -i '5s/teng\\.$/teng."/' trouble1.sh`], solution: [`sed -i '5s/teng\\.$/teng."/' trouble1.sh`, './trouble1.sh'] }),
        term('s30-1-4', 'do', 'trouble2.sh ning sintaksisini ishga tushirmasdan tekshiring.', { files: DX, checks: [{ cmd: '^bash\\s+-n\\s+(\\./)?trouble2' }, { out: "line 6: syntax error near unexpected token `else'" }], hints: ['bash -n trouble2.sh'], solution: ['bash -n trouble2.sh'] }),
        term('s30-1-5', 'fix', 'trouble2.sh ga then oldidagi yetishmayotgan ; ni qoʻshing va ishga tushiring.', { files: DX, broken: './trouble2.sh', checks: [{ file: '/home/learner/trouble2.sh', has: '[ $number = 1 ]; then' }, { last: '^Son 1 ga teng\\.$' }], hints: [`sed -i 's/ \\] then/ ]; then/' trouble2.sh`], solution: [`sed -i 's/ \\] then/ ]; then/' trouble2.sh`, './trouble2.sh'] }),
        term('s30-1-6', 'fix', 'trouble3.sh «unary operator expected» xatosini chop etyapti. Tekshiruvdagi oʻzgaruvchini qoʻshtirnoqqa oling va ishga tushiring.', { files: DX, broken: './trouble3.sh', checks: [{ file: '/home/learner/trouble3.sh', has: '[ "$number" = 1 ]' }, { last: '^Son 1 ga teng emas\\.$' }], hints: [`sed -i 's/\\[ \\$number/[ "$number"/' trouble3.sh`], solution: [`sed -i 's/\\[ \\$number/[ "$number"/' trouble3.sh`, './trouble3.sh'] }),
        term('s30-1-7', 'do', 'while siklida done boʻlmagan noend.sh skriptini yarating (ikki satr: while true; do va echo hi) va uni bash -n bilan tekshiring.', { files: DX, checks: [{ cmd: 'bash\\s+-n\\s+noend' }, { out: 'syntax error: unexpected end of file' }], hints: ["printf 'while true; do\\n  echo hi\\n' > noend.sh", 'bash -n noend.sh'], solution: ["printf 'while true; do\\n  echo hi\\n' > noend.sh", 'bash -n noend.sh'] }),
        pick('s30-1-8', 'choose', 'Qaysi xabar fi yoki done yetishmayotganini bildiradi?', ["unexpected token `else'", 'syntax error: unexpected end of file', 'unary operator expected', 'command not found'], 1, 'bash blokni yopmasdan fayl oxiriga yetib keldi.'),
        pick('s30-1-9', 'predict', 'number= ; [ $number = 1 ] — bash nima deydi?', ['Hech narsa, kod 1', '[: =: unary operator expected', 'number: unbound variable', 'syntax error'], 1, '[ = 1 ] hosil boʻldi.'),
      ],
    },
    {
      id: 'defensive',
      title: 'Mantiqiy xatolar va himoya',
      lead: 'Sintaksis xatolari boʻlmagan skript ham baribir notoʻgʻri ish qilishi mumkin: kerak boʻlmagan fayllarni oʻchirishi yoki xato hisoblashi. Himoyalovchi dasturlash «mumkin emas» narsa sodir boʻlishini faraz qiladi.',
      model: [
        '**Mantiqiy xatolar**: notoʻgʻri shart, «birga adashish» (<= oʻrniga <), nazarda tutilmagan holatlar — boʻsh kiritish, boʻshliqli fayl nomi, mavjud boʻlmagan katalog.',
        'Mashhur tuzoq: `cd $dir; rm *`. Katalog boʻlmasa, cd ishlamaydi va rm **joriy katalogdagi** fayllarni oʻchiradi. Xavfsizi: `cd "$dir" && rm *` — rm faqat cd muvaffaqiyatli boʻlsagina bajariladi.',
        'Fayl nomli oʻzgaruvchilarni qoʻshtirnoqqa oling: `touch "$f"`. Ularsiz «may hisoboti.txt» ikkita fayl boʻlib qoladi.',
        '`${var:?xabar}` — oʻzgaruvchi boʻsh boʻlsa, xato bilan toʻxtash. `set -u` (yoki `bash -u`) — har qanday berilmagan oʻzgaruvchini xato deb hisoblash: nomdagi yozishda xato endi jimgina oʻtmaydi.',
        'Xavfli buyruqdan oldin «quruq yurgizish» qiling: `echo rm *.tmp` hech narsani oʻchirmasdan nima oʻchirilishini koʻrsatadi.',
      ],
      syntax: { synopsis: 'cd "$dir" && rm *   ·   ${dir:?berilmagan}   ·   set -u   ·   echo rm …', options: [['cd "$d" && …', 'faqat cd muvaffaqiyatli boʻlsa davom etish', 'oʻchirish'], ['"$f"', 'nom bitta soʻz sifatida', 'nomlardagi boʻshliqlar'], ['${v:?matn}', 'boʻsh boʻlsa xato', 'majburiy parametrlar'], ['set -u', 'berilmagan oʻzgaruvchi — xato', 'yozishdagi xatolar'], ['echo rm …', 'quruq yurgizish', 'oʻchirishdan oldin']] },
      examples: [
        { title: 'Quruq yurgizish', cmd: 'echo rm *.tmp', out: 'rm draft.tmp keep.tmp', note: 'Nima oʻchirilishi koʻrinadi.' },
        { title: 'Majburiy oʻzgaruvchi', cmd: 'echo "Tozalayapman ${target:?target berilmagan}"', out: 'target: target berilmagan', note: 'Buyruq bajarilmadi.' },
      ],
      confuse: [{ a: ['cd "$d"; rm *', 'rm doim bajariladi'], b: ['cd "$d" && rm *', 'faqat cd muvaffaqiyatli boʻlgandan keyin'], rule: 'Xavfli narsani && orqali yozing.' }],
      errors: [{ msg: 'bash: nmae: unbound variable', why: 'set -u oʻzgaruvchi nomidagi yozishda xatoni tutdi.' }],
      quiz: [{ q: 'dir=nosuch; cd $dir; rm * — nima boʻladi?', options: ['Hech narsa', 'cd xato beradi, rm esa joriy katalogdagi fayllarni oʻchiradi', 'rm bajarilmaydi', 'nosuch katalogi yaratiladi'], answer: 1, why: '; cd ning natijasiga qaramaydi.' }],
      tasks: [
        term('s30-2-1', 'repeat', 'Quruq yurgizish: skript *.tmp uchun qanday rm buyrugʻini bajarishini hech narsani oʻchirmasdan koʻring.', { files: DX, checks: [{ cmd: '^echo\\s+rm' }, { last: '^rm draft\\.tmp keep\\.tmp$' }, { file: '/home/learner/keep.tmp', exists: true }], hints: ['echo rm *.tmp'], solution: ['echo rm *.tmp'] }),
        term('s30-2-2', 'fix', 'Buyruq archive_old katalogidagi .tmp larni oʻchirishi kerak, lekin katalog yoʻq, shuning uchun u uy katalogidagi fayllarni oʻchiryapti. rm faqat muvaffaqiyatli cd dan keyin bajarilsin.', { files: DX, broken: 'dir=archive_old; cd $dir; rm -f *.tmp', checks: [{ cmd: 'cd\\s+"\\$dir"\\s*&&\\s*rm' }, { file: '/home/learner/keep.tmp', exists: true }], hints: ['dir=archive_old; cd "$dir" && rm -f *.tmp'], solution: ['dir=archive_old; cd "$dir" && rm -f *.tmp'] }),
        term('s30-2-3', 'do', 'work katalogini .tmp lardan xavfsiz tozalang: unga oʻting va && orqali oʻchiring.', { files: DX, checks: [{ cmd: 'cd\\s+"?(\\$dir|work)"?\\s*&&\\s*rm' }, { file: '/home/learner/work/old.tmp', exists: false }, { file: '/home/learner/keep.tmp', exists: true }], hints: ['dir=work; cd "$dir" && rm -f *.tmp'], solution: ['dir=work; cd "$dir" && rm -f *.tmp'] }),
        term('s30-2-4', 'fix', 'Bitta «may hisoboti.txt» fayli yaratilishi kerak, lekin ikkita yaratilyapti. Tuzating.', { files: DX, broken: 'f="may hisoboti.txt"; touch $f', checks: [{ file: '/home/learner/may hisoboti.txt', exists: true }, { file: '/home/learner/hisoboti.txt', exists: false }], hints: ['touch "$f"'], solution: ['f="may hisoboti.txt"; touch "$f"'] }),
        term('s30-2-5', 'do', '«Tozalayapman <target>» deb chiqaring, lekin ${target:?…} tekshiruvi bilan: target berilmagan boʻlsa — «target berilmagan» xabari.', { files: DX, checks: [{ cmd: '\\$\\{target:\\?' }, { out: 'target: target berilmagan' }], hints: ['echo "Tozalayapman ${target:?target berilmagan}"'], solution: ['echo "Tozalayapman ${target:?target berilmagan}"'] }),
        term('s30-2-6', 'do', 'bash -u -c orqali name=Aziza; echo "Salom, $nmae" buyrugʻini (yozishda xato bilan) ishga tushiring va set -u xatoni qanday tutishini koʻring.', { files: DX, checks: [{ cmd: 'bash\\s+-u' }, { out: 'nmae: unbound variable' }], hints: [`bash -u -c 'name=Aziza; echo "Salom, $nmae"'`], solution: [`bash -u -c 'name=Aziza; echo "Salom, $nmae"'`] }),
        pick('s30-2-7', 'choose', '$dir katalogi boʻlmasligi mumkin boʻlsa, qaysi variant xavfsiz?', ['cd $dir; rm *', 'cd "$dir" && rm *', 'rm $dir/*', 'cd $dir || rm *'], 1, 'rm — faqat muvaffaqiyatli cd dan keyin.'),
        pick('s30-2-8', 'predict', 'f="a b.txt"; touch $f; ls — qaysi fayllar paydo boʻladi?', ['a b.txt', 'a va b.txt', 'Xato', 'a_b.txt'], 1, 'Qoʻshtirnoqsiz — ikkita soʻz.'),
        term('s30-2-9', 'do', 'archive_old katalogi bilan ishlashdan oldin uning mavjudligini tekshiring: agar yoʻq boʻlsa, stderr ga «archive_old katalogi yoʻq» deb chiqaring.', { files: DX, checks: [{ cmd: '\\[\\[?\\s+-d' }, { cmd: '>&2' }, { out: '^archive_old katalogi yoʻq$' }], hints: ['[[ -d archive_old ]] || echo "archive_old katalogi yoʻq" >&2'], solution: ['[[ -d archive_old ]] || echo "archive_old katalogi yoʻq" >&2'] }),
      ],
    },
    {
      id: 'debugging',
      title: 'Nosozliklarni tuzatish: trassirovka va qiymatlarni chiqarish',
      lead: 'Skript ishlaydi, lekin natija notoʻgʻri. Xato qayerda? Skript aslida nima qilayotganini qadamma-qadam koʻramiz.',
      model: [
        '**Trassirovka**: `bash -x skript` har bir buyruqni bajarishdan oldin **kengaytirishlardan keyingi** holida `+` belgisi bilan chop etadi. Oʻzgaruvchilarning haqiqiy qiymatlari koʻrinadi.',
        'Skriptning bir qismini trassirovka: shubhali joydan oldin `set -x`, undan keyin `set +x`.',
        'Trassirovka prefiksini **PS4** oʻzgaruvchisi belgilaydi. `export PS4=\'$LINENO + \'` satr raqamini qoʻshadi: buyruq qayerda bajarilayotgani darhol koʻrinadi.',
        '**Nosozliklarni tuzatish uchun chiqarish**: vaqtincha `echo "sum=$sum count=$count" >&2` qoʻying — stderr dagi qiymatlar natijaga aralashmaydi.',
        'Shubhali yoki xavfli satrni **izohga aylantirish** (boshiga `#`) — uni bajarmasdan qolganini tekshirishning oddiy yoʻli.',
        'Yaxshi odat — sinov holatlari: boʻsh fayl, bitta element, oddiy holat. Skriptni hammasida tekshiring.',
      ],
      syntax: { synopsis: 'bash -x skript   ·   set -x … set +x   ·   PS4=\'$LINENO + \'', options: [['bash -x', 'butun skriptni trassirovka', 'nima boʻlayotgani'], ['set -x / +x', 'qismni trassirovka', 'shubhali joy'], ["PS4='$LINENO + '", 'trassirovkada satr raqami', 'katta skriptlar'], ['echo … >&2', 'tuzatish uchun chiqarish', 'oʻzgaruvchilar qiymati'], ['# buyruq', 'izohga aylantirish', 'satrni oʻchirib qoʻyish']] },
      examples: [
        { title: 'Trassirovka', cmd: 'bash -x ~/bin/average data/numbers.txt', out: '+ count=5', note: 'Sonlar 4 ta, count esa 5. Xato shu yerda.' },
      ],
      confuse: [{ a: ['bash -n', 'faqat sintaksis, ishga tushirmasdan'], b: ['bash -x', 'trassirovka bilan ishga tushirish'], rule: '-n — «bajarma», -x — «koʻrsat».' }],
      errors: [{ msg: 'Oʻrtacha: 9 (12 boʻlishi kerak edi)', why: 'Mantiqiy xato: count notoʻgʻri. Trassirovka bilan qidiring.' }],
      quiz: [{ q: 'bash -x nimani koʻrsatadi?', options: ['Sintaksis xatolarini', 'Har bir buyruqni oʻzgaruvchilar kengaytirilgandan keyin', 'Faqat xatolarni', 'Bajarilish vaqtini'], answer: 1, why: 'Bajarilishning trassirovkasi.' }],
      tasks: [
        term('s30-3-1', 'repeat', '~/bin/average ni data/numbers.txt uchun ishga tushiring (10, 2, 33, 4 sonlari — oʻrtachasi 12). Natija notoʻgʻri: uni trassirovka bilan ishga tushiring.', { files: DX, checks: [{ out: '^Oʻrtacha: 9$' }, { cmd: 'bash\\s+-x' }, { out: '^\\+ count=5$' }], hints: ['average data/numbers.txt', 'bash -x ~/bin/average data/numbers.txt'], solution: ['average data/numbers.txt', 'bash -x ~/bin/average data/numbers.txt'] }),
        term('s30-3-2', 'do', 'Trassirovkaga PS4 orqali satr raqamlarini qoʻshing va average ni bash -x bilan yana ishga tushiring.', { files: DX, checks: [{ cmd: "PS4=.*\\$LINENO" }, { out: '^\\d+ \\+ count=5$' }], hints: ["export PS4='$LINENO + '", 'bash -x ~/bin/average data/numbers.txt'], solution: ["export PS4='$LINENO + '", 'bash -x ~/bin/average data/numbers.txt'] }),
        term('s30-3-3', 'fix', 'average da count satrlar sonidan bittaga katta. count satrini tuzating va ishga tushiring («Oʻrtacha: 12» chiqishi kerak).', { files: DX, broken: 'average data/numbers.txt', checks: [{ file: '/home/learner/bin/average', has: 'count=$(wc -l < "$file")\n' }, { last: '^Oʻrtacha: 12$' }], hints: [`sed -i 's/^count=.*/count=$(wc -l < "$file")/' ~/bin/average`], solution: [`sed -i 's/^count=.*/count=$(wc -l < "$file")/' ~/bin/average`, 'average data/numbers.txt'] }),
        term('s30-3-4', 'do', 'average ga oʻrtacha chiqarilishidan oldin echo "sum=$sum count=$count" >&2 tuzatish satrini qoʻying va ishga tushiring.', { files: DX, editResult: AVG_DBG, checks: [{ file: '/home/learner/bin/average', has: 'echo "sum=$sum count=$count" >&2' }, { out: '^sum=49 count=5$' }], hints: ['nano ~/bin/average', 'average data/numbers.txt'], solution: ['nano ~/bin/average', 'average data/numbers.txt'] }),
        term('s30-3-5', 'do', 'Trassirovkani terminalning oʻzida yoqing, n=5; (( n++ )) ni bajaring va uni oʻchiring.', { files: DX, checks: [{ cmd: 'set\\s+-x' }, { out: '\\+ \\(\\( n\\+\\+ \\)\\)' }, { cmd: 'set\\s+\\+x' }], hints: ['set -x', 'n=5; (( n++ ))', 'set +x'], solution: ['set -x', 'n=5; (( n++ ))', 'set +x'] }),
        term('s30-3-6', 'do', 'cleanup.sh barcha .tmp larni oʻchiradi, ular orasida muhim keep.tmp ham bor. rm satrini izohga aylantiring va oʻchirmasdan roʻyxatni koʻrish uchun skriptni ishga tushiring.', { files: DX, checks: [{ file: '/home/learner/cleanup.sh', has: '#rm -f *.tmp' }, { out: 'keep\\.tmp' }, { file: '/home/learner/keep.tmp', exists: true }], hints: [`sed -i 's/^rm/#rm/' cleanup.sh`, './cleanup.sh'], solution: [`sed -i 's/^rm/#rm/' cleanup.sh`, './cleanup.sh'] }),
        pick('s30-3-7', 'choose', 'Katta skriptning sintaksisini hech narsani bajarmasdan tekshirish kerak. Nimani tanlaysiz?', ['bash -x', 'bash -n', 'set -x', 'bash -u'], 1, '-n — bajarmasdan.'),
        pick('s30-3-8', 'predict', "PS4='$LINENO + ' boʻlganda 9-satrdagi count=5 ning trassirovkasi nimani chop etadi?", ['+ count=5', '9 + count=5', 'count=5', '$LINENO + count=5'], 1, 'PS4 har bir satr uchun kengaytiriladi.'),
        term('s30-3-9', 'do', 'average ni «bitta son» sinov holati bilan tekshiring: 7 soni yozilgan one.txt ni yarating va u uchun tuzatilgan skriptni ishga tushiring.', { files: { ...DX, '/home/learner/bin/average': { c: AVG_OK, x: true } }, checks: [{ file: '/home/learner/one.txt', eq: '7\n' }, { last: '^Oʻrtacha: 7$' }], hints: ['echo 7 > one.txt', 'average one.txt'], solution: ['echo 7 > one.txt', 'average one.txt'] }),
      ],
    },
  ],
  scenario: {
    title: 'Birovning skriptini tuzatish',
    intro: 'Hamkasbingiz ~/bin/backup_docs skriptini qoldirgan, u hujjatlarni ~/backup ga nusxalashi kerak. U ishlamayapti. Ikkala xatoni toping va tuzating.',
    files: { ...SANDBOX, '/home/learner/bin/backup_docs': { c: '#!/bin/bash\n# backup_docs: hujjatlarning ~/backup dagi nusxasi\nsrc=~/Documents\ndest=~/backup\nmkdir -p "$dest"\ncount=$(ls "$src" | wc -l)\nif [ "$count" -gt 0 ] then\n    cp "$src"/* "$dset"/\n    echo "Nusxalangan fayllar: $count"\nfi\n', x: true } },
    steps: [
      { goal: 'Skriptning sintaksisini ishga tushirmasdan tekshiring.', checks: [{ cmd: 'bash\\s+-n' }, { out: 'syntax error near unexpected token' }], hint: 'bash -n ~/bin/backup_docs', solution: ['bash -n ~/bin/backup_docs'] },
      { goal: 'Sintaksis xatosini tuzating (then oldida ; yoʻq).', checks: [{ file: '/home/learner/bin/backup_docs', has: '-gt 0 ]; then' }], hint: "sed -i 's/ \\] then/ ]; then/' ~/bin/backup_docs", solution: ["sed -i 's/ \\] then/ ]; then/' ~/bin/backup_docs"] },
      { goal: 'Skriptni trassirovka bilan ishga tushiring va cp aslida qayerga nusxalayotganini toping.', checks: [{ cmd: 'bash\\s+-x' }, { out: '^\\+ cp .* /$' }], hint: 'bash -x ~/bin/backup_docs', solution: ['bash -x ~/bin/backup_docs'] },
      { goal: 'Oʻzgaruvchi nomidagi yozishda xatoni tuzating va skriptni ishga tushiring.', checks: [{ file: '/home/learner/bin/backup_docs', has: '"$dest"/' }, { last: '^Nusxalangan fayllar: 3$' }, { file: '/home/learner/backup/todo.txt', exists: true }], hint: "sed -i 's/dset/dest/' ~/bin/backup_docs; backup_docs", solution: ["sed -i 's/dset/dest/' ~/bin/backup_docs", 'backup_docs'] },
    ],
  },
}
