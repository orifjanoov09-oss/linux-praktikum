import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

const GREET = '#!/bin/bash\n# greet — salomlashuv\necho "Salom, $USER! Bugun $(date +%A)."\n'
const SX: FsSpec = {
  ...SANDBOX,
  '/home/learner/greet': GREET,
  '/home/learner/scripts/backup': { c: '#!/bin/bash\necho "Zaxira nusxa tayyor"\n', x: true },
  '/home/learner/setvar.sh': '#!/bin/bash\nGREETING=salom\n',
  '/home/learner/broken.sh': '#!/bin/bash\necho "Ishni boshlayapman\necho "Tayyor"\n',
}
const NEW = '#!/bin/bash\n# Mening birinchi skriptim\necho \'Hello World!\'\n'
const HEREDOC = "cat > hello_world <<'EOF'\n" + NEW + 'EOF'

export const ch24: Chapter = {
  id: 24, book: 'shotts', title: 'Birinchi skript', ref: { url: BOOK },
  summary: 'Skript — buyruqlar yozilgan fayl. Uni qanday yozish (shebang, izohlar), bajariladigan qilish, shell topa oladigan joyga qoʻyish hamda sintaksisni tekshirish va bajarilishini trassirovka qilish.',
  polygon: { files: SX },
  topics: [
    {
      id: 'script-basics',
      title: 'Skript: buyruqlar yozilgan fayl',
      lead: 'Terminalda yozgan hamma narsangizni faylga yozib, bitta buyruq bilan ishga tushirish mumkin. Shell skripti ana shu: avtomatlashtirish undan boshlanadi.',
      model: [
        '**Skript** — buyruqlar yozilgan oddiy matn fayli. Shell uni satrma-satr oʻqib, siz buyruqlarni oʻzingiz yozgandek bajaradi.',
        'Uch qadam: **1)** faylni yozish (nano, vi da yoki `cat > fayl <<\'EOF\'` orqali), **2)** bajarish huquqini berish (`chmod 755 fayl` yoki `chmod +x`), **3)** ishga tushirish: `./fayl`.',
        'Birinchi satr `#!/bin/bash` — **shebang**: yadroga faylni qaysi dastur bilan bajarishni aytadi. Usiz skriptni joriy shell ishga tushiradi, lekin doim yozgan yaxshi.',
        '`#` bilan boshlanadigan satrlar — **izohlar**: shell ularni oʻtkazib yuboradi. Izohni satr oxiriga ham qoʻyish mumkin: `echo hi  # salomlashuv`. Skript nima qilishini boshida yozib qoʻying.',
        'x huquqisiz `./fayl` ishga tushirilsa, «Permission denied» chiqadi. Lekin skriptni bunday ham bajarish mumkin: `bash fayl`, shunda bash faylni oddiy matn sifatida oʻqiydi.',
      ],
      syntax: { synopsis: "#!/bin/bash  ·  chmod 755 skript  ·  ./skript [argumentlar]", options: [['#!/bin/bash', 'shebang', 'har bir skriptning birinchi satri'], ['# matn', 'izoh', 'tushuntirishlar'], ['chmod 755 f', 'rwxr-xr-x', 'hamma ishga tushira oladi'], ['chmod 700 f', 'rwx------', 'faqat siz'], ['./f', 'joriy katalogdan ishga tushirish', 'chmod dan keyin'], ['bash f', 'x huquqisiz ishga tushirish', 'tez tekshirish']] },
      examples: [
        { title: 'Tayyor skript', cmd: 'cat greet', out: '#!/bin/bash', note: 'Shebang, izoh va bitta buyruq.' },
        { title: 'Bajarish huquqisiz', cmd: './greet', out: 'bash: ./greet: Permission denied', note: 'Fayl hozircha oddiy matn.' },
        { title: 'bash orqali', cmd: 'bash greet', out: 'Salom, learner!', note: 'bash faylni oʻzi oʻqiydi, x huquqi kerak emas.', live: true },
      ],
      confuse: [
        { a: ['#!/bin/bash', 'birinchi satr: nima bilan ishga tushirish'], b: ['# izoh', '# bilan boshlanadigan boshqa har qanday satr'], rule: 'Shebang — faqat eng birinchi satrda.' },
        { a: ['./script', 'x huquqi kerak'], b: ['bash script', 'x huquqi kerak emas'], rule: 'Doimiy foydalanish uchun — chmod +x.' },
      ],
      errors: [{ msg: 'bash: ./hello: Permission denied', why: 'Bajarish huquqi yoʻq: chmod +x hello.' }, { msg: 'bash: ./hello: No such file or directory', why: 'Nom xato yozilgan yoki siz boshqa katalogdasiz.' }],
      quiz: [{ q: 'Birinchi satr #!/bin/bash nima uchun kerak?', options: ['Bu odamlar uchun izoh', 'Faylni qaysi dastur bilan bajarishni koʻrsatadi', 'Faylni bajariladigan qiladi', 'Hech narsa uchun'], answer: 1, why: 'Yadro fayl ishga tushirilganda shebang ni oʻqiydi.' }],
      tasks: [
        term('s24-1-1', 'repeat', 'hello_world skriptini yarating: shebang, izoh va echo \'Hello World!\' buyrugʻi. 755 huquqlarini bering va ishga tushiring.', { files: SX, checks: [{ file: '/home/learner/hello_world', re: '^#!/bin/bash\\n' }, { file: '/home/learner/hello_world', mode: '755' }, { last: '^Hello World!$' }], hints: ['Muharrir orqali: nano hello_world — yoki heredoc bilan bitta buyruqda:', HEREDOC, 'chmod 755 hello_world; ./hello_world'], solution: [HEREDOC, 'chmod 755 hello_world', './hello_world'] }),
        pick('s24-1-2', 'predict', 'script fayli yaratilgan, lekin chmod qilinmagan. ./script nima chiqaradi?', ['Skriptni bajaradi', 'bash: ./script: Permission denied', 'command not found', 'Hech narsa'], 1, 'x huquqi yoʻq.'),
        term('s24-1-3', 'fix', 'greet skripti ishga tushmayapti. Tuzating va uni ./greet koʻrinishida ishga tushiring.', { files: SX, broken: './greet', checks: [{ cmd: 'chmod' }, { last: '^Salom, learner!' }], hints: ['chmod +x greet'], solution: ['chmod +x greet', './greet'] }),
        term('s24-1-4', 'do', 'greet ga ikkinchi satr qilib «# Muallif: learner» izohini qoʻshing (shebangdan keyin).', { files: SX, checks: [{ file: '/home/learner/greet', re: '^#!/bin/bash\\n# Muallif: learner\\n' }], hints: ["sed -i '1a # Muallif: learner' greet", 'yoki nano greet'], solution: ["sed -i '1a # Muallif: learner' greet"] }),
        pick('s24-1-5', 'predict', 'Ikki satrli skript nima chiqaradi: «#!/bin/bash» va «# echo salom»?', ['salom', 'Hech narsa', '# echo salom', 'Xato'], 1, 'Ikkinchi satr — izoh.'),
        term('s24-1-6', 'do', 'today skriptini yozing: shebang, date +%F buyrugʻi va whoami buyrugʻi. Uni bajariladigan qiling va ishga tushiring.', { files: SX, checks: [{ file: '/home/learner/today', has: 'date +%F' }, { file: '/home/learner/today', has: 'whoami' }, { last: '^\\d{4}-\\d\\d-\\d\\d\\nlearner$' }], hints: ["cat > today <<'EOF'\n#!/bin/bash\ndate +%F\nwhoami\nEOF", 'chmod +x today; ./today'], solution: ["cat > today <<'EOF'\n#!/bin/bash\ndate +%F\nwhoami\nEOF", 'chmod +x today', './today'] }),
        term('s24-1-7', 'do', 'greet ni huquqlarini oʻzgartirmasdan ishga tushiring.', { files: SX, checks: [{ cmd: '^\\s*(bash|sh)\\s+(\\./)?greet' }, { last: '^Salom, learner!' }, { file: '/home/learner/greet', mode: '644' }], hints: ['bash greet'], solution: ['bash greet'] }),
        pick('s24-1-8', 'choose', 'Shaxsiy skriptga qanday huquqlar berish kerakki, undan boshqa hech kim oʻqiy ham olmasin?', ['755', '644', '700', '777'], 2, 'rwx------.'),
      ],
    },
    {
      id: 'script-path',
      title: 'Skriptlarni qayerda saqlash',
      lead: 'Har safar ./ va toʻliq yoʻl yozish noqulay. Skriptni shell buyruqlarni qidiradigan joyga qoʻying: u ls kabi buyruqqa aylanadi.',
      model: [
        'Qiyshiq chiziqsiz yozilgan nomni shell **PATH** dagi kataloglardan ketma-ket qidiradi. Joriy katalog u yerda yoʻq (bu himoya), shuning uchun yoningizdagi skriptni `./script` deb chaqirishga toʻgʻri keladi.',
        'Shaxsiy skriptlar uchun **~/bin** bor: Ubuntu da u mavjud boʻlsa, PATH ga kiradi (buni tizimga kirishda ~/.profile qiladi). Uni yarating, skriptni oʻsha yerga koʻchiring va nomi bilan ishga tushiring.',
        'Barcha foydalanuvchilar uchun skriptlar **/usr/local/bin** ga qoʻyiladi (sudo kerak). Oʻz fayllaringizni /usr/bin ga qoʻymang: u paket menejeri hududi.',
        'Oʻz katalogingizni PATH ga qoʻshish mumkin: `export PATH="$PATH:$HOME/scripts"` — joriy seans uchun; doimiylikka — ~/.bashrc ga bir satr yozib.',
        '`./script` **yangi** shell ishga tushiradi: skriptda berilgan oʻzgaruvchilar u bilan birga yoʻq boʻladi. `source script` (yoki `. script`) faylni **joriy** shellda bajaradi, ~/.bashrc shunday oʻqiladi.',
      ],
      syntax: { synopsis: 'mkdir ~/bin; mv script ~/bin   ·   export PATH="$PATH:katalog"   ·   source fayl', options: [['~/bin', 'shaxsiy skriptlar', 'Ubuntu da PATH da'], ['/usr/local/bin', 'hamma uchun', 'sudo cp'], ['which nom', 'buyruq qayerdan topilgan', 'tekshirish'], ['export PATH=…', 'katalog qoʻshish', 'seans uchun'], ['source f', 'joriy shellda bajarish', 'oʻzgaruvchilar qoladi']] },
      examples: [
        { title: 'Shell qayerdan qidiradi', cmd: 'echo $PATH', out: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games', note: '~/bin birinchi turibdi.' },
      ],
      confuse: [
        { a: ['./script', 'alohida shell, uning oʻzgaruvchilari yoʻqoladi'], b: ['source script', 'joriy shell'], rule: 'Muhit sozlamalari — source orqali.' },
        { a: ['~/bin', 'faqat siz uchun'], b: ['/usr/local/bin', 'hamma uchun, sudo orqali'], rule: '/usr/bin ga tegmang.' },
      ],
      errors: [{ msg: 'bash: greet: command not found', why: 'Skript turgan katalog PATH da yoʻq. ./greet deb ishga tushiring yoki ~/bin ga koʻchiring.' }],
      quiz: [{ q: 'Joriy katalogdagi skript nega ./ orqali ishga tushiriladi?', options: ['Shunda tezroq', 'Joriy katalog PATH da yoʻq', 'Aks holda huquq yetmaydi', 'Bu bash ning skriptlarga talabi'], answer: 1, why: './ — aniq yoʻl.' }],
      tasks: [
        term('s24-2-1', 'repeat', '~/bin yarating, greet ni oʻsha yerga koʻchiring (avval uni bajariladigan qiling) va oddiygina nomi bilan ishga tushiring.', { files: SX, checks: [{ file: '/home/learner/bin/greet', exists: true }, { cmd: '^\\s*greet\\s*$' }, { last: '^Salom, learner!' }], hints: ['chmod +x greet; mkdir ~/bin; mv greet ~/bin', 'greet'], solution: ['chmod +x greet', 'mkdir ~/bin', 'mv greet ~/bin', 'greet'] }),
        term('s24-2-2', 'do', 'backup skripti allaqachon bajariladigan va ~/scripts da turibdi. Shell buyruqlarni qayerdan qidirishini bilib oling va backup nomi bilan topilmasligiga ishonch hosil qiling.', { files: SX, checks: [{ cmd: 'echo\\s+\\$PATH' }, { out: 'backup: command not found' }], hints: ['echo $PATH', 'backup'], solution: ['echo $PATH', 'backup'] }),
        term('s24-2-3', 'do', '~/scripts ni joriy seans uchun PATH oxiriga qoʻshing va backup ni nomi bilan ishga tushiring.', { files: SX, checks: [{ var: 'PATH', eq: '/home/learner/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games:/home/learner/scripts' }, { last: '^Zaxira nusxa tayyor$' }], hints: ['export PATH="$PATH:$HOME/scripts"', 'backup'], solution: ['export PATH="$PATH:$HOME/scripts"', 'backup'] }),
        pick('s24-2-4', 'predict', 'Joriy katalogda bajariladigan hello bor, katalog PATH da yoʻq. hello nima chiqaradi?', ['Skriptni bajaradi', 'bash: hello: command not found', 'Permission denied', 'Parol soʻraydi'], 1, './ siz shell faqat PATH dan qidiradi.'),
        term('s24-2-5', 'do', 'backup ni tizimning barcha foydalanuvchilariga ochiq qiling: uni /usr/local/bin ga nusxalang. Endi u qayerdan topilishini buyruq bilan tekshiring.', { files: SX, checks: [{ file: '/usr/local/bin/backup', exists: true }, { cmd: 'which\\s+backup|type\\s+backup' }, { out: '/usr/local/bin/backup' }], hints: ['sudo cp scripts/backup /usr/local/bin/', 'which backup'], solution: ['sudo cp scripts/backup /usr/local/bin/', 'which backup'] }),
        term('s24-2-6', 'do', 'setvar.sh skripti GREETING oʻzgaruvchisini beradi. Uni oʻzgaruvchi shellingizda qoladigan qilib bajaring va uni chiqaring.', { files: SX, checks: [{ cmd: '^\\s*(source|\\.)\\s+(\\./)?setvar\\.sh' }, { var: 'GREETING', eq: 'salom' }, { last: '^salom$' }], hints: ['source setvar.sh; echo $GREETING'], solution: ['source setvar.sh', 'echo $GREETING'] }),
        pick('s24-2-7', 'predict', 'bash setvar.sh bajardingiz, keyin echo $GREETING. Nima chiqadi?', ['salom', 'Boʻsh satr', 'GREETING', 'Xato'], 1, 'Skript alohida shellda ishlagan.'),
        pick('s24-2-8', 'choose', 'Faqat sizga kerak boʻlgan skriptni qayerga qoʻyish kerak?', ['/usr/bin', '/etc', '~/bin', '/tmp'], 2, '~/bin — PATH dagi shaxsiy katalog.'),
      ],
    },
    {
      id: 'script-style',
      title: 'Yaxshi uslub va tekshirish',
      lead: 'Skriptni yozishdan koʻra koʻproq oʻqiydilar: bir oydan keyin uni oʻzingiz oʻqiysiz. Bir-ikki odat skriptlarni tushunarli qiladi, xatoni topishda esa bashning oʻzi yordam beradi.',
      model: [
        '**Uzun kalitlar** qisqalaridan tushunarliroq: `ls -ad` oʻrniga `ls --all --directory`. Terminalda tugmalarni tejang, skriptlarda esa oʻquvchining vaqtini.',
        '**Satrni davom ettirish**: satrning eng oxiridagi teskari slesh `\\` uni keyingi satr bilan yopishtiradi. Uzun buyruqni har bir kalitni alohida satrga qilib boʻlish qulay.',
        '**Chekinishlar** tuzilmani koʻrsatadi (sikl va shart tanalari). Ularni keyingi boblarda tushunamiz.',
        '`bash -n skript` sintaksisni **hech narsa bajarmasdan** tekshiradi: «unexpected EOF while looking for matching `"\'» — tirnoq yopilmagan, satr raqami ham koʻrsatiladi.',
        '`bash -x skript` (yoki skript ichida `set -x`) **trassirovka qiladi**: har bir buyruqdan oldin uni `+` belgisi bilan chiqaradi, bu almashtirishlardan keyin, haqiqiy qiymatlar bilan boʻladi.',
      ],
      syntax: { synopsis: 'bash -n skript   bash -x skript   buyruq \\↵ davomi', options: [['bash -n f', 'faqat sintaksisni tekshirish', 'ishga tushirishdan oldin'], ['bash -x f', 'trassirovka', 'nima boʻlayotganini tushunish'], ['set -x / set +x', 'skriptda trassirovkani yoqish/oʻchirish', 'kod parchasi'], ['\\ satr oxirida', 'davomi', 'uzun buyruqlar'], ['--long-option', 'uzun kalit', 'oʻqilishi oson']] },
      examples: [
        { title: 'Sintaksisni tekshirish', cmd: 'bash -n broken.sh', out: 'broken.sh: line 3: unexpected EOF while looking for matching `"\'', note: 'Xato 2-satrda, bash esa 3-satrni koʻrsatadi: u yerda ochilgan tirnoq satr oxirini «yutib yubordi» va 3-satrda yopildi, keyingisi esa juftsiz qoldi. Koʻrsatilgan satrdan tepaga qarang.' },
        { title: 'Trassirovka', cmd: 'bash -x projects/scripts/hello.sh dunyo', out: "+ echo 'Salom, dunyo'", note: '$1 nimaga aylangani koʻrinadi.' },
      ],
      confuse: [
        { a: ['bash -n', 'bajarmaydi, faqat oʻqiydi'], b: ['bash -x', 'bajaradi va koʻrsatadi'], rule: 'Avval -n, tushunarsiz boʻlsa — -x.' },
        { a: ['\\ + Enter', 'satrni davom ettirish'], b: ['\\ + probel + Enter', 'ekranlangan probel, satr tugadi'], rule: '\\ dan keyin darhol satr oxiri boʻlsin.' },
      ],
      errors: [{ msg: 'line 3: syntax error: unexpected end of file', why: 'Tirnoq yopilmagan, fi siz if yoki done siz sikl bor. Tepadan qidiring.' }],
      quiz: [{ q: 'bash -n script nima qiladi?', options: ['Chiqarishsiz ishga tushiradi', 'Sintaksisni bajarmasdan tekshiradi', 'Satrlarni raqamlaydi', 'Yangi skript yaratadi'], answer: 1, why: '-n — noexec.' }],
      tasks: [
        term('s24-3-1', 'repeat', 'broken.sh sintaksisini uni ishga tushirmasdan tekshiring.', { files: SX, checks: [{ cmd: 'bash\\s+-n\\s+(\\./)?broken\\.sh' }, { out: 'unexpected EOF while looking for matching' }], hints: ['bash -n broken.sh'], solution: ['bash -n broken.sh'] }),
        term('s24-3-2', 'fix', 'broken.sh ning ikkinchi satrida tirnoq yopilmagan. Faylni tuzating va skriptni bash orqali ishga tushiring.', { files: SX, broken: 'bash broken.sh', checks: [{ file: '/home/learner/broken.sh', has: 'echo "Ishni boshlayapman"' }, { last: '^Ishni boshlayapman\\nTayyor$' }], hints: ["sed -i 's/Ishni boshlayapman$/Ishni boshlayapman\"/' broken.sh", 'bash broken.sh'], solution: ["sed -i 's/Ishni boshlayapman$/Ishni boshlayapman\"/' broken.sh", 'bash broken.sh'] }),
        term('s24-3-3', 'do', 'greet ni trassirovka bilan ishga tushiring va $(date) almashtirishi nimaga aylanganini koʻring.', { files: SX, checks: [{ cmd: 'bash\\s+-x\\s+(\\./)?greet' }, { out: "^\\+ date \\+%A$" }, { out: "^\\+ echo 'Salom, learner!" }], hints: ['bash -x greet'], solution: ['bash -x greet'] }),
        pick('s24-3-4', 'choose', 'Qaysi yozuv ls -ad ga teng?', ['ls --all --directory', 'ls --add', 'ls -all', 'ls --a --d'], 0, '-a = --all, -d = --directory.'),
        term('s24-3-5', 'do', 'data katalogi uchun ls -l -r -h ni bajaring, -r va -h kalitlarini uzun shaklda (--reverse, --human-readable) yozing.', { files: SX, checks: [{ cmd: '--reverse' }, { cmd: '--human-readable' }, { out: 'people\\.csv' }], hints: ['ls -l --reverse --human-readable data'], solution: ['ls -l --reverse --human-readable data'] }),
        term('s24-3-6', 'do', 'listing skriptini yarating: unda ls -l --reverse data buyrugʻi \\ bilan davom ettirilib, uch satrga boʻlingan boʻlsin. Uni ishga tushiring.', { files: SX, checks: [{ file: '/home/learner/listing', re: 'ls -l \\\\\\n\\s+--reverse \\\\\\n\\s+data' }, { last: '^total' }], hints: ["cat > listing <<'EOF'\n#!/bin/bash\nls -l \\\n    --reverse \\\n    data\nEOF", 'bash listing'], solution: ["cat > listing <<'EOF'\n#!/bin/bash\nls -l \\\n    --reverse \\\n    data\nEOF", 'bash listing'] }),
        pick('s24-3-7', 'predict', 'Skriptdagi echo "$HOME" satri uchun bash -x nimani koʻrsatadi?', ['+ echo "$HOME"', '+ echo /home/learner', '$HOME', 'Hech narsa'], 1, 'Trassirovka allaqachon almashtirilgan qiymatlarni koʻrsatadi.'),
        pick('s24-3-8', 'choose', 'Skript «jimgina» notoʻgʻri ish qilyapti. Qidirishni nimadan boshlash kerak?', ['Oʻchirib, qaytadan yozish', 'bash -x skript', 'chmod 777', 'sudo skript'], 1, 'Trassirovka qaysi buyruqlar haqiqatan bajarilganini koʻrsatadi.'),
      ],
    },
  ],
  scenario: {
    title: 'Shaxsiy utilitalar toʻplami',
    intro: 'Oʻzingizga skriptlar uchun katalog va birinchi foydali utilitani — tizim haqida qisqa maʼlumotni yarating.',
    files: SANDBOX,
    steps: [
      { goal: '~/bin katalogini yarating.', checks: [{ file: '/home/learner/bin', is: 'dir' }], hint: 'mkdir ~/bin', solution: ['mkdir ~/bin'] },
      { goal: '~/bin/sysinfo ni yarating: shebang, izoh va uchta buyruq — echo "Xost: $(hostname)", echo "Foydalanuvchi: $USER", uptime.', checks: [{ file: '/home/learner/bin/sysinfo', re: '^#!/bin/bash\\n#' }, { file: '/home/learner/bin/sysinfo', has: '$(hostname)' }, { file: '/home/learner/bin/sysinfo', has: 'uptime' }], hint: "cat > ~/bin/sysinfo <<'EOF' … EOF (yoki nano ~/bin/sysinfo)", solution: ["cat > ~/bin/sysinfo <<'EOF'\n#!/bin/bash\n# sysinfo — tizim haqida maʼlumot\necho \"Xost: $(hostname)\"\necho \"Foydalanuvchi: $USER\"\nuptime\nEOF"] },
      { goal: 'Skript sintaksisini uni ishga tushirmasdan tekshiring.', checks: [{ cmd: 'bash\\s+-n\\s+.*sysinfo' }], hint: 'bash -n ~/bin/sysinfo', solution: ['bash -n ~/bin/sysinfo'] },
      { goal: 'Skriptni faqat oʻzingiz uchun bajariladigan qiling (700) va nomi bilan ishga tushiring.', checks: [{ file: '/home/learner/bin/sysinfo', mode: '700' }, { last: '^Xost: linux\\nFoydalanuvchi: learner\\n.*up' }], hint: 'chmod 700 ~/bin/sysinfo; sysinfo', solution: ['chmod 700 ~/bin/sysinfo', 'sysinfo'] },
    ],
  },
}
