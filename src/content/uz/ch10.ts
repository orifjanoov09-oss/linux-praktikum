import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch10: Chapter = {
  id: 10, book: 'shotts', title: 'Jarayonlar', ref: { url: BOOK },
  summary: 'Jarayon nima, ularni qanday koʻrish (ps, top), fonda qanday ishga tushirish va ishlarni boshqarish (&, jobs, fg, bg), signallar bilan qanday toʻxtatish (kill, killall).',
  topics: [
    {
      id: 'ps-top',
      title: 'Jarayonlar: ps va top',
      lead: 'Ishga tushirilgan har bir dastur — jarayon. Kompyuter «sekinlashsa» yoki biror narsa qotib qolsa, birinchi navbatda jarayonlarga qaraladi.',
      model: [
        '**Jarayon** — bajarilayotgan dastur. Har birining **PID** (process ID) raqami, egasi va holati bor. Sizning bash shellingiz ham jarayon, uning ichida ishga tushirgan hamma narsa uning «bolalari» boʻladi.',
        '`ps` kalitsiz **joriy terminalning** jarayonlarini koʻrsatadi: odatda bash va ps ning oʻzi. Ustunlar: PID, TTY (terminal), TIME (protsessor sarflagan vaqt), CMD (buyruq).',
        '`ps aux` tizimdagi **barcha** jarayonlarni koʻrsatadi: USER (ega), PID, %CPU, %MEM, STAT (holat: R — ishlayapti, S — uxlayapti, T — toʻxtatilgan), COMMAND. Koʻpincha uni filtrlashadi: `ps aux | grep nom`.',
        '`top` — jarayonlarning jonli jadvali, har bir necha soniyada yangilanadi, tepada eng koʻp resurs yeydiganlari turadi. Chiqish — **q**. (Oʻquv terminalida top bitta suratni koʻrsatadi.)',
      ],
      syntax: { synopsis: 'ps   ps aux   top   pgrep nom', options: [['ps', 'shu terminalning jarayonlari', 'men nimani ishga tushirdim'], ['ps aux', 'tizimdagi barcha jarayonlar', 'umumiy manzara'], ['ps aux | grep x', 'jarayonni nomi boʻyicha topish', 'xizmat ishlayaptimi'], ['pgrep nom', 'nom boʻyicha faqat PID', 'kill uchun'], ['top', 'jonli monitor', 'protsessorni kim yeyapti']] },
      examples: [
        { title: 'Mening jarayonlarim', cmd: 'ps', out: 'PID TTY          TIME CMD', note: 'bash — sizning shellingiz, ps — hozir ishlayotgan buyruqning oʻzi.' },
        { title: 'Butun tizim', cmd: 'ps aux', out: 'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND', note: 'PID 1 — tizimning birinchi jarayoni (init/systemd), qolgan hammasini u ishga tushiradi.' },
        { title: 'Jarayonni topish', cmd: 'ps aux | grep sshd', out: 'root         701', note: 'ssh serveri root nomidan ishlaydi.' },
      ],
      confuse: [
        { a: ['ps', 'faqat joriy terminal'], b: ['ps aux', 'barcha foydalanuvchilarning barcha jarayonlari'], rule: 'Xizmatni qidirsangiz, aux.' },
        { a: ['dastur', 'diskdagi fayl'], b: ['jarayon', 'dasturning PID li ishga tushgan nusxasi'], rule: 'Bitta dasturni koʻp marta ishga tushirish mumkin, jarayonlar ham koʻp boʻladi.' },
      ],
      errors: [{ msg: 'ps aux | grep x natijasida grepning oʻzi ham satrda chiqadi', why: 'grep ham jarayon, shuning uchun roʻyxatga tushadi. Bu normal.' }],
      quiz: [
        { q: 'PID nima?', options: ['Dastur nomi', 'Jarayon raqami', 'Kirish huquqlari', 'Terminal raqami'], answer: 1, why: 'Process ID.' },
        { q: 'top dan qanday chiqiladi?', options: ['Ctrl+D', 'q', 'exit', 'Esc'], answer: 1, why: 'q — quit.' },
      ],
      tasks: [
        term('s10-1-1', 'repeat', 'Joriy terminalning jarayonlarini koʻrsating.', { checks: [{ cmd: '^\\s*ps\\s*$' }, { out: 'bash' }], hints: ['ps'], solution: ['ps'] }),
        term('s10-1-2', 'do', 'Tizimdagi barcha jarayonlarni batafsil jadval bilan koʻrsating.', { checks: [{ cmd: '^\\s*ps\\s+aux' }, { out: 'USER\\s+PID' }], hints: ['ps aux'], solution: ['ps aux'] }),
        pick('s10-1-3', 'predict', 'ps aux natijasida jarayonning STAT = T. Bu nimani anglatadi?', ['Ishlayapti', 'Uxlayapti', 'Toʻxtatilgan', 'Tugagan'], 2, 'T — stopped (masalan, Ctrl+Z dan keyin).'),
        term('s10-1-4', 'do', 'Barcha jarayonlar orasidan sshd serverini toping.', { checks: [{ cmd: 'ps\\s+aux\\s*\\|\\s*grep\\s+sshd' }, { out: 'sshd' }], hints: ['ps aux | grep sshd'], solution: ['ps aux | grep sshd'] }),
        pick('s10-1-5', 'choose', 'Kompyuter sekinlashdi. Protsessorni kim yeyotganini eng tez qanday koʻrish mumkin?', ['ps', 'top', 'jobs', 'kill'], 1, 'top protsessor yuklanishi boʻyicha saralaydi.'),
        term('s10-1-6', 'do', 'top jarayonlar monitorini oching.', { checks: [{ cmd: '^\\s*top\\s*$' }, { out: 'load average' }], hints: ['top (chiqish — q).'], solution: ['top'] }),
        pick('s10-1-7', 'predict', 'Tizimning eng birinchi jarayonining PID i nechta?', ['0', '1', '1000', '4242'], 1, 'PID 1 — init/systemd.'),
        term('s10-1-8', 'do', 'Fonda sleep 300 ni ishga tushiring, keyin pgrep buyrugʻi bilan uning PID ini toping.', { checks: [{ cmd: 'pgrep\\s+sleep' }, { last: '^\\d+$' }], hints: ['sleep 300 &; pgrep sleep'], solution: ['sleep 300 &', 'pgrep sleep'] }),
        pick('s10-1-9', 'choose', 'cron jarayoni ishlayotganini tekshirish kerak. Nimani tanlaysiz?', ['jobs', 'ps aux | grep cron', 'ps', 'cron --help'], 1, 'cron — tizim jarayoni, u sizning terminalingizda emas.'),
      ],
    },
    {
      id: 'jobs',
      title: 'Fon va ishlar: &, jobs, fg, bg',
      lead: 'Uzoq buyruqni kutib turish shart emas: uni fonga yuborib, shu terminalda ishlashni davom ettirish mumkin.',
      model: [
        'Oxirida `&` bor buyruq **fonda** ishga tushadi: shell darhol ish raqami va PID ni chiqaradi (`[1] 4301`) va taklif satrini qaytaradi.',
        '`jobs` — shu terminaldagi fon ishlari roʻyxati: raqami, holati (Running, Stopped), buyrugʻi. `+` belgisi — joriy ish, `-` — oldingisi.',
        '**Ctrl+Z** oldingi planda ishlayotgan dasturni toʻxtatib turadi (holati Stopped). `bg` uni fonda davom ettiradi, `fg` oldingi planga qaytaradi. Topshiriqni koʻrsatish: `fg %2`, `bg %1`.',
        '**Ctrl+C** oldingi plandagi dasturni butunlay uzadi. Fondagini bunday toʻxtatib boʻlmaydi, buning uchun kill kerak (keyingi mavzu).',
      ],
      syntax: { synopsis: 'buyruq &   jobs   fg [%n]   bg [%n]   Ctrl+Z   Ctrl+C', options: [['cmd &', 'fonda ishga tushirish', 'uzoq buyruq'], ['jobs', 'ishlar roʻyxati', 'fonda nima ishlayapti'], ['Ctrl+Z', 'toʻxtatib turish', '& qoʻyishni unutdingiz'], ['bg %1', 'fonda davom ettirish', 'Ctrl+Z dan keyin'], ['fg %1', 'oldingi planga', 'dasturga qaytish']] },
      examples: [
        { title: 'Fonga', cmd: 'sleep 300 &', out: '[1] 4301', note: '[1] — ish raqami, 4301 — PID. Terminal boʻsh.' },
        { title: 'Roʻyxat', cmd: 'sleep 300 & jobs', out: '[1]+  Running                 sleep 300 &', note: 'Topshiriq fonda ishlayapti.' },
      ],
      confuse: [
        { a: ['Ctrl+Z', 'toʻxtatib turish (davom ettirish mumkin)'], b: ['Ctrl+C', 'butunlay uzish'], rule: 'Z — pauza, C — stop.' },
        { a: ['%1', 'ish raqami (jobs)'], b: ['4301', 'jarayon PID i (ps)'], rule: 'Topshiriqlar foiz bilan, jarayonlar oddiy son bilan.' },
      ],
      errors: [{ msg: 'bash: fg: current: no such job', why: 'Bu terminalda fon ishlari yoʻq.' }, { msg: 'Terminal uzoq buyruq bilan band', why: 'Ctrl+Z, keyin bg: buyruq fonda davom etadi.' }],
      quiz: [
        { q: 'Toʻxtatilgan (Ctrl+Z) dasturni fonda qanday davom ettirish mumkin?', options: ['fg', 'bg', 'jobs', 'kill'], answer: 1, why: 'bg — background.' },
        { q: 'jobs natijasidagi + belgisi nimani anglatadi?', options: ['Tugagan', 'Joriy ish', 'Xato', 'Yuqori ustuvorlik'], answer: 1, why: 'fg va bg raqamsiz + belgili ishni oladi.' },
      ],
      tasks: [
        term('s10-2-1', 'repeat', 'sleep 300 ni fonda ishga tushiring.', { checks: [{ jobs: 1 }, { cmd: 'sleep\\s+300\\s*&' }], hints: ['Oxirida ampersand.'], solution: ['sleep 300 &'] }),
        term('s10-2-2', 'do', 'sleep 300 ni fonda ishga tushiring va ishlar roʻyxatini koʻrsating.', { checks: [{ out: 'Running\\s+sleep 300' }, { cmd: '^\\s*jobs\\s*$' }], hints: ['sleep 300 &; jobs'], solution: ['sleep 300 &', 'jobs'] }),
        pick('s10-2-3', 'predict', 'Shell nimani chiqaradi?', ['sleep tugaguncha hech narsa', '[1] va jarayon raqami', 'Running', 'Xato'], 1, 'Topshiriq raqami va PID darhol chiqadi.', 'sleep 300 &'),
        term('s10-2-4', 'do', 'Fonda ikkita ishni ishga tushiring: sleep 100 va sleep 200, va ularning roʻyxatini koʻrsating.', { checks: [{ jobs: 2 }, { out: '\\[2\\]\\+\\s+Running\\s+sleep 200' }], hints: ['Ikkita & va jobs.'], solution: ['sleep 100 &', 'sleep 200 &', 'jobs'] }),
        pick('s10-2-5', 'choose', 'Siz uzoq buyruqni & siz ishga tushirdingiz va terminal band. Uni uzmasdan fonga qanday yuborasiz?', ['Ctrl+C, keyin & bilan qaytadan', 'Ctrl+Z, keyin bg', 'jobs', 'fg'], 1, 'Toʻxtatib turish va fonda davom ettirish.'),
        term('s10-2-6', 'do', 'sleep 300 ni fonda ishga tushiring, STOP signali bilan toʻxtatib turing (kill -STOP %1) va bg buyrugʻi bilan fonda davom ettiring.', { checks: [{ cmd: '^\\s*bg' }, { jobs: 1 }, { out: '\\[1\\]\\+ sleep 300 &' }], hints: ['kill -STOP %1 — fon ishi uchun Ctrl+Z kabi.', 'Keyin bg.'], solution: ['sleep 300 &', 'kill -STOP %1', 'bg'] }),
        pick('s10-2-7', 'predict', 'jobs koʻrsatadi: [1]+  Stopped  vim notes.txt. fg nima qiladi?', ['vim ni oʻchiradi', 'vim ni oldingi planga qaytaradi', 'vim ni qaytadan ishga tushiradi', 'Hech narsa'], 1, 'fg toʻxtatilgan ishni oldingi planda davom ettiradi.'),
        pick('s10-2-8', 'choose', '[1] fon ishini qanday uzish mumkin?', ['Ctrl+C', 'kill %1', 'bg %1', 'jobs -c'], 1, 'Ctrl+C faqat oldingi planga taʼsir qiladi.'),
        term('s10-2-9', 'do', 'Fonda sleep 50 ni ishga tushiring va jobs -l kaliti bilan uning PID ini koʻrsating.', { checks: [{ cmd: 'jobs\\s+-l' }, { out: '\\[1\\]\\+\\s+\\d+\\s+Running' }], hints: ['jobs -l'], solution: ['sleep 50 &', 'jobs -l'] }),
      ],
    },
    {
      id: 'signals',
      title: 'Signallar: kill va killall',
      lead: 'Dasturni «oʻldirib» emas, xabar, yaʼni signal bilan toʻxtatishadi. Koʻpchilik dasturlar unga odob bilan javob beradi: saqlanadi va chiqadi.',
      model: [
        '**Signal** — jarayonga qisqa xabar. `kill` uni PID boʻyicha (`kill 4301`) yoki ish raqami boʻyicha (`kill %1`) yuboradi. Sukut boʻyicha — **TERM** (15): «iltimos, tugang». Dastur tartibga solib, chiqib ketishi mumkin.',
        'Jarayon javob bermasa, **KILL** (9) yuboriladi: `kill -9 PID`. Uni ushlab boʻlmaydi: jarayon saqlamasdan, bir zumda yoʻq boʻladi. Bu oxirgi chora.',
        'Boshqa foydali signallar: **INT** (2) — Ctrl+C bilan bir xil. **STOP** (19) — pauza, Ctrl+Z kabi. **CONT** — davom ettirish. **HUP** (1) — koʻp serverlar uchun «sozlamalarni qayta oʻqi». `kill -l` — signallar roʻyxati.',
        '`killall nom` shu nomli barcha jarayonlarga signal yuboradi. `pkill shablon` — nomning bir qismi boʻyicha. Birovning jarayonlarini faqat root toʻxtata oladi.',
      ],
      syntax: { synopsis: 'kill [-signal] PID|%ish   killall nom   kill -l', options: [['kill PID', 'TERM: odob bilan tugash', 'oddiy toʻxtatish'], ['kill -9 PID', 'KILL: darhol', 'jarayon qotib qolgan'], ['kill -STOP / -CONT', 'pauza / davom ettirish', 'fondagini toʻxtatib turish'], ['killall nom', 'shu nomli barcha jarayonlarga', 'bir xil jarayonlar koʻp'], ['kill -l', 'signallar roʻyxati', 'raqamini eslash']] },
      examples: [
        { title: 'Topshiriqni toʻxtatish', cmd: 'sleep 300 & kill %1', out: '[1]+  Terminated              sleep 300 &', note: 'Topshiriq TERM oldi va tugadi.' },
        { title: 'Signallar roʻyxati', cmd: 'kill -l', out: '1) SIGHUP', note: '9 — KILL, 15 — TERM.' },
      ],
      confuse: [
        { a: ['kill PID (TERM, 15)', 'tugash iltimosi, maʼlumotlar saqlanadi'], b: ['kill -9 PID (KILL)', 'bir zumda, saqlamasdan'], rule: 'Avval TERM, -9 — faqat yordam bermasa.' },
        { a: ['kill %1', 'ish raqami boʻyicha'], b: ['kill 1', 'PID 1 boʻyicha: bu init, tegmang'], rule: 'Topshiriqlar uchun % ni unutmang.' },
      ],
      errors: [{ msg: 'bash: kill: (999) - No such process', why: 'Bunday PID li jarayon yoʻq: allaqachon tugagan yoki yozishda xato.' }, { msg: 'Operation not permitted', why: 'Bu birovning jarayoni. sudo kerak.' }],
      quiz: [
        { q: 'kill sukut boʻyicha qaysi signalni yuboradi?', options: ['KILL (9)', 'TERM (15)', 'STOP', 'INT'], answer: 1, why: 'TERM — tugash haqidagi odobli iltimos.' },
        { q: 'kill -9 qachon ishlatiladi?', options: ['Doim', 'Jarayon oddiy kill ga javob bermaganda', 'Pauza uchun', 'Qayta ishga tushirish uchun'], answer: 1, why: 'KILL dasturga saqlanishga imkon bermaydi.' },
      ],
      tasks: [
        term('s10-3-1', 'repeat', 'sleep 500 ni fonda ishga tushiring va shu ishni kill buyrugʻi bilan tugating.', { checks: [{ jobs: 0 }, { cmd: 'sleep\\s+500\\s*&' }, { cmd: '^\\s*kill\\b' }], hints: ['kill %1'], solution: ['sleep 500 &', 'kill %1'] }),
        pick('s10-3-2', 'choose', '4301 jarayoni kill 4301 ga javob bermayapti. Keyin nima qilinadi?', ['kill 4301 ni yana bir marta', 'kill -9 4301', 'kill -STOP 4301', 'reboot'], 1, 'KILL ni ushlab boʻlmaydi.'),
        term('s10-3-3', 'do', 'sleep 300 ni fonda ishga tushiring, pgrep orqali uning PID ini bilib oling va PID boʻyicha tugating.', { checks: [{ cmd: '^\\s*kill\\s+\\d+' }, { jobs: 0 }], hints: ['pgrep sleep PID ni koʻrsatadi, keyin kill PID.'], solution: ['sleep 300 &', 'pgrep sleep', 'kill 4301'] }),
        term('s10-3-4', 'do', 'sleep 100 & va sleep 200 & ikkita ishni ishga tushiring, keyin hammasini bitta buyruq bilan nom boʻyicha tugating.', { checks: [{ jobs: 0 }, { cmd: 'killall\\s+sleep|pkill\\s+sleep' }], hints: ['killall sleep'], solution: ['sleep 100 &', 'sleep 200 &', 'killall sleep'] }),
        pick('s10-3-5', 'predict', 'Buyruq nima qiladi?', ['Topshiriqni toʻxtatib turadi', '1-ish jarayonini bir zumda yoʻq qiladi', 'Signallarni koʻrsatadi', 'Hech narsa'], 1, '-9 — KILL.', 'kill -9 %1'),
        term('s10-3-6', 'do', 'Barcha signallar roʻyxatini koʻrsating.', { checks: [{ cmd: 'kill\\s+-l' }, { out: 'SIGKILL' }], hints: ['kill -l'], solution: ['kill -l'] }),
        term('s10-3-7', 'fix', '1-raqamli fon ishini tugatish kerak, lekin buyruq init jarayonini oʻldirmoqchi. Tuzating.', { broken: 'kill 1', checks: [{ cmd: 'kill\\s+%1' }, { jobs: 0 }], hints: ['Topshiriq raqami % bilan yoziladi.'], solution: ['sleep 300 &', 'kill %1'] }),
        pick('s10-3-8', 'choose', 'Ctrl+C qaysi signalni yuboradi?', ['TERM', 'INT', 'KILL', 'STOP'], 1, 'INT — interrupt.'),
        term('s10-3-9', 'do', 'sleep 300 ni fonda ishga tushiring va KILL signali bilan qattiq tugating.', { checks: [{ cmd: 'kill\\s+-(9|KILL|SIGKILL)\\s' }, { out: 'Killed' }], hints: ['kill -9 %1'], solution: ['sleep 300 &', 'kill -9 %1'] }),
      ],
    },
  ],
  scenario: {
    title: 'Fon vazifalarini tartibga keltiring',
    intro: 'Kimdir terminalda koʻp fon vazifalarini qoldirib ketgan. Tushunib chiqing va ortiqchasini toʻxtating.',
    files: {},
    steps: [
      { goal: 'Uchta fon ishini ishga tushiring: sleep 100, sleep 200 va sleep 300.', checks: [{ jobs: 3 }], hint: '& bilan uchta buyruq', solution: ['sleep 100 &', 'sleep 200 &', 'sleep 300 &'] },
      { goal: 'Topshiriqlar roʻyxatini koʻrsating.', checks: [{ cmd: '^\\s*jobs' }, { last: 'sleep 300' }], hint: 'jobs', solution: ['jobs'] },
      { goal: 'Faqat ikkinchi ishni tugating.', checks: [{ jobs: 2 }, { cmd: 'kill\\s+%2' }], hint: 'kill %2', solution: ['kill %2'] },
      { goal: 'Qolganlarini bitta buyruq bilan nom boʻyicha tugating.', checks: [{ jobs: 0 }], hint: 'killall sleep', solution: ['killall sleep'] },
    ],
  },
}
