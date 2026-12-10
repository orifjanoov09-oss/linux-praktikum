import type { Chapter } from '../types'
import { term, pick, BOOK } from './kit'

export const ch15: Chapter = {
  id: 15, book: 'shotts', title: 'Axborot tashuvchilar', ref: { url: BOOK },
  summary: 'Disklar va boʻlimlar, yagona kataloglar daraxti, mount va umount, disklardagi joy (df, du), formatlash (mkfs), tekshirish (fsck), obrazlar (dd) va nazorat yigʻindilari.',
  topics: [
    {
      id: 'mount',
      title: 'Qurilmalar va montaj qilish',
      lead: 'Linuxda «D: disk» yoʻq. Hammasi — / dan boshlanadigan bitta daraxt, fleshkalar va disklar esa uning biror katalogiga biriktiriladi (montaj qilinadi).',
      model: [
        'Disklar — `/dev` dagi qurilma-fayllar: birinchi disk **sda**, ikkinchisi **sdb** va hokazo; ulardagi boʻlimlar — **sda1**, **sda2**, **sdb1**. Oʻquv terminalidagi fleshka — bitta `/dev/sdb1` boʻlimli `/dev/sdb`.',
        '`lsblk` disklar va boʻlimlarni daraxt koʻrinishida hamda ular qayerga montaj qilinganini koʻrsatadi (MOUNTPOINTS ustuni). `lsblk -f` fayl tizimi, yorliq va UUID ni qoʻshadi.',
        '**Montaj qilish** — boʻlimning fayl tizimini katalogga (**montaj nuqtasiga**) biriktirish: `sudo mount /dev/sdb1 /mnt/flash`. Shundan keyin fleshka tarkibi /mnt/flash da koʻrinadi. `mount` argumentsiz — montaj qilingan hamma narsa roʻyxati.',
        'Fleshkani chiqarishdan oldin uni **demontaj qilinadi**: `sudo umount /mnt/flash` — tizim keshdagi maʼlumotlarni yozib tugatadi. Agar siz /mnt/flash ichida tursangiz, «target is busy» chiqadi: avval chiqib oling (`cd`). Eʼtibor bering: buyruq **umount** deb yoziladi, n harfisiz.',
        'Yuklashda nima montaj qilinishi `/etc/fstab` da yozilgan. Boʻlimning UUID va turini bilish uchun `sudo blkid` bor.',
      ],
      syntax: { synopsis: 'lsblk [-f]   sudo mount qurilma katalog   sudo umount katalog   mount', options: [['lsblk', 'disklar va boʻlimlar', 'nima ulangan'], ['lsblk -f', 'FT turi va yorligʻi bilan', 'fleshkada nima bor'], ['sudo mount /dev/sdb1 /mnt/flash', 'boʻlimni ulash', 'fleshkani ochish'], ['sudo umount /mnt/flash', 'uzish', 'chiqarishdan oldin'], ['mount | grep sdb', 'montaj qilinganmi', 'tekshirish']] },
      examples: [
        { title: 'Disklar va boʻlimlar', cmd: 'lsblk', out: 'NAME MAJ:MIN RM SIZE RO TYPE MOUNTPOINTS', note: 'sdb — fleshka (RM=1, olinadigan), sdb1 ning hozircha montaj nuqtasi yoʻq.' },
        { title: 'Nima qayerga montaj qilingan', cmd: 'mount | head -3', out: 'sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime)', note: 'Qurilma on katalog type fayl_tizimi (parametrlar).' },
        { title: 'Qurilma fayllari', cmd: 'ls /dev/sd*', out: '/dev/sda /dev/sda1 /dev/sda2 /dev/sdb /dev/sdb1', note: 'Disklar va boʻlimlar — /dev dagi fayllar.' },
      ],
      confuse: [
        { a: ['/dev/sdb', 'butun disk (fleshkaning oʻzi)'], b: ['/dev/sdb1', 'undagi boʻlim: montaj qilinadigani shu'], rule: 'Raqamli boʻlim montaj qilinadi.' },
        { a: ['umount', 'toʻgʻri'], b: ['unmount', 'bunday buyruq yoʻq'], rule: 'u-mount.' },
      ],
      errors: [{ msg: 'mount: only root can do that', why: 'Montaj qilish tizimni oʻzgartiradi, sudo kerak.' }, { msg: 'umount: /mnt/flash: target is busy.', why: 'Kimdir (koʻpincha oʻzingiz) shu katalogda turibdi. Chiqing: cd.' }, { msg: 'mount point does not exist', why: 'Katalog yoʻq. Yarating: sudo mkdir -p /mnt/flash.' }],
      quiz: [
        { q: 'Fleshkani chiqarishdan oldin nega demontaj qilinadi?', options: ['Qonun shuni talab qiladi', 'Keshdagi maʼlumotlar yozib boʻlinishi va fayllar buzilmasligi uchun', 'Uni tozalash uchun', 'Shart emas'], answer: 1, why: 'Yozish koʻpincha kechiktiriladi.' },
        { q: 'Montaj nuqtasi nima?', options: ['Qurilma fayli', 'Boʻlim tarkibi koʻrinadigan katalog', 'Boʻlim raqami', 'Disk yorligʻi'], answer: 1, why: 'Masalan, /mnt/flash.' },
      ],
      tasks: [
        term('s15-1-1', 'repeat', 'lsblk buyrugʻi bilan disklar va boʻlimlarni koʻrsating.', { checks: [{ cmd: '^\\s*lsblk' }, { out: 'sdb1' }], hints: ['lsblk'], solution: ['lsblk'] }),
        term('s15-1-2', 'do', 'Fleshkaning /dev/sdb1 boʻlimini /mnt/flash ga montaj qiling va uning tarkibini koʻring.', { checks: [{ cmd: 'mount\\s+/dev/sdb1\\s+/mnt/flash' }, { out: 'readme\\.txt' }], hints: ['sudo mount /dev/sdb1 /mnt/flash', 'ls /mnt/flash'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'ls /mnt/flash'] }),
        term('s15-1-3', 'fix', 'Buyruq fleshkani montaj qilishi kerak, lekin xato beryapti. Tuzating.', { broken: 'mount /dev/sdb1 /mnt/flash', checks: [{ cmd: 'sudo\\s+mount\\s+/dev/sdb1' }, { out: '^/dev/sdb1\\s+on\\s+/mnt/flash|readme' }], hints: ['Root huquqlari kerak. Keyin ls /mnt/flash ni tekshiring.'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'ls /mnt/flash'] }),
        pick('s15-1-4', 'predict', 'Siz /mnt/flash da turibsiz. sudo umount /mnt/flash nima deb javob beradi?', ['Demontaj qiladi', 'target is busy', 'not mounted', 'Permission denied'], 1, 'Katalogni sizning shellingiz band qilgan.'),
        term('s15-1-5', 'do', 'Fleshka montaj qilingan, siz esa uning ichida turibsiz. Uni toʻgʻri demontaj qiling.', { cwd: '/home/learner', checks: [{ cmd: 'umount' }, { cmd: '^\\s*cd' }, { file: '/mnt/flash/readme.txt', exists: false }], hints: ['Avval cd, keyin sudo umount /mnt/flash. lsblk ni tekshiring.'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'cd /mnt/flash', 'cd', 'sudo umount /mnt/flash', 'lsblk'] }),
        pick('s15-1-6', 'choose', 'Fleshkaning fayl tizimi va yorligʻini bilish uchun qaysi buyruqdan foydalanish kerak?', ['lsblk -f', 'df', 'mount -l', 'ls /dev'], 0, '-f — filesystems.'),
        term('s15-1-7', 'do', '/dev/sdb1 boʻlimining yorligʻi (LABEL) va fayl tizimi turini aniqlang.', { checks: [{ cmd: 'blkid|lsblk\\s+-f' }, { out: 'FLASH' }, { out: 'vfat' }], hints: ['lsblk -f yoki sudo blkid /dev/sdb1'], solution: ['lsblk -f'] }),
        term('s15-1-8', 'do', 'Fleshkani montaj qiling va unga Documents/report.txt ni nusxalang (root montaj qilgan vfat ga faqat root yoza oladi).', { checks: [{ cmd: 'mount\\s+/dev/sdb1' }, { file: '/mnt/flash/report.txt', exists: true }], hints: ['sudo mount …; sudo cp Documents/report.txt /mnt/flash/'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo cp Documents/report.txt /mnt/flash/'] }),
        pick('s15-1-9', 'choose', 'Yuklashda qaysi boʻlimlarni montaj qilish kerakligi qayerda yozilgan?', ['/etc/passwd', '/etc/fstab', '/dev/sda', '~/.bashrc'], 1, 'fstab — file systems table.'),
      ],
    },
    {
      id: 'space',
      title: 'Boʻsh joy: df va du',
      lead: '«Disk toʻlib qoldi» — serverlarning tez-tez uchraydigan muammosi. Ikkita buyruq ikkita savolga javob beradi: qancha boʻsh va hammasini kim egalladi.',
      model: [
        '`df -h` (disk free) — **montaj qilingan fayl tizimlaridagi** (qisqacha FT) boʻsh joy: hajmi, band, boʻsh, foiz, qayerga montaj qilingan. `-h` — tushunarli birliklarda (K, M, G). `df -h katalog` — faqat katalog turgan FT. `-T` FT turini qoʻshadi.',
        '`du` (disk usage) — **fayllar va kataloglar** qancha joy egallashi. `du -sh katalog` — natija bir satrda. `du -h --max-depth=1` — birinchi daraja ichki kataloglari boʻyicha.',
        'Eng «semiz»larini topish: `du -sh * | sort -h` — insoncha saralangan hajmlar (`sort -h` K, M, G ni tushunadi). Eng kattalari pastda.',
        '`free -h` — operativ xotira uchun xuddi shu: jami qancha, band va mavjud (available).',
      ],
      syntax: { synopsis: 'df -h [katalog]   du -sh yoʻl   du -sh * | sort -h   free -h', options: [['df -h', 'FT dagi joy', 'qancha boʻsh'], ['df -hT', 'FT turi bilan', 'ext4 yoki vfat'], ['du -sh dir', 'katalog hajmi', 'qancha ogʻirlik qiladi'], ['du -sh * | sort -h', 'kim hammadan katta', 'tozalash'], ['free -h', 'operativ xotira', 'RAM yetarlimi']] },
      examples: [
        { title: 'Ildizdagi joy', cmd: 'df -h /', out: '/dev/sda2 49G 12G 35G 26% /', note: 'Ildiz FT 26% band.' },
        { title: 'Kim hammadan katta', cmd: 'du -sh * | sort -h', out: '4K\tMusic', note: 'Eng katta katalog roʻyxat oxirida.' },
        { title: 'Xotira', cmd: 'free -h', out: 'total used free shared buff/cache available', note: 'available ga qarang.' },
      ],
      confuse: [
        { a: ['df', 'fayl tizimlarida boʻsh joy'], b: ['du', 'fayllar qancha joy egallashi'], rule: 'df — free, du — usage.' },
        { a: ['sort -n', 'sonlar: 4K < 12M notoʻgʻri'], b: ['sort -h', 'K, M, G ni tushunadi'], rule: 'du natijasi uchun — sort -h.' },
      ],
      errors: [{ msg: 'No space left on device', why: 'FT toʻlgan: qaysi biri ekanligini df -h topadi, nima band qilganini du -sh * | sort -h.' }],
      quiz: [{ q: 'Katalog hajmini bir satrda qanday bilish mumkin?', options: ['df -h dir', 'du -sh dir', 'ls -l dir', 'free dir'], answer: 1, why: 's — summary, h — human.' }],
      tasks: [
        term('s15-2-1', 'repeat', 'Barcha fayl tizimlaridagi boʻsh joyni tushunarli birliklarda koʻrsating.', { checks: [{ cmd: 'df\\s+-h' }, { out: '/dev/sda2' }], hints: ['df -h'], solution: ['df -h'] }),
        term('s15-2-2', 'do', 'projects katalogi jami qancha joy egallashini bilib oling (bir satrda).', { checks: [{ cmd: 'du\\s+-sh\\s+projects' }, { last: '^32K\\s+projects$' }], hints: ['du -sh projects'], solution: ['du -sh projects'] }),
        term('s15-2-3', 'do', 'Uy katalogidagi barcha kataloglar hajmini kichigidan kattasiga saralab chiqaring.', { checks: [{ cmd: 'du\\s+-sh\\s+\\*\\s*\\|\\s*sort\\s+-h' }, { last: 'projects$' }], hints: ['du -sh * | sort -h'], solution: ['du -sh * | sort -h'] }),
        pick('s15-2-4', 'choose', 'Server «No space left on device» deb yozyapti. Nimadan boshlash kerak?', ['free -h', 'df -h', 'du -sh /', 'lsblk'], 1, 'Avval qaysi FT toʻlganini tushunish kerak.'),
        term('s15-2-5', 'do', 'Uy katalogingiz qaysi fayl tizimida turganini va unda qancha joy boʻshligini koʻrsating.', { checks: [{ cmd: 'df\\s+(-h\\s+)?(~|\\.|/home/learner|\\$HOME)' }, { last: '/dev/sda2' }], hints: ['df -h ~'], solution: ['df -h ~'] }),
        term('s15-2-6', 'do', 'Fleshkani montaj qiling va barcha FT dagi joyni ularning turlari bilan koʻrsating.', { checks: [{ cmd: 'df\\s+-(hT|Th)|df\\s+-T' }, { out: '/dev/sdb1\\s+vfat' }], hints: ['sudo mount /dev/sdb1 /mnt/flash; df -hT'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'df -hT'] }),
        pick('s15-2-7', 'predict', 'du -sh natijasini saralash uchun nega sort -n emas, sort -h ishlatiladi?', ['sort -n sekinroq', 'sort -n K, M, G ni tushunmaydi va 12M ni 900K dan oldinga qoʻyadi', 'sort -h nom boʻyicha saralaydi', 'Farqi yoʻq'], 1, '-h — human-numeric.'),
        term('s15-2-8', 'do', 'Qancha operativ xotira mavjudligini tushunarli birliklarda koʻrsating.', { checks: [{ cmd: 'free\\s+-h' }, { out: 'available' }], hints: ['free -h'], solution: ['free -h'] }),
        term('s15-2-9', 'do', 'Joriy katalogning ichki kataloglari hajmini faqat birinchi daraja boʻyicha koʻrsating.', { checks: [{ cmd: 'du\\s+.*--max-depth=1|du\\s+.*-d\\s*1' }, { out: '\\./projects' }], hints: ['du -h --max-depth=1'], solution: ['du -h --max-depth=1'] }),
      ],
    },
    {
      id: 'mkfs-dd',
      title: 'Formatlash, tekshirish, obrazlar, nazorat yigʻindilari',
      lead: 'Fleshkani Linux uchun tayyorlash, xatolarga tekshirish, uning toʻliq nusxasini olish va faylning buzilmaganiga ishonch hosil qilish — tashuvchilar bilan ishlashning toʻrt koʻnikmasi.',
      model: [
        '**Formatlash** boʻlimda yangi fayl tizimini yaratadi va **hammasini oʻchiradi**. `sudo mkfs.ext4 /dev/sdb1` — Linux FT si; `sudo mkfs.vfat /dev/sdb1` — Windows va fotoapparatlar tushunadigan FAT. Yorliq: ext4 uchun `-L NOM`, vfat uchun `-n NOM`. Boʻlim oldin **demontaj qilinadi**.',
        '`sudo fsck /dev/sdb1` FT ni tekshiradi va xatolarni tuzatadi. Bu ham faqat **demontaj qilingan** boʻlimda.',
        '`dd` maʼlumotlarni bloklab nusxalaydi: `sudo dd if=/dev/sdb of=flash.img bs=4M` — butun fleshkaning fayldagi obrazi (if — qayerdan, of — qayerga, bs — blok hajmi). of= dagi xato diskni oʻchirib yuborishi mumkin, shuning uchun dd ni «disk destroyer» deb atashgan. `dd if=/dev/zero of=fayl bs=1M count=10` kerakli hajmdagi nollardan iborat fayl yaratadi.',
        '**Nazorat yigʻindisi** — faylning «barmoq izi». `md5sum fayl` yoki ishonchliroq `sha256sum fayl`. Bir bayt oʻzgarsa ham yigʻindi oʻzgaradi. Yuklab olingan obrazlar va nusxalar shunday tekshiriladi.',
      ],
      syntax: { synopsis: 'sudo mkfs.ext4 [-L yorliq] boʻlim   sudo fsck boʻlim   dd if=qayerdan of=qayerga bs=N [count=N]   sha256sum fayl', options: [['mkfs.ext4 / mkfs.vfat', 'FT yaratish (hammasini oʻchiradi)', 'yangi fleshka'], ['fsck', 'tekshirish va tuzatish', 'FT xatolari'], ['dd if=/dev/sdb of=x.img', 'disk obrazi', 'toʻliq zaxira nusxa'], ['sha256sum', 'nazorat yigʻindisi', 'fayl oʻzgarmadimi?']] },
      examples: [
        { title: 'Nazorat yigʻindisi', cmd: 'md5sum Documents/notes.txt', out: '3a6d4b71270b4ce2d92857ff7e56e958 Documents/notes.txt', note: 'Yigʻindi va fayl nomi.' },
        { title: 'Nollardan iborat fayl', cmd: 'dd if=/dev/zero of=zero.bin bs=1K count=4', out: '4+0 records in', note: 'Har biri 1 KB boʻlgan toʻrtta blok. dd yakunni xatolar oqimiga yozadi.' },
      ],
      confuse: [
        { a: ['mkfs', 'yangi FT: maʼlumotlar oʻchirilgan'], b: ['fsck', 'FT ni tekshirish: maʼlumotlar saqlanadi'], rule: 'mkfs faqat toza fleshka uchun.' },
        { a: ['if=', 'input file — qayerdan'], b: ['of=', 'output file — qayerga'], rule: 'Adashtirsangiz, manbani ustidan yozib yuborasiz.' },
      ],
      errors: [{ msg: 'contains a mounted filesystem', why: 'Avval sudo umount.' }, { msg: 'Permission denied while trying to open', why: 'sudo kerak.' }],
      quiz: [
        { q: 'mkfs.ext4 boʻlimdagi fayllarni nima qiladi?', options: ['Saqlab qoladi', 'Oʻchiradi', 'Siqadi', 'Tekshiradi'], answer: 1, why: 'Yangi boʻsh FT yaratiladi.' },
        { q: 'Yuklab olingan obraz shikastlanmaganiga qanday ishonch hosil qilish mumkin?', options: ['ls -l', 'sha256sum ni eʼlon qilinganiga solishtirish', 'file obraz', 'du -sh'], answer: 1, why: 'Yigʻindi istalgan baytdan oʻzgaradi.' },
      ],
      tasks: [
        term('s15-3-1', 'repeat', 'Documents/notes.txt faylining sha256 yigʻindisini hisoblang.', { checks: [{ cmd: 'sha256sum' }, { out: '^3a6d4b71270b4ce2' }], hints: ['sha256sum Documents/notes.txt'], solution: ['sha256sum Documents/notes.txt'] }),
        term('s15-3-2', 'do', 'Fleshka /dev/sdb1 ni BACKUP yorligʻi bilan ext4 ga formatlang.', { checks: [{ cmd: 'mkfs(\\.ext4|\\s+-t\\s+ext4)' }, { out: 'Writing superblocks' }, { cmd: '-L\\s+BACKUP' }], hints: ['sudo mkfs.ext4 -L BACKUP /dev/sdb1'], solution: ['sudo mkfs.ext4 -L BACKUP /dev/sdb1'] }),
        term('s15-3-3', 'fix', 'Fleshka montaj qilingan va formatlash rad etilyapti. Amallar tartibini tuzating va uni vfat ga formatlang.', { broken: 'sudo mount /dev/sdb1 /mnt/flash; sudo mkfs.vfat /dev/sdb1', checks: [{ cmd: 'umount' }, { out: '^mkfs\\.fat' }], hints: ['Avval sudo umount /mnt/flash.'], solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo umount /mnt/flash', 'sudo mkfs.vfat /dev/sdb1'] }),
        term('s15-3-4', 'do', 'Fleshkaning fayl tizimini xatolarga tekshiring.', { checks: [{ cmd: 'fsck\\s+/dev/sdb1' }, { out: '/dev/sdb1: \\d+ files' }], hints: ['sudo fsck /dev/sdb1 (fleshka montaj qilingan boʻlmasligi kerak).'], solution: ['sudo fsck /dev/sdb1'] }),
        pick('s15-3-5', 'predict', 'Obraz olish buyrugʻida if va of ni adashtirsangiz nima boʻladi?', ['Hech narsa', 'Fayl tarkibi fleshka ustidan yoziladi', 'Sintaksis xatosi', 'dd tasdiqlashni soʻraydi'], 1, 'dd qayta soʻramaydi.', 'dd if=flash.img of=/dev/sdb'),
        term('s15-3-6', 'do', 'Butun /dev/sdb fleshkasining obrazini 4M li bloklar bilan flash.img fayliga oling.', { checks: [{ cmd: 'dd\\s+if=/dev/sdb\\s+of=flash\\.img' }, { file: '/home/learner/flash.img', exists: true }], hints: ['sudo dd if=/dev/sdb of=flash.img bs=4M'], solution: ['sudo dd if=/dev/sdb of=flash.img bs=4M'] }),
        term('s15-3-7', 'do', 'Nollardan iborat 8 KB hajmli blank.bin faylini yarating (1K li bloklar).', { checks: [{ cmd: 'dd\\s+if=/dev/zero' }, { out: '^8192 bytes' }], hints: ['dd if=/dev/zero of=blank.bin bs=1K count=8'], solution: ['dd if=/dev/zero of=blank.bin bs=1K count=8'] }),
        term('s15-3-8', 'do', 'Documents/notes.txt ni notes.bak ga nusxalang va nusxa mos kelishini isbotlang: ikkala faylning md5 yigʻindilarini bitta buyruq bilan chiqaring.', { checks: [{ file: '/home/learner/notes.bak', exists: true }, { cmd: 'md5sum\\s+\\S+\\s+\\S+|sha256sum\\s+\\S+\\s+\\S+' }, { out: 'notes\\.bak$' }], hints: ['md5sum Documents/notes.txt notes.bak'], solution: ['cp Documents/notes.txt notes.bak', 'md5sum Documents/notes.txt notes.bak'] }),
        pick('s15-3-9', 'choose', 'Fleshkani Windowsda va fotoapparatda oʻqish kerak. Qaysi FT ni tanlash kerak?', ['ext4', 'vfat', 'swap', 'tmpfs'], 1, 'FAT ni deyarli barcha qurilmalar tushunadi.'),
      ],
    },
  ],
  scenario: {
    title: 'Arxivni fleshkaga koʻchirish',
    intro: 'Fleshkani Linux arxivi uchun tayyorlash va unga hisobotlarni koʻchirish kerak.',
    files: {},
    steps: [
      { goal: 'Fleshka (sdb1) tizimda koʻrinishini va unda qanday FT borligini tekshiring.', checks: [{ cmd: 'lsblk|blkid' }, { out: 'sdb1' }], hint: 'lsblk -f', solution: ['lsblk -f'] },
      { goal: 'Uni ARCHIVE yorligʻi bilan ext4 ga formatlang.', checks: [{ out: 'Writing superblocks' }, { cmd: '-L\\s+ARCHIVE' }], hint: 'sudo mkfs.ext4 -L ARCHIVE /dev/sdb1', solution: ['sudo mkfs.ext4 -L ARCHIVE /dev/sdb1'] },
      { goal: 'Uni /mnt/flash ga montaj qiling va Documents katalogini toʻliq nusxalang.', checks: [{ file: '/mnt/flash/Documents/report.txt', exists: true }], hint: 'sudo mount …; sudo cp -r Documents /mnt/flash/', solution: ['sudo mount /dev/sdb1 /mnt/flash', 'sudo cp -r Documents /mnt/flash/'] },
      { goal: 'Documents/report.txt asl nusxasi va koʻchirilgan nusxasining nazorat yigʻindilarini solishtiring.', checks: [{ cmd: '(md5|sha256)sum\\s+.*report\\.txt\\s+.*report\\.txt' }], hint: 'md5sum Documents/report.txt /mnt/flash/Documents/report.txt', solution: ['md5sum Documents/report.txt /mnt/flash/Documents/report.txt'] },
      { goal: 'Fleshkani xavfsiz demontaj qiling.', checks: [{ cmd: 'umount' }, { file: '/mnt/flash/Documents', exists: false }], hint: 'sudo umount /mnt/flash', solution: ['sudo umount /mnt/flash'] },
    ],
  },
}
