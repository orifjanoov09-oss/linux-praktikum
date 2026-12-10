import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'

const NOTE: FsSpec = { '/home/learner/note.txt': 'birinchi satr\nikkinchi satr\nuchinchi satr\n' }
const PETS: FsSpec = { '/home/learner/pets.txt': 'mushuk uxlayapti\nqora mushuk\nmushuk va sichqon\n' }
const CONF: FsSpec = { '/home/learner/app.conf': 'host=localhost\nport=80\ndebug=true\n' }

export const ch12: Chapter = {
  id: 12, book: 'shotts', title: 'vi ga kirish', ref: { url: BOOK },
  summary: 'vi muharriri: rejimlar, saqlash va chiqish, koʻchish, kiritish, oʻchirish, nusxalash, bekor qilish, qidirish va almashtirish. Qoʻshimcha: nano oddiy muqobil sifatida.',
  topics: [
    {
      id: 'vi-modes',
      title: 'vi rejimlari: ochish, kiritish, saqlash, chiqish',
      lead: 'vi har qanday Linux serverida, hatto eng sodda serverda ham bor. Asoslarga besh daqiqa ajrating, shunda unda hech qachon «chiqolmay» qolmaysiz.',
      model: [
        'vi — **modalli** muharrir: bir xil tugmalar turli rejimlarda turlicha maʼno beradi. **Oddiy rejim** (normal): tugmalar buyruq, yaʼni koʻchish, oʻchirish, nusxalash. **Kiritish rejimi** (insert): tugmalar matn yozadi. **Buyruqlar satri** (`:` dan keyin): saqlash va chiqish kabi buyruqlar.',
        '`vi fayl` faylni oddiy rejimda ochadi. **i** — kiritish rejimiga oʻtish (pastda `-- INSERT --` paydo boʻladi), matn yozish, **Esc** — oddiy rejimga qaytish. Esc doim xavfsiz: ortiqcha bossangiz, hech narsa boʻlmaydi.',
        'Chiqish: `:w` — saqlash, `:q` — chiqish, `:wq` (yoki `ZZ`) — saqlab chiqish, `:q!` — xato qilib qoʻysangiz, **saqlamasdan** chiqish. vi «No write since last change» desa, siz saqlamasdan chiqmoqchi boʻlgansiz.',
        'vi tez tahrir uchun juda murakkab tuyulsa, **nano** bor: oddiy muharrir, maslahatlar ekranning pastida. `^O` (Ctrl+O) — saqlash, `^X` — chiqish.',
      ],
      syntax: { synopsis: 'vi fayl   i … Esc   :w   :q   :wq   :q!', options: [['i', 'kursor oldiga kiritish', 'yozishni boshlash'], ['Esc', 'oddiy rejimga', 'kiritishni tugatish'], [':wq yoki ZZ', 'saqlab chiqish', 'tahrir tayyor'], [':q!', 'saqlamasdan chiqish', 'hammasini buzdingiz'], ['nano fayl', 'oddiy muharrir', 'rejimlarsiz tez tahrir']] },
      examples: [
        { title: 'Faylni ochish', cmd: 'vi Documents/notes.txt', note: 'Muharrir terminal ustida ochiladi. Sinab koʻring: i, bir soʻz yozing, Esc, :q! — oʻzgarishsiz chiqish.' },
        { title: 'Oddiy muqobil', cmd: 'nano Documents/todo.txt', note: 'Darhol yozavering. Ctrl+O — yozish, Ctrl+X — chiqish.' },
      ],
      confuse: [
        { a: [':q', 'chiqish (saqlanmagan oʻzgarishlar boʻlsa, rad etadi)'], b: [':q!', 'oʻzgarishlarni tashlab chiqish'], rule: '! — «ishonchim komil».' },
        { a: ['oddiy rejim', 'tugmalar — buyruqlar'], b: ['kiritish rejimi', 'tugmalar — matn'], rule: 'Qayerdaligingizni bilmasangiz, Esc bosing.' },
      ],
      errors: [{ msg: 'E37: No write since last change (add ! to override)', why: 'Saqlanmagan tahrirlar bor. :wq — saqlab chiqish, :q! — ularsiz chiqish.' }, { msg: 'Matnda i, d, :wq harflari paydo boʻldi', why: 'Siz kiritish rejimida edingiz. Esc, keyin u — bekor qilish.' }],
      quiz: [
        { q: 'vi dan oʻzgarishlarni saqlamasdan qanday chiqiladi?', options: [':wq', ':q!', 'Ctrl+C', ':w'], answer: 1, why: ':q! tahrirlarni tashlaydi.' },
        { q: 'Kiritish rejimidan oddiy rejimga qanday oʻtiladi?', options: ['i', 'Esc', ':', 'Enter'], answer: 1, why: 'Esc doim oddiy rejimga qaytaradi.' },
      ],
      tasks: [
        pick('s12-1-1', 'choose', 'Siz vi ni ochdingiz va yozishni boshlamoqchisiz. Qaysi tugmani bosasiz?', [':', 'i', 'Esc', 'q'], 1, 'i — insert, kiritish rejimi.'),
        term('s12-1-2', 'repeat', 'note.txt ni vi da oching va oʻzgarishsiz chiqing (:q).', { files: NOTE, checks: [{ cmd: '^\\s*vi\\s+note\\.txt' }, { file: '/home/learner/note.txt', eq: 'birinchi satr\nikkinchi satr\nuchinchi satr\n' }], hints: ['vi note.txt, keyin :q va Enter.'], solution: ['vi note.txt'] }),
        term('s12-1-3', 'do', 'vi orqali «vi dan salom» matnli yangi hello.txt faylini yarating va saqlang (i, matn, Esc, :wq).', { files: {}, checks: [{ file: '/home/learner/hello.txt', has: 'vi dan salom' }], hints: ['vi hello.txt boʻsh faylni ochadi.'], solution: ['vi hello.txt'], editResult: 'vi dan salom\n' }),
        pick('s12-1-4', 'predict', 'Siz faylni oʻzgartirdingiz va :q yozdingiz. vi nima deb javob beradi?', ['Chiqadi', 'E37: No write since last change', 'Saqlab chiqadi', 'Faylni oʻchiradi'], 1, ':q tahrirlarni indamay yoʻqotishga yoʻl qoʻymaydi.'),
        pick('s12-1-5', 'choose', 'Siz tasodifan vi da faylning yarmini oʻchirib yubordingiz. Hech narsani saqlamasdan qanday chiqasiz?', [':wq', ':q!', 'ZZ', ':w'], 1, ':q! — yozmasdan chiqish.'),
        term('s12-1-6', 'do', 'note.txt boshiga «sarlavha» satrini qoʻshing (birinchi satrda i, matn, Enter, Esc, :wq).', { files: NOTE, checks: [{ file: '/home/learner/note.txt', eq: 'sarlavha\nbirinchi satr\nikkinchi satr\nuchinchi satr\n' }], hints: ['Ochilganda kursor birinchi satr boshida turadi.'], solution: ['vi note.txt'], editResult: 'sarlavha\nbirinchi satr\nikkinchi satr\nuchinchi satr\n' }),
        term('s12-1-7', 'do', 'app.conf ni nano da tahrirlang: port=80 ni port=8080 ga almashtiring, saqlang (Ctrl+O) va chiqing (Ctrl+X).', { files: CONF, checks: [{ cmd: '^\\s*nano\\b' }, { file: '/home/learner/app.conf', eq: 'host=localhost\nport=8080\ndebug=true\n' }], hints: ['nano app.conf'], solution: ['nano app.conf'], editResult: 'host=localhost\nport=8080\ndebug=true\n' }),
        pick('s12-1-8', 'predict', 'vi ekranining pastida «-- INSERT --» koʻrinib turibdi. d d bosilsa, nima boʻladi?', ['Satr oʻchadi', 'Matnga «dd» kiritiladi', 'Hech narsa', 'vi yopiladi'], 1, 'Kiritish rejimida tugmalar matn yozadi.'),
        pick('s12-1-9', 'choose', 'Qaysi buyruq faylni saqlaydi va vi dan chiqadi?', [':q!', ':wq', ':w!', 'Esc'], 1, ':w — yozish, :q — chiqish.'),
      ],
    },
    {
      id: 'vi-move',
      title: 'vi da koʻchish',
      lead: 'Oddiy rejimda vi sichqonchasiz va strelkalarsiz matn boʻylab sakrab yurishga imkon beradi. Bu har qanday oddiy muharrirdan tezroq.',
      model: [
        '**h j k l** — chapga, pastga, tepaga, oʻngga (strelkalar ham ishlaydi). Buyruq oldidan son qoʻyish mumkin: `5j` — 5 satr pastga.',
        '**w** — keyingi soʻz boshiga, **b** — oldingi soʻz boshiga. **0** — satr boshiga, **$** — satr oxiriga.',
        '**gg** — fayl boshiga, **G** — fayl oxiriga, `:15` va Enter — 15-satrga. Satr va ustun raqami pastki oʻng burchakda koʻrinadi.',
        'Bu koʻchishlar keyin tahrir buyruqlari bilan birga ishlatiladi: `dw` — soʻzni oʻchirish, `d$` — satr oxirigacha. Shuning uchun ularni birinchi oʻrganish kerak.',
      ],
      syntax: { synopsis: 'h j k l   w b   0 $   gg G   :N', options: [['h j k l', 'chapga, pastga, tepaga, oʻngga', 'bittadan belgi yoki satr'], ['w / b', 'soʻz oldinga / orqaga', 'soʻzlar boʻylab'], ['0 / $', 'satr boshi / oxiri', 'chetga tez borish'], ['gg / G', 'fayl boshi / oxiri', 'uzun fayllar'], [':42', '42-satrga', 'xato xabaridagi raqam boʻyicha']] },
      examples: [{ title: 'Koʻchishlarni sinab koʻring', cmd: 'vi logs/app.log', note: 'G — oxiriga, gg — boshiga, :3 — uchinchi satrga, w va b — soʻzlar boʻylab. Chiqish — :q.' }],
      confuse: [{ a: ['0', 'satr boshiga'], b: ['gg', 'fayl boshiga'], rule: 'Satr — 0 va $, fayl — gg va G.' }, { a: ['j', 'pastga'], b: ['k', 'tepaga'], rule: 'j pastga qaragan strelkaga oʻxshaydi.' }],
      errors: [{ msg: 'hjkl harflari matnga yozilib qoldi', why: 'Siz kiritish rejimidasiz. Esc.' }],
      quiz: [{ q: 'vi da faylning oxirgi satriga qanday oʻtiladi?', options: ['gg', 'G', '$', '0'], answer: 1, why: 'G — fayl oxiriga.' }, { q: 'Oddiy rejimda $ nima qiladi?', options: ['Oʻzgaruvchi', 'Satr oxiri', 'Fayl oxiri', 'Saqlash'], answer: 1, why: '$ — satr oxiri.' }],
      tasks: [
        pick('s12-2-1', 'choose', 'Bir satr pastga qanday koʻchiladi?', ['h', 'j', 'k', 'l'], 1, 'j — pastga.'),
        pick('s12-2-2', 'choose', '42-satrga qanday oʻtiladi?', [':42', '42', 'g42', '/42'], 0, ':raqam va Enter.'),
        pick('s12-2-3', 'predict', 'Kursor «git commit -m fix» satrining boshida. w dan keyin kursor qayerda boʻladi?', ['«commit» da', 'Satr oxirida', '«it» da', 'Keyingi satrda'], 0, 'w — keyingi soʻz boshiga.'),
        pick('s12-2-4', 'choose', 'Kursor uzun satrning oʻrtasida. Uning oxiriga qanday borasiz?', ['G', '$', 'l', 'w'], 1, '$ — satr oxiri.'),
        pick('s12-2-5', 'choose', '3j nima qiladi?', ['3 satrni oʻchiradi', '3 satr pastga koʻchiradi', '«3j» ni kiritadi', '3-satrga oʻtadi'], 1, 'Koʻchish oldidagi son uni takrorlaydi.'),
        term('s12-2-6', 'do', 'logs/app.log ni vi da oching, fayl oxiriga (G) va boshiga (gg) oʻting, keyin chiqing (:q).', { checks: [{ cmd: '^\\s*vi\\s+logs/app\\.log' }], hints: ['vi logs/app.log'], solution: ['vi logs/app.log'] }),
        term('s12-2-7', 'do', 'note.txt da oxirgi satrga oʻting (G), uning ostida yangi satr oching (o), «toʻrtinchi satr» deb yozing, Esc, :wq.', { files: NOTE, checks: [{ file: '/home/learner/note.txt', eq: 'birinchi satr\nikkinchi satr\nuchinchi satr\ntoʻrtinchi satr\n' }], hints: ['G, o, matn, Esc, :wq.'], solution: ['vi note.txt'], editResult: 'birinchi satr\nikkinchi satr\nuchinchi satr\ntoʻrtinchi satr\n' }),
        pick('s12-2-8', 'predict', 'Kursor faylning oxirgi satrida. gg nima qiladi?', ['Satrni oʻchiradi', 'Fayl boshiga oʻtadi', 'Saqlaydi', 'Hech narsa'], 1, 'gg — fayl boshiga.'),
        pick('s12-2-9', 'choose', 'Kompilyator «xato 120-satrda» deb yozdi. vi da u yerga eng tez qanday borish mumkin?', ['j bilan varaqlash', ':120', '/120', '120G yoki :120'], 3, '120G ham, :120 ham 120-satrga olib boradi.'),
      ],
    },
    {
      id: 'vi-edit',
      title: 'Tahrir: kiritish, oʻchirish, nusxalash, bekor qilish',
      lead: 'vi dagi asosiy tahrir usullari — bir-ikki harfli qisqa buyruqlar. Oʻnga yaqinini oʻrgansangiz, konfiglarni sichqonchadan tezroq tahrir qilasiz.',
      model: [
        'Kiritish: **i** — kursordan oldin, **a** — kursordan keyin, **A** — satr oxiriga, **I** — satr boshiga, **o** — pastda yangi satr, **O** — tepada yangi satr.',
        'Oʻchirish (oddiy rejimda): **x** — belgi, **dd** — butun satr, **D** — kursordan satr oxirigacha, **dw** — soʻz. Oʻchirilgan buferga tushadi va uni qoʻyish mumkin.',
        'Nusxalash: **yy** — satrdan nusxa olish, **p** — kursordan pastga qoʻyish, **P** — tepaga. `dd` + `p` — satr oʻrnini almashtirish usuli.',
        '**u** — oxirgi amalni bekor qilish (koʻp marta bosish mumkin). **J** — satrni keyingisi bilan yopishtirish. **r** + belgi — bitta belgini almashtirish.',
      ],
      syntax: { synopsis: 'i a A o O   x dd D   yy p P   u   J   r', options: [['o', 'pastda yangi satr va kiritish', 'satr qoʻshish'], ['dd', 'satrni oʻchirish', 'ortiqchasini olib tashlash'], ['yy p', 'satrni nusxalash va qoʻyish', 'koʻpaytirish'], ['u', 'bekor qilish', 'xato qildingiz'], ['A', 'satr oxiriga va kiritish', 'satrga qoʻshib yozish']] },
      examples: [{ title: 'Mashq', cmd: 'vi Documents/todo.txt', note: 'dd — satrni oʻchirish, p — uni pastga qaytarib qoʻyish, u — bekor qilish. Saqlamasdan chiqish — :q!.' }],
      confuse: [{ a: ['dd', 'satrni oʻchirish (kesib olish)'], b: ['yy', 'satrdan nusxa olish'], rule: 'Ikkalasi ham satrni buferga qoʻyadi, p qoʻyadi.' }, { a: ['o', 'yangi satr PASTDA'], b: ['O', 'yangi satr TEPADA'], rule: 'Bosh harf — tepaga.' }],
      errors: [{ msg: 'Notoʻgʻrisini oʻchirib yubordim', why: 'u bekor qiladi. Bir nechta u — bir necha qadam orqaga.' }],
      quiz: [{ q: 'Joriy satrni qanday oʻchirish mumkin?', options: ['x', 'dd', 'D', 'u'], answer: 1, why: 'dd — delete line.' }, { q: 'Oxirgi amalni qanday bekor qilish mumkin?', options: ['Ctrl+Z', 'u', ':undo', 'Esc'], answer: 1, why: 'u — undo.' }],
      tasks: [
        term('s12-3-1', 'repeat', 'list.txt ning ikkinchi satrini oʻchiring (j, dd) va saqlang.', { files: { '/home/learner/list.txt': 'olma\nortiqcha\nnok\n' }, checks: [{ file: '/home/learner/list.txt', eq: 'olma\nnok\n' }], hints: ['j — bir satr pastga, dd — oʻchirish, :wq.'], solution: ['vi list.txt'], editResult: 'olma\nnok\n' }),
        pick('s12-3-2', 'choose', 'Joriy satrni ikkilantirish kerak. Qaysi buyruqlar?', ['dd p', 'yy p', 'x p', 'u p'], 1, 'Nusxalash va qoʻyish.'),
        term('s12-3-3', 'do', 'note.txt ning birinchi satrini ikkilantiring (yy, p) va saqlang.', { files: NOTE, checks: [{ file: '/home/learner/note.txt', eq: 'birinchi satr\nbirinchi satr\nikkinchi satr\nuchinchi satr\n' }], hints: ['yy, keyin p.'], solution: ['vi note.txt'], editResult: 'birinchi satr\nbirinchi satr\nikkinchi satr\nuchinchi satr\n' }),
        term('s12-3-4', 'do', 'note.txt ning birinchi va ikkinchi satrini oʻrnini almashtiring (dd, p) va saqlang.', { files: NOTE, checks: [{ file: '/home/learner/note.txt', eq: 'ikkinchi satr\nbirinchi satr\nuchinchi satr\n' }], hints: ['dd birinchi satrni kesib oladi, p joriy satr ostiga qoʻyadi.'], solution: ['vi note.txt'], editResult: 'ikkinchi satr\nbirinchi satr\nuchinchi satr\n' }),
        pick('s12-3-5', 'choose', 'Joriy satr oxiriga matn qoʻshib yozish uchun nima bosiladi?', ['i', 'a', 'A', 'o'], 2, 'A — append, satr oxiriga.'),
        term('s12-3-6', 'do', 'app.conf da debug=true satri oxiriga « # vaqtincha» deb qoʻshing (A, matn, Esc, :wq).', { files: CONF, checks: [{ file: '/home/learner/app.conf', has: 'debug=true # vaqtincha' }], hints: ['Uchinchi satrga oʻting, A, matnni yozing.'], solution: ['vi app.conf'], editResult: 'host=localhost\nport=80\ndebug=true # vaqtincha\n' }),
        pick('s12-3-7', 'predict', 'Kursor «cat file» satridagi «cat» soʻzida. D nima qiladi?', ['Satrni oʻchiradi', 'Kursordan satr oxirigacha oʻchiradi', 'Bitta soʻzni oʻchiradi', 'Saqlaydi'], 1, 'D — delete to end of line.'),
        pick('s12-3-8', 'choose', 'Joriy satr USTIGA yangi boʻsh satr qoʻshib, yozishni boshlash kerak. Nima bosiladi?', ['o', 'O', 'i', 'A'], 1, 'O — tepada satr ochish.'),
        term('s12-3-9', 'do', 'note.txt ning ikkinchi va uchinchi satrini bitta qilib yopishtiring (ikkinchisiga oʻting, J) va saqlang.', { files: NOTE, checks: [{ file: '/home/learner/note.txt', eq: 'birinchi satr\nikkinchi satr uchinchi satr\n' }], hints: ['J satrni keyingisi bilan boʻshliq orqali birlashtiradi.'], solution: ['vi note.txt'], editResult: 'birinchi satr\nikkinchi satr uchinchi satr\n' }),
      ],
    },
    {
      id: 'vi-search',
      title: 'vi da qidirish va almashtirish',
      lead: 'Katta konfigda kerakli satrni koʻz bilan izlagandan koʻra topish osonroq. Butun fayl boʻylab almashtirishni esa vi bitta buyruq bilan bajaradi.',
      model: [
        '`/matn` va Enter — oldinga qidirish. **n** — keyingi moslik. Kursor topilgan joyga turadi.',
        'Almashtirish `:s` buyrugʻi bilan. `:s/eski/yangi/` — joriy satrdagi birinchi moslik. `:%s/eski/yangi/g` — **butun faylda** (`%` — barcha satrlar, `g` — satrdagi barcha moslik).',
        '`c` bayrogʻini qoʻshing (`:%s/a/b/gc`), vi har bir almashtirish haqida soʻraydi (oʻquv muharririda c bayrogʻi qoʻllab-quvvatlanmaydi). Xato qilsangiz, **u** butun almashtirishni bekor qiladi.',
        'Xuddi shu `s/eski/yangi/g` shakli sed da ham ishlatiladi (20-bob): butun umrga bitta sintaksis.',
      ],
      syntax: { synopsis: '/matn   n   :s/a/b/   :%s/a/b/g', options: [['/error', '«error» ni topish', 'oldinga qidirish'], ['n', 'keyingi moslik', 'birma-bir koʻrish'], [':%s/a/b/g', 'hamma joyda almashtirish', 'ommaviy tahrir'], [':s/a/b/', 'joriy satrda almashtirish', 'nuqtaviy tahrir']] },
      examples: [{ title: 'Qidirish va almashtirish', cmd: 'vi logs/app.log', note: '/ERROR va Enter yozing, keyin n. Almashtirish: :%s/INFO/info/g, keyin u — bekor qilish. Chiqish: :q!.' }],
      confuse: [{ a: [':s/a/b/', 'faqat joriy satr'], b: [':%s/a/b/g', 'butun fayl, barcha uchrashlar'], rule: '% — barcha satrlar, g — barcha uchrashlar.' }],
      errors: [{ msg: 'E486: Pattern not found', why: 'Bunday matn yoʻq. Harf registrini tekshiring.' }],
      quiz: [{ q: ':%s/a/b/g dagi % nimani anglatadi?', options: ['Foiz', 'Faylning barcha satrlari', 'Faqat joriy satr', 'Registrga qaramaslik'], answer: 1, why: '% — «butun fayl» diapazoni.' }],
      tasks: [
        term('s12-4-1', 'repeat', 'pets.txt da butun fayl boʻylab «mushuk» ni «kuchuk» ga :%s/mushuk/kuchuk/g buyrugʻi bilan almashtiring va saqlang.', { files: PETS, checks: [{ file: '/home/learner/pets.txt', eq: 'kuchuk uxlayapti\nqora kuchuk\nkuchuk va sichqon\n' }], hints: [':%s/mushuk/kuchuk/g, keyin :wq'], solution: ['vi pets.txt'], editResult: 'kuchuk uxlayapti\nqora kuchuk\nkuchuk va sichqon\n' }),
        pick('s12-4-2', 'choose', 'Faylda ERROR soʻzini qanday topish mumkin?', [':ERROR', '/ERROR', '?ERROR!', 'nERROR'], 1, '/ va matn — oldinga qidirish.'),
        pick('s12-4-3', 'choose', 'Siz birinchi moslikni topdingiz. Keyingisiga qanday oʻtasiz?', ['N', 'n', '/', 'j'], 1, 'n — next.'),
        pick('s12-4-4', 'predict', 'Satr: «mushuk va mushuk». :s/mushuk/kuchuk/ dan keyin nima chiqadi?', ['kuchuk va kuchuk', 'kuchuk va mushuk', 'mushuk va kuchuk', 'Xato'], 1, 'g siz birinchi uchrash almashtiriladi.'),
        term('s12-4-5', 'do', 'app.conf da localhost ni 127.0.0.1 ga almashtiring va saqlang.', { files: CONF, checks: [{ file: '/home/learner/app.conf', eq: 'host=127.0.0.1\nport=80\ndebug=true\n' }], hints: [':%s/localhost/127.0.0.1/'], solution: ['vi app.conf'], editResult: 'host=127.0.0.1\nport=80\ndebug=true\n' }),
        term('s12-4-6', 'do', 'app.conf da nosozliklarni tuzatish rejimini oʻchiring: true ni false ga almashtiring va saqlang.', { files: CONF, checks: [{ file: '/home/learner/app.conf', has: 'debug=false' }], hints: [':%s/true/false/'], solution: ['vi app.conf'], editResult: 'host=localhost\nport=80\ndebug=false\n' }),
        pick('s12-4-7', 'choose', 'Siz :%s/a/b/g ni bajardingiz va behuda ekanini tushundingiz. Nima bosiladi?', [':q!', 'u', 'Ctrl+C', 'Esc'], 1, 'u butun almashtirishni bekor qiladi.'),
        pick('s12-4-8', 'predict', ':%s/ /_/g «a b c» satrida nima qiladi?', ['a_b c', 'a_b_c', 'abc', 'Xato'], 1, 'g — satrdagi barcha boʻshliqlar.'),
      ],
    },
  ],
  scenario: {
    title: 'Serverda konfiguratsiyani tahrirlash',
    intro: 'Xizmat konfiguratsiyasini grafik muharrirlarsiz, bevosita terminalda tuzatish kerak.',
    files: { '/home/learner/server.conf': '# server sozlamalari\nport=80\nworkers=2\nlog=/tmp/log\n' },
    steps: [
      { goal: 'server.conf ning zaxira nusxasini server.conf.bak nomi bilan yarating.', checks: [{ file: '/home/learner/server.conf.bak', exists: true }], hint: 'cp server.conf{,.bak}', solution: ['cp server.conf server.conf.bak'] },
      { goal: 'server.conf ni vi da oching, port=80 ni port=8080 ga almashtiring (:%s/80/8080/), saqlang.', checks: [{ cmd: '^\\s*vi\\s+server\\.conf' }, { file: '/home/learner/server.conf', has: 'port=8080' }], hint: 'vi server.conf; :%s/80/8080/; :wq', solution: ['vi server.conf'], editResult: '# server sozlamalari\nport=8080\nworkers=2\nlog=/tmp/log\n' },
      { goal: 'diff buyrugʻi bilan nusxadan farqini tekshiring.', checks: [{ cmd: 'diff\\s+server\\.conf' }, { out: '^< port=8080|^> port=8080' }], hint: 'diff server.conf server.conf.bak', solution: ['diff server.conf server.conf.bak'] },
    ],
  },
}
