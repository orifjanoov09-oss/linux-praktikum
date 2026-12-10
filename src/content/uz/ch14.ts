import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch14: Chapter = {
  id: 14, book: 'shotts', title: 'Paketlarni boshqarish', ref: { url: BOOK },
  summary: 'Paketlar va repozitoriylar, apt: topish, oʻrnatish, yangilash, oʻchirish. dpkg: nimalar oʻrnatilgan va fayl qaysi paketga tegishli.',
  topics: [
    {
      id: 'pkg-model',
      title: 'Paketlar va repozitoriylar: qidirish va maʼlumot',
      lead: 'Linuxda dasturlar saytlardan yuklab olinmaydi: ular repozitoriydan, yaʼni distributivning ishonchli omboridan olinadi. Bu xavfsizroq va yangilash ham osonroq.',
      model: [
        '**Paket** — dastur, uning fayllari va tavsifi solingan arxiv: versiya, vazifasi, boshqa qaysi paketlarga bogʻliqligi (**bogʻliqliklar**). **Repozitoriy** — sizning distributivingiz uchun minglab paketlar turgan server.',
        'Vositalar ikki darajada boʻladi. Quyi daraja — **dpkg**: alohida .deb faylni oʻrnatadi va tavsiflaydi, lekin oʻzi yuklab olmaydi va bogʻliqliklarni hal qilmaydi. Yuqori daraja — **apt**: paketni repozitoriydan topadi, bogʻliqliklari bilan birga yuklab oladi va dpkg ni chaqiradi.',
        'Repozitoriylardagi paketlar roʻyxati kompyuterda saqlanadi. `sudo apt update` shu **roʻyxatni** yangilaydi (dasturlarni emas!). Oʻrnatishdan oldin shuni bajaring.',
        'Qidirish: `apt search soʻz` — nom va tavsif boʻyicha. `apt show paket` — tafsilotlar: versiya, hajm, tavsif, bogʻliqliklar. Qidirish va oʻqish uchun sudo shart emas: tizimni faqat oʻrnatish oʻzgartiradi.',
      ],
      syntax: { synopsis: 'apt search soʻz   apt show paket   sudo apt update', options: [['apt search', 'paketni topish', 'aniq nomini bilmasangiz'], ['apt show', 'paket haqida maʼlumot', 'bu nima va qaysi versiya'], ['sudo apt update', 'paketlar roʻyxatini yangilash', 'oʻrnatishdan oldin']] },
      examples: [
        { title: 'Paketni topish', cmd: 'apt search tree', out: 'tree/noble 2.1.1-2ubuntu3 amd64', note: 'Nomi/nashri, versiya, arxitektura, pastda esa tavsif.' },
        { title: 'Maʼlumot', cmd: 'apt show tree', out: 'Package: tree', note: 'Versiya, boʻlim, tavsif.' },
      ],
      confuse: [
        { a: ['apt update', 'paketlar ROʻYXATINI yangilash'], b: ['apt upgrade', 'OʻRNATILGAN dasturlarning oʻzini yangilash'], rule: 'Avval update, keyin upgrade.' },
        { a: ['dpkg', 'quyi daraja: bitta .deb, bogʻliqliksiz'], b: ['apt', 'yuqori daraja: repozitoriy, bogʻliqliklar'], rule: 'Kundalik ishda — apt.' },
      ],
      errors: [{ msg: 'E: Unable to locate package xyz', why: 'Bunday paket yoʻq yoki roʻyxat eskirgan: nomda xato bor yoki sudo apt update kerak.' }],
      quiz: [
        { q: 'sudo apt update nima qiladi?', options: ['Barcha dasturlarni yangilaydi', 'Mavjud paketlar roʻyxatini yangilaydi', 'Yadroni yangilaydi', 'Eski paketlarni oʻchiradi'], answer: 1, why: 'Dasturlarni apt upgrade yangilaydi.' },
        { q: 'Oʻrnatish uchun apt dpkg dan nimasi bilan yaxshi?', options: ['U tezroq', 'Paketni va uning bogʻliqliklarini oʻzi yuklab oladi', 'Unga sudo kerak emas', 'Hech nimasi bilan'], answer: 1, why: 'dpkg faqat tayyor fayl bilan ishlaydi.' },
      ],
      tasks: [
        term('s14-1-1', 'repeat', 'Repozitoriydan tree soʻzi bor paketni toping.', { checks: [{ cmd: 'apt(-cache)?\\s+search\\s+tree' }, { out: 'tree/noble' }], hints: ['apt search tree'], solution: ['apt search tree'] }),
        term('s14-1-2', 'do', 'htop paketi haqida batafsil maʼlumotni koʻring.', { checks: [{ cmd: 'apt(-cache)?\\s+show\\s+htop' }, { out: 'Package: htop' }], hints: ['apt show htop'], solution: ['apt show htop'] }),
        pick('s14-1-3', 'choose', 'Siz dastur oʻrnatmoqchisiz, lekin paketlar roʻyxati anchadan beri yangilanmagan. Birinchi nima qilish kerak?', ['sudo apt upgrade', 'sudo apt update', 'apt show', 'dpkg -l'], 1, 'Yangi roʻyxat — keyin oʻrnatish.'),
        term('s14-1-4', 'do', 'Paketlar roʻyxatini yangilang (sudo paroli — istalgan).', { checks: [{ cmd: 'sudo\\s+apt(-get)?\\s+update' }, { out: 'Reading package lists... Done' }], hints: ['sudo apt update'], solution: ['sudo apt update'] }),
        pick('s14-1-5', 'predict', 'Buyruq sudo siz nima deb javob beradi?', ['Paketni oʻrnatadi', 'lock-faylga kirish xatosi: are you root?', 'Maʼlumotni koʻrsatadi', 'Hech narsa'], 1, 'Oʻrnatish tizimni oʻzgartiradi, root huquqlari kerak.', 'apt install tree'),
        term('s14-1-6', 'do', 'ASCII-bannerlar chiqaradigan paketni toping: banner soʻzini qidiring.', { checks: [{ cmd: 'apt\\s+search\\s+banner' }, { out: 'figlet' }], hints: ['apt search banner'], solution: ['apt search banner'] }),
        pick('s14-1-7', 'choose', 'Repozitoriydagi git paketining versiyasini qaysi buyruq koʻrsatadi?', ['apt search git', 'apt show git', 'git --help', 'dpkg -S git'], 1, 'apt show — Version maydoni.'),
        term('s14-1-8', 'do', 'JSON ga oid paketlarni toping va jq paketining versiyasini aniqlang.', { checks: [{ cmd: 'apt\\s+search\\s+json' }, { cmd: 'apt\\s+show\\s+jq' }, { out: 'Version: 1\\.7' }], hints: ['apt search json; apt show jq'], solution: ['apt search json', 'apt show jq'] }),
        pick('s14-1-9', 'choose', 'Linux uchun dasturlarni qayerdan olish eng xavfsiz?', ['Istalgan saytdan', 'Distributiv repozitoriysidan', 'Xatdan', 'Doʻstning fleshkasidan'], 1, 'Repozitoriy paketlari tekshirilgan va imzolangan.'),
      ],
    },
    {
      id: 'apt-install',
      title: 'Oʻrnatish, yangilash, oʻchirish',
      lead: 'Dastur oʻrnatish — bitta buyruq. Aynan nima sodir boʻlayotganini tushunish va dasturni oʻzingizdan keyin olib tashlay bilish muhim.',
      model: [
        '`sudo apt install paket` paketni va u bogʻliq boʻlgan hamma narsani yuklab oladi va oʻrnatadi. Bir nechtasini birdaniga yozish mumkin: `sudo apt install tree htop`. `-y` kaliti tasdiqlash soʻroviga «ha» deb javob beradi.',
        '`sudo apt upgrade` oʻrnatilgan **barcha** paketlarni roʻyxatdagi versiyalargacha yangilaydi (shuning uchun undan oldin `apt update` bajariladi). Odatiy tartib: `sudo apt update && sudo apt upgrade`.',
        '`sudo apt remove paket` dasturni oʻchiradi, uning sozlamalarini qoldiradi. `sudo apt purge paket` — sozlamalari bilan birga. `sudo apt autoremove` endi hech kimga kerak boʻlmagan bogʻliqliklarni olib tashlaydi.',
        'Agar buyruq oʻrnatilmagan boʻlsa, Ubuntu koʻpincha maslahat beradi: «Command \'tree\' not found, but can be installed with: sudo apt install tree». Bu xabar — tayyor retsept.',
      ],
      syntax: { synopsis: 'sudo apt install|remove|purge paket   sudo apt upgrade   sudo apt autoremove', options: [['install', 'oʻrnatish (bogʻliqliklari bilan)', 'dastur kerak'], ['remove', 'oʻchirish, sozlamalarni qoldirish', 'balki qaytarsiz'], ['purge', 'sozlamalari bilan oʻchirish', 'butunlay'], ['upgrade', 'oʻrnatilganlarning hammasini yangilash', 'muntazam'], ['autoremove', 'keraksiz bogʻliqliklarni olib tashlash', 'tozalash']] },
      examples: [
        { title: 'Buyruq yoʻq, maslahat bor', cmd: 'tree projects', out: "Command 'tree' not found, but can be installed with:", note: 'Ubuntu qaysi paketni oʻrnatish kerakligini aytadi.' },
        { title: 'Oʻrnatish', cmd: 'sudo apt install tree', out: 'The following NEW packages will be installed:', note: 'Yuklab olish, ochish (Unpacking) va sozlash (Setting up).' },
      ],
      confuse: [
        { a: ['apt remove', 'dastur oʻchirildi, sozlamalar qoldi'], b: ['apt purge', 'hammasi, sozlamalar ham oʻchirildi'], rule: 'purge — «butunlay tozalash».' },
        { a: ['apt upgrade', 'dasturlarni yangilash'], b: ['apt update', 'roʻyxatni yangilash'], rule: 'update && upgrade.' },
      ],
      errors: [{ msg: 'are you root?', why: 'sudo yozishni unutdingiz.' }, { msg: 'Could not get lock /var/lib/dpkg/lock-frontend', why: 'Boshqa oʻrnatish hali davom etyapti. Kuting.' }],
      quiz: [
        { q: 'Oʻrnatilgan barcha dasturlarni qanday yangilash mumkin?', options: ['sudo apt update', 'sudo apt update && sudo apt upgrade', 'sudo apt install all', 'apt show'], answer: 1, why: 'Avval roʻyxat, keyin dasturlar.' },
        { q: 'purge remove dan nimasi bilan farq qiladi?', options: ['Hech nimasi bilan', 'purge sozlamalarni ham oʻchiradi', 'purge tezroq', 'remove sozlamalarni oʻchiradi'], answer: 1, why: 'remove konfiguratsiyani qoldiradi.' },
      ],
      tasks: [
        term('s14-2-1', 'repeat', 'tree paketini oʻrnating va u bilan projects katalogining daraxtini koʻrsating.', { checks: [{ pkg: 'tree' }, { out: '2 directories, 5 files' }], hints: ['sudo apt install tree', 'tree projects'], solution: ['sudo apt install tree', 'tree projects'] }),
        term('s14-2-2', 'fix', 'Oʻrnatish oʻtmayapti. Buyruqni tuzating.', { broken: 'apt install htop', checks: [{ pkg: 'htop' }], hints: ['Oʻrnatish uchun root huquqlari kerak.'], solution: ['sudo apt install htop'] }),
        term('s14-2-3', 'do', 'Bitta buyruq bilan ikkita paketni oʻrnating: cowsay va figlet. Keyin figlet salom ni chiqaring.', { checks: [{ pkg: 'cowsay' }, { pkg: 'figlet' }, { cmd: '^\\s*figlet\\b' }], hints: ['sudo apt install cowsay figlet'], solution: ['sudo apt install cowsay figlet', 'figlet salom'] }),
        pick('s14-2-4', 'choose', 'Siz cowsay dan boshqa foydalanmaysiz va ham dasturni, ham uning sozlamalarini olib tashlamoqchisiz. Nimani tanlaysiz?', ['apt remove', 'apt purge', 'apt autoremove', 'rm /usr/games/cowsay'], 1, 'purge sozlamalarni ham oʻchiradi.'),
        term('s14-2-5', 'do', 'tree paketi allaqachon oʻrnatilgan. Uni oʻchiring.', { pkgs: ['tree'], checks: [{ cmd: 'sudo\\s+apt(-get)?\\s+(remove|purge)\\s+tree' }, { out: 'Removing tree' }], hints: ['sudo apt remove tree'], solution: ['sudo apt remove tree'] }),
        term('s14-2-6', 'do', 'Paketlar roʻyxatini va darhol barcha dasturlarni bitta satrda yangilang (&& orqali).', { checks: [{ cmd: 'apt\\s+update\\s*&&\\s*sudo\\s+apt\\s+upgrade' }, { out: 'Calculating upgrade... Done' }], hints: ['sudo apt update && sudo apt upgrade'], solution: ['sudo apt update && sudo apt upgrade'] }),
        pick('s14-2-7', 'predict', 'tree paketi oʻrnatilmagan. Buyruq nimani chiqaradi?', ['Kataloglar daraxtini', "Command 'tree' not found, but can be installed with: sudo apt install tree", 'Permission denied', 'Hech narsa'], 1, 'Ubuntu paketni aytadi.', 'tree'),
        term('s14-2-8', 'do', 'rsync buyrugʻi topilmadi. Tizim maslahatini oʻqing va kerakli paketni oʻrnating, keyin rsync --version ni tekshiring.', { checks: [{ pkg: 'rsync' }, { out: 'rsync\\s+version' }], hints: ['rsync ni ishga tushiring: tizim paketni aytadi.'], solution: ['sudo apt install rsync', 'rsync --version'] }),
        pick('s14-2-9', 'choose', 'Bir nechta dasturni oʻchirgandan keyin keraksiz bogʻliqliklar qoldi. Qanday olib tashlash mumkin?', ['sudo apt clean', 'sudo apt autoremove', 'sudo apt purge all', 'rm -rf /usr/lib'], 1, 'autoremove egasiz qolgan bogʻliqliklarni olib tashlaydi.'),
      ],
    },
    {
      id: 'dpkg-query',
      title: 'Nima oʻrnatilgan: dpkg -l, dpkg -L, dpkg -S',
      lead: 'Baʼzan «qayerdan olish» emas, «nima allaqachon turibdi» ni bilish kerak boʻladi: qaysi versiya, paket qanday fayllar keltirdi, dastur qayerdan paydo boʻldi.',
      model: [
        '`dpkg -l` — oʻrnatilgan barcha paketlar jadval koʻrinishida; `dpkg -l nom` — bitta paket. Boshidagi **ii** harflari «oʻrnatilishi kerak — oʻrnatilgan» degani.',
        '`dpkg -L paket` — paket oʻrnatgan fayllar roʻyxati: dastur, uning maʼlumotnomasi, sozlamalari qayerda turibdi.',
        '`dpkg -S yoʻl` — teskari savol: **fayl qaysi paketga tegishli**. Masalan, `dpkg -S /usr/bin/ls` → coreutils.',
        'Qisqa roʻyxat uchun `apt list --installed` bor. `which dastur` esa fayl yoʻlini aytadi, uni keyin dpkg -S ga berish qulay.',
      ],
      syntax: { synopsis: 'dpkg -l [paket]   dpkg -L paket   dpkg -S fayl   apt list --installed', options: [['dpkg -l', 'oʻrnatilganlar roʻyxati', 'nima turibdi'], ['dpkg -L', 'paket fayllari', 'dastur qayerga joylashdi'], ['dpkg -S', 'faylning paketi', 'bu dastur qayerdan'], ['apt list --installed', 'qisqa roʻyxat', 'umumiy koʻrinish']] },
      examples: [
        { title: 'Kimning fayli', cmd: 'dpkg -S /usr/bin/ls', out: 'coreutils: /usr/bin/ls', note: 'ls coreutils paketiga cp, mv va boshqalar bilan birga kiradi.' },
        { title: 'Oʻrnatilganlar', cmd: 'dpkg -l | head -8', out: 'Desired=Unknown/Install/Remove/Purge/Hold', note: 'Satr boshidagi ii — paket oʻrnatilgan.' },
      ],
      confuse: [
        { a: ['dpkg -L paket', 'shu paketning fayllari'], b: ['dpkg -S fayl', 'shu faylning paketi'], rule: 'L — List, S — Search.' },
      ],
      errors: [{ msg: 'dpkg-query: no path found matching pattern', why: 'Fayl hech bir paketga tegishli emas (qoʻlda yaratilgan).' }],
      quiz: [{ q: '/usr/bin/ls ni qaysi paket oʻrnatganini qanday bilish mumkin?', options: ['dpkg -L ls', 'dpkg -S /usr/bin/ls', 'apt show ls', 'which ls'], answer: 1, why: 'dpkg -S fayl egasini qidiradi.' }],
      tasks: [
        term('s14-3-1', 'repeat', '/usr/bin/ls qaysi paketga tegishli ekanligini aniqlang.', { checks: [{ cmd: 'dpkg\\s+-S' }, { out: '^coreutils: /usr/bin/ls$' }], hints: ['dpkg -S /usr/bin/ls'], solution: ['dpkg -S /usr/bin/ls'] }),
        term('s14-3-2', 'do', 'Oʻrnatilgan dastlabki 10 ta paketni chiqaring.', { checks: [{ cmd: 'dpkg\\s+-l\\s*\\|\\s*head|apt\\s+list\\s+--installed\\s*\\|\\s*head' }], hints: ['dpkg -l | head'], solution: ['dpkg -l | head'] }),
        term('s14-3-3', 'do', 'curl paketi oʻrnatilganligini tekshiring (ii satri).', { checks: [{ cmd: 'dpkg\\s+-l\\s+curl|apt\\s+list\\s+--installed' }, { out: '^ii\\s+curl' }], hints: ['dpkg -l curl'], solution: ['dpkg -l curl'] }),
        term('s14-3-4', 'do', 'coreutils paketi oʻrnatgan dastlabki 5 ta faylni koʻrsating.', { checks: [{ cmd: 'dpkg\\s+-L\\s+coreutils' }, { out: '^/usr/bin' }], hints: ['dpkg -L coreutils | head -5'], solution: ['dpkg -L coreutils | head -5'] }),
        pick('s14-3-5', 'choose', 'Tizimda grep dasturi qayerdan paydo boʻlganini bilish kerak. Qaysi buyruqlar?', ['which grep, keyin dpkg -S shu yoʻl', 'apt search grep', 'grep --help', 'dpkg -L grep'], 0, 'which yoʻlni beradi, dpkg -S — paketni.'),
        term('s14-3-6', 'do', 'cp dasturi qaysi paketga tegishli ekanligini yoʻlni qoʻlda yozmasdan aniqlang ($(which cp) oʻrniga qoʻyish).', { checks: [{ cmd: 'dpkg\\s+-S\\s+\\$\\(which\\s+cp\\)' }, { out: '^coreutils: /usr/bin/cp$' }], hints: ['dpkg -S $(which cp)'], solution: ['dpkg -S $(which cp)'] }),
        pick('s14-3-7', 'predict', 'dpkg -l satri boshidagi ii harflari nimani anglatadi?', ['Paket shikastlangan', 'Paket oʻrnatilgan', 'Paket oʻchirilgan', 'Yangilanish bor'], 1, 'Istalgan holat: install, joriy holat: installed.'),
        term('s14-3-8', 'do', 'Nechta paket oʻrnatilgan deb belgilanganini sanang (ii bilan boshlanadigan satrlar).', { checks: [{ cmd: "dpkg\\s+-l\\s*\\|\\s*grep\\s+(-c\\s+)?['\"]?\\^ii" }, { last: '^\\d+$' }], hints: ["dpkg -l | grep -c '^ii'"], solution: ["dpkg -l | grep -c '^ii'"] }),
      ],
    },
  ],
  scenario: {
    title: 'Kompyuterni ishga tayyorlash',
    intro: 'Yangi kompyuter: tizimni yangilang, kerakli utilitalarni oʻrnating va ular joyida ekanligini tekshiring.',
    files: {},
    steps: [
      { goal: 'Paketlar roʻyxatini va oʻrnatilgan dasturlarni yangilang.', checks: [{ cmd: 'apt\\s+update' }, { cmd: 'apt\\s+upgrade' }], hint: 'sudo apt update && sudo apt upgrade', solution: ['sudo apt update && sudo apt upgrade'] },
      { goal: 'tree va htop ni bitta buyruq bilan oʻrnating.', checks: [{ pkg: 'tree' }, { pkg: 'htop' }], hint: 'sudo apt install tree htop', solution: ['sudo apt install tree htop'] },
      { goal: 'dpkg orqali tree oʻrnatilganiga ishonch hosil qiling.', checks: [{ out: '^ii\\s+tree' }], hint: 'dpkg -l tree', solution: ['dpkg -l tree'] },
      { goal: '/usr/bin/htop fayli qaysi paketga tegishli ekanligini aniqlang.', checks: [{ out: '^htop: /usr/bin/htop$' }], hint: 'dpkg -S /usr/bin/htop', solution: ['dpkg -S /usr/bin/htop'] },
    ],
  },
}
