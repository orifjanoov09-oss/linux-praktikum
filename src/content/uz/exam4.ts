import type { Exam } from '../types'
import { SANDBOX } from './sandbox'

const REPORT = `#!/bin/bash
# report: fayldagi sonlarning yigʻindisi va oʻrtachasi
file=$1
if [[ -z "$file" ]]; then
    echo "foydalanish: \${0##*/} fayl" >&2
    exit 1
fi
sum=0
n=0
while read -r x; do
    (( sum += x ))
    (( n++ ))
done < $file
echo "Yigʻindi: $sum"
echo "Oʻrtacha: $(( sum / n ))"
`
const BACKUP = `#!/bin/bash
# backup — katalog arxivini maqsad katalogiga yozish
if (( $# < 1 )); then
    echo "Foydalanish: \${0##*/} KATALOG [QAYERGA]" >&2
    exit 1
fi
src=\${1%/}
dest=\${2:-$HOME/backup}
if [[ ! -d "$src" ]]; then
    echo "\${0##*/}: katalog yoʻq $src" >&2
    exit 2
fi
mkdir -p "$dest"
tar czf "$dest/\${src##*/}.tar.gz" -C "\${src%/*}" "\${src##*/}"
echo "Tayyor: $dest/\${src##*/}.tar.gz"
`
const MENU = `#!/bin/bash
# menu — siklli oddiy menyu
while true; do
    echo "1) data dagi fayllar soni"
    echo "2) Takrorlanmaydigan ismlar"
    echo "q) Chiqish"
    read -p "Tanlov > " ch
    case "$ch" in
        1) ls ~/data | wc -l ;;
        2) sort -u ~/data/names.txt | tr '\\n' ' '; echo ;;
        q|Q) echo "Xayr"; break ;;
        *) echo "Notoʻgʻri tanlov: $ch" >&2 ;;
    esac
done
`
const BYDAY = `#!/bin/bash
# byday — hafta kunlari boʻyicha savdo yigʻindisi
declare -A total
while IFS=, read -r day sum; do
    (( total[$day] += sum ))
done < "\${1:-$HOME/sales.csv}"
for d in "\${!total[@]}"; do
    echo "$d \${total[$d]}"
done | sort -k2nr
`

/** 4-qism sinovi (24–36-boblar): skriptlar. */
export const exam4: Exam = {
  id: 'shotts-exam-4',
  title: 'Sinov: skriptlar (24–36-boblar)',
  scenes: [
    {
      title: 'Zaxira nusxa olish skripti',
      intro: 'backup skripti kerak: katalogni ~/backup ga (yoki ikkinchi argumentdagi katalogga) arxivlaydi, argumentsiz maslahat beradi va katalog boʻlmasa xato haqida xabar beradi.',
      files: { ...SANDBOX },
      steps: [
        { goal: 'Bajariladigan ~/bin/backup yarating: argumentsiz — stderr ga maslahat va exit 1; dest=${2:-$HOME/backup}; katalog yoʻq — xabar va exit 2; arxiv «$dest/nom.tar.gz» (katalog nomi ${src##*/} orqali); oxirida «Tayyor: yoʻl».', checks: [{ file: '/home/learner/bin/backup', has: '${2:-' }, { file: '/home/learner/bin/backup', has: 'exit 2' }, { file: '/home/learner/bin/backup', has: '##*/' }], hint: "cat > ~/bin/backup <<'EOF' … EOF; chmod +x ~/bin/backup", solution: ['mkdir -p ~/bin', `cat > ~/bin/backup <<'EOF'\n${BACKUP}EOF`, 'chmod +x ~/bin/backup'] },
        { goal: 'backup ni argumentsiz ishga tushiring va tugash kodini chiqaring.', checks: [{ out: '^Foydalanish: backup' }, { last: '^1$' }], hint: 'backup; echo $?', solution: ['backup; echo $?'] },
        { goal: '~/projects katalogining arxivini yarating.', checks: [{ file: '/home/learner/backup/projects.tar.gz', has: 'projects/web/index.html' }, { last: '^Tayyor: /home/learner/backup/projects\\.tar\\.gz$' }], hint: 'backup ~/projects', solution: ['backup ~/projects'] },
        { goal: 'Xatoni qayta ishlashni tekshiring: backup ~/nope va tugash kodi.', checks: [{ out: 'katalog yoʻq' }, { last: '^2$' }], hint: 'backup ~/nope; echo $?', solution: ['backup ~/nope; echo $?'] },
      ],
    },
    {
      title: 'Hisobot skriptini tuzatish',
      intro: '~/bin/report skripti fayldagi sonlarning yigʻindisi va oʻrtachasini hisoblaydi. Nomida boʻshliq bor faylda u xato beradi, oʻrtachada esa kasr qismi yoʻqoladi.',
      files: { ...SANDBOX, '/home/learner/bin/report': { c: REPORT, x: true }, '/home/learner/data/my numbers.txt': { c: '10\n2\n33\n4\n' } },
      pkgs: ['bc'],
      steps: [
        { goal: 'report ni «data/my numbers.txt» uchun ishga tushiring, xato sababini toping va skriptda tuzating (sed), keyin yana ishga tushiring.', checks: [{ file: '/home/learner/bin/report', has: 'done < "$file"' }, { last: '^Oʻrtacha: 12$' }], hint: "ambiguous redirect xatosi — tirnoq kerak: sed -i 's/< \\$file/< \"$file\"/' ~/bin/report", solution: ["sed -i 's/< \\$file/< \"$file\"/' ~/bin/report", 'report "data/my numbers.txt"'] },
        { goal: 'Skript oxiriga bc orqali aniq oʻrtachani ikki xonali chiqaradigan satr qoʻshing: «Aniq: 12.25». Ishga tushiring.', checks: [{ file: '/home/learner/bin/report', has: 'bc' }, { last: '^Aniq: 12\\.25$' }], hint: `echo 'echo "Aniq: $(echo "scale=2; $sum / $n" | bc)"' >> ~/bin/report`, solution: [`echo 'echo "Aniq: $(echo "scale=2; $sum / $n" | bc)"' >> ~/bin/report`, 'report "data/my numbers.txt"'] },
        { goal: 'report ni data/numbers.txt da kuzatuv bilan (bash -x) ishga tushiring va «+» bilan boshlanadigan satrlar koʻrinishiga ishonch hosil qiling.', checks: [{ cmd: 'bash\\s+-x' }, { out: '^\\+ ' }], hint: 'bash -x ~/bin/report data/numbers.txt', solution: ['bash -x ~/bin/report data/numbers.txt'] },
      ],
    },
    {
      title: 'Operator menyusi',
      intro: 'Operatorga oddiy menyu kerak: bandlar chiqish tanlanmaguncha takrorlanadi, notoʻgʻri tanlov haqida xabar beriladi.',
      files: { ...SANDBOX },
      steps: [
        { goal: '~/bin/menu yarating: while true sikli; read -p "Tanlov > " ch; case: 1 — ~/data dagi fayllar soni, 2 — takrorlanmaydigan ismlar boʻshliq bilan, q|Q — «Xayr» va break, * — «Notoʻgʻri tanlov: …» stderr ga.', checks: [{ file: '/home/learner/bin/menu', has: 'case' }, { file: '/home/learner/bin/menu', has: 'break' }, { file: '/home/learner/bin/menu', has: 'read' }], hint: "cat > ~/bin/menu <<'EOF' … EOF; chmod +x ~/bin/menu", solution: ['mkdir -p ~/bin', `cat > ~/bin/menu <<'EOF'\n${MENU}EOF`, 'chmod +x ~/bin/menu'] },
        { goal: 'menu ni ishga tushiring va ketma-ket tanlang: 1, 7, q.', answers: ['1', '7', 'q'], checks: [{ out: '^3$' }, { out: 'Notoʻgʻri tanlov: 7' }, { last: 'Xayr$' }], hint: 'menu → 1, 7, q', solution: ['menu'] },
      ],
    },
    {
      title: 'Kunlar boʻyicha savdo',
      intro: '~/sales.csv da «kun,summa» satrlari bor. Har bir kun boʻyicha jamini assotsiativ massiv bilan hisoblang va eng yaxshi kunni toping.',
      files: { ...SANDBOX, '/home/learner/sales.csv': { c: 'du,120\nse,300\ndu,80\nchor,50\nse,20\ndu,40\n' } },
      steps: [
        { goal: '~/bin/byday yarating: declare -A total; while IFS=, read -r day sum — (( total[$day] += sum )); natija «kun summa» koʻrinishida, summa boʻyicha kamayish tartibida saralangan. Fayl — $1 yoki ~/sales.csv.', checks: [{ file: '/home/learner/bin/byday', has: 'declare -A' }, { file: '/home/learner/bin/byday', has: 'IFS=,' }], hint: "cat > ~/bin/byday <<'EOF' … EOF; chmod +x ~/bin/byday", solution: ['mkdir -p ~/bin', `cat > ~/bin/byday <<'EOF'\n${BYDAY}EOF`, 'chmod +x ~/bin/byday'] },
        { goal: 'byday ni ishga tushiring.', checks: [{ last: '^se 320\\ndu 240\\nchor 50$' }], hint: 'byday', solution: ['byday'] },
        { goal: 'Faqat eng yaxshi kunning nomini chiqaring, uni buyruq almashtirish orqali best oʻzgaruvchisiga saqlang.', checks: [{ var: 'best', eq: 'se' }, { last: '^se$' }], hint: "best=$(byday | head -1 | cut -d' ' -f1); echo $best", solution: ["best=$(byday | head -1 | cut -d' ' -f1); echo $best"] },
      ],
    },
  ],
  quiz: [
    { q: 'Skriptning birinchi satriga nega #!/bin/bash yoziladi?', options: ['Bu izoh', 'Skript qaysi dastur bilan bajarilishini koʻrsatadi', 'Nosozliklarni topishni yoqadi', 'Faylni bajariladigan qiladi'], answer: 1, why: 'Shebang interpretatorni tanlaydi.' },
    { q: '"$@" va "$*" ning farqi nimada?', options: ['Farqi yoʻq', '"$@" — har bir argument alohida soʻz, "$*" — bitta satr', '"$*" ishonchliroq', '"$@" faqat funksiyalar uchun'], answer: 1, why: 'Argumentlarni keyingisiga uzatish uchun — "$@".' },
    { q: 'Nima chiqadi: [[ "abc" == a* ]] && echo ha', options: ['Hech narsa', 'ha', 'Xato', 'a*'], answer: 1, why: '[[ == ]] da oʻng tomon — shablon.' },
    { q: 'Funksiyada local nima qiladi?', options: ['Oʻzgaruvchini eksport qiladi', 'Oʻzgaruvchini faqat funksiya ichida koʻrinadigan qiladi', 'Uni konstanta qiladi', 'Uni oʻchiradi'], answer: 1, why: 'Aks holda oʻzgaruvchi global boʻladi.' },
    { q: 'while va until ning farqi nimada?', options: ['Farqi yoʻq', 'while shart rost boʻlguncha takrorlaydi, until — yolgʻon boʻlguncha', 'until tezroq', 'while faqat sonlar uchun'], answer: 1, why: 'Shartlar bir-biriga teskari.' },
    { q: 'echo $(( 7 / 2 )) nima chiqaradi?', options: ['3.5', '3', '4', 'Xato'], answer: 1, why: 'bash faqat butun sonlarni hisoblaydi.' },
    { q: 'f=photo.tar.gz. ${f%%.*} nima beradi?', options: ['photo.tar', 'photo', 'gz', 'tar.gz'], answer: 1, why: '%% — oxiridan eng uzun moslik.' },
    { q: 'Massiv elementlarini, boʻshliqli elementlarni boʻlib yubormasdan, qanday aylanib chiqiladi?', options: ['for x in ${a[@]}', 'for x in "${a[@]}"', 'for x in $a', 'for x in "${a[*]}"'], answer: 1, why: 'Qoʻshtirnoq va @.' },
    { q: "trap 'rm -f \"$tmp\"' EXIT nima uchun kerak?", options: ['Skript tugamasligi uchun', 'Vaqtinchalik fayl har qanday chiqishda oʻchirilishi uchun', 'Ctrl-C ni eʼtiborsiz qoldirish uchun', 'Nosozliklarni topish uchun'], answer: 1, why: 'Chiqishda tozalash.' },
    { q: 'set -x (yoki bash -x) nima qiladi?', options: ['Xatoda chiqadi', 'Har bir buyruqni bajarishdan oldin chop etadi', 'Aniqlanmagan oʻzgaruvchilarda xato beradi', 'Barcha oʻzgaruvchilarni eksport qiladi'], answer: 1, why: 'Nosozliklarni topish uchun kuzatuv.' },
  ],
}
