import type { Chapter } from '../types'
import type { FsSpec } from '../../engine/vfs'
import { term, pick, BOOK } from './kit'
import { SANDBOX } from './sandbox'

/** Poligon + muntazam ifodalar uchun maʼlumotlar. */
const RX: FsSpec = {
  ...SANDBOX,
  '/home/learner/data/contacts.txt': 'Aziza aziza@mail.uz +998 90 123-45-67\nBobur bobur@example.com 90-765-43-21\nDilnoza pochtasi yoʻq 998901112233\nSardor sardor@work.org +998 91 555-00-11\nVali vali@mail.uz\n',
  '/home/learner/data/words.txt': 'color\ncolour\ncolumn\ncool\ncolor2\nbar\nbaar\nbaaar\nkot\nkotleta\n',
  '/home/learner/data/ids.txt': 'AB-1234\nab-1234\nAB-12\nXY-9876\nAB1234\nZZ-0000\n',
}

export const ch19: Chapter = {
  id: 19, book: 'shotts', title: 'Muntazam ifodalar', ref: { url: BOOK },
  summary: 'Matnda qidirish uchun shablonlar tili: ^ $ langarlari, nuqta, [ ] sinflari, * + ? {n,m} takrorlagichlari, | muqobili va ( ) guruhlari. Asosiy (BRE) va kengaytirilgan (ERE, grep -E) sintaksis.',
  topics: [
    {
      id: 'rx-basics',
      title: 'Literallar, nuqta va langarlar',
      lead: 'Muntazam ifoda — «qaysi satrlar mos keladi»ni tasvirlaydigan shablon. grep, sed, awk, less, vi bir xil tilni tushunadi: uni bir marta oʻrganib, hamma joyda ishlatasiz.',
      model: [
        'Koʻpchilik belgilar oʻzini bildiradi: `ERROR` shabloni ERROR bor satrlarni topadi. Maxsus belgilar (**metabelgilar**): `^ $ . [ ] * \\` (kengaytirilgan sintaksisda yana `+ ? { } | ( )`).',
        '`.` — **istalgan bitta belgi**. `c.t` cat, cut, c9t ga mos keladi. Nuqtaning oʻzini qidirish uchun uni ekranlaydilar: `\\.`.',
        '**Langarlar** shablonni oʻringa bogʻlaydi: `^` — satr boshi, `$` — oxiri. `^ERROR` — ERROR bilan boshlanadigan satrlar; `html$` — html bilan tugaydiganlar; `^$` — boʻsh satrlar.',
        'grep uchun shablonni doim **bitta tirnoqqa** oling, aks holda shell `*`, `$` va `\\` ni oʻzi qayta ishlaydi.',
      ],
      syntax: { synopsis: "grep 'shablon' fayl", options: [['abc', 'matn oʻz holicha', 'oddiy qidirish'], ['.', 'istalgan belgi', 'bitta nomaʼlum harf'], ['\\.', 'haqiqiy nuqta', 'kengaytmalar, IP-manzillar'], ['^…', 'satr boshi', 'jurnaldagi daraja boshida'], ['…$', 'satr oxiri', 'oxirida kengaytma'], ['^$', 'boʻsh satr', 'boʻshlarni topish/olib tashlash']] },
      examples: [
        { title: 'Satr boshi', cmd: "grep '^ERROR' logs/app.log", out: 'ERROR config.yml fayli topilmadi', note: 'Faqat ERROR bilan boshlanadigan satrlar.' },
        { title: 'Satr oxiri', cmd: "grep 'html$' logs/app.log", out: 'INFO soʻrov /index.html', note: 'html bilan tugaydigan satrlar.' },
      ],
      confuse: [
        { a: ['shablondagi .', 'istalgan belgi'], b: ['\\.', 'aynan nuqta'], rule: "'a.b' a.b ni ham, axb ni ham topadi." },
        { a: ['^ERROR', 'boshida ERROR'], b: ['ERROR', 'ERROR istalgan joyda'], rule: 'Langarlar qidiruvni toraytiradi.' },
      ],
      errors: [{ msg: '$ li shablon hech narsa topmayapti', why: 'Qoʻsh tirnoqda shell oʻzgaruvchini qoʻyib yubordi. Bitta tirnoqdan foydalaning.' }],
      quiz: [
        { q: "grep '^$' qaysi satrlarni topadi?", options: ['$ belgisi borlarni', 'Boʻshlarni', 'Hammasini', 'Hech birini'], answer: 1, why: 'Boshi darhol oxiriga oʻtadi.' },
        { q: "«c9t» satri 'c.t' shabloniga mos keladimi?", options: ['Ha', 'Yoʻq'], answer: 0, why: 'Nuqta — istalgan belgi.' },
      ],
      tasks: [
        term('s19-1-1', 'repeat', 'logs/app.log dan INFO bilan boshlanadigan satrlarni toping.', { files: RX, checks: [{ cmd: "grep\\s+['\"]\\^INFO" }, { last: '^INFO server ishga tushdi' }], hints: ["grep '^INFO' logs/app.log"], solution: ["grep '^INFO' logs/app.log"] }),
        term('s19-1-2', 'do', 'app.log dan «s» bilan tugaydigan satrlarni toping (oʻlchov birligi — soniya).', { files: RX, checks: [{ cmd: "s\\$['\"]" }, { last: '^WARN sekin javob 2\\.1s$' }], hints: ["grep 's$' logs/app.log"], solution: ["grep 's$' logs/app.log"] }),
        pick('s19-1-3', 'predict', "cat, cut, ct, coat roʻyxatidan qaysi soʻzlar 'c.t' shabloniga mos keladi?", ['cat, cut', 'cat, cut, ct', 'cat, cut, coat', 'hammasi'], 0, 'c va t orasida roppa-rosa bitta istalgan belgi.'),
        term('s19-1-4', 'do', 'data/contacts.txt dan manzillari .uz domenida boʻlgan satrlarni toping (nuqta — aynan nuqta, domen satr oxirida).', { files: RX, checks: [{ cmd: "\\\\\\.uz\\$" }, { out: 'vali@mail\\.uz$' }], hints: ["grep '\\.uz$' data/contacts.txt"], solution: ["grep '\\.uz$' data/contacts.txt"] }),
        term('s19-1-5', 'fix', 'Xatboshilar orasida boʻsh satrlar bor fayldagi boʻsh satrlarni sanash kerak, lekin buyruq ichida «$» bor satrlarni sanayapti. Tuzating.', { files: { ...RX, '/home/learner/text.txt': 'birinchi xatboshi\n\nikkinchi xatboshi\n\n\noxiri\n' }, broken: 'grep -c "^$$" text.txt', checks: [{ cmd: "grep\\s+-c\\s+'\\^\\$'" }, { last: '^3$' }], hints: ["grep -c '^$' text.txt"], solution: ["grep -c '^$' text.txt"] }),
        pick('s19-1-6', 'choose', 'Aynan nuqtali «1.5» bor satrlarni qanday topish mumkin?', ["grep '1.5'", "grep '1\\.5'", "grep 1,5", "grep '^1.5$'"], 1, 'Ekranlanmagan nuqta 125 ni ham topadi.'),
        term('s19-1-7', 'do', 'app.log ning INFO bilan BOSHLANMAYDIGAN satrlarini satr raqamlari bilan chiqaring.', { files: RX, checks: [{ cmd: '-v' }, { cmd: '-n|-vn|-nv' }, { out: '^2:ERROR' }], hints: ["grep -vn '^INFO' logs/app.log"], solution: ["grep -vn '^INFO' logs/app.log"] }),
        term('s19-1-8', 'do', 'data/words.txt dan roppa-rosa besh belgidan iborat soʻzlarni toping.', { files: RX, checks: [{ cmd: "\\^\\.\\.\\.\\.\\.\\$|\\^\\.\\{5\\}\\$|\\^\\.\\\\\\{5\\\\\\}\\$" }, { last: '^color$' }], hints: ["grep '^.....$' data/words.txt"], solution: ["grep '^.....$' data/words.txt"] }),
      ],
    },
    {
      id: 'rx-classes',
      title: 'Belgilar sinflari: [ ], [^ ], [[:digit:]]',
      lead: 'Nuqta istalgan narsani ushlaydi: bu juda keng. Sinflar aniqroq aytishga imkon beradi: «bitta raqam», «bitta unli», «boʻshliqdan boshqa istalgan narsa».',
      model: [
        '`[abc]` — sanab oʻtilganlardan **bitta** belgi. `[0-9]` — oraliq: bitta raqam; `[a-z]` — kichik lotin harfi; `[A-Za-z]` — istalgan lotin harfi.',
        '`[^abc]` — sanab oʻtilganlardan **tashqari** bitta belgi (qavs ichidagi shapka — inkor, satr boshi emas!).',
        'POSIX nomli sinflar — qavs ichida: `[[:digit:]]` raqam, `[[:alpha:]]` harf, `[[:upper:]]` bosh harf, `[[:lower:]]` kichik harf, `[[:space:]]` boʻshliq belgisi, `[[:alnum:]]` harf yoki raqam. Ular `[a-z]` dan farqli ravishda oʻ, gʻ dagi ʻ kabi belgilarni va boshqa alifbolardagi harflarni ham tushunadi.',
        'Qavs ichida koʻpchilik metabelgilar kuchini yoʻqotadi: `[.]` — oddiy nuqta. Defis belgi sifatida kerak boʻlsa, uni birinchi yoki oxirgi qoʻyadilar: `[-+]`.',
      ],
      syntax: { synopsis: '[…]  [^…]  [a-z]  [[:sinf:]]', options: [['[0-9]', 'bitta raqam', 'raqamlar'], ['[aeiou]', 'bitta unli', 'variantlar toʻplami'], ['[^0-9]', 'raqam emas', 'chiqarib tashlash'], ['[[:upper:]]', 'bosh harf (boshqa alifbolar ham)', 'qisqartmalar'], ['[[:space:]]', 'probel yoki tab', 'ajratgichlar']] },
      examples: [
        { title: 'Raqamli satrlar', cmd: "grep '[0-9]' Documents/todo.txt Documents/notes.txt", out: '', note: 'Mos kelish yoʻq: yozuvlarda raqam yoʻq.', live: true },
        { title: 'Bosh harflar', cmd: "grep -o '[[:upper:]]*' logs/app.log | head -2", out: 'INFO', note: '-o faqat mos kelgan boʻlaklarni chiqaradi.', live: true },
      ],
      confuse: [
        { a: ['^[0-9]', 'satr raqam bilan boshlanadi'], b: ['[^0-9]', 'belgi raqam emas'], rule: 'Shapka tashqarida — langar, ichkarida — «bundan tashqari».' },
        { a: ['[a-z]', 'faqat asosiy lotin harflari'], b: ['[[:lower:]]', 'kichik harflar, boshqa alifbolardagilar ham'], rule: 'Maxsus belgili harflar bor matn uchun — POSIX sinflari.' },
      ],
      errors: [{ msg: 'grep: Unmatched [', why: 'Kvadrat qavs yopilmagan.' }],
      quiz: [{ q: "'[^a-z]' nimani topadi?", options: ['Harf bilan boshlanadigan satrlarni', 'Kichik lotin harfi boʻlmagan istalgan belgini', 'Faqat boʻsh satrlarni', 'Hech narsani'], answer: 1, why: 'Qavs ichidagi inkor.' }],
      tasks: [
        term('s19-2-1', 'repeat', 'data/ids.txt dan bosh A harfi bilan boshlanadigan identifikatorlarni toping.', { files: RX, checks: [{ cmd: "\\^A|\\^\\[A\\]" }, { out: '^AB-1234$' }], hints: ["grep '^A' data/ids.txt"], solution: ["grep '^A' data/ids.txt"] }),
        term('s19-2-2', 'do', 'IKKITA_BOSH_HARF-TOʻRTTA_RAQAM koʻrinishidagi identifikatorlarni (AB-1234, XY-9876…) toping: satr boshidan oxirigacha.', { files: RX, checks: [{ cmd: 'grep' }, { out: '^XY-9876$' }, { out: '^ZZ-0000$' }], hints: ["[A-Z] sinfi ikki marta, defis, [0-9] toʻrt marta, ^ va $ langarlari."], solution: ["grep '^[A-Z][A-Z]-[0-9][0-9][0-9][0-9]$' data/ids.txt"] }),
        pick('s19-2-3', 'predict', 'a1, b2, 33, cc satrlari bor faylda buyruq nimani topadi?', ['a1, b2', 'a1, b2, cc', '33', 'cc'], 0, 'Harf, keyin raqam.', "grep '^[a-z][0-9]$' file"),
        term('s19-2-4', 'do', 'contacts.txt ning birorta ham raqami yoʻq satrlarini chiqaring.', { files: RX, checks: [{ cmd: "-v\\s+['\"]\\[0-9\\]|-v\\s+['\"]\\[\\[:digit:\\]\\]" }, { last: '^Vali vali@mail\\.uz$' }], hints: ["grep -v '[0-9]' data/contacts.txt"], solution: ["grep -v '[0-9]' data/contacts.txt"] }),
        term('s19-2-5', 'do', 'contacts.txt dan A dan D gacha boʻlgan bosh harf bilan boshlanadigan satrlarni toping (qavsdagi sinfdan foydalaning).', { files: RX, checks: [{ cmd: "\\^\\[A-D\\]|\\^\\[ABCD\\]" }, { out: '^Dilnoza' }], hints: ["grep '^[A-D]' data/contacts.txt"], solution: ["grep '^[A-D]' data/contacts.txt"] }),
        pick('s19-2-6', 'choose', '«kod» soʻzidan keyin probel yoki tab keladigan satrlarni topish kerak. Qaysi shablon?', ["'kod '", "'kod[[:space:]]'", "'kod.'", "'kod[^ ]'"], 1, '[[:space:]] — istalgan boʻshliq belgisi.'),
        term('s19-2-7', 'fix', 'Buyruq raqam bilan boshlanadigan satrlarni topishi kerak, lekin raqam boʻlmagan hech boʻlmaganda bitta belgisi bor satrlarni topyapti. Tuzating.', { files: { ...RX, '/home/learner/mix.txt': '1 birinchi\nikkinchi 2\n3 uchinchi\n' }, broken: "grep '[^0-9]' mix.txt", checks: [{ cmd: "grep\\s+'\\^\\[0-9\\]'|grep\\s+'\\^\\[\\[:digit:\\]\\]'" }, { out: '^3 uchinchi$' }], hints: ['Shapkani qavsdan oldinga qoʻying.'], solution: ["grep '^[0-9]' mix.txt"] }),
        term('s19-2-8', 'do', 'app.log da hech boʻlmaganda bitta raqami bor satrlarni sanang (POSIX sinfi).', { files: RX, checks: [{ cmd: '\\[\\[:digit:\\]\\]' }, { last: '^1$' }], hints: ["grep -c '[[:digit:]]' logs/app.log"], solution: ["grep -c '[[:digit:]]' logs/app.log"] }),
      ],
    },
    {
      id: 'rx-quant',
      title: 'Takrorlagichlar va kengaytirilgan sintaksis: * + ? {n,m} | ( )',
      lead: '[0-9] ni toʻrt marta ketma-ket yozish charchatadi. Takrorlagichlar «necha marta»ni, muqobil va guruhlar esa «yo bu, yo u»ni aytadi.',
      model: [
        '`*` — oldingi element **0 va undan koʻp marta**: `ba*r` br, bar, baar ga mos keladi. `.*` — «har qanday uzunlikdagi istalgan narsa».',
        '**Kengaytirilgan** sintaksisda (`grep -E`, shuningdek egrep, awk) yana bor: `+` — 1 va undan koʻp, `?` — 0 yoki 1 (ixtiyoriy), `{n}` — roppa-rosa n, `{n,m}` — n dan m gacha, `{n,}` — n va undan koʻp. `colou?r` → color va colour; `[0-9]{4}` → toʻrtta raqam.',
        '`|` — **muqobil**: `ERROR|WARN`. `( )` qavslari — **guruh**: `(ab)+` ab juftligini takrorlaydi; `^(INFO|WARN) ` — satr INFO yoki WARN bilan boshlanadi.',
        'Asosiy sintaksisda (oddiy grep) xuddi shu imkoniyatlar teskari slesh bilan yoziladi: `\\+ \\? \\{4\\} \\| \\( \\)`. Darhol `grep -E` yozgan osonroq.',
      ],
      syntax: { synopsis: "grep -E 'shablon'   (* + ? {n,m} | ( ))", options: [['a*', '0+ marta', 'ixtiyoriy takror'], ['a+', '1+ marta (ERE)', 'hech boʻlmaganda bitta'], ['a?', '0 yoki 1 (ERE)', 'ixtiyoriy harf'], ['[0-9]{3}', 'roppa-rosa 3 marta (ERE)', 'raqam formatlari'], ['a|b', 'a yoki b (ERE)', 'bir nechta variant'], ['(…)', 'guruh (ERE)', 'qismni takrorlash yoki tanlash']] },
      examples: [
        { title: 'Ixtiyoriy harf', cmd: "grep -E '^colou?r$' data/words.txt", out: 'color', note: 'Ham color, ham colour.', live: true },
        { title: 'Ikki daraja birdaniga', cmd: "grep -E 'ERROR|WARN' logs/app.log", out: 'ERROR config.yml fayli topilmadi', note: 'Muqobil.' },
        { title: 'Telefon raqamlari', cmd: "grep -oE '[0-9]{3}-[0-9]{2}-[0-9]{2}' Documents/report.txt", out: '', note: 'Hisobotda raqamlar yoʻq: oʻz faylingizda sinab koʻring.', live: true },
      ],
      confuse: [
        { a: ['a*', 'nol va undan koʻp: boʻsh ham mos keladi'], b: ['a+', 'hech boʻlmaganda bitta a'], rule: '* koʻpincha «juda koʻp»ni topadi.' },
        { a: ["grep 'a|b'", 'aynan «a|b» ni qidiradi'], b: ["grep -E 'a|b'", 'a yoki b'], rule: '| + ? {} () uchun — -E.' },
      ],
      errors: [{ msg: "'ERROR|WARN' shabloni hech narsa topmadi", why: '-E siz vertikal chiziq — oddiy belgi.' }],
      quiz: [
        { q: "-E 'ba+r' ga nimalar mos keladi?", options: ['br', 'bar va baar', 'faqat bar', 'b+r'], answer: 1, why: '+ — bir va undan koʻp.' },
        { q: 'ERE da «roppa-rosa 4 ta raqam»ni qanday yozish mumkin?', options: ['[0-9]*4', '[0-9]{4}', '[0-9]+4', '(0-9){4}'], answer: 1, why: '{4} — roppa-rosa toʻrtta.' },
      ],
      tasks: [
        term('s19-3-1', 'repeat', 'app.log dan ERROR yoki WARN bor satrlarni bitta grep -E buyrugʻi bilan toping.', { files: RX, checks: [{ cmd: "grep\\s+-E\\s+['\"](ERROR\\|WARN|WARN\\|ERROR)" }, { out: '^WARN' }, { out: '^ERROR' }], hints: ["grep -E 'ERROR|WARN' logs/app.log"], solution: ["grep -E 'ERROR|WARN' logs/app.log"] }),
        term('s19-3-2', 'do', 'words.txt dan color va colour soʻzlarini (va faqat ularni) ixtiyoriy harfli bitta shablon bilan toping.', { files: RX, checks: [{ cmd: 'u\\?' }, { out: '^colour$' }, { last: '^color\\ncolour$' }], hints: ["grep -E '^colou?r$' data/words.txt"], solution: ["grep -E '^colou?r$' data/words.txt"] }),
        term('s19-3-3', 'do', 'words.txt dan soʻzlarni toping: b, keyin bir yoki undan koʻp a, keyin r.', { files: RX, checks: [{ cmd: 'a\\+|a\\\\\\+|aa\\*' }, { last: '^bar\\nbaar\\nbaaar$' }], hints: ["grep -E '^ba+r$' data/words.txt"], solution: ["grep -E '^ba+r$' data/words.txt"] }),
        term('s19-3-4', 'do', 'contacts.txt dan faqat uuu-uu-uu formatidagi telefonlarni chiqaring (faqat mos kelganlarni).', { files: RX, checks: [{ cmd: '-o' }, { cmd: '\\{3\\}|\\{2\\}' }, { out: '^123-45-67$' }, { out: '^555-00-11$' }], hints: ["grep -oE '[0-9]{3}-[0-9]{2}-[0-9]{2}' data/contacts.txt"], solution: ["grep -oE '[0-9]{3}-[0-9]{2}-[0-9]{2}' data/contacts.txt"] }),
        term('s19-3-5', 'fix', 'Buyruq INFO yoki WARN bilan boshlanadigan satrlarni topishi kerak, lekin hech narsa topmayapti. Tuzating.', { files: RX, broken: "grep '^(INFO|WARN)' logs/app.log", checks: [{ cmd: "grep\\s+-E|egrep|\\\\\\(INFO\\\\\\|WARN\\\\\\)" }, { out: '^WARN sekin' }], hints: ['Guruhlar va | — kengaytirilgan sintaksis.'], solution: ["grep -E '^(INFO|WARN)' logs/app.log"] }),
        pick('s19-3-6', 'predict', "echo xababy | grep -oE '(ab)+' nimani chiqaradi?", ['ab', 'abab', 'xababy', 'a b'], 1, 'Guruh butunlay takrorlanadi, ochkoʻzlik bilan.'),
        term('s19-3-7', 'do', 'contacts.txt dan barcha pochta manzillarini ajratib oling (faqat manzilning oʻzini).', { files: RX, checks: [{ cmd: '-o' }, { cmd: '@' }, { out: '^aziza@mail\\.uz$' }, { out: '^sardor@work\\.org$' }], hints: ["grep -oE '[a-z]+@[a-z]+\\.[a-z]+' data/contacts.txt"], solution: ["grep -oE '[a-z]+@[a-z]+\\.[a-z]+' data/contacts.txt"] }),
        pick('s19-3-8', 'choose', "Nega grep 'a|b' file a harfi bor satrlarni topmayapti?", ['sudo kerak', 'Asosiy sintaksisda | — oddiy belgi; -E yoki \\| kerak', 'Qoʻsh tirnoq kerak', 'grep bilmaydi'], 1, 'BRE ga qarshi ERE.'),
        term('s19-3-8b', 'do', 'contacts.txt dagi +998 bilan boshlanadigan telefonli satrlarni sanang (plyusni ekranlang yoki sinfga oling).', { files: RX, checks: [{ cmd: "\\\\\\+998|\\[\\+\\]998" }, { last: '^2$' }], hints: ["grep -c '+998' data/contacts.txt — BRE da + oddiy belgi; ERE da: grep -cE '\\+998'"], solution: ["grep -cE '\\+998' data/contacts.txt"] }),
        term('s19-3-9', 'do', 'projects dagi nomi .html yoki .css bilan tugaydigan barcha fayllarni find -regex orqali toping (kengaytirilgan sintaksis: -regextype posix-extended shart emas, \\( \\| \\) yoki .* dan foydalaning).', { files: RX, checks: [{ cmd: 'find\\s+.*-regex' }, { out: 'index\\.html' }, { out: 'style\\.css' }], hints: ["find projects -regex '.*\\.\\(html\\|css\\)'"], solution: ["find projects -regex '.*\\.\\(html\\|css\\)'"] }),
      ],
    },
  ],
  scenario: {
    title: 'Kirish jurnalini tahlil qilish',
    intro: 'Veb-server jurnalidan rahbarning savollariga javoblarni tez ajratib olish kerak.',
    files: {
      ...SANDBOX,
      '/home/learner/access.log': '192.168.1.5 - - "GET /index.html" 200\n10.0.0.7 - - "GET /admin" 403\n192.168.1.5 - - "POST /login" 200\n172.16.0.9 - - "GET /missing.png" 404\n10.0.0.7 - - "GET /admin" 403\n192.168.1.8 - - "GET /about.html" 200\n',
    },
    steps: [
      { goal: 'Nechta soʻrov 4xx xatosi bilan tugagan (kod satr oxirida)?', checks: [{ cmd: '-c' }, { last: '^3$' }], hint: "grep -cE ' 4[0-9]{2}$' access.log", solution: ["grep -cE ' 4[0-9]{2}$' access.log"] },
      { goal: 'Soʻrovlar kelgan IP-manzillarni (takrorlarsiz) faqat manzilning oʻzini chiqaring.', checks: [{ cmd: '-o' }, { cmd: 'sort' }, { out: '^172\\.16\\.0\\.9$' }], hint: "grep -oE '^[0-9.]+' access.log | sort -u", solution: ["grep -oE '^[0-9.]+' access.log | sort -u"] },
      { goal: '.html sahifalarga soʻrovlar bor satrlarni toping.', checks: [{ out: 'about\\.html' }, { cmd: '\\\\\\.html' }], hint: "grep '\\.html' access.log", solution: ["grep '\\.html' access.log"] },
      { goal: 'POST usulidagi yoki /admin ga soʻrovlarni bitta buyruq bilan toping.', checks: [{ cmd: '-E' }, { out: 'POST /login' }, { out: 'GET /admin' }], hint: "grep -E 'POST|/admin' access.log", solution: ["grep -E 'POST|/admin' access.log"] },
    ],
  },
}
