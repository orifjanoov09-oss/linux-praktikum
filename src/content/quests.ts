import type { FsSpec } from '../engine/vfs'
import type { Check, ExamScene } from './types'
import type { Lang } from '../i18n'

/** Story missions. Files, checks and solutions are shared by both languages; only the words differ. */
type Text = [ru: string, uz: string]
interface Step { goal: Text; hint: Text; checks: Check[]; solution: string[] }
interface Quest { id: string; title: Text; intro: Text; files: FsSpec; steps: Step[] }
export interface LocalQuest { id: string; title: string; intro: string; scene: ExamScene }

const H = '/home/learner'
const step = (goal: Text, hint: Text, checks: Check[], ...solution: string[]): Step => ({ goal, hint, checks, solution })
const lines = (...l: string[]) => l.join('\n') + '\n'

const QUESTS: Quest[] = [
  {
    id: 'quest-server',
    title: ['Сервер упал', 'Server ishdan chiqdi'],
    intro: ['Ночь, сайт не открывается, а вы дежурный. Найдите причину в журналах и верните сервер к жизни.', 'Tun, sayt ochilmayapti, navbatchi esa sizsiz. Jurnallardan sababni toping va serverni tiriltiring.'],
    files: {
      [`${H}/server/logs/web.log`]: lines('02:11:04 INFO start', '02:11:05 INFO read config', '02:11:05 ERROR bad port in config', '02:11:06 ERROR cannot start', '02:12:00 INFO retry', '02:12:01 ERROR bad port in config', '02:12:02 ERROR cannot start'),
      [`${H}/server/config/app.conf`]: lines('name=shop', 'port=80b0', 'workers=4'),
    },
    steps: [
      step(['Зайдите в каталог server.', 'server katalogiga kiring.'], ['cd и имя каталога.', 'cd va katalog nomi.'], [{ cwd: `${H}/server` }], 'cd server'),
      step(['Посмотрите последние 3 строки журнала logs/web.log.', 'logs/web.log jurnalining oxirgi 3 qatorini koʻring.'], ['Конец файла показывает tail.', 'Fayl oxirini tail koʻrsatadi.'], [{ last: '02:12:02 ERROR cannot start' }, { cmd: 'tail' }], 'tail -n 3 logs/web.log'),
      step(['Посчитайте, сколько в журнале строк с ERROR.', 'Jurnalda ERROR bor qatorlar nechta ekanini sanang.'], ['grep умеет считать: ключ -c.', 'grep sanay oladi: -c kaliti.'], [{ last: '^4$' }], 'grep -c ERROR logs/web.log'),
      step(['Найдите в config/app.conf строку с портом.', 'config/app.conf dan port yozilgan qatorni toping.'], ['grep port и имя файла.', 'grep port va fayl nomi.'], [{ last: 'port=80b0' }], 'grep port config/app.conf'),
      step(['Исправьте порт на 8080 прямо в файле.', 'Portni toʻgʻridan-toʻgʻri faylda 8080 ga tuzating.'], ['sed -i меняет текст в самом файле: s/старое/новое/.', 'sed -i matnni faylning oʻzida almashtiradi: s/eski/yangi/.'], [{ file: `${H}/server/config/app.conf`, re: '^port=8080$' }], "sed -i 's/80b0/8080/' config/app.conf"),
      step(['Оставьте отчёт: в каталоге server запишите в report.txt слово fixed.', 'Hisobot qoldiring: server katalogida report.txt ga fixed soʻzini yozing.'], ['echo и перенаправление >.', 'echo va > yoʻnaltirish.'], [{ file: `${H}/server/report.txt`, has: 'fixed' }], 'echo fixed > report.txt'),
    ],
  },
  {
    id: 'quest-hack',
    title: ['Кто-то ломился на сайт', 'Kimdir saytga buzib kirmoqchi'],
    intro: ['В журнале входа сотни чужих попыток, а в папке сайта появилось что-то лишнее. Разберитесь и закройте дыру.', 'Kirish jurnalida begona urinishlar koʻp, sayt papkasida esa ortiqcha narsa paydo boʻlgan. Aniqlang va teshikni yoping.'],
    files: {
      [`${H}/auth.log`]: lines('Failed password for root from 10.0.0.66', 'Accepted password for learner from 10.0.0.5', 'Failed password for admin from 10.0.0.66', 'Failed password for root from 10.0.0.66', 'Failed password for test from 10.0.0.9', 'Failed password for root from 10.0.0.66'),
      [`${H}/site/index.html`]: '<h1>Shop</h1>\n',
      [`${H}/site/style.css`]: 'body {}\n',
      [`${H}/site/.update.sh`]: { c: lines('#!/bin/bash', 'echo sending passwords'), m: 0o755 },
    },
    steps: [
      step(['Покажите в auth.log только неудачные попытки (Failed).', 'auth.log dan faqat muvaffaqiyatsiz urinishlarni (Failed) koʻrsating.'], ['grep по слову Failed.', 'Failed soʻzi boʻyicha grep.'], [{ last: '^(?![\\s\\S]*Accepted)[\\s\\S]*Failed' }], 'grep Failed auth.log'),
      step(['Сохраните адрес злоумышленника 10.0.0.66 в файл blocklist.txt.', 'Buzgʻunchining 10.0.0.66 manzilini blocklist.txt faylga yozing.'], ['echo адрес > файл.', 'echo manzil > fayl.'], [{ file: `${H}/blocklist.txt`, has: '10.0.0.66' }], 'echo 10.0.0.66 > blocklist.txt'),
      step(['Покажите все файлы каталога site, включая скрытые.', 'site katalogidagi barcha fayllarni, yashirinlarini ham koʻrsating.'], ['Скрытые файлы начинаются с точки: ls -a.', 'Yashirin fayllar nuqtadan boshlanadi: ls -a.'], [{ last: '\\.update\\.sh' }], 'ls -a site'),
      step(['Прочитайте подозрительный скрипт.', 'Shubhali skriptni oʻqing.'], ['cat site/имя — не забудьте точку.', 'cat site/nomi — nuqtani unutmang.'], [{ last: 'sending passwords' }], 'cat site/.update.sh'),
      step(['Отнимите у скрипта право на запуск.', 'Skriptdan ishga tushirish huquqini olib tashlang.'], ['chmod -x.', 'chmod -x.'], [{ file: `${H}/site/.update.sh`, mode: '644' }], 'chmod -x site/.update.sh'),
      step(['Создайте каталог quarantine и перенесите скрипт туда как улику.', 'quarantine katalogini yarating va skriptni dalil sifatida oʻsha yerga koʻchiring.'], ['mkdir, затем mv.', 'mkdir, keyin mv.'], [{ file: `${H}/quarantine/.update.sh`, exists: true }, { file: `${H}/site/.update.sh`, exists: false }], 'mkdir quarantine', 'mv site/.update.sh quarantine/'),
    ],
  },
  {
    id: 'quest-mess',
    title: ['Первый день: разгребите завал', 'Birinchi kun: uyumni tartiblang'],
    intro: ['Прошлый сотрудник оставил всё в одной папке inbox. Начальник просит порядок к обеду.', 'Oldingi xodim hammasini bitta inbox papkasida qoldirgan. Boshliq tushlikkacha tartib soʻrayapti.'],
    files: Object.fromEntries(['plan.txt', 'notes.txt', 'logo.png', 'team.png', 'backup.sh', 'old.tmp', 'cache.tmp'].map(n => [`${H}/inbox/${n}`, n + '\n'])),
    steps: [
      step(['Посмотрите, что лежит в inbox.', 'inbox ichida nima borligini koʻring.'], ['ls и имя каталога.', 'ls va katalog nomi.'], [{ last: 'backup\\.sh' }], 'ls inbox'),
      step(['Создайте в домашнем каталоге папки docs, images и scripts одной командой.', 'Uy katalogida docs, images va scripts papkalarini bitta buyruq bilan yarating.'], ['mkdir принимает несколько имён.', 'mkdir bir nechta nom qabul qiladi.'], [{ file: `${H}/docs`, is: 'dir' }, { file: `${H}/images`, is: 'dir' }, { file: `${H}/scripts`, is: 'dir' }], 'mkdir docs images scripts'),
      step(['Перенесите все .txt в docs.', 'Barcha .txt fayllarni docs ga koʻchiring.'], ['mv с шаблоном *.txt.', 'mv va *.txt andozasi.'], [{ file: `${H}/docs/plan.txt`, exists: true }, { file: `${H}/docs/notes.txt`, exists: true }], 'mv inbox/*.txt docs/'),
      step(['Перенесите картинки .png в images.', '.png rasmlarni images ga koʻchiring.'], ['mv inbox/*.png …', 'mv inbox/*.png …'], [{ file: `${H}/images/logo.png`, exists: true }, { file: `${H}/images/team.png`, exists: true }], 'mv inbox/*.png images/'),
      step(['Перенесите скрипт в scripts и разрешите его запускать.', 'Skriptni scripts ga koʻchiring va ishga tushirishga ruxsat bering.'], ['mv, затем chmod +x.', 'mv, keyin chmod +x.'], [{ file: `${H}/scripts/backup.sh`, mode: '755' }], 'mv inbox/backup.sh scripts/', 'chmod +x scripts/backup.sh'),
      step(['Удалите временные файлы .tmp.', 'Vaqtinchalik .tmp fayllarni oʻchiring.'], ['rm и шаблон. Сначала проверьте его через ls.', 'rm va andoza. Avval ls bilan tekshiring.'], [{ file: `${H}/inbox/old.tmp`, exists: false }, { file: `${H}/inbox/cache.tmp`, exists: false }], 'rm inbox/*.tmp'),
    ],
  },
  {
    id: 'quest-disk',
    title: ['Диск забит', 'Disk toʻlib qoldi'],
    intro: ['Программы жалуются: места нет. Найдите, что разрослось, и освободите место, ничего важного не потеряв.', 'Dasturlar shikoyat qilyapti: joy yoʻq. Nima shishib ketganini toping va muhim narsani yoʻqotmasdan joy boʻshating.'],
    files: {
      [`${H}/app/cache/a.cache`]: 'x'.repeat(60000),
      [`${H}/app/cache/b.cache`]: 'x'.repeat(60000),
      [`${H}/app/logs/big.log`]: 'ERROR timeout\n'.repeat(20000),
      [`${H}/app/data/clients.csv`]: lines('id,name', '1,Ali', '2,Vera'),
    },
    steps: [
      step(['Узнайте, сколько занимает каждый подкаталог app.', 'app ning har bir ichki katalogi qancha joy olganini biling.'], ['du с ключами -s и -h и шаблоном app/*.', 'du, -s va -h kalitlari hamda app/* andozasi.'], [{ last: '[\\t /](app/)?logs\\s*$' }, { cmd: 'du' }], 'du -sh app/*'),
      step(['Найдите файлы больше 100 килобайт.', '100 kilobaytdan katta fayllarni toping.'], ['find … -size +100k', 'find … -size +100k'], [{ last: 'big\\.log' }, { cmd: 'find' }], 'find app -type f -size +100k'),
      step(['Журнал нужен для отчёта: сожмите его, а не удаляйте.', 'Jurnal hisobot uchun kerak: oʻchirmang, siqing.'], ['gzip и путь к файлу.', 'gzip va fayl yoʻli.'], [{ file: `${H}/app/logs/big.log.gz`, exists: true }, { file: `${H}/app/logs/big.log`, exists: false }], 'gzip app/logs/big.log'),
      step(['Кэш можно удалить: очистите app/cache.', 'Keshni oʻchirsa boʻladi: app/cache ni tozalang.'], ['rm и шаблон внутри cache.', 'rm va cache ichidagi andoza.'], [{ file: `${H}/app/cache/a.cache`, exists: false }, { file: `${H}/app/cache/b.cache`, exists: false }, { file: `${H}/app/data/clients.csv`, exists: true }], 'rm app/cache/*'),
      step(['Убедитесь, что место освободилось: покажите общий размер app.', 'Joy boʻshaganiga ishonch hosil qiling: app ning umumiy hajmini koʻrsating.'], ['du -sh app', 'du -sh app'], [{ last: '^\\S+\\s+(app|\\.)\\s*$' }, { cmd: 'du\\s+-\\w*s' }], 'du -sh app'),
    ],
  },
  {
    id: 'quest-contract',
    title: ['Пропавший договор', 'Yoʻqolgan shartnoma'],
    intro: ['Через час встреча, а договор с номером 7741 никто не может найти. Он где-то в архиве.', 'Bir soatdan keyin uchrashuv, 7741 raqamli shartnomani esa hech kim topa olmayapti. U arxiv ichida qayerdadir.'],
    files: {
      [`${H}/archive/2024/jan/invoice.txt`]: 'invoice 1200\n',
      [`${H}/archive/2024/may/contract_a.txt`]: 'contract 5530\n',
      [`${H}/archive/2025/misc/tmp/doc_final2.txt`]: lines('contract 7741', 'client: Orzu LLC'),
      [`${H}/archive/2025/feb/contract_b.txt`]: 'contract 8812\n',
    },
    steps: [
      step(['Найдите все .txt внутри archive.', 'archive ichidagi barcha .txt fayllarni toping.'], ["find archive -name '*.txt'", "find archive -name '*.txt'"], [{ last: 'doc_final2\\.txt' }, { cmd: 'find' }], "find archive -name '*.txt'"),
      step(['Имя файла не помогает. Найдите, в каком файле есть номер 7741.', 'Fayl nomi yordam bermaydi. 7741 raqami qaysi faylda ekanini toping.'], ['grep -r ищет по всем файлам каталога; -l покажет только имя.', 'grep -r katalogdagi barcha fayllardan qidiradi; -l faqat nomini koʻrsatadi.'], [{ last: 'doc_final2\\.txt' }, { cmd: 'grep' }], 'grep -rl 7741 archive'),
      step(['Создайте каталог meeting и скопируйте договор туда под именем contract.txt.', 'meeting katalogini yarating va shartnomani contract.txt nomi bilan oʻsha yerga nusxalang.'], ['mkdir, затем cp откуда куда.', 'mkdir, keyin cp qayerdan qayerga.'], [{ file: `${H}/meeting/contract.txt`, has: '7741' }], 'mkdir meeting', 'cp archive/2025/misc/tmp/doc_final2.txt meeting/contract.txt'),
      step(['Защитите копию от случайной правки: только чтение для всех.', 'Nusxani tasodifiy oʻzgarishdan himoyalang: hamma uchun faqat oʻqish.'], ['chmod 444.', 'chmod 444.'], [{ file: `${H}/meeting/contract.txt`, mode: '444' }], 'chmod 444 meeting/contract.txt'),
      step(['Оригинал должен остаться на месте — проверьте, прочитав его.', 'Asl nusxa joyida qolishi kerak — oʻqib tekshiring.'], ['cat с полным путём внутри archive.', 'cat va archive ichidagi toʻliq yoʻl.'], [{ last: 'Orzu' }, { cmd: 'cat\\s+\\S*doc_final2' }], 'cat archive/2025/misc/tmp/doc_final2.txt'),
    ],
  },
  {
    id: 'quest-treasure',
    title: ['Охота за кладом', 'Xazina ovi'],
    intro: ['Кто-то из коллег спрятал подсказки по всей папке island. Читайте их по очереди и найдите клад.', 'Hamkasblardan biri island papkasiga ishoralar yashirgan. Ularni navbat bilan oʻqing va xazinani toping.'],
    files: {
      [`${H}/island/readme.txt`]: 'the first note is hidden\n',
      [`${H}/island/.note`]: 'look in the cave: the biggest number wins\n',
      [`${H}/island/cave/stones.txt`]: lines('12', '7', '98', '3', '45'),
      [`${H}/island/cave/98/map.txt`]: 'gur gernfher vf va gur cnyz\n',
      [`${H}/island/palm/box/gold.txt`]: 'GOLD: you found it\n',
    },
    steps: [
      step(['Найдите в island спрятанную записку и прочитайте её.', 'island dan yashirilgan xatni toping va oʻqing.'], ['ls -a покажет скрытые файлы.', 'ls -a yashirin fayllarni koʻrsatadi.'], [{ last: 'biggest number' }], 'cat island/.note'),
      step(['В пещере лежат камни с числами. Расставьте их по возрастанию.', 'Gʻorda sonli toshlar bor. Ularni oʻsish tartibida tering.'], ['sort -n сравнивает как числа.', 'sort -n son sifatida solishtiradi.'], [{ last: '3\\n7\\n12\\n45\\n98' }], 'sort -n island/cave/stones.txt'),
      step(['Зайдите в каталог пещеры с самым большим числом.', 'Gʻordagi eng katta sonli katalogga kiring.'], ['cd island/cave/число', 'cd island/cave/son'], [{ cwd: `${H}/island/cave/98` }], 'cd island/cave/98'),
      step(['Карта зашифрована: каждая буква сдвинута на 13. Расшифруйте map.txt.', 'Xarita shifrlangan: har bir harf 13 taga surilgan. map.txt ni oching.'], ["tr 'a-z' 'n-za-m' < map.txt", "tr 'a-z' 'n-za-m' < map.txt"], [{ last: 'treasure is in the palm' }], "tr 'a-z' 'n-za-m' < map.txt"),
      step(['Вернитесь домой и найдите под пальмой золото.', 'Uyga qayting va palma ostidan oltinni toping.'], ['cd, затем find island/palm и cat.', 'cd, keyin find island/palm va cat.'], [{ last: 'GOLD: you found it' }, { cwd: H }], 'cd', 'cat island/palm/box/gold.txt'),
    ],
  },
  {
    id: 'quest-sales',
    title: ['Отчёт о продажах', 'Savdo hisoboti'],
    intro: ['Директору нужны цифры по продажам за неделю. Excel сломался, есть только терминал и sales.csv.', 'Direktorga haftalik savdo raqamlari kerak. Excel buzilgan, faqat terminal va sales.csv bor.'],
    files: { [`${H}/sales.csv`]: lines('mon,tashkent,apple,5', 'mon,samarkand,melon,2', 'tue,tashkent,melon,7', 'wed,bukhara,apple,4', 'thu,tashkent,apple,1', 'fri,samarkand,apple,9') },
    steps: [
      step(['Узнайте, сколько всего продаж (строк) в файле.', 'Faylda jami nechta savdo (qator) borligini biling.'], ['wc -l', 'wc -l'], [{ last: '^\\s*6\\b' }], 'wc -l sales.csv'),
      step(['Сохраните все продажи Ташкента в tashkent.csv.', 'Toshkentdagi barcha savdolarni tashkent.csv ga saqlang.'], ['grep и перенаправление >.', 'grep va > yoʻnaltirish.'], [{ file: `${H}/tashkent.csv`, lines: 3 }], 'grep tashkent sales.csv > tashkent.csv'),
      step(['Выведите список городов без повторов.', 'Shaharlar roʻyxatini takrorsiz chiqaring.'], ['cut -d, -f2, затем sort -u.', 'cut -d, -f2, keyin sort -u.'], [{ last: '^bukhara\\nsamarkand\\ntashkent\\n?$' }], 'cut -d, -f2 sales.csv | sort -u'),
      step(['Посчитайте, сколько раз продавали каждый товар.', 'Har bir mahsulot necha marta sotilganini sanang.'], ['cut третьего поля | sort | uniq -c.', 'Uchinchi maydonni cut | sort | uniq -c.'], [{ last: '4 apple\\n\\s*2 melon' }], 'cut -d, -f3 sales.csv | sort | uniq -c'),
      step(['Найдите самую крупную продажу (по четвёртому полю) и сохраните эту строку в best.txt.', 'Eng katta savdoni (toʻrtinchi maydon boʻyicha) toping va shu qatorni best.txt ga saqlang.'], ['sort -t, -k4 -n -r, затем head -n 1.', 'sort -t, -k4 -n -r, keyin head -n 1.'], [{ file: `${H}/best.txt`, has: 'fri,samarkand,apple,9', lines: 1 }], 'sort -t, -k4 -n -r sales.csv | head -n 1 > best.txt'),
    ],
  },
  {
    id: 'quest-release',
    title: ['Релиз в пятницу', 'Juma kungi reliz'],
    intro: ['Нужно выпустить новую версию сайта и не забыть про запасную копию. Всё по порядку.', 'Saytning yangi versiyasini chiqarish kerak, zaxira nusxani ham unutmang. Hammasi tartib bilan.'],
    files: {
      [`${H}/project/index.html`]: '<h1>v2</h1>\n',
      [`${H}/project/app.js`]: 'console.log(2)\n',
      [`${H}/project/check.sh`]: lines('#!/bin/bash', 'echo "checks passed"'),
    },
    steps: [
      step(['Сначала запасная копия: упакуйте project в архив backup.tar.gz.', 'Avval zaxira: project ni backup.tar.gz arxiviga joylang.'], ['tar -czf имя.tar.gz каталог', 'tar -czf nom.tar.gz katalog'], [{ file: `${H}/backup.tar.gz`, exists: true }], 'tar -czf backup.tar.gz project'),
      step(['Разрешите запускать project/check.sh.', 'project/check.sh ni ishga tushirishga ruxsat bering.'], ['chmod +x', 'chmod +x'], [{ file: `${H}/project/check.sh`, mode: '755' }], 'chmod +x project/check.sh'),
      step(['Запустите проверку.', 'Tekshiruvni ishga tushiring.'], ['Скрипт из каталога запускают с путём: project/check.sh', 'Katalogdagi skript yoʻli bilan ishga tushiriladi: project/check.sh'], [{ last: 'checks passed' }], 'project/check.sh'),
      step(['Скопируйте весь каталог project в release.', 'project katalogini toʻliq release ga nusxalang.'], ['cp -r', 'cp -r'], [{ file: `${H}/release/app.js`, exists: true }, { file: `${H}/release/index.html`, exists: true }], 'cp -r project release'),
      step(['Запишите номер версии 2.0 в release/VERSION.', 'release/VERSION ga 2.0 versiya raqamini yozing.'], ['echo и >', 'echo va >'], [{ file: `${H}/release/VERSION`, eq: '2.0\n' }], 'echo 2.0 > release/VERSION'),
    ],
  },
]

export const questIds = QUESTS.map(q => q.id)

export function quests(lang: Lang): LocalQuest[] {
  const at = lang === 'uz' ? 1 : 0
  return QUESTS.map(q => ({
    id: q.id, title: q.title[at], intro: q.intro[at],
    scene: { title: q.title[at], files: q.files, steps: q.steps.map(s => ({ goal: s.goal[at], hint: s.hint[at], checks: s.checks, solution: s.solution })) },
  }))
}
