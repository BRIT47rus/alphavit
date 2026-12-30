# Реестр озвучек «Буквоши» (game + витрина)

Обновлено: **2026-12-30**. Это единая точка входа перед тем, как просить новую запись или включать TTS.

## Как пользоваться (правило для агентов)

1. **Сначала ищи текст в этом файле** (по русскому тексту, слову или слогу). Если запись есть — переиспользуй готовый файл: добавь `require(...)` в нужную карту (`letterAudio.ts`, `syllableAudio.ts`, `actionAudio.ts` и т.д.), не записывай дубль.
2. **Если записи нет** — не включай TTS молча и не придумывай имя: сообщи владельцу точный текст, что именно озвучить, и предложи папку/имя файла. Владелец записывает аудио.
3. **После записи владельцем** агент: пережимает mp3 в `96k`, `44.1 кГц`, `mono` (как весь голос проекта), кладёт в нужную папку, подключает `require` в карту + длительность в `*_DURATIONS_MS` (округление вверх до 50 мс по ffprobe) и **дописывает строку в этот файл**: текст → файл → где лежит.
4. Формат: mp3, моно, 44.1 кГц, 96 кбит/с CBR, тишина ~100–150 мс по краям, громкость/темп как у существующих. Записи слов/слогов/фраз играют `volume 1 / rate 1`, в `SOUND_PARAMS` не вносить.
5. Страж покрытия: `src/utils/letterAudio.test.ts`, `src/utils/syllableAudio.test.ts`, `src/components/audio/voiceKeysCoverage.test.ts`. После новых записей обновляй счётчики в этих тестах.

## Витрина — «Паровозик звуков»

В `showcase/src/assets/audio/frazy/` с 29.12.2026 используются отдельные записи рассказчицы. Файлы с такими же именами в корневой игре остаются прежними. Подача и ударения общие для сказок и заданий.

| Текст | Файл на сайте | мс |
|---|---|---:|
| Где спрятался этот звук — в начале, в середине или в конце? | `gde-spryatalsya-zvuk.mp3` | 4850 |
| Не тот вагон! Попробуй ещё. | `ne-tot-vagon-popytay-eshchyo.mp3` | 2550 |

## Витрина — «Как рыбка искала маму» и «Пуша и маленькое семечко»

Восемь глав лежат в `showcase/src/assets/audio/frazy/`. Кнопка «Послушать» читает главу с заданием, кнопка «Слово» отдельно воспроизводит слово из `showcase/src/assets/audio/words/`.

В `tale-pond2.mp3` приглашение «Плыви за мной!» целиком взято из первой записи. Длительность главы и начало следующего вопроса те же. Сравнение и проверка чистоты звука.

| Текст | Файл | мс |
|---|---|---:|
| Маленькая рыбка играла в прятки. Она так ловко спряталась в траве, что даже мама её не заметила. Найди рыбку. | `tale-pond1.mp3` | 10100 |
| Пуша увидел на воде золотой хвостик. «Плыви за мной!» Но на чём зайчонок догонит рыбку? Выбери лодку. | `tale-pond2.mp3` | 10150 |
| На другом берегу кто-то тихонько плеснул хвостом. Кого позовёт малышка? Собери слово «мама». | `tale-pond3.mp3` | 7850 |
| Из-под листа кувшинки выплыла мама. Теперь две рыбки пускают пузыри. Один большой, другой маленький! | `tale-pond4.mp3` | 8750 |
| Из щели в старом горшке выглянул зелёный носик. «Мне бы капельку воды», — прошептал он. Кто принесёт дождь? | `tale-seed1.mp3` | 11250 |
| Дождь умыл листочки. Теперь росток дрожал от холода. Пуша попросил небо согреть малыша. Найди солнце. | `tale-seed2.mp3` | 9600 |
| Наутро Пуша увидел бутон. Ветерок шепнул ему доброе слово, и лепестки раскрылись. Что выросло? | `tale-seed3.mp3` | 10700 |
| На цветок опустилась бабочка. Пуша совсем тихо сел рядом. Так у маленького ростка появилось сразу два друга. | `tale-seed4.mp3` | 10350 |

## Витрина — сказка «Звезда для Пуши» и похвала за раунд

Все 20 записей находятся в `showcase/src/assets/audio/frazy/`. Первые семь звучат в сказке, остальные входят в подборку похвалы вместе с 11 готовыми записями из `assets/audio/actions/`. Длительности округлены вверх до 50 мс.

| Текст | Файл | мс |
|---|---|---:|
| Однажды с неба упала звезда. Зайчонок Пуша нашёл её в траве. | `quest-intro.mp3` | 6250 |
| До горы нас довезёт поезд. Найди билет с паровозом. | `quest-train.mp3` | 4850 |
| В пещере темно. Собери слово «луна». | `quest-cave.mp3` | 4050 |
| На поляне спят цветы. Разбуди их. | `quest-garden.mp3` | 3150 |
| Мы на вершине! Помоги звезде вернуться на небо. | `quest-home.mp3` | 5100 |
| Звезда снова сияет! А у Пуши дома теперь горит маленький ночник. | `quest-end.mp3` | 6350 |
| Открой сундук. Там тебя ждёт сюрприз! | `quest-gift.mp3` | 4000 |
| У тебя получилось! | `quest-joy.mp3` | 1900 |
| Всё правильно! | `quest-right.mp3` | 1850 |
| Вот это смекалка! | `quest-clever.mp3` | 2050 |
| Блестяще! | `quest-shine.mp3` | 1450 |
| Как ловко! | `quest-quick.mp3` | 1450 |
| Ответ найден! | `quest-found.mp3` | 1800 |
| Просто чудо! | `quest-best.mp3` | 1750 |
| Браво! | `quest-bravo.mp3` | 1250 |
| Великолепно! | `quest-great.mp3` | 1900 |
| Да, именно так! | `quest-yes.mp3` | 2000 |
| Ура! Мы справились! | `quest-win.mp3` | 2500 |
| Так держать! | `quest-again.mp3` | 1700 |
| Ещё одна победа! | `quest-success.mp3` | 2100 |

## Витрина — инструкции для островов, комнаты и игр с буквами

Все 23 файла лежат в `showcase/src/assets/audio/frazy/`. Для «Где спрятался звук?» используется запись из «Паровозика звуков». В браузере длительность определяется самим аудиоплеером. Значения для справки округлены вверх до 50 мс.

| Текст | Файл | Игра | мс |
|---|---|---|---:|
| Начни с самого верха. | `logopediya-puzzle-lead.mp3` | Мастерская букв | 2150 |
| Найди такой же ответ внизу, чтобы прицепить вагон. | `logopediya-train-lead.mp3` | Поезд звуков | 3900 |
| Посмотри на контур. Подбери недостающую деталь буквы. | `trip-letters-lead.mp3` | Палочки и дуги | 5050 |
| Угости зверька! | `trip-voice-lead.mp3` | Обед для зверят | 1750 |
| Поймай рыбку с последним слогом слова. Соедини улов в новое слово. | `trip-syllables-lead.mp3` | Слоговая рыбалка | 5900 |
| Что получится без первой буквы? | `trip-magic-lead.mp3` | Волшебная палочка | 3300 |
| Найди слово, которое начинается с этого слога. Вырасти цветок! | `trip-circles-lead.mp3` | Сад слогов | 5850 |
| Какое письмо подходит? Отправь его по почте. | `trip-houses-lead.mp3` | Буквы по почте | 4300 |
| Найди лишнее слово. | `trip-first-lead.mp3` | Лишняя картинка | 1900 |
| Первый согласный твёрдый или мягкий? Выбери подходящую льдинку. | `trip-soft-lead.mp3` | По льдинкам | 6050 |
| Какой цвет нужен? Посмотри на подсказку. | `trip-mosaic-lead.mp3` | Кубики художника | 4100 |
| Разгадай секретный код. | `trip-key-lead.mp3` | Сигнал из космоса | 2050 |
| Назови животное. | `trip-zoo-lead.mp3` | Звуковой зоопарк | 1700 |
| В названии угощения не хватает последнего слога. Найди его! | `trip-cafe-lead.mp3` | Слоговый ресторан | 5600 |
| Послушай слово и найди картинку. | `trip-catch-lead.mp3` | Поймай звук | 3150 |
| Подбери к слову рифму. Произнеси оба слова вслух. | `trip-rhyme-lead.mp3` | Рифмушки | 5100 |
| Помоги роботу! Собери слово из букв. | `trip-robot-lead.mp3` | Исправь робота | 3800 |
| Открой две карточки и послушай. Найди три пары. | `trip-memory-lead.mp3` | Звуковое мемори | 5000 |
| Найди предмет. | `trip-shop-lead.mp3` | Волшебный магазин | 1300 |
| Что было сначала, потом и в конце? Расставь картинки по порядку и расскажи историю. | `trip-story-lead.mp3` | Составь рассказ | 7350 |
| Сегодня тебя ждут три игры. Начни с любой и возвращайся за подарком! | `trip-dz-lead.mp3` | Миссия дня | 6250 |
| Выбери остров и отправляйся в путь! За каждую игру ты получишь фигурку. | `trip-map-lead.mp3` | Карта приключений | 6650 |
| Нажми на котёнка, окно или игрушку. Посмотри, что произойдёт! | `trip-room-lead.mp3` | Комната Буквоши | 5900 |

## Словарные слова — отдельный голос (28.12.2026)

317 записей для карточек, четырёх заданий и повтора. Карта и длительности в `src/utils/vocabAudio.ts`. При совпадении слова в других играх берите их прежнюю запись.

| Текст | Файл | Путь | мс |
|---|---|---|---:|
| воробей | `vorobey.mp3` | `assets/audio/vocab/vorobey.mp3` | 1350 |
| ворона | `vorona.mp3` | `assets/audio/vocab/vorona.mp3` | 1250 |
| собака | `sobaka.mp3` | `assets/audio/vocab/sobaka.mp3` | 1400 |
| корова | `korova.mp3` | `assets/audio/vocab/korova.mp3` | 1250 |
| молоко | `moloko.mp3` | `assets/audio/vocab/moloko.mp3` | 1450 |
| пенал | `penal.mp3` | `assets/audio/vocab/penal.mp3` | 1000 |
| карандаш | `karandash.mp3` | `assets/audio/vocab/karandash.mp3` | 1350 |
| ученик | `uchenik.mp3` | `assets/audio/vocab/uchenik.mp3` | 1400 |
| ученица | `uchenitsa.mp3` | `assets/audio/vocab/uchenitsa.mp3` | 1550 |
| класс | `klass.mp3` | `assets/audio/vocab/klass.mp3` | 1000 |
| тетрадь | `tetrad.mp3` | `assets/audio/vocab/tetrad.mp3` | 1100 |
| сорока | `soroka.mp3` | `assets/audio/vocab/soroka.mp3` | 1350 |
| заяц | `zayats.mp3` | `assets/audio/vocab/zayats.mp3` | 1300 |
| медведь | `medved.mp3` | `assets/audio/vocab/medved.mp3` | 1450 |
| лисица | `lisitsa.mp3` | `assets/audio/vocab/lisitsa.mp3` | 1450 |
| петух | `petukh.mp3` | `assets/audio/vocab/petukh.mp3` | 1100 |
| ребята | `rebyata.mp3` | `assets/audio/vocab/rebyata.mp3` | 1400 |
| русский | `russkiy.mp3` | `assets/audio/vocab/russkiy.mp3` | 1300 |
| язык | `yazyk.mp3` | `assets/audio/vocab/yazyk.mp3` | 1250 |
| спасибо | `spasibo.mp3` | `assets/audio/vocab/spasibo.mp3` | 1550 |
| пожалуйста | `pozhaluysta.mp3` | `assets/audio/vocab/pozhaluysta.mp3` | 1550 |
| учитель | `uchitel.mp3` | `assets/audio/vocab/uchitel.mp3` | 1250 |
| деревня | `derevnya.mp3` | `assets/audio/vocab/derevnya.mp3` | 1450 |
| пальто | `palto.mp3` | `assets/audio/vocab/palto.mp3` | 1200 |
| весело | `veselo.mp3` | `assets/audio/vocab/veselo.mp3` | 1150 |
| хорошо | `khorosho.mp3` | `assets/audio/vocab/khorosho.mp3` | 1150 |
| алфавит | `alfavit.mp3` | `assets/audio/vocab/alfavit.mp3` | 1200 |
| апрель | `aprel.mp3` | `assets/audio/vocab/aprel.mp3` | 1100 |
| берёза | `beryoza.mp3` | `assets/audio/vocab/beryoza.mp3` | 1450 |
| быстро | `bystro.mp3` | `assets/audio/vocab/bystro.mp3` | 1200 |
| вдруг | `vdrug.mp3` | `assets/audio/vocab/vdrug.mp3` | 1100 |
| ветер | `veter.mp3` | `assets/audio/vocab/veter.mp3` | 1150 |
| дорога | `doroga.mp3` | `assets/audio/vocab/doroga.mp3` | 1250 |
| капуста | `kapusta.mp3` | `assets/audio/vocab/kapusta.mp3` | 1250 |
| коньки | `konki.mp3` | `assets/audio/vocab/konki.mp3` | 1000 |
| лопата | `lopata.mp3` | `assets/audio/vocab/lopata.mp3` | 1250 |
| лягушка | `lyagushka.mp3` | `assets/audio/vocab/lyagushka.mp3` | 1400 |
| морковь | `morkov.mp3` | `assets/audio/vocab/morkov.mp3` | 1200 |
| одежда | `odezhda.mp3` | `assets/audio/vocab/odezhda.mp3` | 1350 |
| посуда | `posuda.mp3` | `assets/audio/vocab/posuda.mp3` | 1200 |
| яблоко | `yabloko.mp3` | `assets/audio/vocab/yabloko.mp3` | 1350 |
| вокруг | `vokrug.mp3` | `assets/audio/vocab/vokrug.mp3` | 1200 |
| воскресенье | `voskresene.mp3` | `assets/audio/vocab/voskresene.mp3` | 1600 |
| город | `gorod.mp3` | `assets/audio/vocab/gorod.mp3` | 1100 |
| девочка | `devochka.mp3` | `assets/audio/vocab/devochka.mp3` | 1500 |
| декабрь | `dekabr.mp3` | `assets/audio/vocab/dekabr.mp3` | 1200 |
| дорогой | `dorogoy.mp3` | `assets/audio/vocab/dorogoy.mp3` | 1200 |
| завод | `zavod.mp3` | `assets/audio/vocab/zavod.mp3` | 1200 |
| земляника | `zemlyanika.mp3` | `assets/audio/vocab/zemlyanika.mp3` | 1650 |
| извините | `izvinite.mp3` | `assets/audio/vocab/izvinite.mp3` | 1450 |
| квартира | `kvartira.mp3` | `assets/audio/vocab/kvartira.mp3` | 1400 |
| кино | `kino.mp3` | `assets/audio/vocab/kino.mp3` | 900 |
| легко | `legko.mp3` | `assets/audio/vocab/legko.mp3` | 1050 |
| магазин | `magazin.mp3` | `assets/audio/vocab/magazin.mp3` | 1300 |
| малина | `malina.mp3` | `assets/audio/vocab/malina.mp3` | 1000 |
| метро | `metro.mp3` | `assets/audio/vocab/metro.mp3` | 1100 |
| молоток | `molotok.mp3` | `assets/audio/vocab/molotok.mp3` | 1250 |
| обед | `obed.mp3` | `assets/audio/vocab/obed.mp3` | 950 |
| облако | `oblako.mp3` | `assets/audio/vocab/oblako.mp3` | 1200 |
| песок | `pesok.mp3` | `assets/audio/vocab/pesok.mp3` | 950 |
| помидор | `pomidor.mp3` | `assets/audio/vocab/pomidor.mp3` | 1150 |
| понедельник | `ponedelnik.mp3` | `assets/audio/vocab/ponedelnik.mp3` | 1350 |
| прощай | `proshchay.mp3` | `assets/audio/vocab/proshchay.mp3` | 1050 |
| рабочий | `rabochiy.mp3` | `assets/audio/vocab/rabochiy.mp3` | 1150 |
| стакан | `stakan.mp3` | `assets/audio/vocab/stakan.mp3` | 1100 |
| столица | `stolitsa.mp3` | `assets/audio/vocab/stolitsa.mp3` | 1300 |
| суббота | `subbota.mp3` | `assets/audio/vocab/subbota.mp3` | 1400 |
| среда | `sreda.mp3` | `assets/audio/vocab/sreda.mp3` | 1100 |
| товарищ | `tovarishch.mp3` | `assets/audio/vocab/tovarishch.mp3` | 1200 |
| топор | `topor.mp3` | `assets/audio/vocab/topor.mp3` | 1100 |
| улица | `ulitsa.mp3` | `assets/audio/vocab/ulitsa.mp3` | 1100 |
| урожай | `urozhay.mp3` | `assets/audio/vocab/urozhay.mp3` | 1200 |
| хоккей | `khokkey.mp3` | `assets/audio/vocab/khokkey.mp3` | 1200 |
| четверг | `chetverg.mp3` | `assets/audio/vocab/chetverg.mp3` | 1200 |
| щавель | `shchavel.mp3` | `assets/audio/vocab/shchavel.mp3` | 1200 |
| экскурсия | `ekskursiya.mp3` | `assets/audio/vocab/ekskursiya.mp3` | 1550 |
| север | `sever.mp3` | `assets/audio/vocab/sever.mp3` | 950 |
| месяц | `mesyats.mp3` | `assets/audio/vocab/mesyats.mp3` | 1200 |
| ужин | `uzhin.mp3` | `assets/audio/vocab/uzhin.mp3` | 950 |
| до свидания | `do-svidaniya.mp3` | `assets/audio/vocab/do-svidaniya.mp3` | 1700 |
| картина | `kartina.mp3` | `assets/audio/vocab/kartina.mp3` | 1400 |
| машина | `mashina.mp3` | `assets/audio/vocab/mashina.mp3` | 1400 |
| мороз | `moroz.mp3` | `assets/audio/vocab/moroz.mp3` | 1300 |
| народ | `narod.mp3` | `assets/audio/vocab/narod.mp3` | 1200 |
| работа | `rabota.mp3` | `assets/audio/vocab/rabota.mp3` | 1350 |
| сегодня | `segodnya.mp3` | `assets/audio/vocab/segodnya.mp3` | 1450 |
| отец | `otets.mp3` | `assets/audio/vocab/otets.mp3` | 1200 |
| дежурный | `dezhurnyy.mp3` | `assets/audio/vocab/dezhurnyy.mp3` | 1450 |
| иней | `iney.mp3` | `assets/audio/vocab/iney.mp3` | 1050 |
| мебель | `mebel.mp3` | `assets/audio/vocab/mebel.mp3` | 1200 |
| метель | `metel.mp3` | `assets/audio/vocab/metel.mp3` | 1350 |
| москва | `moskva.mp3` | `assets/audio/vocab/moskva.mp3` | 1450 |
| обезьяна | `obezyana.mp3` | `assets/audio/vocab/obezyana.mp3` | 1600 |
| платок | `platok.mp3` | `assets/audio/vocab/platok.mp3` | 1250 |
| родина | `rodina.mp3` | `assets/audio/vocab/rodina.mp3` | 1300 |
| сапоги | `sapogi.mp3` | `assets/audio/vocab/sapogi.mp3` | 1300 |
| сахар | `sakhar.mp3` | `assets/audio/vocab/sakhar.mp3` | 1250 |
| скоро | `skoro.mp3` | `assets/audio/vocab/skoro.mp3` | 1150 |
| учительница | `uchitelnitsa.mp3` | `assets/audio/vocab/uchitelnitsa.mp3` | 1800 |
| фамилия | `familiya.mp3` | `assets/audio/vocab/familiya.mp3` | 1300 |
| яблоня | `yablonya.mp3` | `assets/audio/vocab/yablonya.mp3` | 1350 |
| ягода | `yagoda.mp3` | `assets/audio/vocab/yagoda.mp3` | 1200 |
| жёлтый | `zhyoltyy.mp3` | `assets/audio/vocab/zhyoltyy.mp3` | 1200 |
| автомобиль | `avtomobil.mp3` | `assets/audio/vocab/avtomobil.mp3` | 2000 |
| адрес | `adres.mp3` | `assets/audio/vocab/adres.mp3` | 1150 |
| аллея | `alleya.mp3` | `assets/audio/vocab/alleya.mp3` | 1200 |
| аппетит | `appetit.mp3` | `assets/audio/vocab/appetit.mp3` | 1400 |
| багаж | `bagazh.mp3` | `assets/audio/vocab/bagazh.mp3` | 1250 |
| беседа | `beseda.mp3` | `assets/audio/vocab/beseda.mp3` | 1350 |
| библиотека | `biblioteka.mp3` | `assets/audio/vocab/biblioteka.mp3` | 1600 |
| болото | `boloto.mp3` | `assets/audio/vocab/boloto.mp3` | 1350 |
| вагон | `vagon.mp3` | `assets/audio/vocab/vagon.mp3` | 1200 |
| вокзал | `vokzal.mp3` | `assets/audio/vocab/vokzal.mp3` | 1300 |
| восток | `vostok.mp3` | `assets/audio/vocab/vostok.mp3` | 1250 |
| вчера | `vchera.mp3` | `assets/audio/vocab/vchera.mp3` | 900 |
| герой | `geroy.mp3` | `assets/audio/vocab/geroy.mp3` | 1100 |
| горох | `gorokh.mp3` | `assets/audio/vocab/gorokh.mp3` | 1050 |
| горизонт | `gorizont.mp3` | `assets/audio/vocab/gorizont.mp3` | 1300 |
| животное | `zhivotnoe.mp3` | `assets/audio/vocab/zhivotnoe.mp3` | 1300 |
| инженер | `inzhener.mp3` | `assets/audio/vocab/inzhener.mp3` | 1350 |
| календарь | `kalendar.mp3` | `assets/audio/vocab/kalendar.mp3` | 1600 |
| картофель | `kartofel.mp3` | `assets/audio/vocab/kartofel.mp3` | 1600 |
| килограмм | `kilogramm.mp3` | `assets/audio/vocab/kilogramm.mp3` | 1700 |
| коллектив | `kollektiv.mp3` | `assets/audio/vocab/kollektiv.mp3` | 1350 |
| компот | `kompot.mp3` | `assets/audio/vocab/kompot.mp3` | 1400 |
| компьютер | `kompyuter.mp3` | `assets/audio/vocab/kompyuter.mp3` | 1650 |
| конверт | `konvert.mp3` | `assets/audio/vocab/konvert.mp3` | 1450 |
| корабль | `korabl.mp3` | `assets/audio/vocab/korabl.mp3` | 1350 |
| корзина | `korzina.mp3` | `assets/audio/vocab/korzina.mp3` | 1550 |
| костёр | `kostyor.mp3` | `assets/audio/vocab/kostyor.mp3` | 1450 |
| лестница | `lestnitsa.mp3` | `assets/audio/vocab/lestnitsa.mp3` | 1600 |
| медленно | `medlenno.mp3` | `assets/audio/vocab/medlenno.mp3` | 1550 |
| огород | `ogorod.mp3` | `assets/audio/vocab/ogorod.mp3` | 1450 |
| огурец | `ogurets.mp3` | `assets/audio/vocab/ogurets.mp3` | 1500 |
| однажды | `odnazhdy.mp3` | `assets/audio/vocab/odnazhdy.mp3` | 1450 |
| орех | `orekh.mp3` | `assets/audio/vocab/orekh.mp3` | 1200 |
| осина | `osina.mp3` | `assets/audio/vocab/osina.mp3` | 1300 |
| победа | `pobeda.mp3` | `assets/audio/vocab/pobeda.mp3` | 1400 |
| портрет | `portret.mp3` | `assets/audio/vocab/portret.mp3` | 1350 |
| праздник | `prazdnik.mp3` | `assets/audio/vocab/prazdnik.mp3` | 1400 |
| привет | `privet.mp3` | `assets/audio/vocab/privet.mp3` | 1400 |
| природа | `priroda.mp3` | `assets/audio/vocab/priroda.mp3` | 1450 |
| профессия | `professiya.mp3` | `assets/audio/vocab/professiya.mp3` | 1650 |
| ракета | `raketa.mp3` | `assets/audio/vocab/raketa.mp3` | 1400 |
| расстояние | `rasstoyanie.mp3` | `assets/audio/vocab/rasstoyanie.mp3` | 1550 |
| рисунок | `risunok.mp3` | `assets/audio/vocab/risunok.mp3` | 1500 |
| ромашка | `romashka.mp3` | `assets/audio/vocab/romashka.mp3` | 1500 |
| салют | `salyut.mp3` | `assets/audio/vocab/salyut.mp3` | 1400 |
| самолёт | `samolyot.mp3` | `assets/audio/vocab/samolyot.mp3` | 1550 |
| свобода | `svoboda.mp3` | `assets/audio/vocab/svoboda.mp3` | 1450 |
| сирень | `siren.mp3` | `assets/audio/vocab/siren.mp3` | 1350 |
| солдат | `soldat.mp3` | `assets/audio/vocab/soldat.mp3` | 1400 |
| солома | `soloma.mp3` | `assets/audio/vocab/soloma.mp3` | 1450 |
| сочинение | `sochinenie.mp3` | `assets/audio/vocab/sochinenie.mp3` | 1700 |
| тарелка | `tarelka.mp3` | `assets/audio/vocab/tarelka.mp3` | 1300 |
| творог | `tvorog.mp3` | `assets/audio/vocab/tvorog.mp3` | 1400 |
| телефон | `telefon.mp3` | `assets/audio/vocab/telefon.mp3` | 1400 |
| трамвай | `tramvay.mp3` | `assets/audio/vocab/tramvay.mp3` | 1350 |
| чувство | `chuvstvo.mp3` | `assets/audio/vocab/chuvstvo.mp3` | 1100 |
| шоссе | `shosse.mp3` | `assets/audio/vocab/shosse.mp3` | 1250 |
| шофёр | `shofyor.mp3` | `assets/audio/vocab/shofyor.mp3` | 1200 |
| газета | `gazeta.mp3` | `assets/audio/vocab/gazeta.mp3` | 1400 |
| железо | `zhelezo.mp3` | `assets/audio/vocab/zhelezo.mp3` | 1350 |
| каникулы | `kanikuly.mp3` | `assets/audio/vocab/kanikuly.mp3` | 1500 |
| комбайн | `kombayn.mp3` | `assets/audio/vocab/kombayn.mp3` | 1400 |
| миллион | `million.mp3` | `assets/audio/vocab/million.mp3` | 1300 |
| назад | `nazad.mp3` | `assets/audio/vocab/nazad.mp3` | 1200 |
| правительство | `pravitelstvo.mp3` | `assets/audio/vocab/pravitelstvo.mp3` | 1650 |
| председатель | `predsedatel.mp3` | `assets/audio/vocab/predsedatel.mp3` | 1700 |
| прекрасный | `prekrasnyy.mp3` | `assets/audio/vocab/prekrasnyy.mp3` | 1550 |
| решение | `reshenie.mp3` | `assets/audio/vocab/reshenie.mp3` | 1500 |
| россия | `rossiya.mp3` | `assets/audio/vocab/rossiya.mp3` | 1500 |
| издалека | `izdaleka.mp3` | `assets/audio/vocab/izdaleka.mp3` | 1350 |
| двенадцать | `dvenadtsat.mp3` | `assets/audio/vocab/dvenadtsat.mp3` | 1750 |
| желать | `zhelat.mp3` | `assets/audio/vocab/zhelat.mp3` | 1400 |
| богатство | `bogatstvo.mp3` | `assets/audio/vocab/bogatstvo.mp3` | 1700 |
| ботинки | `botinki.mp3` | `assets/audio/vocab/botinki.mp3` | 1500 |
| аптека | `apteka.mp3` | `assets/audio/vocab/apteka.mp3` | 1400 |
| берег | `bereg.mp3` | `assets/audio/vocab/bereg.mp3` | 1250 |
| винегрет | `vinegret.mp3` | `assets/audio/vocab/vinegret.mp3` | 1550 |
| вместе | `vmeste.mp3` | `assets/audio/vocab/vmeste.mp3` | 1400 |
| восемь | `vosem.mp3` | `assets/audio/vocab/vosem.mp3` | 1350 |
| вторник | `vtornik.mp3` | `assets/audio/vocab/vtornik.mp3` | 1400 |
| гвоздика | `gvozdika.mp3` | `assets/audio/vocab/gvozdika.mp3` | 1500 |
| горячий | `goryachiy.mp3` | `assets/audio/vocab/goryachiy.mp3` | 1500 |
| завтрак | `zavtrak.mp3` | `assets/audio/vocab/zavtrak.mp3` | 1400 |
| запад | `zapad.mp3` | `assets/audio/vocab/zapad.mp3` | 1250 |
| заря | `zarya.mp3` | `assets/audio/vocab/zarya.mp3` | 1200 |
| комната | `komnata.mp3` | `assets/audio/vocab/komnata.mp3` | 1250 |
| космос | `kosmos.mp3` | `assets/audio/vocab/kosmos.mp3` | 1300 |
| лагерь | `lager.mp3` | `assets/audio/vocab/lager.mp3` | 1250 |
| овощи | `ovoshchi.mp3` | `assets/audio/vocab/ovoshchi.mp3` | 1200 |
| овёс | `ovyos.mp3` | `assets/audio/vocab/ovyos.mp3` | 1150 |
| одуванчик | `oduvanchik.mp3` | `assets/audio/vocab/oduvanchik.mp3` | 1550 |
| петрушка | `petrushka.mp3` | `assets/audio/vocab/petrushka.mp3` | 1400 |
| пирог | `pirog.mp3` | `assets/audio/vocab/pirog.mp3` | 1150 |
| платформа | `platforma.mp3` | `assets/audio/vocab/platforma.mp3` | 1500 |
| потом | `potom.mp3` | `assets/audio/vocab/potom.mp3` | 1150 |
| поэт | `poet.mp3` | `assets/audio/vocab/poet.mp3` | 1100 |
| пшеница | `pshenitsa.mp3` | `assets/audio/vocab/pshenitsa.mp3` | 1450 |
| пятница | `pyatnitsa.mp3` | `assets/audio/vocab/pyatnitsa.mp3` | 1550 |
| растение | `rastenie.mp3` | `assets/audio/vocab/rastenie.mp3` | 1600 |
| рябина | `ryabina.mp3` | `assets/audio/vocab/ryabina.mp3` | 1450 |
| соловей | `solovey.mp3` | `assets/audio/vocab/solovey.mp3` | 1400 |
| трактор | `traktor.mp3` | `assets/audio/vocab/traktor.mp3` | 1300 |
| троллейбус | `trolleybus.mp3` | `assets/audio/vocab/trolleybus.mp3` | 1700 |
| футбол | `futbol.mp3` | `assets/audio/vocab/futbol.mp3` | 1450 |
| космонавт | `kosmonavt.mp3` | `assets/audio/vocab/kosmonavt.mp3` | 1600 |
| кровать | `krovat.mp3` | `assets/audio/vocab/krovat.mp3` | 1300 |
| около | `okolo.mp3` | `assets/audio/vocab/okolo.mp3` | 1000 |
| погода | `pogoda.mp3` | `assets/audio/vocab/pogoda.mp3` | 1400 |
| аккуратно | `akkuratno.mp3` | `assets/audio/vocab/akkuratno.mp3` | 1550 |
| билет | `bilet.mp3` | `assets/audio/vocab/bilet.mp3` | 950 |
| велосипед | `velosiped.mp3` | `assets/audio/vocab/velosiped.mp3` | 1400 |
| волшебник | `volshebnik.mp3` | `assets/audio/vocab/volshebnik.mp3` | 1600 |
| впереди | `vperedi.mp3` | `assets/audio/vocab/vperedi.mp3` | 1300 |
| гореть | `goret.mp3` | `assets/audio/vocab/goret.mp3` | 1100 |
| директор | `direktor.mp3` | `assets/audio/vocab/direktor.mp3` | 1400 |
| коллекция | `kollektsiya.mp3` | `assets/audio/vocab/kollektsiya.mp3` | 1650 |
| командир | `komandir.mp3` | `assets/audio/vocab/komandir.mp3` | 1350 |
| металл | `metall.mp3` | `assets/audio/vocab/metall.mp3` | 1200 |
| пассажир | `passazhir.mp3` | `assets/audio/vocab/passazhir.mp3` | 1350 |
| путешествие | `puteshestvie.mp3` | `assets/audio/vocab/puteshestvie.mp3` | 1700 |
| электричество | `elektrichestvo.mp3` | `assets/audio/vocab/elektrichestvo.mp3` | 1750 |
| автобус | `avtobus.mp3` | `assets/audio/vocab/avtobus.mp3` | 1500 |
| агроном | `agronom.mp3` | `assets/audio/vocab/agronom.mp3` | 1450 |
| вдали | `vdali.mp3` | `assets/audio/vocab/vdali.mp3` | 1250 |
| везде | `vezde.mp3` | `assets/audio/vocab/vezde.mp3` | 1250 |
| ветеран | `veteran.mp3` | `assets/audio/vocab/veteran.mp3` | 1500 |
| викторина | `viktorina.mp3` | `assets/audio/vocab/viktorina.mp3` | 1800 |
| владелец | `vladelets.mp3` | `assets/audio/vocab/vladelets.mp3` | 1500 |
| впервые | `vpervye.mp3` | `assets/audio/vocab/vpervye.mp3` | 1450 |
| государство | `gosudarstvo.mp3` | `assets/audio/vocab/gosudarstvo.mp3` | 1750 |
| документ | `dokument.mp3` | `assets/audio/vocab/dokument.mp3` | 1550 |
| желание | `zhelanie.mp3` | `assets/audio/vocab/zhelanie.mp3` | 1550 |
| забота | `zabota.mp3` | `assets/audio/vocab/zabota.mp3` | 1400 |
| задача | `zadacha.mp3` | `assets/audio/vocab/zadacha.mp3` | 1550 |
| защита | `zashchita.mp3` | `assets/audio/vocab/zashchita.mp3` | 1500 |
| известный | `izvestnyy.mp3` | `assets/audio/vocab/izvestnyy.mp3` | 1550 |
| интересный | `interesnyy.mp3` | `assets/audio/vocab/interesnyy.mp3` | 1700 |
| кабинет | `kabinet.mp3` | `assets/audio/vocab/kabinet.mp3` | 1450 |
| квартал | `kvartal.mp3` | `assets/audio/vocab/kvartal.mp3` | 1400 |
| колокол | `kolokol.mp3` | `assets/audio/vocab/kolokol.mp3` | 1300 |
| команда | `komanda.mp3` | `assets/audio/vocab/komanda.mp3` | 1450 |
| красота | `krasota.mp3` | `assets/audio/vocab/krasota.mp3` | 1400 |
| маршрут | `marshrut.mp3` | `assets/audio/vocab/marshrut.mp3` | 1300 |
| медаль | `medal.mp3` | `assets/audio/vocab/medal.mp3` | 1300 |
| мечта | `mechta.mp3` | `assets/audio/vocab/mechta.mp3` | 1250 |
| молодец | `molodets.mp3` | `assets/audio/vocab/molodets.mp3` | 1400 |
| музей | `muzey.mp3` | `assets/audio/vocab/muzey.mp3` | 1250 |
| население | `naselenie.mp3` | `assets/audio/vocab/naselenie.mp3` | 1750 |
| настроение | `nastroenie.mp3` | `assets/audio/vocab/nastroenie.mp3` | 1750 |
| обещание | `obeshchanie.mp3` | `assets/audio/vocab/obeshchanie.mp3` | 1550 |
| огромный | `ogromnyy.mp3` | `assets/audio/vocab/ogromnyy.mp3` | 1350 |
| опасный | `opasnyy.mp3` | `assets/audio/vocab/opasnyy.mp3` | 1400 |
| оружие | `oruzhie.mp3` | `assets/audio/vocab/oruzhie.mp3` | 1400 |
| основа | `osnova.mp3` | `assets/audio/vocab/osnova.mp3` | 1250 |
| пейзаж | `peyzazh.mp3` | `assets/audio/vocab/peyzazh.mp3` | 1300 |
| период | `period.mp3` | `assets/audio/vocab/period.mp3` | 1150 |
| портфель | `portfel.mp3` | `assets/audio/vocab/portfel.mp3` | 1200 |
| поступок | `postupok.mp3` | `assets/audio/vocab/postupok.mp3` | 1300 |
| предмет | `predmet.mp3` | `assets/audio/vocab/predmet.mp3` | 1150 |
| привычка | `privychka.mp3` | `assets/audio/vocab/privychka.mp3` | 1350 |
| приключение | `priklyuchenie.mp3` | `assets/audio/vocab/priklyuchenie.mp3` | 1500 |
| процент | `protsent.mp3` | `assets/audio/vocab/protsent.mp3` | 1150 |
| разговор | `razgovor.mp3` | `assets/audio/vocab/razgovor.mp3` | 1350 |
| рассказ | `rasskaz.mp3` | `assets/audio/vocab/rasskaz.mp3` | 1450 |
| результат | `rezultat.mp3` | `assets/audio/vocab/rezultat.mp3` | 1700 |
| рекорд | `rekord.mp3` | `assets/audio/vocab/rekord.mp3` | 1450 |
| ремонт | `remont.mp3` | `assets/audio/vocab/remont.mp3` | 1350 |
| республика | `respublika.mp3` | `assets/audio/vocab/respublika.mp3` | 1600 |
| секрет | `sekret.mp3` | `assets/audio/vocab/sekret.mp3` | 1400 |
| сигнал | `signal.mp3` | `assets/audio/vocab/signal.mp3` | 1300 |
| событие | `sobytie.mp3` | `assets/audio/vocab/sobytie.mp3` | 1400 |
| совет | `sovet.mp3` | `assets/audio/vocab/sovet.mp3` | 1300 |
| солнце | `solntse.mp3` | `assets/audio/vocab/solntse.mp3` | 1250 |
| соревнование | `sorevnovanie.mp3` | `assets/audio/vocab/sorevnovanie.mp3` | 1700 |
| справедливость | `spravedlivost.mp3` | `assets/audio/vocab/spravedlivost.mp3` | 1650 |
| стадион | `stadion.mp3` | `assets/audio/vocab/stadion.mp3` | 1350 |
| старание | `staranie.mp3` | `assets/audio/vocab/staranie.mp3` | 1350 |
| стекло | `steklo.mp3` | `assets/audio/vocab/steklo.mp3` | 1200 |
| страница | `stranitsa.mp3` | `assets/audio/vocab/stranitsa.mp3` | 1450 |
| талант | `talant.mp3` | `assets/audio/vocab/talant.mp3` | 1250 |
| температура | `temperatura.mp3` | `assets/audio/vocab/temperatura.mp3` | 1650 |
| территория | `territoriya.mp3` | `assets/audio/vocab/territoriya.mp3` | 1550 |
| традиция | `traditsiya.mp3` | `assets/audio/vocab/traditsiya.mp3` | 1550 |
| тренировка | `trenirovka.mp3` | `assets/audio/vocab/trenirovka.mp3` | 1600 |
| убеждение | `ubezhdenie.mp3` | `assets/audio/vocab/ubezhdenie.mp3` | 1750 |
| уверенность | `uverennost.mp3` | `assets/audio/vocab/uverennost.mp3` | 1700 |
| удовольствие | `udovolstvie.mp3` | `assets/audio/vocab/udovolstvie.mp3` | 1750 |
| университет | `universitet.mp3` | `assets/audio/vocab/universitet.mp3` | 1750 |
| уравнение | `uravnenie.mp3` | `assets/audio/vocab/uravnenie.mp3` | 1600 |
| фантазия | `fantaziya.mp3` | `assets/audio/vocab/fantaziya.mp3` | 1400 |
| фигура | `figura.mp3` | `assets/audio/vocab/figura.mp3` | 1350 |
| характер | `kharakter.mp3` | `assets/audio/vocab/kharakter.mp3` | 1500 |
| хозяйство | `khozyaystvo.mp3` | `assets/audio/vocab/khozyaystvo.mp3` | 1650 |
| человек | `chelovek.mp3` | `assets/audio/vocab/chelovek.mp3` | 1400 |
| чемпион | `chempion.mp3` | `assets/audio/vocab/chempion.mp3` | 1500 |
| чудеса | `chudesa.mp3` | `assets/audio/vocab/chudesa.mp3` | 1350 |
| эксперимент | `eksperiment.mp3` | `assets/audio/vocab/eksperiment.mp3` | 1550 |
| энергия | `energiya.mp3` | `assets/audio/vocab/energiya.mp3` | 1450 |
| костюм | `kostyum.mp3` | `assets/audio/vocab/kostyum.mp3` | 1200 |
| слева | `sleva.mp3` | `assets/audio/vocab/sleva.mp3` | 1200 |
| справа | `sprava.mp3` | `assets/audio/vocab/sprava.mp3` | 1250 |
| налево | `nalevo.mp3` | `assets/audio/vocab/nalevo.mp3` | 1300 |
| направо | `napravo.mp3` | `assets/audio/vocab/napravo.mp3` | 1400 |
| фиолетовый | `fioletovyy.mp3` | `assets/audio/vocab/fioletovyy.mp3` | 1650 |
| капитан | `kapitan.mp3` | `assets/audio/vocab/kapitan.mp3` | 1350 |
| дельфин | `delfin.mp3` | `assets/audio/vocab/delfin.mp3` | 1300 |
| конфеты | `konfety.mp3` | `assets/audio/vocab/konfety.mp3` | 1350 |
| концерт | `kontsert.mp3` | `assets/audio/vocab/kontsert.mp3` | 1350 |
| кроссворд | `krossvord.mp3` | `assets/audio/vocab/krossvord.mp3` | 1450 |
| свитер | `sviter.mp3` | `assets/audio/vocab/sviter.mp3` | 1350 |
| смородина | `smorodina.mp3` | `assets/audio/vocab/smorodina.mp3` | 1650 |
| серебро | `serebro.mp3` | `assets/audio/vocab/serebro.mp3` | 1350 |
| коридор | `koridor.mp3` | `assets/audio/vocab/koridor.mp3` | 1200 |
| истина | `istina.mp3` | `assets/audio/vocab/istina.mp3` | 1200 |

## Формат и папки

| Папка | Что лежит | Куда подключается |
|---|---|---|
| `assets/audio/bukvi/` | 33 имени букв (`A.mp3`, `b.mp3`, …) | `LETTER_AUDIO` (`src/utils/letterAudio.ts`) |
| `assets/audio/bukvi/words/` | слова (в т.ч. все слова логопедии) | `WORD_AUDIO` (`src/utils/letterAudio.ts`) |
| `assets/audio/slogi/` | слоги для чтения/тренажёров | `SYLLABLE_AUDIO` (`src/utils/syllableAudio.ts`) |
| `assets/audio/actions/` | короткие фразы-действия (задания, похвалы, меню) | `ACTION_AUDIO` (`src/utils/actionAudio.ts`) |
| `assets/audio/frazy/` | фразы-подсказки (паровозик, логопедия) | `ACTION_AUDIO` (`src/utils/actionAudio.ts`) |
| `assets/audio/sentences/` | целые предложения «Собери предложение» | `SENTENCE_AUDIO` (`src/utils/sentenceAudio.ts`) |
| `assets/audio/styhi/` | стихи-рифмы на 33 буквы | `RHYME_AUDIO` (`src/utils/rhymeAudio.ts`) |
| `assets/audio/styhi_words/` | стихи-двустишия к словам build-word | `VERSE_AUDIO` (`src/utils/verseAudio.ts`) |
| `assets/audio/styhi_zaitsev/` | стихи к словам «Кубиков Зайцева» | `VERSE_ZAITSEV_AUDIO` (`src/utils/verseZaitsevAudio.ts`) |
| `assets/audio/skazki/` | строки сказок по слогам | `SKAZKA_LINE_AUDIO` → `ACTION_AUDIO` |
| `assets/audio/fakty/` | факты «Почемучки» (сайт/игра) | витрина (`showcase`) |
| `assets/audio/en/` | английские буквы и слова | `LETTER_AUDIO_EN` / `WORD_AUDIO_EN` (`letterAudioEn.ts`) |
| `assets/audio/ru/words/` | русские переводы EN-слов | `RU_TRANSLATION_AUDIO` (`ruWordAudio.ts`) |
| `assets/audio/zadaniya/` | интро-озвучка выпусков тренажёра | `src/app/logopediya-bukvy.web.tsx` |
| `assets/audio/temp/` | старые черновики/рабочие файлы (не подключены) | не использовать без проверки |

> Имена файлов — транслит владельца; в разных папках конвенции отличаются (`slogi/`: ж→j, х→h, ц→c, ч→ch, ш=щ→sh, ы→yi; `bukvi/`: ж→zh, х→kh, ц→ts, ч→ch, ш→sh, щ→shch, ы→y). Всегда копируй имя из таблицы ниже.

## Ревизия 2026-12-23: что озвучено

Волна логопедии (`docs/ozvuchka-logopediya-2026-12-23.md`) выполнена полностью: **323 записи** из `assets/temp/` пережаты в 96 кбит/с mono 44.1 кГц и разложены (было 6.14 МБ → стало 3.08 МБ):
- `assets/audio/bukvi/words/` — 102 новых слова; дополнительно подключены 66 готовых файлов и 3 переиспользованные записи (`еда`, `конь`, `шарики`) → `WORD_AUDIO` = 394 ключа.
- `assets/audio/slogi/` — 215 новых слогов; дополнительно подключены 3 готовых (`лы`, `ру`, `су`) → `SYLLABLE_AUDIO` = 417 ключей.
- `assets/audio/frazy/` — 6 фраз-подсказок «Гласные и согласные» / «Твёрдый или мягкий» → `ACTION_AUDIO` (всего 138 ключей с учётом сказок).

### Сводка по папкам `assets/audio/` (аудит диска, 2026-12-23)

| Папка | mp3 | Вес, МБ | Не подключено ни в одной карте |
|---|---:|---:|---:|
| `assets/audio/actions/` | 125 | 2.65 | 0 |
| `assets/audio/bukvi/` | 33 (+400 в words/) | 0.28 | 0 |
| `assets/audio/en/` | 161 | 1.68 | 0 |
| `assets/audio/fakty/` | 36 | 7.09 | 8 |
| `assets/audio/frazy/` | 20 | 0.37 | 7 |
| `assets/audio/music/` | 10 | 9.39 | 0 |
| `assets/audio/ru/` | 106 | 1.09 | 0 |
| `assets/audio/sentences/` | 25 | 0.44 | 0 |
| `assets/audio/skazki/` | 191 | 5.61 | 0 |
| `assets/audio/slogi/` | 433 | 4.05 | 16 |
| `assets/audio/styhi/` | 33 | 3.23 | 0 |
| `assets/audio/styhi_words/` | 89 | 4.50 | 0 |
| `assets/audio/styhi_zaitsev/` | 13 | 0.61 | 0 |
| `assets/audio/temp/` | 144 | 25.79 | 144 |
| `assets/audio/zadaniya/` | 15 | 3.60 | 15 |

**Найдено при ревизии (не удалялось, решение за владельцем):**
- `assets/audio/bukvi/words/` без карты: `dinozavr.mp3`, `elochka.mp3`, `emkost.mp3`, `igla.mp3`, `shchiptsy.mp3`, `shum.mp3`, `velosiped.mp3`, `yorzh.mp3`, `zont.mp3`.
- `assets/audio/slogi/` без карты: `gr.mp3`, `gri.mp3`, `koti.mp3`, `lis.mp3`, `mashh.mp3`, `mashi.mp3`, `mashin.mp3`, `rake.mp3`, `raket.mp3`, `ry.mp3`, `ryb.mp3`, `sl.mp3`, `slo.mp3`, `zv.mp3`, `zve.mp3`, `zvezd.mp3`.
- `assets/audio/frazy/` без карты игры: `eto.mp3`, `horoshaya-popytka.mp3`, `molodets-uroven-proyden.mp3`, `v-konce-slova.mp3`, `v-nachale-slova.mp3`, `v-seredine-slova.mp3`, `verno.mp3` (часть используется на витрине/в тренажёре чтения).
- `assets/temp/` после применения волны логопедии очищен от 323 применённых mp3 (остальные файлы папки не тронуты).

### Витрина `showcase/src/assets/audio/` (дубли для сайта)

| Папка | mp3 | Назначение |
|---|---:|---|
| `showcase/src/assets/audio/bukvi/` | 12 | буквы для витрины |
| `showcase/src/assets/audio/fakty/` | 36 | факты «Почемучки» |
| `showcase/src/assets/audio/frazy/` | 23 | фразы тренажёра чтения + 6 новых фраз логопедии |
| `showcase/src/assets/audio/skazki/` | 191 | строки сказок по слогам |
| `showcase/src/assets/audio/slogi/` | 434 | склады витрины (все слоги игры) |
| `showcase/src/assets/audio/words/` | 404 | слова витрины (все слова игры) |
| `showcase/src/assets/audio/zadaniya/` | 15 | интро выпусков тренажёра |
| `showcase/src/assets/audio/zvuki/` | 26 | звуки для витрины (+ `zh.mp3`, `j.mp3` для Ж/Й) |

**Подключение витрины 2026-12-23:** новые записи скопированы в `showcase/src/assets/audio/{words,slogi,frazy}` и подключены во всех играх раздела «Логопедия и игры с буквами» на `/poleznoe/`:
- **Пароль из первых букв / из слогов** — слова озвучиваются записями `/audio/words` (data-audio у всех 220 и 72 кнопок).
- **Волшебная буква** — нажатие на картинку озвучивает слово-основу (`/audio/words/<slug>.mp3`, у «ухи» — `ukha.mp3`), победа — `frazy/molodec.mp3`; добавлен значок 🔊.
- **Логопедические кружочки** — слоги и слова из записей (`SYLLABLE_AUDIO` в `showcase/src/data/kruzhochki.mjs`: «ры»→`ryu`, «шу»→`shu2`, как в игре).
- **Гласные и согласные** — все буквы из `/audio/zvuki|bukvi` (добавлены `zvuki/zh.mp3`, `zvuki/j.mp3`), новые фразы `logopediya-gs-glasnyj/soglasnyj/podumaj-ewyo/molodec-vse-bukvy-v-domikah.mp3`.
- **Определи первый звук** — слова и звуки букв из записей; победа — `frazy/molodec.mp3`.
- **Твёрдый или мягкий** — слова и слоги-близнецы из записей, подсказка «твёрдый»/«мягкий» — `frazy/logopediya-tm-tverdyj|myagkij.mp3`, победа — `molodec.mp3`.
- **Волшебная мозаика** — слово при победе, буквы в режиме «Буквы вслух» — записи букв (`data-letter-audio`).
- **Рабочие листы по буквам** — все 1366 элементов со словами/слогами получили записи (алиасы транслита в `bukvy-zadaniya-pages.mjs`, 27 слогов в `SYLLABLE_AUDIO`), похвала в лабиринте — `molodec.mp3`.
- **Автоматизация звуков** — слова/слоги, найденные по имени файла, подхватываются автоматически (часть слов автоматизации в записях отсутствует — остаётся синтез).

Тексты витринных записей и что осталось записать — `docs/tts-zapisi-2026-12-16.md`.

## Веб-игра · буквы и «Паровозик звуков» (30.12.2026)

Записи утверждённой рассказчицы. MP3, моно, 44,1 кГц, 96 кбит/с. Последний столбец задаёт длительность шага в голосовых последовательностях.

**«Паровозик звуков».** Вступление и отдельные согласные для поиска звука в слове, `src/utils/actionAudio.ts`. Вступление воспроизводится без объявления названия игры.

| Ключ | Текст или звук | Файл | мс |
|---|---|---|---:|
| `parovozik-start` | Паровоз привёз грузы! Послушай звук и слово. Где спрятался звук? В начале, в середине или в конце слова? Перетащи картинку в нужный вагон. Поехали! | `assets/audio/frazy/parovozik-start.mp3` | 14950 |
| `parovozik-Б` | Ищем звук «б». | `assets/audio/parovozik/b.mp3` | 1500 |
| `parovozik-В` | Ищем звук «в». | `assets/audio/parovozik/v.mp3` | 2000 |
| `parovozik-Д` | Ищем звук «д». | `assets/audio/parovozik/d.mp3` | 1700 |
| `parovozik-З` | Ищем звук «з». | `assets/audio/parovozik/z.mp3` | 2000 |
| `parovozik-К` | Ищем звук «к». | `assets/audio/parovozik/k.mp3` | 1600 |
| `parovozik-Л` | Ищем звук «л». | `assets/audio/parovozik/l.mp3` | 2100 |
| `parovozik-М` | Ищем звук «м». | `assets/audio/parovozik/m.mp3` | 2000 |
| `parovozik-Н` | Ищем звук «н». | `assets/audio/parovozik/n.mp3` | 1750 |
| `parovozik-П` | Ищем звук «п». | `assets/audio/parovozik/p.mp3` | 1550 |
| `parovozik-Р` | Ищем звук «р». | `assets/audio/parovozik/r.mp3` | 1750 |
| `parovozik-С` | Ищем звук «с». | `assets/audio/parovozik/s.mp3` | 2000 |
| `parovozik-Т` | Ищем звук «т». | `assets/audio/parovozik/t.mp3` | 1350 |
| `parovozik-Ф` | Ищем звук «ф». | `assets/audio/parovozik/f.mp3` | 2100 |
| `parovozik-Х` | Ищем звук «х». | `assets/audio/parovozik/kh.mp3` | 2100 |
| `parovozik-Ч` | Ищем звук «ч». | `assets/audio/parovozik/ch.mp3` | 1550 |
| `parovozik-Ш` | Ищем звук «ш». | `assets/audio/parovozik/sh.mp3` | 2000 |

## Буквы — `assets/audio/bukvi/` (33)

| Буква | Файл | Где лежит |
|---|---|---|
| А | `A.mp3` | `assets/audio/bukvi/A.mp3` |
| Б | `b.mp3` | `assets/audio/bukvi/b.mp3` |
| В | `v.mp3` | `assets/audio/bukvi/v.mp3` |
| Г | `g.mp3` | `assets/audio/bukvi/g.mp3` |
| Д | `d.mp3` | `assets/audio/bukvi/d.mp3` |
| Е | `e.mp3` | `assets/audio/bukvi/e.mp3` |
| Ё | `yo.mp3` | `assets/audio/bukvi/yo.mp3` |
| Ж | `je.mp3` | `assets/audio/bukvi/je.mp3` |
| З | `ze.mp3` | `assets/audio/bukvi/ze.mp3` |
| И | `i.mp3` | `assets/audio/bukvi/i.mp3` |
| Й | `iii.mp3` | `assets/audio/bukvi/iii.mp3` |
| К | `ka.mp3` | `assets/audio/bukvi/ka.mp3` |
| Л | `l.mp3` | `assets/audio/bukvi/l.mp3` |
| М | `m.mp3` | `assets/audio/bukvi/m.mp3` |
| Н | `n.mp3` | `assets/audio/bukvi/n.mp3` |
| О | `o.mp3` | `assets/audio/bukvi/o.mp3` |
| П | `pe.mp3` | `assets/audio/bukvi/pe.mp3` |
| Р | `r.mp3` | `assets/audio/bukvi/r.mp3` |
| С | `s.mp3` | `assets/audio/bukvi/s.mp3` |
| Т | `t.mp3` | `assets/audio/bukvi/t.mp3` |
| У | `u.mp3` | `assets/audio/bukvi/u.mp3` |
| Ф | `f.mp3` | `assets/audio/bukvi/f.mp3` |
| Х | `kh.mp3` | `assets/audio/bukvi/kh.mp3` |
| Ц | `ts.mp3` | `assets/audio/bukvi/ts.mp3` |
| Ч | `ch.mp3` | `assets/audio/bukvi/ch.mp3` |
| Ш | `sha.mp3` | `assets/audio/bukvi/sha.mp3` |
| Щ | `sh.mp3` | `assets/audio/bukvi/sh.mp3` |
| Ъ | `tvznak.mp3` | `assets/audio/bukvi/tvznak.mp3` |
| Ы | `iu.mp3` | `assets/audio/bukvi/iu.mp3` |
| Ь | `soft.mp3` | `assets/audio/bukvi/soft.mp3` |
| Э | `eu.mp3` | `assets/audio/bukvi/eu.mp3` |
| Ю | `yu.mp3` | `assets/audio/bukvi/yu.mp3` |
| Я | `ya.mp3` | `assets/audio/bukvi/ya.mp3` |

## Слова — `assets/audio/bukvi/words/` (395)

| Слово (текст озвучки) | Файл | Где лежит | Примечание |
|---|---|---|---|
| арбуз | `arbuz.mp3` | `assets/audio/bukvi/words/arbuz.mp3` | — |
| ананас | `ananas.mp3` | `assets/audio/bukvi/words/ananas.mp3` | — |
| банан | `banan.mp3` | `assets/audio/bukvi/words/banan.mp3` | — |
| бабочка | `babochka.mp3` | `assets/audio/bukvi/words/babochka.mp3` | — |
| виноград | `vinograd.mp3` | `assets/audio/bukvi/words/vinograd.mp3` | — |
| волк | `volk.mp3` | `assets/audio/bukvi/words/volk.mp3` | — |
| вертолёт | `vertolet.mp3` | `assets/audio/bukvi/words/vertolet.mp3` | — |
| воробей | `vorobey.mp3` | `assets/audio/bukvi/words/vorobey.mp3` | — |
| гриб | `grib.mp3` | `assets/audio/bukvi/words/grib.mp3` | — |
| горилла | `gorrila.mp3` | `assets/audio/bukvi/words/gorrila.mp3` | — |
| голубь | `golub.mp3` | `assets/audio/bukvi/words/golub.mp3` | — |
| дом | `dom.mp3` | `assets/audio/bukvi/words/dom.mp3` | — |
| дельфин | `delfin.mp3` | `assets/audio/bukvi/words/delfin.mp3` | — |
| дерево | `derevo.mp3` | `assets/audio/bukvi/words/derevo.mp3` | — |
| енот | `enot.mp3` | `assets/audio/bukvi/words/enot.mp3` | — |
| единорог | `edinorog.mp3` | `assets/audio/bukvi/words/edinorog.mp3` | — |
| ёжик | `ejik.mp3` | `assets/audio/bukvi/words/ejik.mp3` | — |
| ёлка | `elka.mp3` | `assets/audio/bukvi/words/elka.mp3` | — |
| жираф | `jiraf.mp3` | `assets/audio/bukvi/words/jiraf.mp3` | — |
| жук | `juk.mp3` | `assets/audio/bukvi/words/juk.mp3` | — |
| жаба | `jaba.mp3` | `assets/audio/bukvi/words/jaba.mp3` | — |
| зебра | `zebra.mp3` | `assets/audio/bukvi/words/zebra.mp3` | — |
| заяц | `zayaz.mp3` | `assets/audio/bukvi/words/zayaz.mp3` | — |
| змея | `zmeya.mp3` | `assets/audio/bukvi/words/zmeya.mp3` | — |
| индюк | `induk.mp3` | `assets/audio/bukvi/words/induk.mp3` | — |
| игрушка | `igrushka.mp3` | `assets/audio/bukvi/words/igrushka.mp3` | — |
| йогурт | `yogurt.mp3` | `assets/audio/bukvi/words/yogurt.mp3` | — |
| йога | `yoga.mp3` | `assets/audio/bukvi/words/yoga.mp3` | — |
| корова | `korova.mp3` | `assets/audio/bukvi/words/korova.mp3` | — |
| кот | `kot.mp3` | `assets/audio/bukvi/words/kot.mp3` | — |
| коала | `koala.mp3` | `assets/audio/bukvi/words/koala.mp3` | — |
| лев | `lev.mp3` | `assets/audio/bukvi/words/lev.mp3` | — |
| лимон | `limon.mp3` | `assets/audio/bukvi/words/limon.mp3` | — |
| леопард | `leopard.mp3` | `assets/audio/bukvi/words/leopard.mp3` | — |
| мышка | `mishka.mp3` | `assets/audio/bukvi/words/mishka.mp3` | — |
| медведь | `medved.mp3` | `assets/audio/bukvi/words/medved.mp3` | — |
| мороженое | `morojenoe.mp3` | `assets/audio/bukvi/words/morojenoe.mp3` | — |
| носорог | `nosorog.mp3` | `assets/audio/bukvi/words/nosorog.mp3` | — |
| носки | `noski.mp3` | `assets/audio/bukvi/words/noski.mp3` | — |
| ножницы | `nojnizi.mp3` | `assets/audio/bukvi/words/nojnizi.mp3` | — |
| облако | `oblako.mp3` | `assets/audio/bukvi/words/oblako.mp3` | — |
| осьминог | `osminog.mp3` | `assets/audio/bukvi/words/osminog.mp3` | — |
| олень | `olen.mp3` | `assets/audio/bukvi/words/olen.mp3` | — |
| пингвин | `pingvin.mp3` | `assets/audio/bukvi/words/pingvin.mp3` | — |
| петух | `petuh.mp3` | `assets/audio/bukvi/words/petuh.mp3` | — |
| помидор | `pomidor.mp3` | `assets/audio/bukvi/words/pomidor.mp3` | — |
| рыба | `ryba.mp3` | `assets/audio/bukvi/words/ryba.mp3` | — |
| ромашка | `romashka.mp3` | `assets/audio/bukvi/words/romashka.mp3` | — |
| ракета | `raketa.mp3` | `assets/audio/bukvi/words/raketa.mp3` | — |
| слон | `slon.mp3` | `assets/audio/bukvi/words/slon.mp3` | — |
| сова | `sova.mp3` | `assets/audio/bukvi/words/sova.mp3` | — |
| собака | `sobaka.mp3` | `assets/audio/bukvi/words/sobaka.mp3` | — |
| самолёт | `samolet.mp3` | `assets/audio/bukvi/words/samolet.mp3` | — |
| тигр | `tiger.mp3` | `assets/audio/bukvi/words/tiger.mp3` | — |
| торт | `tort.mp3` | `assets/audio/bukvi/words/tort.mp3` | — |
| трактор | `traktor.mp3` | `assets/audio/bukvi/words/traktor.mp3` | — |
| улитка | `ulitka.mp3` | `assets/audio/bukvi/words/ulitka.mp3` | — |
| утёнок | `utenok.mp3` | `assets/audio/bukvi/words/utenok.mp3` | — |
| фламинго | `flamingo.mp3` | `assets/audio/bukvi/words/flamingo.mp3` | — |
| фотоаппарат | `fotoapparat.mp3` | `assets/audio/bukvi/words/fotoapparat.mp3` | — |
| фонарь | `fonar.mp3` | `assets/audio/bukvi/words/fonar.mp3` | — |
| хлеб | `hleb.mp3` | `assets/audio/bukvi/words/hleb.mp3` | — |
| халат | `halat.mp3` | `assets/audio/bukvi/words/halat.mp3` | — |
| холодильник | `holodilnik.mp3` | `assets/audio/bukvi/words/holodilnik.mp3` | — |
| цветок | `cvetok.mp3` | `assets/audio/bukvi/words/cvetok.mp3` | — |
| цыплёнок | `cyplenok.mp3` | `assets/audio/bukvi/words/cyplenok.mp3` | — |
| цирк | `cyrk.mp3` | `assets/audio/bukvi/words/cyrk.mp3` | — |
| часы | `chasy.mp3` | `assets/audio/bukvi/words/chasy.mp3` | — |
| черепаха | `cherepaha.mp3` | `assets/audio/bukvi/words/cherepaha.mp3` | — |
| чайник | `chainik.mp3` | `assets/audio/bukvi/words/chainik.mp3` | — |
| шапка | `shapka.mp3` | `assets/audio/bukvi/words/shapka.mp3` | — |
| шар | `shar.mp3` | `assets/audio/bukvi/words/shar.mp3` | — |
| щука | `shuka.mp3` | `assets/audio/bukvi/words/shuka.mp3` | — |
| щётка | `shetka.mp3` | `assets/audio/bukvi/words/shetka.mp3` | — |
| подъезд | `podezd.mp3` | `assets/audio/bukvi/words/podezd.mp3` | — |
| въезд | `vezd.mp3` | `assets/audio/bukvi/words/vezd.mp3` | — |
| объявление | `obyavlenie.mp3` | `assets/audio/bukvi/words/obyavlenie.mp3` | «Алфавит», Ъ. Целое слово из `assets/audio/styhi/tvznak.mp3` (5,461–6,525 с), 1100 мс с округлением |
| сыр | `syr.mp3` | `assets/audio/bukvi/words/syr.mp3` | — |
| мышь | `mysh.mp3` | `assets/audio/bukvi/words/mysh.mp3` | — |
| лось | `los.mp3` | `assets/audio/bukvi/words/los.mp3` | — |
| эскимо | `eskomo.mp3` | `assets/audio/bukvi/words/eskomo.mp3` | — |
| экскаватор | `ekskavator.mp3` | `assets/audio/bukvi/words/ekskavator.mp3` | — |
| юбка | `ybka.mp3` | `assets/audio/bukvi/words/ybka.mp3` | — |
| юла | `yula.mp3` | `assets/audio/bukvi/words/yula.mp3` | — |
| яблоко | `yabloko.mp3` | `assets/audio/bukvi/words/yabloko.mp3` | — |
| ящерица | `yasherica.mp3` | `assets/audio/bukvi/words/yasherica.mp3` | — |
| аист | `aist.mp3` | `assets/audio/bukvi/words/aist.mp3` | — |
| астра | `astra.mp3` | `assets/audio/bukvi/words/astra.mp3` | — |
| бабушка | `babushka.mp3` | `assets/audio/bukvi/words/babushka.mp3` | — |
| барабан | `baraban.mp3` | `assets/audio/bukvi/words/baraban.mp3` | — |
| бежит | `bejit.mp3` | `assets/audio/bukvi/words/bejit.mp3` | — |
| белка | `belka.mp3` | `assets/audio/bukvi/words/belka.mp3` | — |
| брат | `brat.mp3` | `assets/audio/bukvi/words/brat.mp3` | — |
| цапля | `caplya.mp3` | `assets/audio/bukvi/words/caplya.mp3` | — |
| чай | `chay.mp3` | `assets/audio/bukvi/words/chay.mp3` | — |
| чинит | `chinit.mp3` | `assets/audio/bukvi/words/chinit.mp3` | — |
| читает | `chitaet.mp3` | `assets/audio/bukvi/words/chitaet.mp3` | — |
| дети | `deti.mp3` | `assets/audio/bukvi/words/deti.mp3` | — |
| девочка | `devochka.mp3` | `assets/audio/bukvi/words/devochka.mp3` | — |
| дождь | `dojd.mp3` | `assets/audio/bukvi/words/dojd.mp3` | — |
| дома | `doma.mp3` | `assets/audio/bukvi/words/doma.mp3` | — |
| дверь | `dver.mp3` | `assets/audio/bukvi/words/dver.mp3` | — |
| дятел | `dyatel.mp3` | `assets/audio/bukvi/words/dyatel.mp3` | — |
| ежевика | `ejevika.mp3` | `assets/audio/bukvi/words/ejevika.mp3` | — |
| ель | `el.mp3` | `assets/audio/bukvi/words/el.mp3` | — |
| ест | `est.mp3` | `assets/audio/bukvi/words/est.mp3` | — |
| этаж | `etaj.mp3` | `assets/audio/bukvi/words/etaj.mp3` | — |
| флаг | `flag.mp3` | `assets/audio/bukvi/words/flag.mp3` | — |
| футбол | `futbol.mp3` | `assets/audio/bukvi/words/futbol.mp3` | — |
| гном | `gnom.mp3` | `assets/audio/bukvi/words/gnom.mp3` | — |
| гора | `gora.mp3` | `assets/audio/bukvi/words/gora.mp3` | — |
| груша | `grusha.mp3` | `assets/audio/bukvi/words/grusha.mp3` | — |
| хомяк | `homyak.mp3` | `assets/audio/bukvi/words/homyak.mp3` | — |
| хвост | `hvost.mp3` | `assets/audio/bukvi/words/hvost.mp3` | — |
| идёт | `idet.mp3` | `assets/audio/bukvi/words/idet.mp3` | — |
| играет | `igraet.mp3` | `assets/audio/bukvi/words/igraet.mp3` | — |
| играют | `igrayut.mp3` | `assets/audio/bukvi/words/igrayut.mp3` | — |
| ива | `iva.mp3` | `assets/audio/bukvi/words/iva.mp3` | — |
| картина | `kartina.mp3` | `assets/audio/bukvi/words/kartina.mp3` | — |
| кит | `kit.mp3` | `assets/audio/bukvi/words/kit.mp3` | — |
| книгу | `knigu.mp3` | `assets/audio/bukvi/words/knigu.mp3` | — |
| коньки | `konki.mp3` | `assets/audio/bukvi/words/konki.mp3` | — |
| кошка | `koshka.mp3` | `assets/audio/bukvi/words/koshka.mp3` | — |
| кость | `kost.mp3` | `assets/audio/bukvi/words/kost.mp3` | — |
| кота | `kota.mp3` | `assets/audio/bukvi/words/kota.mp3` | — |
| коза | `koza.mp3` | `assets/audio/bukvi/words/koza.mp3` | — |
| кровать | `krovat.mp3` | `assets/audio/bukvi/words/krovat.mp3` | — |
| курица | `kurica.mp3` | `assets/audio/bukvi/words/kurica.mp3` | — |
| лает | `laet.mp3` | `assets/audio/bukvi/words/laet.mp3` | — |
| лес | `les.mp3` | `assets/audio/bukvi/words/les.mp3` | — |
| летит | `letit.mp3` | `assets/audio/bukvi/words/letit.mp3` | — |
| лиса | `lisa.mp3` | `assets/audio/bukvi/words/lisa.mp3` | — |
| ловит | `lovit.mp3` | `assets/audio/bukvi/words/lovit.mp3` | — |
| луна | `luna.mp3` | `assets/audio/bukvi/words/luna.mp3` | — |
| мальчик | `malchik.mp3` | `assets/audio/bukvi/words/malchik.mp3` | — |
| мама | `mama.mp3` | `assets/audio/bukvi/words/mama.mp3` | — |
| машина | `mashina.mp3` | `assets/audio/bukvi/words/mashina.mp3` | — |
| моет | `moet.mp3` | `assets/audio/bukvi/words/moet.mp3` | — |
| молоко | `moloko.mp3` | `assets/audio/bukvi/words/moloko.mp3` | — |
| море | `more.mp3` | `assets/audio/bukvi/words/more.mp3` | — |
| морковь | `morkov.mp3` | `assets/audio/bukvi/words/morkov.mp3` | — |
| мяч | `myach.mp3` | `assets/audio/bukvi/words/myach.mp3` | — |
| мышку | `myshku.mp3` | `assets/audio/bukvi/words/myshku.mp3` | — |
| нос | `nos.mp3` | `assets/audio/bukvi/words/nos.mp3` | — |
| обезьяна | `obezyana.mp3` | `assets/audio/bukvi/words/obezyana.mp3` | — |
| окно | `okno.mp3` | `assets/audio/bukvi/words/okno.mp3` | — |
| оля | `olya.mp3` | `assets/audio/bukvi/words/olya.mp3` | — |
| орех | `oreh.mp3` | `assets/audio/bukvi/words/oreh.mp3` | — |
| панда | `panda.mp3` | `assets/audio/bukvi/words/panda.mp3` | — |
| папа | `papa.mp3` | `assets/audio/bukvi/words/papa.mp3` | — |
| пёс | `pes.mp3` | `assets/audio/bukvi/words/pes.mp3` | — |
| пьёт | `pet.mp3` | `assets/audio/bukvi/words/pet.mp3` | — |
| пицца | `picca.mp3` | `assets/audio/bukvi/words/picca.mp3` | — |
| поёт | `poet.mp3` | `assets/audio/bukvi/words/poet.mp3` | — |
| поезд | `poezd.mp3` | `assets/audio/bukvi/words/poezd.mp3` | — |
| птица | `ptica.mp3` | `assets/audio/bukvi/words/ptica.mp3` | — |
| рак | `rak.mp3` | `assets/audio/bukvi/words/rak.mp3` | — |
| раму | `ramu.mp3` | `assets/audio/bukvi/words/ramu.mp3` | — |
| река | `reka.mp3` | `assets/audio/bukvi/words/reka.mp3` | — |
| рисует | `risuet.mp3` | `assets/audio/bukvi/words/risuet.mp3` | — |
| робот | `robot.mp3` | `assets/audio/bukvi/words/robot.mp3` | — |
| роза | `roza.mp3` | `assets/audio/bukvi/words/roza.mp3` | — |
| рыбу | `rybu.mp3` | `assets/audio/bukvi/words/rybu.mp3` | — |
| шарф | `sharf.mp3` | `assets/audio/bukvi/words/sharf.mp3` | — |
| шарик | `sharik.mp3` | `assets/audio/bukvi/words/sharik.mp3` | — |
| щенок | `shenok.mp3` | `assets/audio/bukvi/words/shenok.mp3` | — |
| шоколад | `shokolad.mp3` | `assets/audio/bukvi/words/shokolad.mp3` | — |
| снег | `sneg.mp3` | `assets/audio/bukvi/words/sneg.mp3` | — |
| солнце | `solnce.mp3` | `assets/audio/bukvi/words/solnce.mp3` | — |
| спит | `spit.mp3` | `assets/audio/bukvi/words/spit.mp3` | — |
| стул | `stul.mp3` | `assets/audio/bukvi/words/stul.mp3` | — |
| суп | `sup.mp3` | `assets/audio/bukvi/words/sup.mp3` | — |
| светит | `svetit.mp3` | `assets/audio/bukvi/words/svetit.mp3` | — |
| телефон | `telefon.mp3` | `assets/audio/bukvi/words/telefon.mp3` | — |
| трава | `trava.mp3` | `assets/audio/bukvi/words/trava.mp3` | — |
| тучи | `tuchi.mp3` | `assets/audio/bukvi/words/tuchi.mp3` | — |
| ухо | `uho.mp3` | `assets/audio/bukvi/words/uho.mp3` | — |
| утка | `utka.mp3` | `assets/audio/bukvi/words/utka.mp3` | — |
| варит | `varit.mp3` | `assets/audio/bukvi/words/varit.mp3` | — |
| вместе | `vmeste.mp3` | `assets/audio/bukvi/words/vmeste.mp3` | — |
| вода | `voda.mp3` | `assets/audio/bukvi/words/voda.mp3` | — |
| ворона | `vorona.mp3` | `assets/audio/bukvi/words/vorona.mp3` | — |
| вяжет | `vyajet.mp3` | `assets/audio/bukvi/words/vyajet.mp3` | — |
| ягода | `yagoda.mp3` | `assets/audio/bukvi/words/yagoda.mp3` | — |
| йо-йо | `yoyo.mp3` | `assets/audio/bukvi/words/yoyo.mp3` | — |
| зима | `zima.mp3` | `assets/audio/bukvi/words/zima.mp3` | — |
| зонтик | `zontik.mp3` | `assets/audio/bukvi/words/zontik.mp3` | — |
| звезда | `zvezda.mp3` | `assets/audio/bukvi/words/zvezda.mp3` | — |
| мишка | `mishka2.mp3` | `assets/audio/bukvi/words/mishka2.mp3` | — |
| свинка | `svinka.mp3` | `assets/audio/bukvi/words/svinka.mp3` | — |
| мартышка | `martyshka.mp3` | `assets/audio/bukvi/words/martyshka.mp3` | — |
| клубника | `klubnika.mp3` | `assets/audio/bukvi/words/klubnika.mp3` | — |
| апельсин | `apelsin.mp3` | `assets/audio/bukvi/words/apelsin.mp3` | — |
| вишня | `vishnya.mp3` | `assets/audio/bukvi/words/vishnya.mp3` | — |
| персик | `persik.mp3` | `assets/audio/bukvi/words/persik.mp3` | — |
| киви | `kivi.mp3` | `assets/audio/bukvi/words/kivi.mp3` | — |
| тюльпан | `tyulpan.mp3` | `assets/audio/bukvi/words/tyulpan.mp3` | — |
| радуга | `raduga.mp3` | `assets/audio/bukvi/words/raduga.mp3` | — |
| автобус | `avtobus.mp3` | `assets/audio/bukvi/words/avtobus.mp3` | — |
| такси | `taksi.mp3` | `assets/audio/bukvi/words/taksi.mp3` | — |
| паровоз | `paravoz.mp3` | `assets/audio/bukvi/words/paravoz.mp3` | — |
| парусник | `parusnik.mp3` | `assets/audio/bukvi/words/parusnik.mp3` | — |
| мотоцикл | `motocikl.mp3` | `assets/audio/bukvi/words/motocikl.mp3` | — |
| ложка | `lozhka.mp3` | `assets/audio/bukvi/words/lozhka.mp3` | — |
| чашка | `chashka.mp3` | `assets/audio/bukvi/words/chashka.mp3` | — |
| пчела | `pchela.mp3` | `assets/audio/bukvi/words/pchela.mp3` | — |
| кролик | `krolik.mp3` | `assets/audio/bukvi/words/krolik.mp3` | — |
| лягушка | `lyagushka.mp3` | `assets/audio/bukvi/words/lyagushka.mp3` | — |
| подарок | `podarok.mp3` | `assets/audio/bukvi/words/podarok.mp3` | — |
| ёж | `ezh.mp3` | `assets/audio/bukvi/words/ezh.mp3` | — |
| котик | `kotik.mp3` | `assets/audio/bukvi/words/kotik.mp3` | — |
| тортик | `tortik.mp3` | `assets/audio/bukvi/words/tortik.mp3` | — |
| мячик | `myachik.mp3` | `assets/audio/bukvi/words/myachik.mp3` | — |
| сырок | `syrok.mp3` | `assets/audio/bukvi/words/syrok.mp3` | — |
| грибок | `gribok.mp3` | `assets/audio/bukvi/words/gribok.mp3` | — |
| китёнок | `kitenok.mp3` | `assets/audio/bukvi/words/kitenok.mp3` | — |
| котёнок | `kotenok.mp3` | `assets/audio/bukvi/words/kotenok.mp3` | — |
| слонёнок | `slonenok.mp3` | `assets/audio/bukvi/words/slonenok.mp3` | — |
| тигрёнок | `tigrenok.mp3` | `assets/audio/bukvi/words/tigrenok.mp3` | — |
| жуки | `juki.mp3` | `assets/audio/bukvi/words/juki.mp3` | — |
| грибы | `griby.mp3` | `assets/audio/bukvi/words/griby.mp3` | — |
| рыбак | `rybak.mp3` | `assets/audio/bukvi/words/rybak.mp3` | — |
| домик | `domik.mp3` | `assets/audio/bukvi/words/domik.mp3` | — |
| сырник | `syrnik.mp3` | `assets/audio/bukvi/words/syrnik.mp3` | — |
| атом | `atom.mp3` | `assets/audio/bukvi/words/atom.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| бант | `bant.mp3` | `assets/audio/bukvi/words/bant.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| беда | `beda.mp3` | `assets/audio/bukvi/words/beda.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| бочки | `bochki.mp3` | `assets/audio/bukvi/words/bochki.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| брюки | `bryuki.mp3` | `assets/audio/bukvi/words/bryuki.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бусы | `busy.mp3` | `assets/audio/bukvi/words/busy.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| ведро | `vedro.mp3` | `assets/audio/bukvi/words/vedro.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ветер | `veter.mp3` | `assets/audio/bukvi/words/veter.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гитара | `gitara.mp3` | `assets/audio/bukvi/words/gitara.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| глаз | `glaz.mp3` | `assets/audio/bukvi/words/glaz.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гол | `gol.mp3` | `assets/audio/bukvi/words/gol.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| гроза | `groza.mp3` | `assets/audio/bukvi/words/groza.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| грот | `grot.mp3` | `assets/audio/bukvi/words/grot.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| диван | `divan.mp3` | `assets/audio/bukvi/words/divan.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| дочки | `dochki.mp3` | `assets/audio/bukvi/words/dochki.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| дуэт | `duet.mp3` | `assets/audio/bukvi/words/duet.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| жара | `zhara.mp3` | `assets/audio/bukvi/words/zhara.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| зайка | `zajka.mp3` | `assets/audio/bukvi/words/zajka.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зрачок | `zrachok.mp3` | `assets/audio/bukvi/words/zrachok.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| изюм | `izyum.mp3` | `assets/audio/bukvi/words/izyum.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ирис | `iris.mp3` | `assets/audio/bukvi/words/iris.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| какаду | `kakadu.mp3` | `assets/audio/bukvi/words/kakadu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| карандаш | `karandash.mp3` | `assets/audio/bukvi/words/karandash.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кеды | `kedy.mp3` | `assets/audio/bukvi/words/kedy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| клён | `klyon.mp3` | `assets/audio/bukvi/words/klyon.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| клещ | `kleshch.mp3` | `assets/audio/bukvi/words/kleshch.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| ключ | `klyuch.mp3` | `assets/audio/bukvi/words/klyuch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| комар | `komar.mp3` | `assets/audio/bukvi/words/komar.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| коса | `kosa.mp3` | `assets/audio/bukvi/words/kosa.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| кофта | `kofta.mp3` | `assets/audio/bukvi/words/kofta.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кочки | `kochki.mp3` | `assets/audio/bukvi/words/kochki.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| крот | `krot.mp3` | `assets/audio/bukvi/words/krot.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| лёд | `lyod.mp3` | `assets/audio/bukvi/words/lyod.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| лужа | `luzha.mp3` | `assets/audio/bukvi/words/luzha.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| люстра | `lyustra.mp3` | `assets/audio/bukvi/words/lyustra.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| лямка | `lyamka.mp3` | `assets/audio/bukvi/words/lyamka.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| майка | `majka.mp3` | `assets/audio/bukvi/words/majka.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| мак | `mak.mp3` | `assets/audio/bukvi/words/mak.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| марка | `marka.mp3` | `assets/audio/bukvi/words/marka.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| мёд | `myod.mp3` | `assets/audio/bukvi/words/myod.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| мель | `mel.mp3` | `assets/audio/bukvi/words/mel.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| миска | `miska.mp3` | `assets/audio/bukvi/words/miska.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| моряк | `moryak.mp3` | `assets/audio/bukvi/words/moryak.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| муж | `muzh.mp3` | `assets/audio/bukvi/words/muzh.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| муравей | `muravej.mp3` | `assets/audio/bukvi/words/muravej.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| муха | `mukha.mp3` | `assets/audio/bukvi/words/mukha.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква, Тренажёр. Задания по буквам |
| мухи | `mukhi.mp3` | `assets/audio/bukvi/words/mukhi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| нива | `niva.mp3` | `assets/audio/bukvi/words/niva.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| нить | `nit.mp3` | `assets/audio/bukvi/words/nit.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ноги | `nogi.mp3` | `assets/audio/bukvi/words/nogi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| овца | `ovtsa.mp3` | `assets/audio/bukvi/words/ovtsa.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| огурец | `ogurets.mp3` | `assets/audio/bukvi/words/ogurets.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| омар | `omar.mp3` | `assets/audio/bukvi/words/omar.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| орёл | `oryol.mp3` | `assets/audio/bukvi/words/oryol.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| орехи | `orekhi.mp3` | `assets/audio/bukvi/words/orekhi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| оса | `osa.mp3` | `assets/audio/bukvi/words/osa.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква, Тренажёр. Задания по буквам |
| ось | `os.mp3` | `assets/audio/bukvi/words/os.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| палец | `palets.mp3` | `assets/audio/bukvi/words/palets.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пара | `para.mp3` | `assets/audio/bukvi/words/para.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| плащ | `plashch.mp3` | `assets/audio/bukvi/words/plashch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| плуг | `plug.mp3` | `assets/audio/bukvi/words/plug.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| порт | `port.mp3` | `assets/audio/bukvi/words/port.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| почки | `pochki.mp3` | `assets/audio/bukvi/words/pochki.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| поэт | `poet2.mp3` | `assets/audio/bukvi/words/poet2.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| путник | `putnik.mp3` | `assets/audio/bukvi/words/putnik.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| рачок | `rachok.mp3` | `assets/audio/bukvi/words/rachok.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| ролик | `rolik.mp3` | `assets/audio/bukvi/words/rolik.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| роса | `rosa.mp3` | `assets/audio/bukvi/words/rosa.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| рот | `rot.mp3` | `assets/audio/bukvi/words/rot.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| роща | `roshcha.mp3` | `assets/audio/bukvi/words/roshcha.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| село | `selo.mp3` | `assets/audio/bukvi/words/selo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| сено | `seno.mp3` | `assets/audio/bukvi/words/seno.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| склад | `sklad.mp3` | `assets/audio/bukvi/words/sklad.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| скот | `skot.mp3` | `assets/audio/bukvi/words/skot.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| смех | `smekh.mp3` | `assets/audio/bukvi/words/smekh.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| спорт | `sport.mp3` | `assets/audio/bukvi/words/sport.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| спутник | `sputnik.mp3` | `assets/audio/bukvi/words/sputnik.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| сурок | `surok.mp3` | `assets/audio/bukvi/words/surok.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| сцена | `stsena.mp3` | `assets/audio/bukvi/words/stsena.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| том | `tom.mp3` | `assets/audio/bukvi/words/tom.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| точки | `tochki.mp3` | `assets/audio/bukvi/words/tochki.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| тыква | `tykva.mp3` | `assets/audio/bukvi/words/tykva.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| угол | `ugol.mp3` | `assets/audio/bukvi/words/ugol.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| улица | `ulitsa.mp3` | `assets/audio/bukvi/words/ulitsa.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| урок | `urok.mp3` | `assets/audio/bukvi/words/urok.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| усы | `usy.mp3` | `assets/audio/bukvi/words/usy.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква, Тренажёр. Задания по буквам |
| уха | `ukha.mp3` | `assets/audio/bukvi/words/ukha.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| фара | `fara.mp3` | `assets/audio/bukvi/words/fara.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| фиалка | `fialka.mp3` | `assets/audio/bukvi/words/fialka.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| филин | `filin.mp3` | `assets/audio/bukvi/words/filin.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фрак | `frak.mp3` | `assets/audio/bukvi/words/frak.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| хлев | `khlev.mp3` | `assets/audio/bukvi/words/khlev.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| цель | `tsel.mp3` | `assets/audio/bukvi/words/tsel.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| цена | `tsena.mp3` | `assets/audio/bukvi/words/tsena.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| шпион | `shpion.mp3` | `assets/audio/bukvi/words/shpion.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| шутка | `shutka.mp3` | `assets/audio/bukvi/words/shutka.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| щель | `shchel.mp3` | `assets/audio/bukvi/words/shchel.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| экран | `ekran.mp3` | `assets/audio/bukvi/words/ekran.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| эхо | `ekho.mp3` | `assets/audio/bukvi/words/ekho.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| яма | `yama.mp3` | `assets/audio/bukvi/words/yama.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ямка | `yamka.mp3` | `assets/audio/bukvi/words/yamka.mp3` | волна 2026-12-23 (новая запись) · Волшебная буква |
| ящик | `yashchik.mp3` | `assets/audio/bukvi/words/yashchik.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ара | `ara.mp3` | `assets/audio/bukvi/words/ara.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква |
| арка | `arka.mp3` | `assets/audio/bukvi/words/arka.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква, Определи первый звук |
| бизон | `bizon.mp3` | `assets/audio/bukvi/words/bizon.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| ваза | `vaza.mp3` | `assets/audio/bukvi/words/vaza.mp3` | была на диске, подключена 2026-12-23 · Тренажёр. Задания по буквам |
| варежки | `varezhki.mp3` | `assets/audio/bukvi/words/varezhki.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв |
| ворота | `vorota.mp3` | `assets/audio/bukvi/words/vorota.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Определи первый звук |
| горка | `gorka.mp3` | `assets/audio/bukvi/words/gorka.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв |
| город | `gorod.mp3` | `assets/audio/bukvi/words/gorod.mp3` | была на диске, подключена 2026-12-23 · Волшебная буква, Определи первый звук |
| горы | `gory.mp3` | `assets/audio/bukvi/words/gory.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| депо | `depo.mp3` | `assets/audio/bukvi/words/depo.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Твёрдый или мягкий |
| дыня | `dynya.mp3` | `assets/audio/bukvi/words/dynya.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Определи первый звук, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| забор | `zabor.mp3` | `assets/audio/bukvi/words/zabor.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| игра | `igra.mp3` | `assets/audio/bukvi/words/igra.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Тренажёр. Задания по буквам |
| избушка | `izbushka.mp3` | `assets/audio/bukvi/words/izbushka.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв |
| йод | `yod.mp3` | `assets/audio/bukvi/words/yod.mp3` | была на диске, подключена 2026-12-23 · Тренажёр. Задания по буквам |
| клад | `klad.mp3` | `assets/audio/bukvi/words/klad.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква |
| книга | `kniga.mp3` | `assets/audio/bukvi/words/kniga.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Определи первый звук, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| колесо | `koleso.mp3` | `assets/audio/bukvi/words/koleso.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| колосок | `kolosok.mp3` | `assets/audio/bukvi/words/kolosok.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| кран | `kran.mp3` | `assets/audio/bukvi/words/kran.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква, Определи первый звук, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| крыша | `krysha.mp3` | `assets/audio/bukvi/words/krysha.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| лампа | `lampa.mp3` | `assets/audio/bukvi/words/lampa.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Пароль из первых букв, Пароль из слогов, Определи первый звук, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| ласты | `lasty.mp3` | `assets/audio/bukvi/words/lasty.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| лён | `lyon.mp3` | `assets/audio/bukvi/words/lyon.mp3` | была на диске, подключена 2026-12-23 · Волшебная буква, Твёрдый или мягкий |
| лещ | `lesh.mp3` | `assets/audio/bukvi/words/lesh.mp3` | была на диске, подключена 2026-12-23 · Волшебная буква, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| лодка | `lodka.mp3` | `assets/audio/bukvi/words/lodka.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Определи первый звук |
| лопата | `lopata.mp3` | `assets/audio/bukvi/words/lopata.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов |
| лошадь | `loshad.mp3` | `assets/audio/bukvi/words/loshad.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| луг | `lug.mp3` | `assets/audio/bukvi/words/lug.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква, Определи первый звук, Тренажёр. Задания по буквам |
| лупа | `lupa.mp3` | `assets/audio/bukvi/words/lupa.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| лыжи | `lyzhi.mp3` | `assets/audio/bukvi/words/lyzhi.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Пароль из первых букв |
| мех | `meh.mp3` | `assets/audio/bukvi/words/meh.mp3` | была на диске, подключена 2026-12-23 · Волшебная буква, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| огород | `ogorod.mp3` | `assets/audio/bukvi/words/ogorod.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Волшебная буква, Тренажёр. Задания по буквам |
| очки | `ochki.mp3` | `assets/audio/bukvi/words/ochki.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква, Определи первый звук, Тренажёр. Задания по буквам |
| пальто | `palto.mp3` | `assets/audio/bukvi/words/palto.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| перо | `pero.mp3` | `assets/audio/bukvi/words/pero.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Твёрдый или мягкий |
| пион | `pion.mp3` | `assets/audio/bukvi/words/pion.mp3` | была на диске, подключена 2026-12-23 · Волшебная буква, Твёрдый или мягкий |
| пирог | `pirog.mp3` | `assets/audio/bukvi/words/pirog.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Определи первый звук, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| письмо | `pismo.mp3` | `assets/audio/bukvi/words/pismo.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Твёрдый или мягкий |
| поле | `pole.mp3` | `assets/audio/bukvi/words/pole.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Твёрдый или мягкий |
| пони | `poni.mp3` | `assets/audio/bukvi/words/poni.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Тренажёр. Задания по буквам |
| пылесос | `pylesos.mp3` | `assets/audio/bukvi/words/pylesos.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| ракушка | `rakushka.mp3` | `assets/audio/bukvi/words/rakushka.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| рис | `ris.mp3` | `assets/audio/bukvi/words/ris.mp3` | была на диске, подключена 2026-12-23 · Волшебная буква, Твёрдый или мягкий, Тренажёр. Задания по буквам |
| рубашка | `rubashka.mp3` | `assets/audio/bukvi/words/rubashka.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| рука | `ruka.mp3` | `assets/audio/bukvi/words/ruka.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов, Тренажёр. Задания по буквам |
| рысь | `rys.mp3` | `assets/audio/bukvi/words/rys.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв |
| самовар | `samovar.mp3` | `assets/audio/bukvi/words/samovar.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов |
| санки | `sanki.mp3` | `assets/audio/bukvi/words/sanki.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Пароль из первых букв, Определи первый звук, Тренажёр. Задания по буквам |
| сапоги | `sapogi.mp3` | `assets/audio/bukvi/words/sapogi.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Тренажёр. Задания по буквам |
| свеча | `svecha.mp3` | `assets/audio/bukvi/words/svecha.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов |
| сок | `sok.mp3` | `assets/audio/bukvi/words/sok.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Тренажёр. Задания по буквам |
| соль | `sol.mp3` | `assets/audio/bukvi/words/sol.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| стрекоза | `strekoza.mp3` | `assets/audio/bukvi/words/strekoza.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| сумка | `sumka.mp3` | `assets/audio/bukvi/words/sumka.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| сундук | `sunduk.mp3` | `assets/audio/bukvi/words/sunduk.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| топор | `topor.mp3` | `assets/audio/bukvi/words/topor.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Пароль из слогов, Определи первый звук, Тренажёр. Задания по буквам |
| туча | `tucha.mp3` | `assets/audio/bukvi/words/tucha.mp3` | была на диске, подключена 2026-12-23 · Тренажёр. Задания по буквам |
| уж | `uzh.mp3` | `assets/audio/bukvi/words/uzh.mp3` | была на диске, подключена 2026-12-23 · Пароль из первых букв, Волшебная буква |
| цветы | `cvety.mp3` | `assets/audio/bukvi/words/cvety.mp3` | была на диске, подключена 2026-12-23 · Пароль из слогов |
| шахматы | `shahmaty.mp3` | `assets/audio/bukvi/words/shahmaty.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| шина | `shina.mp3` | `assets/audio/bukvi/words/shina.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| шип | `ship.mp3` | `assets/audio/bukvi/words/ship.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| шкаф | `shkaf.mp3` | `assets/audio/bukvi/words/shkaf.mp3` | была на диске, подключена 2026-12-23 · Тренажёр. Задания по буквам |
| шуба | `shuba.mp3` | `assets/audio/bukvi/words/shuba.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| шут | `shut.mp3` | `assets/audio/bukvi/words/shut.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки |
| еда | `eda.mp3` | `assets/audio/actions/eda.mp3` | переиспользована · Пароль из первых букв, Пароль из слогов, Волшебная буква — actions/eda.mp3 (и showcase words/eda.mp3) |
| конь | `kon.mp3` | `assets/audio/slogi/kon.mp3` | переиспользована · Пароль из первых букв, Тренажёр. Задания по буквам — slogi/kon.mp3 (и showcase words/kon.mp3) |
| шарики | `shariki.mp3` | `assets/audio/actions/shariki.mp3` | переиспользована · Тренажёр. Задания по буквам — actions/shariki.mp3 (и showcase words/shariki.mp3) |

## Тянем дорожку — удержание согласной, веб

Отдельные длинные варианты для перетаскивания и автопоездки. Обычные варианты для повтора и всей остальной игры перечислены ниже. Длина в таблице дана для полного файла, время звучания в игре зависит от жеста. Метки и длительности находятся в `src/components/dorozhka/sustain.ts`.

| Слог | Файл | Где лежит | Длительность и источник |
|---|---|---|---|
| ма (протяжно) | `ma.mp3` | `assets/audio/dorozhka/ma.mp3` | 2570 мс, Sound, рассказчица Буквоши |
| мо (протяжно) | `mo.mp3` | `assets/audio/dorozhka/mo.mp3` | 2530 мс, Sound, рассказчица Буквоши |
| ми (протяжно) | `mii.mp3` | `assets/audio/dorozhka/mii.mp3` | 2151 мс, обработка записи slogi/mii.mp3 |
| на (протяжно) | `na.mp3` | `assets/audio/dorozhka/na.mp3` | 1720 мс, Sound, рассказчица Буквоши |
| но (протяжно) | `no.mp3` | `assets/audio/dorozhka/no.mp3` | 2595 мс, Sound, рассказчица Буквоши |
| ну (протяжно) | `nu.mp3` | `assets/audio/dorozhka/nu.mp3` | 1630 мс, Sound, рассказчица Буквоши |
| ни (протяжно) | `ni.mp3` | `assets/audio/dorozhka/ni.mp3` | 2610 мс, Sound, рассказчица Буквоши |
| ла (протяжно) | `la.mp3` | `assets/audio/dorozhka/la.mp3` | 2277 мс, обработка записи slogi/la.mp3 |
| ло (протяжно) | `lo.mp3` | `assets/audio/dorozhka/lo.mp3` | 2083 мс, обработка записи slogi/lo.mp3 |
| лу (протяжно) | `lu.mp3` | `assets/audio/dorozhka/lu.mp3` | 2215 мс, обработка записи slogi/lu.mp3 |
| ли (протяжно) | `li.mp3` | `assets/audio/dorozhka/li.mp3` | 2232 мс, обработка записи slogi/li.mp3 |
| ле (протяжно) | `le.mp3` | `assets/audio/dorozhka/le.mp3` | 2071 мс, обработка записи slogi/le.mp3 |
| лё (протяжно) | `lyo.mp3` | `assets/audio/dorozhka/lyo.mp3` | 2264 мс, обработка записи slogi/lyo.mp3 |
| ля (протяжно) | `lya.mp3` | `assets/audio/dorozhka/lya.mp3` | 2331 мс, обработка записи slogi/lya.mp3 |
| са (протяжно) | `sa.mp3` | `assets/audio/dorozhka/sa.mp3` | 2590 мс, Sound, рассказчица Буквоши |
| со (протяжно) | `so.mp3` | `assets/audio/dorozhka/so.mp3` | 2610 мс, Sound, рассказчица Буквоши |
| сы (протяжно) | `syi.mp3` | `assets/audio/dorozhka/syi.mp3` | 2680 мс, Sound, рассказчица Буквоши |
| си (протяжно) | `si.mp3` | `assets/audio/dorozhka/si.mp3` | 2500 мс, Sound, рассказчица Буквоши |
| ва (протяжно) | `va.mp3` | `assets/audio/dorozhka/va.mp3` | 2321 мс, обработка записи slogi/va.mp3 |
| во (протяжно) | `vo.mp3` | `assets/audio/dorozhka/vo.mp3` | 2099 мс, обработка записи slogi/vo.mp3 |
| ви (протяжно) | `vii.mp3` | `assets/audio/dorozhka/vii.mp3` | 2436 мс, обработка записи slogi/vii.mp3 |
| ве (протяжно) | `ve.mp3` | `assets/audio/dorozhka/ve.mp3` | 2270 мс, обработка записи slogi/ve.mp3 |
| за (протяжно) | `za.mp3` | `assets/audio/dorozhka/za.mp3` | 2620 мс, Sound, рассказчица Буквоши |
| зи (протяжно) | `zi.mp3` | `assets/audio/dorozhka/zi.mp3` | 2219 мс, обработка записи slogi/zi.mp3 |
| зе (протяжно) | `ze.mp3` | `assets/audio/dorozhka/ze.mp3` | 2307 мс, обработка записи slogi/ze.mp3 |
| ра (протяжно) | `ra.mp3` | `assets/audio/dorozhka/ra.mp3` | 2400 мс, Sound, рассказчица Буквоши |
| ро (протяжно) | `ro.mp3` | `assets/audio/dorozhka/ro.mp3` | 2581 мс, Sound, рассказчица Буквоши |
| ри (протяжно) | `ri.mp3` | `assets/audio/dorozhka/ri.mp3` | 1629 мс, Sound, рассказчица Буквоши |
| ре (протяжно) | `re.mp3` | `assets/audio/dorozhka/re.mp3` | 1650 мс, Sound, рассказчица Буквоши |
| ща (протяжно) | `shcha.mp3` | `assets/audio/dorozhka/shcha.mp3` | 2179 мс, обработка записи slogi/shcha.mp3 |
| ще (протяжно) | `she.mp3` | `assets/audio/dorozhka/she.mp3` | 2518 мс, обработка записи slogi/she.mp3 |
| щу (протяжно) | `shu.mp3` | `assets/audio/dorozhka/shu.mp3` | 1940 мс, Sound, рассказчица Буквоши |
| ша (протяжно) | `sha.mp3` | `assets/audio/dorozhka/sha.mp3` | 2585 мс, Sound, рассказчица Буквоши |
| ши (протяжно) | `shi.mp3` | `assets/audio/dorozhka/shi.mp3` | 2164 мс, обработка записи slogi/shi.mp3 |
| жа (протяжно) | `ja.mp3` | `assets/audio/dorozhka/ja.mp3` | 2615 мс, Sound, рассказчица Буквоши |
| жи (протяжно) | `ji.mp3` | `assets/audio/dorozhka/ji.mp3` | 2625 мс, Sound, рассказчица Буквоши |

## Слоги — `assets/audio/slogi/` (417)

| Слог (текст озвучки) | Файл | Где лежит | Примечание |
|---|---|---|---|
| ар | `ar.mp3` | `assets/audio/slogi/ar.mp3` | — |
| ба | `ba.mp3` | `assets/audio/slogi/ba.mp3` | — |
| боч | `boch.mp3` | `assets/audio/slogi/boch.mp3` | — |
| буз | `buz.mp3` | `assets/audio/slogi/buz.mp3` | — |
| ва | `va.mp3` | `assets/audio/slogi/va.mp3` | — |
| ведь | `ved.mp3` | `assets/audio/slogi/ved.mp3` | — |
| вер | `ver.mp3` | `assets/audio/slogi/ver.mp3` | — |
| ви | `vii.mp3` | `assets/audio/slogi/vii.mp3` | — |
| виш | `vish.mp3` | `assets/audio/slogi/vish.mp3` | — |
| во | `vo.mp3` | `assets/audio/slogi/vo.mp3` | — |
| гвин | `gvin.mp3` | `assets/audio/slogi/gvin.mp3` | — |
| го | `go.mp3` | `assets/audio/slogi/go.mp3` | — |
| град | `grad.mp3` | `assets/audio/slogi/grad.mp3` | — |
| ик | `ik.mp3` | `assets/audio/slogi/ik.mp3` | — |
| гру | `gru.mp3` | `assets/audio/slogi/gru.mp3` | — |
| гурт | `gurt.mp3` | `assets/audio/slogi/gurt.mp3` | — |
| гуш | `gush.mp3` | `assets/audio/slogi/gush.mp3` | — |
| да | `da.mp3` | `assets/audio/slogi/da.mp3` | — |
| де | `de.mp3` | `assets/audio/slogi/de.mp3` | — |
| дель | `del.mp3` | `assets/audio/slogi/del.mp3` | — |
| ди | `di.mp3` | `assets/audio/slogi/di.mp3` | — |
| дор | `dor.mp3` | `assets/audio/slogi/dor.mp3` | — |
| дюк | `duk.mp3` | `assets/audio/slogi/duk.mp3` | — |
| езд | `ezd.mp3` | `assets/audio/slogi/ezd.mp3` | — |
| ёл | `yol.mp3` | `assets/audio/slogi/yol.mp3` | — |
| жа | `ja.mp3` | `assets/audio/slogi/ja.mp3` | — |
| жи | `ji.mp3` | `assets/audio/slogi/ji.mp3` | — |
| жик | `jik.mp3` | `assets/audio/slogi/jik.mp3` | — |
| за | `za.mp3` | `assets/audio/slogi/za.mp3` | — |
| зеб | `zeb.mp3` | `assets/audio/slogi/zeb.mp3` | — |
| зи | `zi.mp3` | `assets/audio/slogi/zi.mp3` | — |
| зме | `zme.mp3` | `assets/audio/slogi/zme.mp3` | — |
| иг | `ig.mp3` | `assets/audio/slogi/ig.mp3` | — |
| ин | `in.mp3` | `assets/audio/slogi/in.mp3` | — |
| йо | `yo.mp3` | `assets/audio/slogi/yo.mp3` | — |
| кар | `kar.mp3` | `assets/audio/slogi/kar.mp3` | — |
| ке | `ke.mp3` | `assets/audio/slogi/ke.mp3` | — |
| ки | `ki.mp3` | `assets/audio/slogi/ki.mp3` | — |
| ко | `ko.mp3` | `assets/audio/slogi/ko.mp3` | — |
| ковь | `kov.mp3` | `assets/audio/slogi/kov.mp3` | — |
| кош | `kosh.mp3` | `assets/audio/slogi/kosh.mp3` | — |
| кро | `kro.mp3` | `assets/audio/slogi/kro.mp3` | — |
| ку | `ku.mp3` | `assets/audio/slogi/ku.mp3` | — |
| ла | `la.mp3` | `assets/audio/slogi/la.mp3` | — |
| ле | `le.mp3` | `assets/audio/slogi/le.mp3` | — |
| лё | `lyo.mp3` | `assets/audio/slogi/lyo.mp3` | — |
| лень | `len.mp3` | `assets/audio/slogi/len.mp3` | — |
| лёт | `lyot.mp3` | `assets/audio/slogi/lyot.mp3` | — |
| ли | `li.mp3` | `assets/audio/slogi/li.mp3` | — |
| лик | `lik.mp3` | `assets/audio/slogi/lik.mp3` | — |
| лит | `lit.mp3` | `assets/audio/slogi/lit.mp3` | — |
| ло | `lo.mp3` | `assets/audio/slogi/lo.mp3` | — |
| лож | `loj.mp3` | `assets/audio/slogi/loj.mp3` | — |
| лу | `lu.mp3` | `assets/audio/slogi/lu.mp3` | — |
| лубь | `lub.mp3` | `assets/audio/slogi/lub.mp3` | — |
| ля | `lya.mp3` | `assets/audio/slogi/lya.mp3` | — |
| ма | `ma.mp3` | `assets/audio/slogi/ma.mp3` | — |
| маш | `mash.mp3` | `assets/audio/slogi/mash.mp3` | — |
| мед | `med.mp3` | `assets/audio/slogi/med.mp3` | — |
| ми | `mii.mp3` | `assets/audio/slogi/mii.mp3` | — |
| мин | `min.mp3` | `assets/audio/slogi/min.mp3` | — |
| мо | `mo.mp3` | `assets/audio/slogi/mo.mp3` | — |
| мон | `mon.mp3` | `assets/audio/slogi/mon.mp3` | — |
| мор | `mor.mp3` | `assets/audio/slogi/mor.mp3` | — |
| мыш | `myish.mp3` | `assets/audio/slogi/myish.mp3` | — |
| на | `na.mp3` | `assets/audio/slogi/na.mp3` | — |
| нан | `nan.mp3` | `assets/audio/slogi/nan.mp3` | — |
| нарь | `nar.mp3` | `assets/audio/slogi/nar.mp3` | — |
| нас | `nas.mp3` | `assets/audio/slogi/nas.mp3` | — |
| ни | `ni.mp3` | `assets/audio/slogi/ni.mp3` | — |
| ник | `nik.mp3` | `assets/audio/slogi/nik.mp3` | — |
| но | `no.mp3` | `assets/audio/slogi/no.mp3` | — |
| ног | `nog.mp3` | `assets/audio/slogi/nog.mp3` | — |
| нож | `noj.mp3` | `assets/audio/slogi/noj.mp3` | — |
| нок | `nok.mp3` | `assets/audio/slogi/nok.mp3` | — |
| нос | `nos.mp3` | `assets/audio/slogi/nos.mp3` | — |
| нот | `not.mp3` | `assets/audio/slogi/not.mp3` | — |
| ня | `nya.mp3` | `assets/audio/slogi/nya.mp3` | — |
| об | `ob.mp3` | `assets/audio/slogi/ob.mp3` | — |
| ось | `os.mp3` | `assets/audio/slogi/os.mp3` | — |
| па | `pa.mp3` | `assets/audio/slogi/pa.mp3` | — |
| пард | `pard.mp3` | `assets/audio/slogi/pard.mp3` | — |
| пе | `pe.mp3` | `assets/audio/slogi/pe.mp3` | — |
| пин | `pin.mp3` | `assets/audio/slogi/pin.mp3` | — |
| по | `po.mp3` | `assets/audio/slogi/po.mp3` | — |
| пче | `pche.mp3` | `assets/audio/slogi/pche.mp3` | — |
| ра | `ra.mp3` | `assets/audio/slogi/ra.mp3` | — |
| раф | `raf.mp3` | `assets/audio/slogi/raf.mp3` | — |
| ре | `re.mp3` | `assets/audio/slogi/re.mp3` | — |
| ри | `ri.mp3` | `assets/audio/slogi/ri.mp3` | — |
| рил | `ril.mp3` | `assets/audio/slogi/ril.mp3` | — |
| ро | `ro.mp3` | `assets/audio/slogi/ro.mp3` | — |
| рог | `rog.mp3` | `assets/audio/slogi/rog.mp3` | — |
| рок | `rok.mp3` | `assets/audio/slogi/rok.mp3` | — |
| руш | `rush.mp3` | `assets/audio/slogi/rush.mp3` | — |
| ры | `ryu.mp3` | `assets/audio/slogi/ryu.mp3` | — |
| са | `sa.mp3` | `assets/audio/slogi/sa.mp3` | — |
| со | `so.mp3` | `assets/audio/slogi/so.mp3` | — |
| сы | `syi.mp3` | `assets/audio/slogi/syi.mp3` | — |
| та | `ta.mp3` | `assets/audio/slogi/ta.mp3` | — |
| тё | `tyo.mp3` | `assets/audio/slogi/tyo.mp3` | — |
| ти | `ti.mp3` | `assets/audio/slogi/ti.mp3` | — |
| то | `to.mp3` | `assets/audio/slogi/to.mp3` | — |
| ток | `tok.mp3` | `assets/audio/slogi/tok.mp3` | — |
| тор | `tor.mp3` | `assets/audio/slogi/tor.mp3` | — |
| трак | `trak.mp3` | `assets/audio/slogi/trak.mp3` | — |
| тух | `tuh.mp3` | `assets/audio/slogi/tuh.mp3` | — |
| фин | `fin.mp3` | `assets/audio/slogi/fin.mp3` | — |
| фла | `fla.mp3` | `assets/audio/slogi/fla.mp3` | — |
| фо | `fo.mp3` | `assets/audio/slogi/fo.mp3` | — |
| ха | `ha.mp3` | `assets/audio/slogi/ha.mp3` | — |
| ца | `ca.mp3` | `assets/audio/slogi/ca.mp3` | — |
| цве | `cve.mp3` | `assets/audio/slogi/cve.mp3` | — |
| цы | `cyi.mp3` | `assets/audio/slogi/cyi.mp3` | — |
| цып | `cyip.mp3` | `assets/audio/slogi/cyip.mp3` | — |
| ча | `cha.mp3` | `assets/audio/slogi/cha.mp3` | — |
| чай | `chaii.mp3` | `assets/audio/slogi/chaii.mp3` | — |
| чаш | `chash.mp3` | `assets/audio/slogi/chash.mp3` | — |
| че | `che.mp3` | `assets/audio/slogi/che.mp3` | — |
| ша | `sha.mp3` | `assets/audio/slogi/sha.mp3` | — |
| шап | `shap.mp3` | `assets/audio/slogi/shap.mp3` | — |
| ши | `shi.mp3` | `assets/audio/slogi/shi.mp3` | — |
| ще | `she.mp3` | `assets/audio/slogi/she.mp3` | — |
| щёт | `shet.mp3` | `assets/audio/slogi/shet.mp3` | — |
| щу | `shu.mp3` | `assets/audio/slogi/shu.mp3` | — |
| эс | `es.mp3` | `assets/audio/slogi/es.mp3` | — |
| юб | `yub.mp3` | `assets/audio/slogi/yub.mp3` | — |
| яб | `yab.mp3` | `assets/audio/slogi/yab.mp3` | — |
| яц | `yac.mp3` | `assets/audio/slogi/yac.mp3` | — |
| дом | `dom.mp3` | `assets/audio/slogi/dom.mp3` | — |
| ель | `el.mp3` | `assets/audio/slogi/el.mp3` | — |
| мяч | `myach.mp3` | `assets/audio/slogi/myach.mp3` | — |
| кит | `kit.mp3` | `assets/audio/slogi/kit.mp3` | — |
| лев | `lev.mp3` | `assets/audio/slogi/lev.mp3` | — |
| слон | `slon.mp3` | `assets/audio/slogi/slon.mp3` | — |
| сыр | `syr.mp3` | `assets/audio/slogi/syr.mp3` | — |
| торт | `tort.mp3` | `assets/audio/slogi/tort.mp3` | — |
| кот | `kot.mp3` | `assets/audio/slogi/kot.mp3` | — |
| ка | `ka.mp3` | `assets/audio/slogi/ka.mp3` | — |
| га | `ga.mp3` | `assets/audio/slogi/ga.mp3` | — |
| зе | `ze.mp3` | `assets/audio/slogi/ze.mp3` | — |
| бра | `bra.mp3` | `assets/audio/slogi/bra.mp3` | — |
| бла | `bla.mp3` | `assets/audio/slogi/bla.mp3` | — |
| ски | `ski.mp3` | `assets/audio/slogi/ski.mp3` | — |
| ну | `nu.mp3` | `assets/audio/slogi/nu.mp3` | — |
| до | `do.mp3` | `assets/audio/slogi/do.mp3` | — |
| ту | `tu.mp3` | `assets/audio/slogi/tu.mp3` | — |
| фа | `fa.mp3` | `assets/audio/slogi/fa.mp3` | — |
| мя | `mya.mp3` | `assets/audio/slogi/mya.mp3` | — |
| тя | `tya.mp3` | `assets/audio/slogi/tya.mp3` | — |
| си | `si.mp3` | `assets/audio/slogi/si.mp3` | — |
| ща | `shcha.mp3` | `assets/audio/slogi/shcha.mp3` | — |
| чу | `chu.mp3` | `assets/audio/slogi/chu.mp3` | — |
| те | `tye.mp3` | `assets/audio/slogi/tye.mp3` | — |
| ве | `ve.mp3` | `assets/audio/slogi/ve.mp3` | — |
| бе | `be.mp3` | `assets/audio/slogi/be.mp3` | — |
| пёс | `pes.mp3` | `assets/audio/slogi/pes.mp3` | — |
| миш | `mish.mp3` | `assets/audio/slogi/mish.mp3` | — |
| пан | `pan.mp3` | `assets/audio/slogi/pan.mp3` | — |
| тигр | `tigr.mp3` | `assets/audio/slogi/tigr.mp3` | — |
| свин | `svin.mp3` | `assets/audio/slogi/svin.mp3` | — |
| мар | `mar.mp3` | `assets/audio/slogi/mar.mp3` | — |
| тыш | `tyish.mp3` | `assets/audio/slogi/tyish.mp3` | — |
| клуб | `klub.mp3` | `assets/audio/slogi/klub.mp3` | — |
| пель | `pel.mp3` | `assets/audio/slogi/pel.mp3` | — |
| син | `sin.mp3` | `assets/audio/slogi/sin.mp3` | — |
| пер | `per.mp3` | `assets/audio/slogi/per.mp3` | — |
| сик | `sik.mp3` | `assets/audio/slogi/sik.mp3` | — |
| солн | `soln.mp3` | `assets/audio/slogi/soln.mp3` | — |
| це | `cye.mp3` | `assets/audio/slogi/cye.mp3` | — |
| тюль | `tyul.mp3` | `assets/audio/slogi/tyul.mp3` | — |
| гриб | `grib.mp3` | `assets/audio/slogi/grib.mp3` | — |
| ду | `du.mp3` | `assets/audio/slogi/du.mp3` | — |
| звез | `zvez.mp3` | `assets/audio/slogi/zvez.mp3` | — |
| ав | `av.mp3` | `assets/audio/slogi/av.mp3` | — |
| бус | `bus.mp3` | `assets/audio/slogi/bus.mp3` | — |
| так | `tak.mp3` | `assets/audio/slogi/tak.mp3` | — |
| воз | `voz.mp3` | `assets/audio/slogi/voz.mp3` | — |
| рус | `rus.mp3` | `assets/audio/slogi/rus.mp3` | — |
| цикл | `cicl.mp3` | `assets/audio/slogi/cicl.mp3` | — |
| зем | `zem.mp3` | `assets/audio/slogi/zem.mp3` | — |
| реш | `resh.mp3` | `assets/audio/slogi/resh.mp3` | — |
| ция | `ciya.mp3` | `assets/audio/slogi/ciya.mp3` | — |
| рабль | `rabl.mp3` | `assets/audio/slogi/rabl.mp3` | — |
| вать | `vat.mp3` | `assets/audio/slogi/vat.mp3` | — |
| стул | `stul.mp3` | `assets/audio/slogi/stul.mp3` | — |
| дверь | `dver.mp3` | `assets/audio/slogi/dver.mp3` | — |
| ок | `ok.mp3` | `assets/audio/slogi/ok.mp3` | — |
| баскет | `basket.mp3` | `assets/audio/slogi/basket.mp3` | — |
| бол | `bol.mp3` | `assets/audio/slogi/bol.mp3` | — |
| рик | `rik.mp3` | `assets/audio/slogi/rik.mp3` | — |
| крас | `kras.mp3` | `assets/audio/slogi/kras.mp3` | — |
| груш | `grush.mp3` | `assets/audio/slogi/grush.mp3` | — |
| ут | `ut.mp3` | `assets/audio/slogi/ut.mp3` | — |
| флаг | `flag.mp3` | `assets/audio/slogi/flag.mp3` | — |
| хлеб | `hleb.mp3` | `assets/audio/slogi/hleb.mp3` | — |
| цап | `cap.mp3` | `assets/audio/slogi/cap.mp3` | — |
| под | `pod.mp3` | `assets/audio/slogi/pod.mp3` | — |
| конь | `kon.mp3` | `assets/audio/slogi/kon.mp3` | — |
| аб | `ab.mp3` | `assets/audio/slogi/ab.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| аг | `ag.mp3` | `assets/audio/slogi/ag.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ад | `ad.mp3` | `assets/audio/slogi/ad.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| аж | `azh.mp3` | `assets/audio/slogi/azh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| аз | `az.mp3` | `assets/audio/slogi/az.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ай | `aj.mp3` | `assets/audio/slogi/aj.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ак | `ak.mp3` | `assets/audio/slogi/ak.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ал | `al.mp3` | `assets/audio/slogi/al.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ам | `am.mp3` | `assets/audio/slogi/am.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ан | `an.mp3` | `assets/audio/slogi/an.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ап | `ap.mp3` | `assets/audio/slogi/ap.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ас | `as.mp3` | `assets/audio/slogi/as.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ат | `at.mp3` | `assets/audio/slogi/at.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| аф | `af.mp3` | `assets/audio/slogi/af.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ах | `akh.mp3` | `assets/audio/slogi/akh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ац | `ats.mp3` | `assets/audio/slogi/ats.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ач | `ach.mp3` | `assets/audio/slogi/ach.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| аш | `ash.mp3` | `assets/audio/slogi/ash.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ащ | `ashch.mp3` | `assets/audio/slogi/ashch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бё | `byo.mp3` | `assets/audio/slogi/byo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| би | `bi.mp3` | `assets/audio/slogi/bi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бо | `bo.mp3` | `assets/audio/slogi/bo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бу | `bu.mp3` | `assets/audio/slogi/bu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бы | `by.mp3` | `assets/audio/slogi/by.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бэ | `beh.mp3` | `assets/audio/slogi/beh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бю | `byu.mp3` | `assets/audio/slogi/byu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| бя | `bya.mp3` | `assets/audio/slogi/bya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| вё | `vyo.mp3` | `assets/audio/slogi/vyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ву | `vu.mp3` | `assets/audio/slogi/vu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| вы | `vy.mp3` | `assets/audio/slogi/vy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| вэ | `veh.mp3` | `assets/audio/slogi/veh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| вю | `vyu.mp3` | `assets/audio/slogi/vyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| вя | `vya.mp3` | `assets/audio/slogi/vya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ге | `ge.mp3` | `assets/audio/slogi/ge.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гё | `gyo.mp3` | `assets/audio/slogi/gyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ги | `gi.mp3` | `assets/audio/slogi/gi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гу | `gu.mp3` | `assets/audio/slogi/gu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гы | `gy.mp3` | `assets/audio/slogi/gy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гэ | `geh.mp3` | `assets/audio/slogi/geh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гю | `gyu.mp3` | `assets/audio/slogi/gyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| гя | `gya.mp3` | `assets/audio/slogi/gya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| дё | `dyo.mp3` | `assets/audio/slogi/dyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ды | `dy.mp3` | `assets/audio/slogi/dy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| дэ | `deh.mp3` | `assets/audio/slogi/deh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| дю | `dyu.mp3` | `assets/audio/slogi/dyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| дя | `dya.mp3` | `assets/audio/slogi/dya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| еж | `ezh.mp3` | `assets/audio/slogi/ezh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ёж | `yozh.mp3` | `assets/audio/slogi/yozh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ец | `ets.mp3` | `assets/audio/slogi/ets.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| еч | `ech.mp3` | `assets/audio/slogi/ech.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| еш | `esh.mp3` | `assets/audio/slogi/esh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ёш | `yosh.mp3` | `assets/audio/slogi/yosh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ещ | `eshch.mp3` | `assets/audio/slogi/eshch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| же | `zhe.mp3` | `assets/audio/slogi/zhe.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| жё | `zhyo.mp3` | `assets/audio/slogi/zhyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| жо | `zho.mp3` | `assets/audio/slogi/zho.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| жу | `zhu.mp3` | `assets/audio/slogi/zhu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| жэ | `zheh.mp3` | `assets/audio/slogi/zheh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зё | `zyo.mp3` | `assets/audio/slogi/zyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зо | `zo.mp3` | `assets/audio/slogi/zo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зу | `zu.mp3` | `assets/audio/slogi/zu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зы | `zy.mp3` | `assets/audio/slogi/zy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зэ | `zeh.mp3` | `assets/audio/slogi/zeh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зю | `zyu.mp3` | `assets/audio/slogi/zyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| зя | `zya.mp3` | `assets/audio/slogi/zya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| иб | `ib.mp3` | `assets/audio/slogi/ib.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ив | `iv.mp3` | `assets/audio/slogi/iv.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ид | `id.mp3` | `assets/audio/slogi/id.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| иж | `izh.mp3` | `assets/audio/slogi/izh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| из | `iz.mp3` | `assets/audio/slogi/iz.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ий | `ij.mp3` | `assets/audio/slogi/ij.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ил | `il.mp3` | `assets/audio/slogi/il.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| им | `im.mp3` | `assets/audio/slogi/im.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ип | `ip.mp3` | `assets/audio/slogi/ip.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ир | `ir.mp3` | `assets/audio/slogi/ir.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ис | `is.mp3` | `assets/audio/slogi/is.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ит | `it.mp3` | `assets/audio/slogi/it.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| иф | `if.mp3` | `assets/audio/slogi/if.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| их | `ikh.mp3` | `assets/audio/slogi/ikh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| иц | `its.mp3` | `assets/audio/slogi/its.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ич | `ich.mp3` | `assets/audio/slogi/ich.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| иш | `ish.mp3` | `assets/audio/slogi/ish.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ищ | `ishch.mp3` | `assets/audio/slogi/ishch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кё | `kyo.mp3` | `assets/audio/slogi/kyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кы | `ky.mp3` | `assets/audio/slogi/ky.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кэ | `keh.mp3` | `assets/audio/slogi/keh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кю | `kyu.mp3` | `assets/audio/slogi/kyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| кя | `kya.mp3` | `assets/audio/slogi/kya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| лэ | `leh.mp3` | `assets/audio/slogi/leh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ме | `me.mp3` | `assets/audio/slogi/me.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| мё | `myo.mp3` | `assets/audio/slogi/myo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| му | `mu.mp3` | `assets/audio/slogi/mu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| мы | `my.mp3` | `assets/audio/slogi/my.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| мэ | `meh.mp3` | `assets/audio/slogi/meh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| мю | `myu.mp3` | `assets/audio/slogi/myu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| не | `ne.mp3` | `assets/audio/slogi/ne.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| нё | `nyo.mp3` | `assets/audio/slogi/nyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ны | `ny.mp3` | `assets/audio/slogi/ny.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| нэ | `neh.mp3` | `assets/audio/slogi/neh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ню | `nyu.mp3` | `assets/audio/slogi/nyu.mp3` | волна 2026-12-23 (новая запись) · Твёрдый или мягкий, Тренажёр. Задания по буквам |
| ов | `ov.mp3` | `assets/audio/slogi/ov.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ог | `og.mp3` | `assets/audio/slogi/og.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| од | `od.mp3` | `assets/audio/slogi/od.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ож | `ozh.mp3` | `assets/audio/slogi/ozh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| оз | `oz.mp3` | `assets/audio/slogi/oz.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ой | `oj.mp3` | `assets/audio/slogi/oj.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ол | `ol.mp3` | `assets/audio/slogi/ol.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ом | `om.mp3` | `assets/audio/slogi/om.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| он | `on.mp3` | `assets/audio/slogi/on.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| оп | `op.mp3` | `assets/audio/slogi/op.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ор | `or.mp3` | `assets/audio/slogi/or.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ос | `os2.mp3` | `assets/audio/slogi/os2.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| от | `ot.mp3` | `assets/audio/slogi/ot.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| оф | `of.mp3` | `assets/audio/slogi/of.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ох | `okh.mp3` | `assets/audio/slogi/okh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| оц | `ots.mp3` | `assets/audio/slogi/ots.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| оч | `och.mp3` | `assets/audio/slogi/och.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ош | `osh.mp3` | `assets/audio/slogi/osh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ощ | `oshch.mp3` | `assets/audio/slogi/oshch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пё | `pyo.mp3` | `assets/audio/slogi/pyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пи | `pi.mp3` | `assets/audio/slogi/pi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пу | `pu.mp3` | `assets/audio/slogi/pu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пы | `py.mp3` | `assets/audio/slogi/py.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пэ | `peh.mp3` | `assets/audio/slogi/peh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пю | `pyu.mp3` | `assets/audio/slogi/pyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| пя | `pya.mp3` | `assets/audio/slogi/pya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| рэ | `reh.mp3` | `assets/audio/slogi/reh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ря | `rya.mp3` | `assets/audio/slogi/rya.mp3` | волна 2026-12-23 (новая запись) · Твёрдый или мягкий |
| се | `se.mp3` | `assets/audio/slogi/se.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| сё | `syo.mp3` | `assets/audio/slogi/syo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| сэ | `seh.mp3` | `assets/audio/slogi/seh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| сю | `syu.mp3` | `assets/audio/slogi/syu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ся | `sya.mp3` | `assets/audio/slogi/sya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ты | `ty.mp3` | `assets/audio/slogi/ty.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| тэ | `teh.mp3` | `assets/audio/slogi/teh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| тю | `tyu.mp3` | `assets/audio/slogi/tyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уб | `ub.mp3` | `assets/audio/slogi/ub.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ув | `uv.mp3` | `assets/audio/slogi/uv.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уг | `ug.mp3` | `assets/audio/slogi/ug.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уд | `ud.mp3` | `assets/audio/slogi/ud.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уж | `uzh.mp3` | `assets/audio/slogi/uzh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уз | `uz.mp3` | `assets/audio/slogi/uz.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уй | `uj.mp3` | `assets/audio/slogi/uj.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ук | `uk.mp3` | `assets/audio/slogi/uk.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ул | `ul.mp3` | `assets/audio/slogi/ul.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ум | `um.mp3` | `assets/audio/slogi/um.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ун | `un.mp3` | `assets/audio/slogi/un.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уп | `up.mp3` | `assets/audio/slogi/up.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ур | `ur.mp3` | `assets/audio/slogi/ur.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ус | `us.mp3` | `assets/audio/slogi/us.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уф | `uf.mp3` | `assets/audio/slogi/uf.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ух | `ukh.mp3` | `assets/audio/slogi/ukh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уц | `uts.mp3` | `assets/audio/slogi/uts.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уч | `uch.mp3` | `assets/audio/slogi/uch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| уш | `ush.mp3` | `assets/audio/slogi/ush.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ущ | `ushch.mp3` | `assets/audio/slogi/ushch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фе | `fe.mp3` | `assets/audio/slogi/fe.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фё | `fyo.mp3` | `assets/audio/slogi/fyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фи | `fi.mp3` | `assets/audio/slogi/fi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фу | `fu.mp3` | `assets/audio/slogi/fu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фы | `fy.mp3` | `assets/audio/slogi/fy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фэ | `feh.mp3` | `assets/audio/slogi/feh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фю | `fyu.mp3` | `assets/audio/slogi/fyu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| фя | `fya.mp3` | `assets/audio/slogi/fya.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| хи | `khi.mp3` | `assets/audio/slogi/khi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| хо | `kho.mp3` | `assets/audio/slogi/kho.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ху | `khu.mp3` | `assets/audio/slogi/khu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| хы | `khy.mp3` | `assets/audio/slogi/khy.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| хэ | `kheh.mp3` | `assets/audio/slogi/kheh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ци | `tsi.mp3` | `assets/audio/slogi/tsi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| цо | `tso.mp3` | `assets/audio/slogi/tso.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| цу | `tsu.mp3` | `assets/audio/slogi/tsu.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| чё | `chyo.mp3` | `assets/audio/slogi/chyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| чи | `chi.mp3` | `assets/audio/slogi/chi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ше | `she2.mp3` | `assets/audio/slogi/she2.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| шё | `shyo.mp3` | `assets/audio/slogi/shyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| шо | `sho.mp3` | `assets/audio/slogi/sho.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| шу | `shu2.mp3` | `assets/audio/slogi/shu2.mp3` | волна 2026-12-23 (новая запись) · Логопедические кружочки, Тренажёр. Задания по буквам |
| шэ | `sheh.mp3` | `assets/audio/slogi/sheh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| щё | `shchyo.mp3` | `assets/audio/slogi/shchyo.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| щи | `shchi.mp3` | `assets/audio/slogi/shchi.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыб | `yb.mp3` | `assets/audio/slogi/yb.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыв | `yv.mp3` | `assets/audio/slogi/yv.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыг | `yg.mp3` | `assets/audio/slogi/yg.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыд | `yd.mp3` | `assets/audio/slogi/yd.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыз | `yz.mp3` | `assets/audio/slogi/yz.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ый | `yj.mp3` | `assets/audio/slogi/yj.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ык | `yk.mp3` | `assets/audio/slogi/yk.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыл | `yl.mp3` | `assets/audio/slogi/yl.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ым | `ym.mp3` | `assets/audio/slogi/ym.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ын | `yn.mp3` | `assets/audio/slogi/yn.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ып | `yp.mp3` | `assets/audio/slogi/yp.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыр | `yr.mp3` | `assets/audio/slogi/yr.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыс | `ys.mp3` | `assets/audio/slogi/ys.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыт | `yt.mp3` | `assets/audio/slogi/yt.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыф | `yf.mp3` | `assets/audio/slogi/yf.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ых | `ykh.mp3` | `assets/audio/slogi/ykh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ыц | `yts.mp3` | `assets/audio/slogi/yts.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эб | `ehb.mp3` | `assets/audio/slogi/ehb.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эв | `ehv.mp3` | `assets/audio/slogi/ehv.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эг | `ehg.mp3` | `assets/audio/slogi/ehg.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эд | `ehd.mp3` | `assets/audio/slogi/ehd.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эз | `ehz.mp3` | `assets/audio/slogi/ehz.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эй | `ehj.mp3` | `assets/audio/slogi/ehj.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эк | `ehk.mp3` | `assets/audio/slogi/ehk.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эл | `ehl.mp3` | `assets/audio/slogi/ehl.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эм | `ehm.mp3` | `assets/audio/slogi/ehm.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эн | `ehn.mp3` | `assets/audio/slogi/ehn.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эп | `ehp.mp3` | `assets/audio/slogi/ehp.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эр | `ehr.mp3` | `assets/audio/slogi/ehr.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эт | `eht.mp3` | `assets/audio/slogi/eht.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эф | `ehf.mp3` | `assets/audio/slogi/ehf.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| эх | `ehkh.mp3` | `assets/audio/slogi/ehkh.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| яч | `yach.mp3` | `assets/audio/slogi/yach.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| ящ | `yashch.mp3` | `assets/audio/slogi/yashch.mp3` | волна 2026-12-23 (новая запись) · Тренажёр. Задания по буквам |
| лы | `ly.mp3` | `assets/audio/slogi/ly.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Тренажёр. Задания по буквам |
| ру | `ru.mp3` | `assets/audio/slogi/ru.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Тренажёр. Задания по буквам |
| су | `su.mp3` | `assets/audio/slogi/su.mp3` | была на диске, подключена 2026-12-23 · Логопедические кружочки, Тренажёр. Задания по буквам |

## Фразы-подсказки — `assets/audio/frazy/` (20)

| Текст озвучки | Файл | Где лежит | Где используется |
|---|---|---|---|
| Гласный! | `logopediya-gs-glasnyj.mp3` | `assets/audio/frazy/logopediya-gs-glasnyj.mp3` | Гласные и согласные — `GsScreen.tsx`, верный домик |
| Молодец! Все буквы в домиках! | `logopediya-gs-molodec-vse-bukvy-v-domikah.mp3` | `assets/audio/frazy/logopediya-gs-molodec-vse-bukvy-v-domikah.mp3` | Гласные и согласные — `GsScreen.tsx`, победа |
| Подумай ещё! | `logopediya-gs-podumaj-ewyo.mp3` | `assets/audio/frazy/logopediya-gs-podumaj-ewyo.mp3` | Гласные и согласные — `GsScreen.tsx`, неверный домик |
| Согласный! | `logopediya-gs-soglasnyj.mp3` | `assets/audio/frazy/logopediya-gs-soglasnyj.mp3` | Гласные и согласные — `GsScreen.tsx`, верный домик |
| мягкий | `logopediya-tm-myagkij.mp3` | `assets/audio/frazy/logopediya-tm-myagkij.mp3` | Твёрдый или мягкий — `TmScreen.tsx`, подсказка |
| твёрдый | `logopediya-tm-tverdyj.mp3` | `assets/audio/frazy/logopediya-tm-tverdyj.mp3` | Твёрдый или мягкий — `TmScreen.tsx`, подсказка |
| Где спрятался этот звук: в начале, в середине или в конце? | `gde-spryatalsya-zvuk.mp3` | `assets/audio/frazy/gde-spryatalsya-zvuk.mp3` | витрина / тренажёр чтения |
| Не тот вагон! Попробуй ещё. | `ne-tot-vagon-popytay-eshchyo.mp3` | `assets/audio/frazy/ne-tot-vagon-popytay-eshchyo.mp3` | витрина / тренажёр чтения |
| Кладём груз в этот вагон. Верно! | `kladem-gruz-v-vagon-verno.mp3` | `assets/audio/frazy/kladem-gruz-v-vagon-verno.mp3` | витрина / тренажёр чтения |
| Верно! Груз в конце слова. | `verno-gruz-v-konce.mp3` | `assets/audio/frazy/verno-gruz-v-konce.mp3` | витрина / тренажёр чтения |
| Верно! Груз в начале слова. | `verno-gruz-v-nachale.mp3` | `assets/audio/frazy/verno-gruz-v-nachale.mp3` | витрина / тренажёр чтения |
| Верно! Груз в середине слова. | `verno-gruz-v-seredine.mp3` | `assets/audio/frazy/verno-gruz-v-seredine.mp3` | витрина / тренажёр чтения |
| Верно! | `verno.mp3` | `assets/audio/frazy/verno.mp3` | витрина / тренажёр чтения |
| Молодец! Уровень пройден. | `molodets-uroven-proyden.mp3` | `assets/audio/frazy/molodets-uroven-proyden.mp3` | витрина / тренажёр чтения |
| Молодец! Все грузы в вагонах! | `molodets-vse-gruzy-v-vagonah.mp3` | `assets/audio/frazy/molodets-vse-gruzy-v-vagonah.mp3` | витрина / тренажёр чтения |
| Хорошая попытка! | `horoshaya-popytka.mp3` | `assets/audio/frazy/horoshaya-popytka.mp3` | витрина / тренажёр чтения |
| Это | `eto.mp3` | `assets/audio/frazy/eto.mp3` | витрина / тренажёр чтения |
| в конце слова | `v-konce-slova.mp3` | `assets/audio/frazy/v-konce-slova.mp3` | витрина / тренажёр чтения |
| в начале слова | `v-nachale-slova.mp3` | `assets/audio/frazy/v-nachale-slova.mp3` | витрина / тренажёр чтения |
| в середине слова | `v-seredine-slova.mp3` | `assets/audio/frazy/v-seredine-slova.mp3` | витрина / тренажёр чтения |

## Фразы-действия — `assets/audio/actions/` (125)

Ключ в `ACTION_AUDIO` = имя файла без `.mp3` (транслит фразы); текст произносится записью. Точные расшифровки фраз — в `docs/archive/audio-new-assets.md`, `docs/tts-debt-pass1-2026-11-12.md`, `docs/tts-audit-2026-11-09.md`.

| Ключ (файл) | Где лежит |
|---|---|
| `alphavit` | `assets/audio/actions/alphavit.mp3` |
| `propuskaem slovo` | `assets/audio/actions/propuskaem slovo.mp3` |
| `bumvseplitkivzorvalis` | `assets/audio/actions/bumvseplitkivzorvalis.mp3` |
| `bukva` | `assets/audio/actions/bukva.mp3` |
| `bukvapoteralas` | `assets/audio/actions/bukvapoteralas.mp3` |
| `byastree` | `assets/audio/actions/byastree.mp3` |
| `class` | `assets/audio/actions/class.mp3` |
| `chitaem` | `assets/audio/actions/chitaem.mp3` |
| `coberislovo` | `assets/audio/actions/coberislovo.mp3` |
| `desyattigenii` | `assets/audio/actions/desyattigenii.mp3` |
| `dobropojalovat` | `assets/audio/actions/dobropojalovat.mp3` |
| `dostizhenieotkryto` | `assets/audio/actions/dostizhenieotkryto.mp3` |
| `dostizheniezakryto` | `assets/audio/actions/dostizheniezakryto.mp3` |
| `dojd` | `assets/audio/actions/dojd.mp3` |
| `eda` | `assets/audio/actions/eda.mp3` |
| `etoslovoeshenesobrano` | `assets/audio/actions/etoslovoeshenesobrano.mp3` |
| `etotkubiksuda` | `assets/audio/actions/etotkubiksuda.mp3` |
| `etotkusocheksuda` | `assets/audio/actions/etotkusocheksuda.mp3` |
| `igraivdrugieigriiliposmotrivideo` | `assets/audio/actions/igraivdrugieigriiliposmotrivideo.mp3` |
| `igraem` | `assets/audio/actions/igraem.mp3` |
| `igraotkruta` | `assets/audio/actions/igraotkruta.mp3` |
| `ishibukvu` | `assets/audio/actions/ishibukvu.mp3` |
| `jivotnye` | `assets/audio/actions/jivotnye.mp3` |
| `kakayabukvapoteralas` | `assets/audio/actions/kakayabukvapoteralas.mp3` |
| `kakzdorovo` | `assets/audio/actions/kakzdorovo.mp3` |
| `kotblizko` | `assets/audio/actions/kotblizko.mp3` |
| `kotsielbukvu` | `assets/audio/actions/kotsielbukvu.mp3` |
| `magnit` | `assets/audio/actions/magnit.mp3` |
| `malozvezd` | `assets/audio/actions/malozvezd.mp3` |
| `molnii` | `assets/audio/actions/molnii.mp3` |
| `molniyabistree` | `assets/audio/actions/molniyabistree.mp3` |
| `molodec` | `assets/audio/actions/molodec.mp3` |
| `molodeceto` | `assets/audio/actions/molodeceto.mp3` |
| `molodecpredlozheniesobrano` | `assets/audio/actions/molodecpredlozheniesobrano.mp3` |
| `molodectiprochital` | `assets/audio/actions/molodectiprochital.mp3` |
| `molodecteppotrislova` | `assets/audio/actions/molodecteppotrislova.mp3` |
| `molodectusobralslovo` | `assets/audio/actions/molodectusobralslovo.mp3` |
| `molodecvseparynaideny` | `assets/audio/actions/molodecvseparynaideny.mp3` |
| `mozayka` | `assets/audio/actions/mozayka.mp3` |
| `myau` | `assets/audio/actions/myau.mp3` |
| `myaudogony` | `assets/audio/actions/myaudogony.mp3` |
| `naidiparikartinok` | `assets/audio/actions/naidiparikartinok.mp3` |
| `naidibukvu` | `assets/audio/actions/naidibukvu.mp3` |
| `naidiparybukv` | `assets/audio/actions/naidiparybukv.mp3` |
| `naidybukvu` | `assets/audio/actions/naidybukvu.mp3` |
| `naydikarinkunabukvu` | `assets/audio/actions/naydikarinkunabukvu.mp3` |
| `najminabolshuyubombu` | `assets/audio/actions/najminabolshuyubombu.mp3` |
| `najminakartinu` | `assets/audio/actions/najminakartinu.mp3` |
| `narisui` | `assets/audio/actions/narisui.mp3` |
| `narisuibukvu` | `assets/audio/actions/narisuibukvu.mp3` |
| `nazhmisyuda` | `assets/audio/actions/nazhmisyuda.mp3` |
| `netak` | `assets/audio/actions/netak.mp3` |
| `neveroyatno` | `assets/audio/actions/neveroyatno.mp3` |
| `noch` | `assets/audio/actions/noch.mp3` |
| `osen` | `assets/audio/actions/osen.mp3` |
| `oshibakaneudalosotkritigru` | `assets/audio/actions/oshibakaneudalosotkritigru.mp3` |
| `otdat30zvezd` | `assets/audio/actions/otdat30zvezd.mp3` |
| `otlichno` | `assets/audio/actions/otlichno.mp3` |
| `otlichnoseria` | `assets/audio/actions/otlichnoseria.mp3` |
| `otlichnotypoluchaeshzvezdu` | `assets/audio/actions/otlichnotypoluchaeshzvezdu.mp3` |
| `oyzastryal` | `assets/audio/actions/oyzastryal.mp3` |
| `peretashikartinkiisoberitrivryad` | `assets/audio/actions/peretashikartinkiisoberitrivryad.mp3` |
| `pobeda` | `assets/audio/actions/pobeda.mp3` |
| `podarokpoluchen` | `assets/audio/actions/podarokpoluchen.mp3` |
| `podarokuzePoluchenovozvrashchaisya` | `assets/audio/actions/podarokuzePoluchenovozvrashchaisya.mp3` |
| `podarokzasegodnya5zvezd` | `assets/audio/actions/podarokzasegodnya5zvezd.mp3` |
| `poprobuiesherazpoteryalasbikva` | `assets/audio/actions/poprobuiesherazpoteryalasbikva.mp3` |
| `poprobuietoslovo` | `assets/audio/actions/poprobuietoslovo.mp3` |
| `poprobuietotslog` | `assets/audio/actions/poprobuietotslog.mp3` |
| `poprobuiwshe` | `assets/audio/actions/poprobuiwshe.mp3` |
| `poprobuiwshevotetabukva` | `assets/audio/actions/poprobuiwshevotetabukva.mp3` |
| `poteryalasbukva` | `assets/audio/actions/poteryalasbukva.mp3` |
| `predmetu` | `assets/audio/actions/predmetu.mp3` |
| `premiumzakrytabukvapoteryalas` | `assets/audio/actions/premiumzakrytabukvapoteryalas.mp3` |
| `premiumzakryta3vryad` | `assets/audio/actions/premiumzakryta3vryad.mp3` |
| `premiumzakrytamemori` | `assets/audio/actions/premiumzakrytamemori.mp3` |
| `premiumzakrytasoberislovo` | `assets/audio/actions/premiumzakrytasoberislovo.mp3` |
| `progreszmeikisbroshen` | `assets/audio/actions/progreszmeikisbroshen.mp3` |
| `pyatpodryad` | `assets/audio/actions/pyatpodryad.mp3` |
| `raduga` | `assets/audio/actions/raduga.mp3` |
| `raskraski` | `assets/audio/actions/raskraski.mp3` |
| `razdeldlyaroditeleynajminazvezdu3raza` | `assets/audio/actions/razdeldlyaroditeleynajminazvezdu3raza.mp3` |
| `rastu` | `assets/audio/actions/rastu.mp3` |
| `reklamanedostupnapoprobuypozzhe` | `assets/audio/actions/reklamanedostupnapoprobuypozzhe.mp3` |
| `risovalka` | `assets/audio/actions/risovalka.mp3` |
| `risovalkazakrita` | `assets/audio/actions/risovalkazakrita.mp3` |
| `slot1` | `assets/audio/actions/slot1.mp3` |
| `slot2` | `assets/audio/actions/slot2.mp3` |
| `slot3` | `assets/audio/actions/slot3.mp3` |
| `shariki` | `assets/audio/actions/shariki.mp3` |
| `sneg` | `assets/audio/actions/sneg.mp3` |
| `soberikartinku` | `assets/audio/actions/soberikartinku.mp3` |
| `soberipredlozhenie` | `assets/audio/actions/soberipredlozhenie.mp3` |
| `soberislovo` | `assets/audio/actions/soberislovo.mp3` |
| `solnce` | `assets/audio/actions/solnce.mp3` |
| `solnechno` | `assets/audio/actions/solnechno.mp3` |
| `super` | `assets/audio/actions/super.mp3` |
| `tripodryad` | `assets/audio/actions/tripodryad.mp3` |
| `trizvezdy` | `assets/audio/actions/trizvezdy.mp3` |
| `trofei` | `assets/audio/actions/trofei.mp3` |
| `tuman` | `assets/audio/actions/tuman.mp3` |
| `tuspravilsya` | `assets/audio/actions/tuspravilsya.mp3` |
| `tysobral10slov` | `assets/audio/actions/tysobral10slov.mp3` |
| `uchimsya` | `assets/audio/actions/uchimsya.mp3` |
| `uhhty` | `assets/audio/actions/uhhty.mp3` |
| `umniza` | `assets/audio/actions/umniza.mp3` |
| `umnizavsebukvisobranu` | `assets/audio/actions/umnizavsebukvisobranu.mp3` |
| `uratiugadaldesyatslov` | `assets/audio/actions/uratiugadaldesyatslov.mp3` |
| `uratyviuchilvsebukvu` | `assets/audio/actions/uratyviuchilvsebukvu.mp3` |
| `uroven2` | `assets/audio/actions/uroven2.mp3` |
| `uroven3` | `assets/audio/actions/uroven3.mp3` |
| `vidionedosmotreno` | `assets/audio/actions/vidionedosmotreno.mp3` |
| `vidioneudosmotrenopoluchitnagradu` | `assets/audio/actions/vidioneudosmotrenopoluchitnagradu.mp3` |
| `vidioneudosmotrenopoluchitpodarok` | `assets/audio/actions/vidioneudosmotrenopoluchitpodarok.mp3` |
| `vidioneudosmotrenoudvoitnagradu` | `assets/audio/actions/vidioneudosmotrenoudvoitnagradu.mp3` |
| `votetoda` | `assets/audio/actions/votetoda.mp3` |
| `votetodaesheodnazvezda` | `assets/audio/actions/votetodaesheodnazvezda.mp3` |
| `vse` | `assets/audio/actions/vse.mp3` |
| `zdesbudetpervoeslovo` | `assets/audio/actions/zdesbudetpervoeslovo.mp3` |
| `zdesbudettretieslovo` | `assets/audio/actions/zdesbudettretieslovo.mp3` |
| `zdesbudetvtoroeslovo` | `assets/audio/actions/zdesbudetvtoroeslovo.mp3` |
| `zdorovo` | `assets/audio/actions/zdorovo.mp3` |
| `zdorovopoluchilos` | `assets/audio/actions/zdorovopoluchilos.mp3` |
| `zima` | `assets/audio/actions/zima.mp3` |
| `zmeyka` | `assets/audio/actions/zmeyka.mp3` |

## Что осталось на TTS (динамические фразы)

- «Гласные и согласные» (`GsScreen.tsx`): подсказка с подстановкой буквы — «Буква X — гласная/согласная.» (динамическая, остаётся TTS).
- «Тренажёр. Задания по буквам» (`logopediya-bukvy.web.tsx`, `LogopediyaTasks.tsx`): тексты заданий (`taskMeta`), «Молодец! Буква X пройдена!», «Ура! Буква X обведена!» и подобные с подстановкой буквы/слова — остаются на TTS (динамическая часть).
- EN-режим: английские фразы-действия играют те же русские записи (см. `actionAudio.ts`).

## Как добавить новую запись

1. Владелец кладёт новые mp3 в `assets/temp/` (или сразу в нужную папку).
2. Агент пережимает: `ffmpeg -i <src> -codec:a libmp3lame -b:a 96k -ar 44100 -ac 1 -f mp3 <dest>.tmp` → переименовать в `<dest>` (проверка длительности через `ffprobe`, не должна схлопнуться).
3. Добавить `require` в карту + длительность в `*_DURATIONS_MS` (ceil до 50 мс) и обновить тест-счётчик.
4. Дописать сюда строку в соответствующую таблицу (текст, файл, полный путь от корня, примечание/где используется).
5. Для витрины (`showcase/`) — положить в `showcase/src/assets/audio/<папка>/` и обновить `docs/tts-zapisi-2026-12-16.md` / профильный отчёт.

## История

- **2026-12-23** — волна логопедии: 323 новые записи (102 слова, 215 слогов, 6 фраз) пережаты и подключены; дополнительно подключены 66 слов и 3 слога, лежавшие на диске, и 3 переиспользованные записи. Подробности — `docs/ozvuchka-logopediya-2026-12-23.md`, `PROJECT_STATE.md`.
- **2026-12-23 (витрина)** — те же записи скопированы в `showcase/src/assets/audio/` и подключены во всех играх раздела «Логопедия и игры с буквами» на `/poleznoe/`; карточка «Домашнее задание от логопеда» поставлена первой в списке раздела.
