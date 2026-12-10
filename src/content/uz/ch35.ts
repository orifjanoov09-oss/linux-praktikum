import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const HOURS = `#!/bin/bash
# hours: fayllarni oʻzgartirilgan soati boʻyicha sanash
usage () {
    echo "foydalanish: \${0##*/} katalog" >&2
}

if [[ ! -d "$1" ]]; then
    usage
    exit 1
fi

# har bir soat uchun hisoblagichlarni nollash
for i in {0..23}; do hours[i]=0; done

# maʼlumot yigʻish: har bir faylning oʻzgartirilgan soati
for i in $(stat -c %y "$1"/* | cut -c 12-13); do
    j="\${i#0}"
    (( ++hours[j] ))
    (( ++count ))
done

# jadvalni chiqarish
echo -e "Soat\\tFayllar\\tSoat\\tFayllar"
echo -e "----\\t-------\\t----\\t-------"
for i in {0..11}; do
    j=$(( i + 12 ))
    printf "%02d\\t%d\\t%02d\\t%d\\n" "$i" "\${hours[i]}" "$j" "\${hours[j]}"
done
printf "\\nJami fayllar = %d\\n" $count
`
const at = (h: number, m: number) => Date.UTC(2026, 10, 20, h, m) / 1000
const AX: FsSpec = {
  ...SANDBOX,
  '/home/learner/bin/hours': { c: HOURS, x: true },
  '/home/learner/camera/DSC_01.jpg': { c: '1\n', mt: at(8, 5) },
  '/home/learner/camera/DSC_02.jpg': { c: '2\n', mt: at(8, 40) },
  '/home/learner/camera/DSC_03.jpg': { c: '3\n', mt: at(9, 12) },
  '/home/learner/camera/DSC_04.jpg': { c: '4\n', mt: at(13, 1) },
  '/home/learner/camera/DSC_05.jpg': { c: '5\n', mt: at(13, 30) },
  '/home/learner/camera/DSC_06.jpg': { c: '6\n', mt: at(13, 55) },
  '/home/learner/camera/DSC_07.jpg': { c: '7\n', mt: at(22, 10) },
  '/home/learner/data/words.txt': { c: 'mushuk it mushuk baliq it mushuk\n' },
}

export const ch35: Chapter = {
  id: 35, book: 'shotts', title: 'Massivlar', ref: { url: BOOK },
  summary: 'Koʻp qiymatni saqlaydigan oʻzgaruvchi: indeksli massivlar, ularni aylanib chiqish va saralash, mapfile, satr kalitli assotsiativ massivlar va chastotalarni sanash.',
  polygon: { files: AX },
  topics: [
    {
      id: 'arrays-basics',
      title: 'Yaratish va murojaat',
      lead: 'Hafta kunlari, serverlar roʻyxati, soatlar boʻyicha hisoblagichlar: bunday maʼlumotlarni day1, day2… alohida oʻzgaruvchilarda saqlash noqulay. Massiv ularni bitta nom ostida saqlaydi.',
      model: [
        'Massiv element tayinlash bilan `a[1]=foo` yoki roʻyxat bilan `days=(Du Se Ch Pa Ju)` yaratiladi. Indekslar **0** dan boshlanadi. Aniq koʻrsatish ham mumkin: `a=([0]=x [5]=y)`, oraliqlar ruxsat etiladi.',
        'Element — **faqat figurali qavslarda**: `${days[2]}`. Qavssiz `$days[2]` birinchi elementni va «[2]» matnini beradi. `$days` — `${days[0]}` bilan bir xil.',
        '`${a[@]}` — barcha elementlar, `${#a[@]}` — ularning soni, `${!a[@]}` — indekslar roʻyxati, `${a[-1]}` — oxirgisi, `${a[@]:1:2}` — kesim.',
        'Oxiriga qoʻshish: `a+=(Sh Ya)`. Elementni oʻchirish: `unset "a[1]"` (qolganlarning indekslari surilmaydi!), butun massivni — `unset a`.',
        '`declare -a a` massivni aniq eʼlon qiladi; `declare -p a` uning tarkibini koʻrsatadi.',
      ],
      syntax: { synopsis: 'a=(x y z)   ${a[i]}   ${a[@]}   ${#a[@]}   ${!a[@]}   a+=(…)   unset "a[i]"', options: [['a=(x y z)', 'yaratish', 'roʻyxat'], ['${a[1]}', 'element', 'noldan'], ['${a[@]}', 'barcha elementlar', 'aylanib chiqish'], ['${#a[@]}', 'soni', 'oʻlcham'], ['${!a[@]}', 'indekslar', 'oraliqlar bilan'], ['a+=(…)', 'qoʻshish', 'oxiriga'], ['unset "a[i]"', 'oʻchirish', 'element']] },
      examples: [
        { title: 'Hafta kunlari', cmd: 'days=(Du Se Ch Pa Ju); echo ${days[2]} ${#days[@]}', out: 'Ch 5', note: '2-indeks — uchinchi element.' },
        { title: 'Qoʻshish', cmd: 'days=(Du Se Ch Pa Ju); days+=(Sh Ya); echo ${days[-1]} ${#days[@]}', out: 'Ya 7', note: '-1 — oxirgisi.' },
      ],
      confuse: [
        { a: ['${a[2]}', 'uchinchi element'], b: ['$a[2]', 'birinchi element + «[2]»'], rule: 'Elementlar — faqat ${} ichida.' },
        { a: ['${#a[@]}', 'elementlar soni'], b: ['${#a}', 'birinchi elementning uzunligi'], rule: '@ — «butun massiv» degani.' },
      ],
      errors: [{ msg: 'unset dan keyingi indekslar: 0 2', why: 'unset elementlarni surmaydi, ${!a[@]} ga qarang.' }],
      quiz: [{ q: 'a=(x y z); unset "a[1]"; echo ${#a[@]} ${!a[@]}', options: ['3 0 1 2', '2 0 2', '2 0 1', '3 0 2'], answer: 1, why: 'Ikkita element, indekslar 0 va 2.' }],
      tasks: [
        term('s35-1-1', 'repeat', 'Du Se Ch Pa Ju dan days massivini yarating va uchinchi kunni chiqaring.', { files: AX, checks: [{ cmd: 'days=\\(' }, { last: '^Ch$' }], hints: ['days=(Du Se Ch Pa Ju); echo ${days[2]}'], solution: ['days=(Du Se Ch Pa Ju); echo ${days[2]}'] }),
        term('s35-1-2', 'do', 'days elementlari sonini va ularning indekslar roʻyxatini chiqaring.', { files: AX, checks: [{ cmd: '\\$\\{#days\\[@\\]\\}' }, { cmd: '\\$\\{!days\\[@\\]\\}' }, { last: '^5 0 1 2 3 4$' }], hints: ['echo ${#days[@]} ${!days[@]}'], solution: ['days=(Du Se Ch Pa Ju)', 'echo ${#days[@]} ${!days[@]}'] }),
        term('s35-1-3', 'do', 'days ga dam olish kunlari Sh va Ya ni qoʻshing va oxirgi element bilan oʻlchamni chiqaring.', { files: AX, checks: [{ cmd: 'days\\+=\\(' }, { last: '^Ya 7$' }], hints: ['days+=(Sh Ya); echo ${days[-1]} ${#days[@]}'], solution: ['days=(Du Se Ch Pa Ju)', 'days+=(Sh Ya); echo ${days[-1]} ${#days[@]}'] }),
        pick('s35-1-4', 'predict', 'days=(Du Se Ch); echo $days[1] — nima chiqadi?', ['Se', 'Du[1]', 'Du', 'Xato'], 1, '$days — birinchi element, qolgani oddiy matn.'),
        term('s35-1-5', 'fix', 'Ikkinchi rangni (green) chiqarish kerak, lekin «red[1]» chiqyapti. Tuzating.', { files: AX, broken: 'colors=(red green blue); echo $colors[1]', checks: [{ cmd: '\\$\\{colors\\[1\\]\\}' }, { last: '^green$' }], hints: ['echo ${colors[1]}'], solution: ['colors=(red green blue); echo ${colors[1]}'] }),
        term('s35-1-6', 'do', 'n=(10 20 30 40) ni yarating, 1-indeksli elementni oʻchiring va qolgan qiymatlarni, keyin indekslarni chiqaring.', { files: AX, checks: [{ cmd: 'unset\\s+"?n\\[1\\]' }, { out: '^10 30 40$' }, { last: '^0 2 3$' }], hints: ['n=(10 20 30 40); unset "n[1]"', 'echo ${n[@]}', 'echo ${!n[@]}'], solution: ['n=(10 20 30 40); unset "n[1]"', 'echo ${n[@]}', 'echo ${!n[@]}'] }),
        term('s35-1-7', 'do', 'days=(Du Se Ch Pa Ju) dan 1-indeksdan boshlab ikki elementli kesimni chiqaring.', { files: AX, checks: [{ cmd: '\\$\\{days\\[@\\]:1:2\\}' }, { last: '^Se Ch$' }], hints: ['echo ${days[@]:1:2}'], solution: ['days=(Du Se Ch Pa Ju)', 'echo ${days[@]:1:2}'] }),
        term('s35-1-8', 'do', 'Oraliqli massiv yarating: a[0]=x va a[5]=y. Uning tarkibini declare -p orqali koʻrsating.', { files: AX, checks: [{ cmd: 'declare\\s+-p\\s+a' }, { last: '^declare -a a=\\(\\[0\\]="x" \\[5\\]="y"\\)$' }], hints: ['a[0]=x; a[5]=y; declare -p a'], solution: ['a[0]=x; a[5]=y; declare -p a'] }),
        pick('s35-1-9', 'choose', 'files massivi elementlari sonini qanday bilish mumkin?', ['${#files}', '${#files[@]}', '$#files', '${files[#]}'], 1, '${#a[@]}.'),
      ],
    },
    {
      id: 'arrays-ops',
      title: 'Aylanib chiqish, saralash, mapfile',
      lead: 'Massivning foydasi shundaki, uni sikl bilan aylanib chiqish, saralash, fayl yoki buyruq natijasidan toʻldirish va yoʻqotishsiz keyingisiga uzatish mumkin.',
      model: [
        'Aylanib chiqish — `for x in "${a[@]}"`: tirnoq ichida har bir element, boʻshliqli boʻlsa ham, butun qoladi. `"${a[*]}"` hammasini **bitta** satrga yopishtiradi, tirnoqsiz elementlar soʻzlarga boʻlinadi.',
        'Indekslar boʻyicha aylanish: `for i in "${!a[@]}"; do echo "$i: ${a[i]}"; done`.',
        'bash massivlarni oʻzi saralay olmaydi. Usul: elementlarni satrma-satr chiqarish, sort bilan saralash va yangi massiv yigʻish — `sorted=($(printf "%s\\n" "${a[@]}" | sort))`.',
        '`mapfile -t arr < fayl` (sinonimi `readarray`) fayl **satrlarini** massivga oʻqiydi; `-t` qator oʻtishlarini olib tashlaydi. `read -a arr` bitta satrning **soʻzlarini** oʻqiydi.',
        'Elementlar bilan arifmetika: `(( a[i]++ ))`, `(( total += a[i] ))` — (( )) ichidagi indeks ifoda sifatida hisoblanadi.',
      ],
      syntax: { synopsis: 'for x in "${a[@]}"   ·   mapfile -t a < fayl   ·   s=($(printf "%s\\n" "${a[@]}" | sort))', options: [['"${a[@]}"', 'har bir element alohida', 'aylanib chiqish'], ['"${a[*]}"', 'bitta satrda', 'chiqarish'], ['"${!a[@]}"', 'indekslar boʻyicha', 'raqam va qiymat'], ['mapfile -t a < f', 'fayl satrlari', 'roʻyxatlar'], ['read -a a', 'satr soʻzlari', 'kiritish'], ['| sort', 'saralash', 'konveyer orqali']] },
      examples: [
        { title: 'Butun elementlar', cmd: 'a=("a b" c); for x in "${a[@]}"; do echo "[$x]"; done', out: '[a b]', note: 'Boʻshliqli element boʻlinmadi.' },
        { title: 'mapfile', cmd: 'mapfile -t L < data/names.txt; echo ${#L[@]} ${L[1]}', out: '6 Aziza', note: 'Har satr uchun bitta element.' },
      ],
      confuse: [{ a: ['"${a[@]}"', 'N ta soʻz'], b: ['"${a[*]}"', '1 ta soʻz'], rule: '"$@" va "$*" kabi.' }],
      errors: [{ msg: '«a b» elementi ikkiga boʻlinib ketdi', why: 'Aylanishda ${a[@]} tirnoqsiz yozilgan.' }],
      quiz: [{ q: 'a=("a b" c). for x in ${a[@]} ning tanasi necha marta bajariladi?', options: ['2', '3', '1', '0'], answer: 1, why: 'Tirnoqsiz — soʻzlarga boʻlinadi: a, b, c.' }],
      tasks: [
        term('s35-2-1', 'repeat', 'a=("a b" c). Elementlarni «a b» butun qoladigan qilib aylanib chiqing va har birini [qavs] ichida chiqaring.', { files: AX, checks: [{ cmd: 'in\\s+"\\$\\{a\\[@\\]\\}"' }, { last: '^\\[a b\\]\\n\\[c\\]$' }], hints: ['a=("a b" c); for x in "${a[@]}"; do echo "[$x]"; done'], solution: ['a=("a b" c); for x in "${a[@]}"; do echo "[$x]"; done'] }),
        term('s35-2-2', 'do', 'days=(Du Se Ch) uchun indekslarni aylanib, «0: Du», «1: Se», «2: Ch» satrlarini chiqaring.', { files: AX, checks: [{ cmd: '\\$\\{!days\\[@\\]\\}' }, { last: '^0: Du\\n1: Se\\n2: Ch$' }], hints: ['for i in "${!days[@]}"; do echo "$i: ${days[i]}"; done'], solution: ['days=(Du Se Ch)', 'for i in "${!days[@]}"; do echo "$i: ${days[i]}"; done'] }),
        term('s35-2-3', 'do', 'a=(nok olma behi). Saralangan s massivini yigʻing va uni chiqaring.', { files: AX, checks: [{ cmd: '\\|\\s*sort' }, { last: '^behi nok olma$' }], hints: ['s=($(printf "%s\\n" "${a[@]}" | sort)); echo ${s[@]}'], solution: ['a=(nok olma behi)', 's=($(printf "%s\\n" "${a[@]}" | sort)); echo ${s[@]}'] }),
        term('s35-2-4', 'do', 'data/names.txt satrlarini mapfile orqali L massiviga oʻqing va sonini hamda ikkinchi elementni chiqaring.', { files: AX, checks: [{ cmd: '(mapfile|readarray)\\s+-t' }, { last: '^6 Aziza$' }], hints: ['mapfile -t L < data/names.txt; echo ${#L[@]} ${L[1]}'], solution: ['mapfile -t L < data/names.txt; echo ${#L[@]} ${L[1]}'] }),
        term('s35-2-5', 'do', 'data/numbers.txt dagi sonlarni massivga oʻqing va ularni siklda (( total += … )) yordamida total ga qoʻshing.', { files: AX, checks: [{ cmd: '\\+=' }, { var: 'total', eq: '49' }, { last: '^49$' }], hints: ['mapfile -t nums < data/numbers.txt', 'total=0; for n in "${nums[@]}"; do (( total += n )); done; echo $total'], solution: ['mapfile -t nums < data/numbers.txt', 'total=0; for n in "${nums[@]}"; do (( total += n )); done; echo $total'] }),
        pick('s35-2-6', 'predict', 'a=("a b" c); for x in "${a[*]}"; do echo "<$x>"; done — nechta satr?', ['1', '2', '3', '0'], 0, '"${a[*]}" — bitta satr.'),
        term('s35-2-7', 'fix', 'Sikl ikkita elementni chiqarishi kerak, lekin uchta satr chiqaryapti. Aylanishni tuzating.', { files: AX, broken: 'files=("my notes.txt" plan.txt); for f in ${files[@]}; do echo "$f"; done', checks: [{ cmd: 'in\\s+"\\$\\{files\\[@\\]\\}"' }, { last: '^my notes\\.txt\\nplan\\.txt$' }], hints: ['${files[@]} atrofida tirnoq kerak.'], solution: ['files=("my notes.txt" plan.txt); for f in "${files[@]}"; do echo "$f"; done'] }),
        term('s35-2-8', 'do', 'data dagi .txt fayllar roʻyxatini txt massiviga (shablon bilan) saqlang va ularning sonini chiqaring.', { files: AX, checks: [{ cmd: 'txt=\\(data/\\*\\.txt\\)' }, { last: '^3$' }], hints: ['txt=(data/*.txt); echo ${#txt[@]}'], solution: ['txt=(data/*.txt); echo ${#txt[@]}'] }),
        pick('s35-2-9', 'choose', 'mapfile read -a dan nimasi bilan farq qiladi?', ['Hech nimasi bilan', 'mapfile — fayl satrlarini elementlarga, read -a — bitta satr soʻzlarini', 'read -a tezroq', 'mapfile faqat sonlar bilan ishlaydi'], 1, 'Satrlar va soʻzlar.'),
      ],
    },
    {
      id: 'assoc-arrays',
      title: 'Assotsiativ massivlar',
      lead: 'Baʼzan indeksni soʻz bilan atash qulayroq: rang → kod, foydalanuvchi → shell, soʻz → necha marta uchragani. Buning uchun assotsiativ massivlar bor.',
      model: [
        'Ular **majburiy** eʼlon qilinadi: `declare -A colors`. Keyin `colors[red]="#f00"`; kalit — istalgan satr, boʻshliqli ham (u holda tirnoqda: `colors["dark blue"]`).',
        'Murojaat odatdagidek: `${colors[red]}`; kalitlar — `${!colors[@]}`, qiymatlar — `${colors[@]}`, soni — `${#colors[@]}`. Kalitlar tartibi kafolatlanmagan: natijani saralang.',
        'Klassik masala — **chastotalarni sanash**: har bir soʻz uchun `(( count[$w]++ ))`. `declare -A` siz bash soʻzni 0 soni deb qabul qiladi va hammasi bitta elementga yigʻiladi.',
        'Indeksli massiv ham «hisoblagich» boʻlishi mumkin: **hours** skriptida `hours[soat]` shu soatda oʻzgartirilgan fayllar sonini saqlaydi.',
      ],
      syntax: { synopsis: 'declare -A m; m[kalit]=qiymat; ${m[kalit]}; ${!m[@]}', options: [['declare -A m', 'eʼlon qilish', 'majburiy'], ['m[key]=v', 'tayinlash', 'satr boʻyicha'], ['${m[key]}', 'oʻqish', 'qidirish'], ['${!m[@]}', 'barcha kalitlar', 'aylanib chiqish'], ['(( m[$w]++ ))', 'hisoblagich', 'chastotalar']] },
      examples: [
        { title: 'Ranglar', cmd: 'declare -A c; c[red]="#f00"; c[green]="#0f0"; echo ${c[green]} ${#c[@]}', out: '#0f0 2', note: 'Kalit — soʻz.' },
        { title: 'Soatlar', cmd: 'hours camera | tail -3', out: 'Jami fayllar = 7', note: 'Kitobdagi skript.' },
      ],
      confuse: [{ a: ['declare -A m', 'satr kalitlar'], b: ['declare -A siz', 'kalitlar son hisoblanadi → 0'], rule: 'Assotsiativ massiv — faqat declare -A bilan.' }],
      errors: [{ msg: 'barcha soʻzlar bitta elementda sanaldi', why: 'declare -A unutilgan.' }],
      quiz: [{ q: 'Assotsiativ massiv uchun ${!m[@]} nimani qaytaradi?', options: ['Qiymatlarni', 'Kalitlarni', 'Sonini', 'Oxirgi elementni'], answer: 1, why: '! — kalitlar (indekslar).' }],
      tasks: [
        term('s35-3-1', 'repeat', 'red va green kalitli (#f00, #0f0) c assotsiativ massivini yarating va green qiymatini chiqaring.', { files: AX, checks: [{ cmd: 'declare\\s+-A\\s+c' }, { last: '^#0f0$' }], hints: ['declare -A c; c[red]="#f00"; c[green]="#0f0"; echo ${c[green]}'], solution: ['declare -A c; c[red]="#f00"; c[green]="#0f0"; echo ${c[green]}'] }),
        term('s35-3-2', 'do', '/etc/passwd dan (IFS=: read) «foydalanuvchi → shell» sh_of massivini tuzing va alice ning shellini chiqaring.', { files: AX, checks: [{ cmd: 'declare\\s+-A' }, { last: '^/bin/bash$' }], hints: ['declare -A sh_of', 'while IFS=: read u x uid gid g home shell; do sh_of[$u]=$shell; done < /etc/passwd', 'echo ${sh_of[alice]}'], solution: ['declare -A sh_of', 'while IFS=: read u x uid gid g home shell; do sh_of[$u]=$shell; done < /etc/passwd', 'echo ${sh_of[alice]}'] }),
        term('s35-3-3', 'do', 'data/names.txt da har bir ism necha marta uchrashini sanang va «ism soni» deb, saralab chiqaring.', { files: AX, checks: [{ cmd: '\\+\\+' }, { last: '^Aziza 3\\nBobur 2\\nVali 1$' }], hints: ['declare -A cnt', 'while read -r n; do (( cnt[$n]++ )); done < data/names.txt', 'for k in "${!cnt[@]}"; do echo "$k ${cnt[$k]}"; done | sort'], solution: ['declare -A cnt', 'while read -r n; do (( cnt[$n]++ )); done < data/names.txt', 'for k in "${!cnt[@]}"; do echo "$k ${cnt[$k]}"; done | sort'] }),
        term('s35-3-4', 'do', 'data/words.txt dagi soʻzlar chastotasi: eng koʻp uchragan soʻzni va sonini chiqaring («mushuk 3»).', { files: AX, checks: [{ cmd: 'declare\\s+-A' }, { last: '^mushuk 3$' }], hints: ['declare -A f; for w in $(cat data/words.txt); do (( f[$w]++ )); done', 'for k in "${!f[@]}"; do echo "$k ${f[$k]}"; done | sort -k2nr | head -1'], solution: ['declare -A f; for w in $(cat data/words.txt); do (( f[$w]++ )); done', 'for k in "${!f[@]}"; do echo "$k ${f[$k]}"; done | sort -k2nr | head -1'] }),
        term('s35-3-5', 'fix', 'Sanash maʼnosiz natija beryapti: eʼlon qilinmasa, soʻz-kalitlar 0 ga aylanadi. Tuzating, shunda mushuk uchun 3 chiqsin.', { files: AX, broken: 'for w in $(cat data/words.txt); do (( g[$w]++ )); done; echo ${g[mushuk]}', checks: [{ cmd: 'declare\\s+-A\\s+g' }, { last: '^3$' }], hints: ['declare -A g ni sikldan oldin yozing'], solution: ['declare -A g; for w in $(cat data/words.txt); do (( g[$w]++ )); done; echo ${g[mushuk]}'] }),
        term('s35-3-6', 'do', 'hours ni camera katalogi uchun ishga tushiring va suratlarning soatlar boʻyicha taqsimotini koʻring.', { files: AX, checks: [{ cmd: '^hours\\s+camera' }, { out: '^01\\t0\\t13\\t3$' }, { last: 'Jami fayllar = 7' }], hints: ['hours camera'], solution: ['hours camera'] }),
        term('s35-3-7', 'do', 'hours ni argumentsiz ishga tushiring va tugash kodini chiqaring.', { files: AX, checks: [{ out: '^foydalanish: hours katalog$' }, { last: '^1$' }], hints: ['hours; echo $?'], solution: ['hours; echo $?'] }),
        pick('s35-3-8', 'predict', 'hours da 08:40 da oʻzgartirilgan fayl uchun cut «08» beradi. j="${i#0}" nima uchun kerak?', ['Boʻshliqni olib tashlash uchun', 'Boshidagi nolni olib tashlash uchun, aks holda 08 — notoʻgʻri sakkizlik son', 'Soatlarga oʻtkazish uchun', 'Keraksiz'], 1, '08 va 09 — yaroqsiz sakkizlik sonlar.'),
        pick('s35-3-9', 'choose', 'users assotsiativ massivining barcha kalitlarini qanday chiqarish mumkin?', ['${users[@]}', '${!users[@]}', '${#users[@]}', '${users[*]}'], 1, '! — kalitlar.'),
      ],
    },
  ],
  scenario: {
    title: 'Tashriflar jurnali',
    intro: '~/access.log faylida «IP sahifa» satrlari bor. Assotsiativ massiv bilan IP boʻyicha tashriflarni sanang va kamayish tartibida saralangan hisobotni saqlang.',
    files: { ...SANDBOX, '/home/learner/access.log': { c: '10.0.0.5 /\n10.0.0.7 /about\n10.0.0.5 /news\n10.0.0.9 /\n10.0.0.5 /about\n10.0.0.7 /\n' } },
    steps: [
      { goal: '~/bin/visits ni yarating: declare -A hits; while read -r ip page — (( hits[$ip]++ )); soʻng har bir kalit uchun «ip soni» chiqarilsin, son boʻyicha kamayish tartibida saralangan.', checks: [{ file: '/home/learner/bin/visits', has: 'declare -A' }, { file: '/home/learner/bin/visits', has: '${!hits[@]}' }], hint: "cat > ~/bin/visits <<'EOF' … EOF; chmod +x ~/bin/visits", solution: ['mkdir -p ~/bin', "cat > ~/bin/visits <<'EOF'\n#!/bin/bash\n# visits — IP boʻyicha tashriflar\ndeclare -A hits\nwhile read -r ip page; do\n    (( hits[$ip]++ ))\ndone < \"${1:-$HOME/access.log}\"\nfor ip in \"${!hits[@]}\"; do\n    echo \"$ip ${hits[$ip]}\"\ndone | sort -k2nr\nEOF", 'chmod +x ~/bin/visits'] },
      { goal: 'visits ni ishga tushiring.', checks: [{ last: '^10\\.0\\.0\\.5 3\\n10\\.0\\.0\\.7 2\\n10\\.0\\.0\\.9 1$' }], hint: 'visits', solution: ['visits'] },
      { goal: 'Hisobotni ~/visits.txt ga saqlang va eng faol IP ni (birinchi satr, faqat manzil) chiqaring.', checks: [{ file: '/home/learner/visits.txt', has: '10.0.0.5 3' }, { last: '^10\\.0\\.0\\.5$' }], hint: 'visits > ~/visits.txt; head -1 ~/visits.txt | cut -d" " -f1', solution: ['visits > ~/visits.txt', 'head -1 ~/visits.txt | cut -d" " -f1'] },
    ],
  },
}
