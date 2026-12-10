# Linux Praktikum: oʻzbekcha atamalar lugʻati

Bu lugʻat 1–4-boblarni tarjima qilishda ishlatilgan atamalar asosida tuzilgan. Keyingi tarjimonlar shunga amal qilsin; yangi atama qoʻshilsa, shu jadvalga yozib qoʻyilsin.

## Imlo qoidalari

- Lotin yozuvi, rasmiy imlo. `oʻ` va `gʻ` uchun **ʻ** (U+02BB), tutuq belgisi uchun **ʼ** (U+02BC): `oʻzgaruvchi`, `koʻrsatish`, `maʼlumot`, `taʼlim`. Oddiy tutuq (`'`) yoki teskari tirnoq (`` ` ``) harf sifatida ishlatilmaydi.
- Kodda (`` `kod` ``, buyruqlar, regex, fayl yoʻllari) hech narsa oʻzgarmaydi. Faqat tushuntirish matni tarjima qilinadi. Real dastur chiqishi (bash xatolari, ls, man) inglizcha qoladi.
- Kalit/buyruqqa qoʻshimcha qoʻshishda defis ishlatilmaydi, ibora tugallanadi: `-p kalitisiz`, `-r kalitisiz`, `ls -l da`, `less dan`, `mkdir ni`.
- Oʻquvchiga «siz» deb murojaat qilinadi, buyruq mayli: «koʻrsating», «oʻchiring», «yarating».
- Qoʻshtirnoq: «…» (bosh harfli buyruq nomlari uchun ham: «Echo»).

## Interfeys atamalari

| Rus | Oʻzbek | Izoh |
| поле «Предскажи результат» | Natijani oldindan ayt | topshiriq bosqichi `predict` |
| «Выбери команду» | Buyruqni tanla | `choose` |
| «Повтори» | Takrorla | `repeat` |
| «Найди ошибку» | Xatoni top | `fix` |
| «Сделай сам» | Oʻzing bajar | `do` |
| полигон | poligon | nazariyadagi mashq terminali |
| песочница | qumdon | umumiy sandbox |
| сценарий | ssenariy | bob oxiridagi «ish kabi» mashq |
| зачёт | sinov | exam |
| задание | topshiriq | |
| тема / урок | mavzu | |
| глава | bob | |
| подсказка | maslahat | |
| решение | yechim | |

## Asosiy atamalar

| Rus | Oʻzbek | Izoh |
| оболочка (shell) | shell (qobiq) | matnda asosan «shell»; birinchi tilga olinganda «shell (qobiq)» |
| терминал | terminal | |
| командная строка | buyruqlar satri | |
| команда | buyruq | |
| приглашение (prompt) | taklif satri (prompt) | `learner@linux:~$` |
| ключ / опция | kalit | `-l`, `--all`; «опция» ham «kalit» |
| аргумент | argument | |
| формат (date) | format | |
| автодополнение | avtotoʻldirish | Tab |
| справка | maʼlumotnoma | man, `--help`; «yordam» faqat umumiy maʼnoda |
| вывод (команды) | natija (chiqish) | «chiqish» faqat standart chiqish uchun |
| каталог | katalog | «papka» ishlatilmaydi |
| домашний каталог | uy katalogi | `~` |
| текущий (рабочий) каталог | joriy (ishchi) katalog | `pwd` |
| родительский каталог | ota katalog | `..` |
| корень (/) | ildiz | «ildiz katalogi» |
| дерево каталогов | kataloglar daraxti | |
| файл | fayl | |
| скрытый файл | yashirin fayl | nomi nuqta bilan boshlanadi |
| путь | yoʻl | |
| абсолютный путь | mutlaq yoʻl | `/` bilan boshlanadi |
| относительный путь | nisbiy yoʻl | |
| расширение (файла) | kengaytma | |
| имя | nom | «ism» faqat odam ismi uchun (people.csv) |
| права доступа | kirish huquqlari | qisqa: «huquqlar» |
| владелец | egasi | ls -l da 3-ustun |
| группа | guruh | |
| шаблон (wildcard, glob) | shablon | `*`, `?`, `[ ]` |
| символическая ссылка | ramziy havola | `ln -s` |
| жёсткая ссылка | qattiq havola | `ln` |
| ярлык | yorliq | ramziy havolaning obrazli nomi |
| рекурсивно | rekursiv | `-r` |
| журнал (логи) | jurnal (log) | `/var/log` |
| настройки / конфигурация | sozlamalar / konfiguratsiya | |
| оперативная память | operativ xotira | RAM |
| диск | disk | |
| корзина | savat | |
| стандартный вывод / ввод / поток ошибок | standart chiqish / kirish / xatolar oqimi | keyingi boblar uchun |
| переменная | oʻzgaruvchi | keyingi boblar uchun |
| пользователь | foydalanuvchi | |
| администратор / суперпользователь | administrator / superfoydalanuvchi (root) | 1–4-boblarda «administrator root» |
| утилита | utilita | |

## Muharrirlar, tugmalar, ekran

| Rus | Oʻzbek | Izoh |
|---|---|---|
| модальный редактор | modalli muharrir | vi |
| редактор | muharrir | nano, vi |
| обычный режим / режим вставки | oddiy rejim / kiritish rejimi | vi |
| командный режим (vi, «:») | buyruqlar satri | vi da «:» dan keyin |
| клавиша | tugma | Enter, Tab, Ctrl+C |
| пробел (символ / клавиша) | boʻshliq / probel |  |
| табуляция | tabulyatsiya |  |
| отступ | chekinish |  |
| буфер | bufer |  |

## Shell: kengaytirish, tirnoqlar, oʻzgaruvchilar

| Rus | Oʻzbek | Izoh |
|---|---|---|
| раскрытие (expansion) | kengaytirish | nomlarni / tildani / arifmetik / parametrlarni kengaytirish |
| экранирование | ekranlash | teskari slesh bilan |
| подстановка команды | buyruq almashtirish | `$( )` |
| подстановка процесса | jarayon almashtirish | `<( )` |
| фигурные скобки | figurali qavslar | `{a,b}` |
| двойные / одинарные / обратные кавычки | qoʻshtirnoq / bitta tirnoq / teskari tirnoq | «yakka tirnoq» ishlatilmaydi |
| обратный слеш / слеш / тильда | teskari slesh / slesh / tilda |  |
| переменная окружения | muhit oʻzgaruvchisi | `export` |
| переменная оболочки | shell oʻzgaruvchiси |  |
| значение | qiymat |  |
| константа | konstanta |  |
| позиционные параметры | pozitsion parametrlar | `$1`, `$@`; «parametr» faqat shu maʼnoda |
| here-документ | here-hujjat | `<<`; bash xabarida «here-document» inglizcha qoladi |
| here-строка | here-satr | `<<<` |
| файлы запуска | ishga tushirish fayllari | `.bashrc`, `.profile` |
| входной / невходной сеанс | kirish / kirish boʻlmagan seans |  |
| сеанс | seans |  |
| встроенная команда | ichki buyruq | shell builtin |
| псевдоним | taxallus (alias) |  |
| история команд | buyruqlar tarixi |  |
| регистр букв | harf registri |  |
| шаблон (glob) | shablon | `*`, `?`, `[ ]` |
| регулярное выражение | muntazam ifoda | qisqa: regex ch19 da |

## Oqimlar, konveyerlar, matnni qayta ishlash

| Rus | Oʻzbek | Izoh |
|---|---|---|
| поток (stream) | oqim |  |
| стандартный ввод / вывод / ошибки | standart kirish / chiqish / xatolar oqimi | stdin / stdout / stderr |
| перенаправление | yoʻnaltirish |  |
| конвейер | konveyer (pipe) | «quvur» ishlatilmaydi |
| звено конвейера | konveyer boʻgʻini |  |
| именованный канал | nomli kanal | FIFO |
| фильтр / сортировать | filtr / saralash |  |
| дописать (>>) | oxiriga qoʻshib yozish |  |
| поле | maydon | cut, awk |
| разделитель | ajratgich | delimiter; Makefile dagi «missing separator» xabari inglizcha qoladi |
| метасимволы | metabelgilar | regex |
| якоря | langarlar | regex |
| класс символов | belgilar sinfi | regex |
| жадно | ochkoʻzlik bilan | regex |
| совпадение | moslik |  |
| абзац | xatboshi |  |
| строка (текста) / строка таблицы | satr / qator | qator — jadval (`ls -l`) qatori |

## Jarayonlar, signallar, ishlar

| Rus | Oʻzbek | Izoh |
|---|---|---|
| процесс | jarayon | «protsess» yozilmaydi; protsessor — CPU |
| сигнал | signal |  |
| завершить / прервать процесс | tugatish / uzish |  |
| приостановить (Ctrl+Z) | toʻxtatib turish |  |
| на переднем плане / фоне | oldingi planda / fonda |  |
| задание оболочки (jobs) | ish (fon ishi, ish raqami) | «topshiriq» emas: topshiriq — kurs mashqi |
| задание печати | bosma ish | lp, lpstat; «topshiriq» emas |
| задание курса (упражнение) | topshiriq |  |
| код возврата / завершения | tugash kodi | `$?`; «qaytish kodi» ishlatilmaydi |
| дочерняя оболочка (запущенный bash) | bola shell |  |
| подоболочка ( )  | pastki shell | subshell |
| перехватчик (trap) | tuzoq | `trap` |
| счётчик | hisoblagich |  |
| служба / демон | xizmat |  |

## Skriptlash

| Rus | Oʻzbek | Izoh |
|---|---|---|
| скрипт | skript |  |
| функция | funksiya |  |
| массив | massiv |  |
| ассоциативный массив | assotsiativ massiv | `declare -A` |
| индекс | indeks |  |
| цикл | sikl | «tsikl» yozilmaydi |
| тело цикла | sikl tanasi |  |
| условие | shart |  |
| ветвление | tarmoqlanish | if, case |
| ветка (if/elif/else, case) | tarmoq | «shox» ishlatilmaydi |
| сухой прогон (dry run) | quruq yurgizish | «quruq/sinov ishga tushirish» emas |
| трассировка | trassirovka | `set -x`, `PS4` |
| отладка | nosozliklarni tuzatish |  |
| шебанг | shebang |  |
| комментарий | izoh |  |
| заглушка | stub |  |

## Kompilyatsiya

| Rus | Oʻzbek | Izoh |
|---|---|---|
| исходный код | manba kodi |  |
| компилятор | kompilyator |  |
| компоновщик | bogʻlovchi | linker |
| объектный файл | obyekt fayl |  |
| исполняемый файл | bajariladigan fayl |  |
| этап | bosqich |  |

## Fayl tizimi, diskler, tarmoq

| Rus | Oʻzbek | Izoh |
|---|---|---|
| файловая система | fayl tizimi |  |
| раздел диска | boʻlim |  |
| монтировать / размонтировать | montaj qilish / demontaj qilish | `mount`, `umount` |
| точка монтирования | montaj nuqtasi |  |
| контрольная сумма | nazorat yigʻindisi |  |
| вложенный каталог | ichki katalog |  |
| пакет / репозиторий | paket / repozitoriy |  |
| зависимости | bogʻliqliklar |  |
| сеть | tarmoq | branch uchun ham «tarmoq» (yuqoriga qarang) — kontekst farqlaydi |
| шлюз / маршрут | shlyuz / marshrut |  |
| удалённый | masofaviy |  |
| открытый / закрытый ключ | ochiq / yopiq kalit | ssh |
| отпечаток | barmoq izi | ssh |
| резервная копия | zaxira nusxa |  |
| сжатие | siqish |  |
| маска (umask) | niqob |  |
| особые биты | maxsus bitlar | setuid, setgid, sticky bit |
| принтер / очередь печати | printer / navbat |  |

## Tarjima uslubi boʻyicha eslatmalar

- «Ошибка» — **xato**, «опечатка» — «yozishda xato» yoki «xato yozilgan».
- «Строка» — **satr** (matn qatori), jadval qatori uchun — **qator** (`ls -l` qatori).
- «Права владельца» — «egasining huquqlari»; «ключ» — doim **kalit**, «tugma» (клавиша) — **tugma**: Enter, Tab, Ctrl+C.
- «Пробел» (belgi) — **boʻshliq**, tugma sifatida (less da) — **probel**.
- «Нажмите» — «bosing»; «наберите» — «yozing» / «kiriting».
- Buyruq nomlari feʼlga aylanmaydi: «cp bilan nusxalang», «rm bilan oʻchiring».
- Misollardagi ismlar sandboxga mos: Bobur, Aziza, Vali; shaharlar: Toshkent, Samarqand, Xiva (people.csv: `ism,shahar,yosh`). Rus matnidagi (Борис/Анна/Вера) oʻrniga ishlatiladi.
- Topshiriqlarda tekshiruvchi regex ichidagi matn ham oʻzbekchalashtiriladi va sandbox fayllaridagi soʻzlarga mos boʻlishi kerak: `Noyabr` (report.txt), `non` (notes.txt), `zaxira` (todo.txt), `onamga qoʻngʻiroq qilish`.
- Bir xil tushunchaga bitta atama: ish (shell jobs), bosma ish (print job), topshiriq (kurs mashqi) aralashtirilmaydi.
- Kalit (option) va pozitsion parametr (`$1`) ajratiladi; «opsiya», «flag» ishlatilmaydi.
