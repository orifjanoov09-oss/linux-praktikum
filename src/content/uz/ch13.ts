import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch13: Chapter = {
  id: 13, book: 'shotts', title: 'Taklif satrini sozlash', ref: { url: BOOK },
  summary: 'PS1 oʻzgaruvchisi: taklif satri nimalardan iborat, \\u \\h \\w \\t maxsus ketma-ketliklari, ANSI ranglari va oʻz variantingizni doimiy saqlash.',
  topics: [
    {
      id: 'ps1-anatomy',
      title: 'Taklif satri nimalardan iborat',
      lead: 'learner@linux:~$ — bu sehr emas, PS1 oʻzgaruvchisining qiymati. Uni oʻzgartirib, taklif satrini oʻzingizga qulay qilib olasiz.',
      model: [
        'Taklif satri **PS1** oʻzgaruvchisidan quriladi. Unda oddiy matn va teskari slesh bilan boshlanadigan **maxsus ketma-ketliklar** bor, bash ularni har safar koʻrsatishda almashtiradi.',
        'Asosiylari: `\\u` — foydalanuvchi nomi, `\\h` — kompyuter nomi, `\\w` — joriy katalog toʻliq (uy uchun ~), `\\W` — faqat joriy katalog nomi, `\\$` — oddiy foydalanuvchi uchun `$`, root uchun `#`, `\\t` — vaqt SS:DD:SS, `\\d` — sana, `\\n` — satr uzilishi, `\\!` — buyruqlar tarixidagi raqami.',
        'Taklif satri **bitta tirnoqda** beriladi, shunda bash teskari sleshlarga vaqtidan oldin tegmaydi: `PS1=\'\\u:\\w\\$ \'`. Oxiridagi boʻshliq muhim, aks holda kiritilgan matn $ belgisiga yopishib qoladi.',
        '**PS2** ham bor: koʻp satrli buyruqni davom ettirish uchun taklif satri (sukut boʻyicha `> `). Oʻzgartirish oyna yopilguncha amal qiladi.',
      ],
      syntax: { synopsis: "PS1='…'   echo \"$PS1\"", options: [['\\u', 'foydalanuvchi nomi', 'men kimman'], ['\\h', 'kompyuter nomi', 'qaysi mashinada'], ['\\w / \\W', 'yoʻl / faqat katalog nomi', 'men qayerdaman'], ['\\$', '$ yoki #', 'oddiy foydalanuvchi yoki root'], ['\\t', 'vaqt', 'ish jurnalidagi vaqt belgilari'], ['\\n', 'satr uzilishi', 'ikki satrli taklif satri']] },
      examples: [
        { title: 'Joriy qiymat', cmd: 'echo "$PS1"', out: '\\[\\e[01;32m\\]\\u@\\h\\[\\e[00m\\]:\\[\\e[01;34m\\]\\w\\[\\e[00m\\]\\$ ', note: '\\u, \\h, \\w dan tashqari bu yerda rang kodlari ham bor (2-mavzu).' },
        { title: 'Qisqa taklif satri', cmd: "PS1='\\W\\$ '", note: 'Taklif satri «~$ » boʻladi: faqat katalog nomi va belgi.' },
      ],
      confuse: [
        { a: ['\\w', 'toʻliq yoʻl: ~/projects/web'], b: ['\\W', 'faqat nom: web'], rule: 'Kichigi — butun yoʻl, kattasi — oxirgi katalog.' },
        { a: ["PS1='\\u$ '", 'doim $ belgisi'], b: ["PS1='\\u\\$ '", 'huquqlarga qarab $ yoki #'], rule: '\\$ root ekanligingizni eslatadi.' },
      ],
      errors: [{ msg: 'Taklif satri aynan \\u ni koʻrsatyapti', why: 'Qiymat ikki tirnoqda ortiqcha ekranlash bilan yoki teskari sleshsiz berilgan. Bitta tirnoqdan foydalaning.' }, { msg: 'Kiritilgan buyruqlar $ ga yopishib qoldi', why: 'PS1 oxiridagi boʻshliq unutilgan.' }],
      quiz: [
        { q: '/home/learner/projects/web katalogida \\W nimani koʻrsatadi?', options: ['/home/learner/projects/web', '~/projects/web', 'web', 'learner'], answer: 2, why: '\\W — faqat joriy katalog nomi.' },
        { q: 'PS1 nega bitta tirnoqda beriladi?', options: ['Shunda qisqaroq', 'Bash \\ va $ ga vaqtidan oldin tegmasligi uchun', 'Ikki tirnoq taqiqlangan', 'Rang uchun'], answer: 1, why: 'Ketma-ketliklar taklif satri koʻrsatiladigan paytgacha yetib borishi kerak.' },
      ],
      tasks: [
        term('s13-1-1', 'repeat', 'PS1 ning joriy qiymatini koʻrsating.', { checks: [{ cmd: '\\$PS1' }, { last: '\\\\u' }], hints: ['echo "$PS1"'], solution: ['echo "$PS1"'] }),
        pick('s13-1-2', 'predict', "PS1='\\u:\\w\\$ ' dan keyin uy katalogida taklif satri qanday boʻladi?", ['learner:~$ ', 'learner@linux:~$ ', '\\u:\\w\\$ ', 'learner:/home/learner$ '], 0, '\\u — nom, \\w — yoʻl (uy uchun ~), \\$ — $.'),
        term('s13-1-3', 'do', '«foydalanuvchi:katalog$ » koʻrinishidagi taklif satrini oʻrnating (oxirida boʻshliq bilan).', { checks: [{ var: 'PS1', eq: '\\u:\\w\\$ ' }], hints: ["PS1='\\u:\\w\\$ '"], solution: ["PS1='\\u:\\w\\$ '"] }),
        term('s13-1-4', 'do', '«[vaqt] katalog_nomi> » koʻrinishidagi taklif satrini yarating, masalan [12:00:00] ~> .', { checks: [{ var: 'PS1', eq: '[\\t] \\W> ' }], hints: ['\\t — vaqt, \\W — katalog nomi.'], solution: ["PS1='[\\t] \\W> '"] }),
        pick('s13-1-5', 'choose', 'Taklif satri qaysi mashinada ishlayotganingizni eslatib turishi kerak. Nimani qoʻshasiz?', ['\\u', '\\h', '\\t', '\\!'], 1, '\\h — kompyuter nomi.'),
        term('s13-1-6', 'fix', 'Taklif satri berilgan, lekin kiritilgan matn $ belgisiga yopishib qolyapti. Qolganini saqlab, tuzating.', { broken: "PS1='\\u:\\W\\$'", checks: [{ var: 'PS1', eq: '\\u:\\W\\$ ' }], hints: ['Oxiriga boʻshliq qoʻshing.'], solution: ["PS1='\\u:\\W\\$ '"] }),
        term('s13-1-7', 'do', 'Ikki satrli taklif satrini yarating: birinchi satrda toʻliq yoʻl, ikkinchisida $ belgisi va boʻshliq.', { checks: [{ var: 'PS1', eq: '\\w\\n\\$ ' }], hints: ['\\n — satr uzilishi.'], solution: ["PS1='\\w\\n\\$ '"] }),
        pick('s13-1-8', 'predict', 'Siz root boʻldingiz (sudo -i). Taklif satridagi \\$ nimani koʻrsatadi?', ['$', '#', 'root', '\\$'], 1, '\\$ root uchun # ga aylanadi.'),
        term('s13-1-9', 'do', 'PS2 davom ettirish taklif satrini «… » (uch nuqta va boʻshliq) ga oʻzgartiring.', { checks: [{ var: 'PS2', eq: '… ' }], hints: ["PS2='… '"], solution: ["PS2='… '"] }),
      ],
    },
    {
      id: 'ps1-colors',
      title: 'Taklif satrida ranglar',
      lead: 'Rangli taklif satri buyruqlarni ularning natijasidan ajratib turadi: terminalning uzun lentasida har bir buyruq qayerdan boshlanishi darhol koʻrinadi.',
      model: [
        'Rang **ANSI kodi** bilan beriladi: `\\e[` + raqam + `m`. Matn ranglari: `30` qora, `31` qizil, `32` yashil, `33` sariq, `34` koʻk, `35` binafsha, `36` moviy, `37` oq. Raqam oldidagi `1;` — qalin: `\\e[1;32m`. `\\e[0m` — rangni bekor qilish.',
        'PS1 dagi kodlarni albatta `\\[` va `\\]` ga oʻrash kerak: shunda bash bu belgilar **koʻrinmasligini** tushunadi va satr uzunligini toʻgʻri hisoblaydi. Ularsiz uzun buyruqlar «qiyshiq oʻtadi».',
        'Andoza: `\\[\\e[32m\\]` + nimani boʻyash + `\\[\\e[0m\\]`. Masalan, yashil nom: `PS1=\'\\[\\e[32m\\]\\u\\[\\e[0m\\]:\\w\\$ \'`.',
        'Ubuntuning standart taklif satri aynan shunday tuzilgan: yashil `\\u@\\h`, koʻk `\\w`.',
      ],
      syntax: { synopsis: '\\[\\e[KODm\\] … \\[\\e[0m\\]', options: [['\\e[31m', 'qizil', 'ogohlantirish (root)'], ['\\e[32m', 'yashil', 'oddiy foydalanuvchi'], ['\\e[34m', 'koʻk', 'yoʻl'], ['\\e[1;…m', 'qalin', 'urgʻu'], ['\\e[0m', 'bekor qilish', 'rangli boʻlak oxirida doim'], ['\\[ \\]', 'koʻrinmas belgilar', 'kodni oʻrab turish']] },
      examples: [{ title: 'echo da rangli matn', cmd: "echo -e '\\e[32myashil\\e[0m oddiy'", out: 'yashil oddiy', note: 'echo -e ham xuddi shu kodlarni tushunadi, ranglarni tanlash uchun qulay.' }],
      confuse: [
        { a: ['\\e[32m', 'yashilni yoqish'], b: ['\\e[0m', 'oddiy rangni qaytarish'], rule: 'Bekor qilmasangiz, keyingi hamma narsa, buyruqlaringiz ham boʻyaladi.' },
        { a: ['\\[\\e[32m\\]', 'PS1 da toʻgʻri'], b: ['\\e[32m', '\\[ \\] siz: satr oʻtishi buziladi'], rule: 'PS1 da rang doim \\[ \\] ichida.' },
      ],
      errors: [{ msg: 'Siz yozayotgan hamma narsa yashil boʻlib qoldi', why: 'Oxiridagi \\e[0m bekor qilish unutilgan.' }, { msg: 'Uzun buyruq oʻtib, taklif satrini oʻchirib qoʻyadi', why: 'Rang kodlari \\[ \\] ga oʻralmagan.' }],
      quiz: [
        { q: 'PS1 da \\[ va \\] nima uchun kerak?', options: ['Chiroyli boʻlishi uchun', 'Koʻrinmas belgilarni belgilab, bash uzunlikni toʻgʻri hisoblashi uchun', 'Bu massiv qavslari', 'Rang yorqinroq boʻlishi uchun'], answer: 1, why: 'Aks holda uzun satrlarning oʻtishi buziladi.' },
        { q: 'Qaysi kod rangni bekor qiladi?', options: ['\\e[1m', '\\e[0m', '\\e[37m', '\\e[]'], answer: 1, why: '0 — barcha atributlarni bekor qilish.' },
      ],
      tasks: [
        pick('s13-2-1', 'choose', 'Qaysi kod matnni qizil qiladi?', ['\\e[31m', '\\e[32m', '\\e[34m', '\\e[0m'], 0, '31 — qizil.'),
        term('s13-2-2', 'repeat', "«xavfli» soʻzini echo -e orqali qizil rangda chiqaring va undan keyin rangni bekor qiling.", { checks: [{ cmd: 'echo\\s+-e' }, { cmd: '\\\\e\\[31m' }, { cmd: '\\\\e\\[0m' }, { out: 'xavfli' }], hints: ["echo -e '\\e[31mxavfli\\e[0m'"], solution: ["echo -e '\\e[31mxavfli\\e[0m'"] }),
        term('s13-2-3', 'do', 'Taklif satridagi foydalanuvchi nomini yashil qiling: PS1 = yashil \\u, bekor qilish, keyin \\$ va boʻshliq.', { checks: [{ var: 'PS1', eq: '\\[\\e[32m\\]\\u\\[\\e[0m\\]\\$ ' }], hints: ["PS1='\\[\\e[32m\\]\\u\\[\\e[0m\\]\\$ '"], solution: ["PS1='\\[\\e[32m\\]\\u\\[\\e[0m\\]\\$ '"] }),
        term('s13-2-4', 'fix', 'Taklif satri hamma narsani, kiritilgan buyruqlarni ham koʻk qilib boʻyayapti. Tuzating: yoʻl koʻk, keyin oddiy rang.', { broken: "PS1='\\[\\e[34m\\]\\w\\$ '", checks: [{ var: 'PS1', eq: '\\[\\e[34m\\]\\w\\[\\e[0m\\]\\$ ' }], hints: ['\\w dan keyin \\[\\e[0m\\] bekor qilishni qoʻshing.'], solution: ["PS1='\\[\\e[34m\\]\\w\\[\\e[0m\\]\\$ '"] }),
        pick('s13-2-5', 'predict', "echo -e '\\e[1;33mDIQQAT\\e[0m' nimani chiqaradi?", ['Kodning oʻzini', 'DIQQAT ni qalin sariq rangda', 'DIQQAT ni qizil rangda', 'Xato'], 1, '1 — qalin, 33 — sariq.'),
        term('s13-2-6', 'do', 'Taklif satrini yarating: qalin koʻk toʻliq yoʻl, keyin bekor qilish, keyin \\$ va boʻshliq.', { checks: [{ var: 'PS1', eq: '\\[\\e[1;34m\\]\\w\\[\\e[0m\\]\\$ ' }], hints: ['Qalin koʻk kodi — 1;34.'], solution: ["PS1='\\[\\e[1;34m\\]\\w\\[\\e[0m\\]\\$ '"] }),
        pick('s13-2-7', 'choose', 'Rangli PS1 sozlangandan keyin uzun buyruqlar qiyshiq oʻta boshladi. Ehtimoliy sabab nima?', ['Ranglar juda koʻp', 'Rang kodlari \\[ \\] ga oʻralmagan', 'Xotira kam', 'sudo kerak'], 1, 'bash koʻrinmas belgilarni koʻrinadigan deb hisoblaydi.'),
        term('s13-2-8', 'do', 'echo -e bilan uch soʻzni turli rangda chiqaring: «qizil» (31), «yashil» (32), «koʻk» (34), oxirida rangni bekor qilib.', { checks: [{ cmd: '31m' }, { cmd: '32m' }, { cmd: '34m' }, { cmd: '0m' }, { out: 'qizil.*yashil.*koʻk' }], hints: ["echo -e '\\e[31mqizil \\e[32myashil \\e[34mkoʻk\\e[0m'"], solution: ["echo -e '\\e[31mqizil \\e[32myashil \\e[34mkoʻk\\e[0m'"] }),
      ],
    },
    {
      id: 'ps1-save',
      title: 'Taklif satrini doimiy saqlash',
      lead: 'Yangi taklif satri oyna yopilganda yoʻqoladi. U doim boʻlishi uchun uni ~/.bashrc ga yozishadi: ehtiyotkorlik bilan, eskisini qaytarish imkoniyati bilan.',
      model: [
        'Tajribalardan oldin asl qiymatni oʻzgaruvchiga saqlang: `old=$PS1`. Qaytarish — `PS1=$old`. Bu uzun kodni eslab yurishdan xavfsizroq.',
        'Taklif satri doimiy boʻlishi uchun `PS1=\'…\'` satrini `~/.bashrc` oxiriga qoʻshib yozing va `source ~/.bashrc` ni bajaring. Fayldagi oxirgi qiymat berish gʻalaba qozonadi, shuning uchun oxiriga yozing.',
        '.bashrc ni tahrirlashdan oldin nusxa oling: `cp ~/.bashrc ~/.bashrc.bak`. Buzib qoʻysangiz — `cp ~/.bashrc.bak ~/.bashrc`.',
        'Satrni echo orqali yozayotganda uni **tashqaridan ikki tirnoqqa** oling, PS1 ni esa ichkarida bitta tirnoqda qoldiring: `echo "PS1=\'\\W> \'" >> ~/.bashrc`. Ehtiyot boʻling: ikki tirnoq ichida `\\$` `$` ga aylanadi, shuning uchun echo orqali yozish uchun bu yerda `>` li taklif satri olingan.',
      ],
      syntax: { synopsis: "old=$PS1 … PS1=$old   echo \"PS1='…'\" >> ~/.bashrc", options: [['old=$PS1', 'joriyini eslab qolish', 'tajribalardan oldin'], ['PS1=$old', 'qaytarish', 'yoqmasa'], ['>> ~/.bashrc', 'doimiy qoʻshib yozish', 'yakuniy variant'], ['source ~/.bashrc', 'qoʻllash', 'natijani darhol koʻrish']] },
      examples: [{ title: 'Orqaga qaytariladigan tajriba', cmd: "old=$PS1; PS1='>>> '; PS1=$old", note: 'Taklif satri oʻzgardi va orqaga qaytdi.' }],
      confuse: [{ a: ['PS1=… terminalda', 'oyna yopilguncha'], b: ['PS1=… ~/.bashrc da', 'har bir yangi oynada'], rule: 'Doimiy faqat fayl orqali.' }],
      errors: [{ msg: 'Taklif satri buzildi, qanday qaytarishni bilmayman', why: 'old ni saqlagan boʻlsangiz — PS1=$old. Aks holda yangi oyna oching yoki source ~/.bashrc.' }],
      quiz: [{ q: 'Tajribalardan keyin asl taklif satrini kafolatli qanday qaytarish mumkin?', options: ['Kompyuterni qayta yoqish', 'Oldindan old=$PS1, keyin PS1=$old', 'unset PS1', 'rm ~/.bashrc'], answer: 1, why: 'Saqlangan qiymat bitta buyruq bilan qaytariladi.' }],
      tasks: [
        term('s13-3-1', 'repeat', 'Joriy taklif satrini old oʻzgaruvchisiga saqlang.', { checks: [{ cmd: 'old=\\$PS1|old="\\$PS1"' }, { var: 'old', eq: '\\[\\e[01;32m\\]\\u@\\h\\[\\e[00m\\]:\\[\\e[01;34m\\]\\w\\[\\e[00m\\]\\$ ' }], hints: ['old=$PS1'], solution: ['old=$PS1'] }),
        term('s13-3-2', 'do', "Joriy taklif satrini old ga saqlang, PS1='>>> ' ni oʻrnating, keyin asl holatni qaytaring.", { checks: [{ hist: "PS1='>>> '" }, { var: 'PS1', eq: '\\[\\e[01;32m\\]\\u@\\h\\[\\e[00m\\]:\\[\\e[01;34m\\]\\w\\[\\e[00m\\]\\$ ' }], hints: ['old=$PS1; PS1=…; PS1=$old'], solution: ['old=$PS1', "PS1='>>> '", 'PS1=$old'] }),
        term('s13-3-3', 'do', "~/.bashrc ning zaxira nusxasini oling va ~/.bashrc oxiriga PS1='\\W> ' satrini qoʻshib yozing.", { checks: [{ file: '/home/learner/.bashrc.bak', exists: true }, { file: '/home/learner/.bashrc', has: "PS1='\\W> '" }], hints: ['cp ~/.bashrc ~/.bashrc.bak', "echo \"PS1='\\W> '\" >> ~/.bashrc"], solution: ['cp ~/.bashrc ~/.bashrc.bak', "echo \"PS1='\\W> '\" >> ~/.bashrc"] }),
        term('s13-3-4', 'do', "~/.bashrc ga PS1='\\u \\W> ' satrini qoʻshib yozing va uni qoʻllang, shunda taklif satri darhol oʻzgaradi.", { checks: [{ file: '/home/learner/.bashrc', has: "PS1='\\u \\W> '" }, { var: 'PS1', eq: '\\u \\W> ' }], hints: ['echo … >> ~/.bashrc; source ~/.bashrc'], solution: ["echo \"PS1='\\u \\W> '\" >> ~/.bashrc", 'source ~/.bashrc'] }),
        pick('s13-3-5', 'choose', '~/.bashrc da PS1 ikki marta berilgan: oʻrtada va oxirida. Qaysi variant gʻalaba qiladi?', ['Birinchisi', 'Oxirgisi', 'Ikkalasi aralashadi', 'Xato'], 1, 'Fayl tepadan pastga bajariladi, oxirgi qiymat berish qoladi.'),
        term('s13-3-6', 'fix', 'Muvaffaqiyatsiz tahrirdan keyin ~/.bashrc ni ~/.bashrc.bak zaxira nusxasidan qaytarish kerak.', { files: undefined, broken: 'cp ~/.bashrc ~/.bashrc.bak', checks: [{ cmd: 'cp\\s+~/\\.bashrc\\.bak\\s+~/\\.bashrc' }], hints: ['Nusxadan ISHCHI faylga nusxalang: argumentlar tartibi teskari.'], solution: ['cp ~/.bashrc ~/.bashrc.bak', 'cp ~/.bashrc.bak ~/.bashrc'] }),
        pick('s13-3-7', 'predict', "Siz ochiq oynada PS1='$ ' ni bajardingiz. Yangi oynada taklif satri qanday boʻladi?", ['$ ', '~/.bashrc dagi standart', 'Boʻsh', 'Xato'], 1, 'Terminaldagi oʻzgarish saqlanmaydi.'),
        pick('s13-3-8', 'choose', ".bashrc ga PS1='\\W> ' satrini echo orqali qanday toʻgʻri qoʻshib yoziladi?", ["echo PS1='\\W> ' >> ~/.bashrc", "echo \"PS1='\\W> '\" >> ~/.bashrc", "echo 'PS1='\\W> '' >> ~/.bashrc", 'PS1 >> ~/.bashrc'], 1, 'Tashqarida ikki tirnoq, ichkarida faylga tushadigan bitta tirnoq.'),
      ],
    },
  ],
  scenario: {
    title: 'Ish uchun qulay taklif satri',
    intro: 'Oʻzingizga taklif satrini sozlang va asl holatini yoʻqotmasdan saqlang.',
    files: {},
    steps: [
      { goal: 'Joriy taklif satrini orig oʻzgaruvchisiga saqlang.', checks: [{ cmd: 'orig=' }, { var: 'orig', eq: '\\[\\e[01;32m\\]\\u@\\h\\[\\e[00m\\]:\\[\\e[01;34m\\]\\w\\[\\e[00m\\]\\$ ' }], hint: 'orig=$PS1', solution: ['orig=$PS1'] },
      { goal: '«[vaqt] katalog_nomi> » taklif satrini moviy vaqt (36-kod) va rangni bekor qilish bilan yarating.', checks: [{ var: 'PS1', eq: '[\\[\\e[36m\\]\\t\\[\\e[0m\\]] \\W> ' }], hint: "PS1='[\\[\\e[36m\\]\\t\\[\\e[0m\\]] \\W> '", solution: ["PS1='[\\[\\e[36m\\]\\t\\[\\e[0m\\]] \\W> '"] },
      { goal: '~/.bashrc ning zaxira nusxasini oling va shu taklif satrini ~/.bashrc oxirida saqlang.', checks: [{ file: '/home/learner/.bashrc.bak', exists: true }, { file: '/home/learner/.bashrc', has: "PS1='[\\[\\e[36m\\]\\t\\[\\e[0m\\]] \\W> '" }], hint: 'cp …; echo "PS1=\'…\'" >> ~/.bashrc', solution: ['cp ~/.bashrc ~/.bashrc.bak', "echo \"PS1='[\\[\\e[36m\\]\\t\\[\\e[0m\\]] \\W> '\" >> ~/.bashrc"] },
    ],
  },
}
