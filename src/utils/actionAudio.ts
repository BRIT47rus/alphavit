// ─────────────────────────────────────────────────────────
// Аудио фраз-действий (assets/audio/actions/, набор 2026-10-29,
// коммит ab9395b) - задания, похвалы, погоды, кот змейки.
// +7 ключей 2026-11-05 (волна build-sentence): soberipredlozhenie,
// molodecpredlozheniesobrano, molodecteppotrislova, poprobuietoslovo,
// zdesbudetpervoeslovo / zdesbudetvtoroeslovo / zdesbudettretieslovo -
// всего 94 файла (ffprobe 2026-11-05).
// +2 ключа 2026-11-05 (трофеи, записи владельца): dostizhenieotkryto
// («Достижение открыто!») / dostizheniezakryto («Пока закрыто, играй
// дальше!») - тап по карточке достижения на trophies - всего 96 файлов
// (ffprobe 2026-11-05).
// +7 ключей 2026-11-09 (волна UX-меню/премиум, записи владельца):
// premiumzakryta3vryad / premiumzakrytabukvapoteryalas / premiumzakrytamemori /
// premiumzakrytaobvedibukvu / premiumzakrytasoberislovo («X закрыта. Открой
// за звёзды или посмотри видео.» - PremiumLockModal) и
// reklamanedostupnapoprobuypozzhe - всего 103 файла (ffprobe 2026-11-09).
// +11 ключей 2026-11-09 (UX-волна меню, записи владельца): названия
// 4 категорий (uchimsya/igraem/chitaem/trofei) и 8 игр (alphavit, shariki,
// naidibukvu, bukvapoteralas, risovalka, zmeyka, mozayka + soberislovo /
// soberipredlozhenie были в карте) - тап по карточке меню; у match3 /
// memory / zaitsev-cubes записей нет - тишина (Total 114, ffprobe 2026-11-09).
// 2026-11-10: +risovalkazakrita («Рисовалка закрыта…», ffprobe 3.360 → 3400),
// −premiumzakrytaobvedibukvu (файл со старым названием удалён с диска
// 2026-12-04, из карты убран), −risuipalcem (сирота «рисуй пальцем», файл удалён),
// +slot1/slot2/slot3/uroven2/uroven3 (записи владельца, build-word/snake),
// −slot/uroven (сироты без номеров, файлы удалены),
// −nazad (ключ без использования, файл удалён 2026-12-04) - итого 116.
// +6 ключей 2026-11-17 (волна voice-keys Q1+Q2, записи владельца):
// otdat30zvezd («Отдать тридцать звёзд?» - подтверждение PremiumLockModal),
// podarokpoluchen / podarokuzePoluchenovozvrashchaisya (подарок trophies),
// vidioneudosmotrenopoluchitnagradu / vidioneudosmotrenopoluchitpodarok /
// vidioneudosmotrenoudvoitnagradu («Видео не досмотрено…» - index/trophies;
// транслит файлов с «у» - «vidioneu») - итого 122.
// Раньше эти фразы озвучивались TTS в экранах (аудит
// docs/voice-audit-modals-video-2026-11-17.md, §4.1).
// Раньше эти фразы озвучивались TTS в экранах.
//
// Ключ - имя файла без .mp3. Исключение: 'propuskaem slovo' -
// имя файла с пробелом (решение владельца 2026-10-29: не переименовывать).
//
// Играют поверх общего AudioContext через playActionAsset
// (отдельный канал: слово/буква не обрывают фразу) на громкости 1
// и rate 1 - записи уже в естественном темпе, в SOUND_PARAMS НЕ вносятся.
// Нет ключа (динамическая фраза «Собери слово МАШИНА», «Потерялась буква X»,
// трофеи и т.п.) - экран говорит её TTS, как раньше.
//
// Транслит владельца иногда неочевиден по смыслу; «близкие» фразы
// (molodeceto, poprobuiesherazpoteryalasbikva) на слух не проверены -
// приёмка за владельцем (см. docs/audio-new-assets.md, раздел 0.4).
// ─────────────────────────────────────────────────────────

import { SKAZKA_LINE_AUDIO } from '../data/skazkiSlogiAudio';

export const ACTION_AUDIO: Record<string, number> = {
  ...SKAZKA_LINE_AUDIO,
  // ─── Названия меню (записи владельца по UX-волне 2026-11-09, ffprobe 2026-11-09):
  // 4 категории + названия игр для тапа по карточкам. Тап - playSfx('click')
  // и через 80 мс название. Нет записей: match3 («3 в ряд» → trivryad),
  // memory («Мемори», key memori), zaitsev-cubes («Кубики Зайцева») - тишина.
  'alphavit': require('../../assets/audio/actions/alphavit.mp3'),
  'propuskaem slovo': require('../../assets/audio/actions/propuskaem slovo.mp3'),
  'bumvseplitkivzorvalis': require('../../assets/audio/actions/bumvseplitkivzorvalis.mp3'),
  'bukva': require('../../assets/audio/actions/bukva.mp3'),
  'bukvapoteralas': require('../../assets/audio/actions/bukvapoteralas.mp3'), // название игры «Буква потерялась»
  'byastree': require('../../assets/audio/actions/byastree.mp3'),
  'class': require('../../assets/audio/actions/class.mp3'),
  'chitaem': require('../../assets/audio/actions/chitaem.mp3'), // категория «Читаем»
  'coberislovo': require('../../assets/audio/actions/coberislovo.mp3'),
  'desyattigenii': require('../../assets/audio/actions/desyattigenii.mp3'),
  'dobropojalovat': require('../../assets/audio/actions/dobropojalovat.mp3'),
  'dostizhenieotkryto': require('../../assets/audio/actions/dostizhenieotkryto.mp3'),
  'dostizheniezakryto': require('../../assets/audio/actions/dostizheniezakryto.mp3'),
  'dojd': require('../../assets/audio/actions/dojd.mp3'),
  'eda': require('../../assets/audio/actions/eda.mp3'),
  'etoslovoeshenesobrano': require('../../assets/audio/actions/etoslovoeshenesobrano.mp3'),
  'etotkubiksuda': require('../../assets/audio/actions/etotkubiksuda.mp3'),
  'etotkusocheksuda': require('../../assets/audio/actions/etotkusocheksuda.mp3'),
  'igraivdrugieigriiliposmotrivideo': require('../../assets/audio/actions/igraivdrugieigriiliposmotrivideo.mp3'),
  'igraem': require('../../assets/audio/actions/igraem.mp3'), // категория «Играем»
  'igraotkruta': require('../../assets/audio/actions/igraotkruta.mp3'),
  'ishibukvu': require('../../assets/audio/actions/ishibukvu.mp3'),
  'jivotnye': require('../../assets/audio/actions/jivotnye.mp3'),
  'kakayabukvapoteralas': require('../../assets/audio/actions/kakayabukvapoteralas.mp3'),
  'kakzdorovo': require('../../assets/audio/actions/kakzdorovo.mp3'),
  'kotblizko': require('../../assets/audio/actions/kotblizko.mp3'),
  'kotsielbukvu': require('../../assets/audio/actions/kotsielbukvu.mp3'),
  'magnit': require('../../assets/audio/actions/magnit.mp3'),
  'malozvezd': require('../../assets/audio/actions/malozvezd.mp3'),
  'molnii': require('../../assets/audio/actions/molnii.mp3'),
  'molniyabistree': require('../../assets/audio/actions/molniyabistree.mp3'),
  'molodec': require('../../assets/audio/actions/molodec.mp3'),
  'molodeceto': require('../../assets/audio/actions/molodeceto.mp3'),
  'molodecpredlozheniesobrano': require('../../assets/audio/actions/molodecpredlozheniesobrano.mp3'),
  'molodectiprochital': require('../../assets/audio/actions/molodectiprochital.mp3'),
  'molodecteppotrislova': require('../../assets/audio/actions/molodecteppotrislova.mp3'),
  'molodectusobralslovo': require('../../assets/audio/actions/molodectusobralslovo.mp3'),
  'molodecvseparynaideny': require('../../assets/audio/actions/molodecvseparynaideny.mp3'),
  'mozayka': require('../../assets/audio/actions/mozayka.mp3'), // название игры «Мозаика»
  'myau': require('../../assets/audio/actions/myau.mp3'),
  'myaudogony': require('../../assets/audio/actions/myaudogony.mp3'),
  'naidiparikartinok': require('../../assets/audio/actions/naidiparikartinok.mp3'),
  'naidibukvu': require('../../assets/audio/actions/naidibukvu.mp3'), // название игры «Найди букву»
  'naidiparybukv': require('../../assets/audio/actions/naidiparybukv.mp3'),
  'naidybukvu': require('../../assets/audio/actions/naidybukvu.mp3'),
  'naydikarinkunabukvu': require('../../assets/audio/actions/naydikarinkunabukvu.mp3'),
  'najminabolshuyubombu': require('../../assets/audio/actions/najminabolshuyubombu.mp3'),
  'najminakartinu': require('../../assets/audio/actions/najminakartinu.mp3'),
  'narisui': require('../../assets/audio/actions/narisui.mp3'),
  'narisuibukvu': require('../../assets/audio/actions/narisuibukvu.mp3'),
  'nazhmisyuda': require('../../assets/audio/actions/nazhmisyuda.mp3'), // подсказка «куда нажимать» (1.3)
  'netak': require('../../assets/audio/actions/netak.mp3'),
  'neveroyatno': require('../../assets/audio/actions/neveroyatno.mp3'),
  'noch': require('../../assets/audio/actions/noch.mp3'),
  'osen': require('../../assets/audio/actions/osen.mp3'),
  'oshibakaneudalosotkritigru': require('../../assets/audio/actions/oshibakaneudalosotkritigru.mp3'),
  // «Отдать тридцать звёзд?» - подтверждение списания 30 ⭐ (PremiumLockModal,
  // Q2 аудита voice-audit-modals-video-2026-11-17; хвост «X откроется на N
  // дней» остаётся визуальным - запись otkroetsyanatridnya НЕ подключается;
  // с 2026-11-18 срок 1 день, у записи в тексте «3 дня» - расхождение ещё одна
  // причина не подключать её без перезаписи владельцем).
  'otdat30zvezd': require('../../assets/audio/actions/otdat30zvezd.mp3'),
  'otlichno': require('../../assets/audio/actions/otlichno.mp3'),
  'otlichnoseria': require('../../assets/audio/actions/otlichnoseria.mp3'),
  'otlichnotypoluchaeshzvezdu': require('../../assets/audio/actions/otlichnotypoluchaeshzvezdu.mp3'),
  'oyzastryal': require('../../assets/audio/actions/oyzastryal.mp3'),
  'peretashikartinkiisoberitrivryad': require('../../assets/audio/actions/peretashikartinkiisoberitrivryad.mp3'),
  'pobeda': require('../../assets/audio/actions/pobeda.mp3'),
  // Подарок trophies (Q1 аудита voice-audit-modals-video-2026-11-17): получен
  // / уже получен, возвращайся (регистр P в файле - транслит владельца).
  'podarokpoluchen': require('../../assets/audio/actions/podarokpoluchen.mp3'),
  'podarokuzePoluchenovozvrashchaisya': require('../../assets/audio/actions/podarokuzePoluchenovozvrashchaisya.mp3'),
  'podarokzasegodnya5zvezd': require('../../assets/audio/actions/podarokzasegodnya5zvezd.mp3'),
  'poprobuiesherazpoteryalasbikva': require('../../assets/audio/actions/poprobuiesherazpoteryalasbikva.mp3'),
  'poprobuietoslovo': require('../../assets/audio/actions/poprobuietoslovo.mp3'),
  'poprobuietotslog': require('../../assets/audio/actions/poprobuietotslog.mp3'),
  'poprobuiwshe': require('../../assets/audio/actions/poprobuiwshe.mp3'),
  'poprobuiwshevotetabukva': require('../../assets/audio/actions/poprobuiwshevotetabukva.mp3'),
  'poteryalasbukva': require('../../assets/audio/actions/poteryalasbukva.mp3'),
  'predmetu': require('../../assets/audio/actions/predmetu.mp3'),
  // «X закрыта. Открой за звёзды или посмотри видео.» - полные фразы по
  // названию игры (записи владельца по аудиту TTS P1-2, 2026-11-09;
  // ffprobe 2026-11-09). trace-letter - файл со старым названием
  // «Обведи букву», не переименовывался (аудио-карты - отдельная волна).
  'premiumzakrytabukvapoteryalas': require('../../assets/audio/actions/premiumzakrytabukvapoteryalas.mp3'),
  'premiumzakryta3vryad': require('../../assets/audio/actions/premiumzakryta3vryad.mp3'),
  'premiumzakrytamemori': require('../../assets/audio/actions/premiumzakrytamemori.mp3'),
  'premiumzakrytasoberislovo': require('../../assets/audio/actions/premiumzakrytasoberislovo.mp3'),
  'progreszmeikisbroshen': require('../../assets/audio/actions/progreszmeikisbroshen.mp3'),
  'pyatpodryad': require('../../assets/audio/actions/pyatpodryad.mp3'),
  'raduga': require('../../assets/audio/actions/raduga.mp3'),
  'raskraski': require('../../assets/audio/actions/raskraski.mp3'), // название игры «Раскраски»
  'razdeldlyaroditeleynajminazvezdu3raza': require('../../assets/audio/actions/razdeldlyaroditeleynajminazvezdu3raza.mp3'),
  'rastu': require('../../assets/audio/actions/rastu.mp3'),
  'reklamanedostupnapoprobuypozzhe': require('../../assets/audio/actions/reklamanedostupnapoprobuypozzhe.mp3'),
  'risovalka': require('../../assets/audio/actions/risovalka.mp3'), // название игры «Рисовалка»
  'risovalkazakrita': require('../../assets/audio/actions/risovalkazakrita.mp3'), // «Рисовалка закрыта…» (PremiumLockModal; заменил premiumzakrytaobvedibukvu - 2026-11-10)
  'slot1': require('../../assets/audio/actions/slot1.mp3'), // «Слот один» (build-word, пустой слот)
  'slot2': require('../../assets/audio/actions/slot2.mp3'),
  'slot3': require('../../assets/audio/actions/slot3.mp3'),
  'shariki': require('../../assets/audio/actions/shariki.mp3'), // название игры «Шарики»
  'sneg': require('../../assets/audio/actions/sneg.mp3'),
  'soberikartinku': require('../../assets/audio/actions/soberikartinku.mp3'),
  'soberipredlozhenie': require('../../assets/audio/actions/soberipredlozhenie.mp3'),
  'soberislovo': require('../../assets/audio/actions/soberislovo.mp3'),
  'solnce': require('../../assets/audio/actions/solnce.mp3'),
  'solnechno': require('../../assets/audio/actions/solnechno.mp3'),
  'super': require('../../assets/audio/actions/super.mp3'),
  'tripodryad': require('../../assets/audio/actions/tripodryad.mp3'),
  'trizvezdy': require('../../assets/audio/actions/trizvezdy.mp3'),
  'trofei': require('../../assets/audio/actions/trofei.mp3'), // категория «Трофеи»
  'tuman': require('../../assets/audio/actions/tuman.mp3'),
  'tuspravilsya': require('../../assets/audio/actions/tuspravilsya.mp3'),
  'tysobral10slov': require('../../assets/audio/actions/tysobral10slov.mp3'),
  'uchimsya': require('../../assets/audio/actions/uchimsya.mp3'), // категория «Учимся»
  'uhhty': require('../../assets/audio/actions/uhhty.mp3'),
  'umniza': require('../../assets/audio/actions/umniza.mp3'),
  'umnizavsebukvisobranu': require('../../assets/audio/actions/umnizavsebukvisobranu.mp3'),
  'uratiugadaldesyatslov': require('../../assets/audio/actions/uratiugadaldesyatslov.mp3'),
  'uratyviuchilvsebukvu': require('../../assets/audio/actions/uratyviuchilvsebukvu.mp3'),
  'uroven2': require('../../assets/audio/actions/uroven2.mp3'), // «Уровень два!» (snake)
  'uroven3': require('../../assets/audio/actions/uroven3.mp3'), // «Уровень три!» (snake)
  'vidionedosmotreno': require('../../assets/audio/actions/vidionedosmotreno.mp3'),
  // «Видео не досмотрено…» по местам вызова (Q1 аудита
  // voice-audit-modals-video-2026-11-17): меню (+5 ⭐ / удвоение серии) и
  // подарок trophies. Транслит файлов с «у» - «vidioneu», копировать
  // имена символ-в-символ. wired-файл выше - без «у» (не путать).
  'vidioneudosmotrenopoluchitnagradu': require('../../assets/audio/actions/vidioneudosmotrenopoluchitnagradu.mp3'),
  'vidioneudosmotrenopoluchitpodarok': require('../../assets/audio/actions/vidioneudosmotrenopoluchitpodarok.mp3'),
  'vidioneudosmotrenoudvoitnagradu': require('../../assets/audio/actions/vidioneudosmotrenoudvoitnagradu.mp3'),
  'votetoda': require('../../assets/audio/actions/votetoda.mp3'),
  'votetodaesheodnazvezda': require('../../assets/audio/actions/votetodaesheodnazvezda.mp3'),
  'vse': require('../../assets/audio/actions/vse.mp3'),
  'zdesbudetpervoeslovo': require('../../assets/audio/actions/zdesbudetpervoeslovo.mp3'),
  'zdesbudettretieslovo': require('../../assets/audio/actions/zdesbudettretieslovo.mp3'),
  'zdesbudetvtoroeslovo': require('../../assets/audio/actions/zdesbudetvtoroeslovo.mp3'),
  'zdorovo': require('../../assets/audio/actions/zdorovo.mp3'),
  'zdorovopoluchilos': require('../../assets/audio/actions/zdorovopoluchilos.mp3'),
  'zima': require('../../assets/audio/actions/zima.mp3'),
  'zmeyka': require('../../assets/audio/actions/zmeyka.mp3'), // название игры «Змейка»
  // «Паровозик звуков» (2026-12-15): фразы задания и похвалы - записи владельца (frazy/)
  'gde-spryatalsya-zvuk': require('../../assets/audio/frazy/gde-spryatalsya-zvuk.mp3'),
  'ne-tot-vagon-popytay-eshchyo': require('../../assets/audio/frazy/ne-tot-vagon-popytay-eshchyo.mp3'),
  'kladem-gruz-v-vagon-verno': require('../../assets/audio/frazy/kladem-gruz-v-vagon-verno.mp3'),
  'verno-gruz-v-nachale': require('../../assets/audio/frazy/verno-gruz-v-nachale.mp3'),
  'verno-gruz-v-seredine': require('../../assets/audio/frazy/verno-gruz-v-seredine.mp3'),
  'verno-gruz-v-konce': require('../../assets/audio/frazy/verno-gruz-v-konce.mp3'),
  'molodets-vse-gruzy-v-vagonah': require('../../assets/audio/frazy/molodets-vse-gruzy-v-vagonah.mp3'),
  // Логопедия, фразы-подсказки (2026-12-23, записи владельца, frazy/): «Гласные и согласные», «Твёрдый или мягкий».
  'logopediya-gs-molodec-vse-bukvy-v-domikah': require('../../assets/audio/frazy/logopediya-gs-molodec-vse-bukvy-v-domikah.mp3'),
  'logopediya-gs-glasnyj': require('../../assets/audio/frazy/logopediya-gs-glasnyj.mp3'),
  'logopediya-gs-soglasnyj': require('../../assets/audio/frazy/logopediya-gs-soglasnyj.mp3'),
  'logopediya-gs-podumaj-ewyo': require('../../assets/audio/frazy/logopediya-gs-podumaj-ewyo.mp3'),
  'logopediya-tm-tverdyj': require('../../assets/audio/frazy/logopediya-tm-tverdyj.mp3'),
  'logopediya-tm-myagkij': require('../../assets/audio/frazy/logopediya-tm-myagkij.mp3'),
};

/**
 * Asset-модуль фразы-действия или null - ключа нет, caller говорит TTS.
 *
 * EN-режим: отдельных английских записей фраз НЕ существует - папка
 * en/actions была байт-в-байт копией actions/ (MD5 129/129, проверка
 * 2026-12-04) и удалена вместе с картой actionAudioEn.ts; EN-режим играет
 * те же русские записи (задания EN-версии остаются на русском - решение
 * владельца, как в en-game). Когда появятся реальные EN-записи - вернуть
 * карту ACTION_AUDIO_EN по прецеденту letterAudioEn.ts (en/letters+words).
 */
export function getActionAudio(key: string): number | null {
  return ACTION_AUDIO[key] ?? null;
}

/**
 * Длительности фраз в мс (источник - ffprobe 2026-10-29, округление вверх
 * до 50 мс; при перегенерации mp3 - обновить). Кто читает: цепочки
 * «похвала → следующий звук» (snake, mosaic, game) - раньше фиксированные
 * 800 мс нарезали длинные файлы («Отлично! Ты получаешь звезду!» 2.64 с)
 * следующим звуком.
 */
export const ACTION_DURATIONS_MS: Record<string, number> = {
  // Названия меню (волна UX 2026-11-09, ffprobe 2026-11-09)
  'alphavit': 1250, // alphavit.mp3 1.228
  'propuskaem slovo': 1350, // propuskaem slovo.mp3 1.306
  'bumvseplitkivzorvalis': 2700, // bumvseplitkivzorvalis.mp3 2.691
  'bukva': 800, // bukva.mp3 0.758
  'bukvapoteralas': 1450, // bukvapoteralas.mp3 1.411
  'byastree': 1100, // byastree.mp3 1.071
  'class': 850, // class.mp3 0.836
  'chitaem': 850, // chitaem.mp3 0.836
  'coberislovo': 1350, // coberislovo.mp3 1.306
  'desyattigenii': 2200, // 2.160
  'dobropojalovat': 1450, // dobropojalovat.mp3 1.411
  'dostizhenieotkryto': 2000, // dostizhenieotkryto.mp3 1.959
  'dostizheniezakryto': 2200, // 2.160
  'dojd': 850, // dojd.mp3 0.836
  'eda': 800, // eda.mp3 0.758
  'etoslovoeshenesobrano': 2200, // 2.160
  'etotkubiksuda': 1450, // etotkubiksuda.mp3 1.411
  'etotkusocheksuda': 1750, // etotkusocheksuda.mp3 1.724
  'igraivdrugieigriiliposmotrivideo': 4300, // igraivdrugieigriiliposmotrivideo.mp3 4.284
  'igraem': 950, // igraem.mp3 0.914
  'igraotkruta': 1650, // igraotkruta.mp3 1.646
  'ishibukvu': 1150, // 1.120
  'jivotnye': 1000, // 0.960
  'kakayabukvapoteralas': 1750, // kakayabukvapoteralas.mp3 1.724
  'kakzdorovo': 1350, // kakzdorovo.mp3 1.306
  'kotblizko': 1500, // kotblizko.mp3 1.489
  'kotsielbukvu': 1750, // kotsielbukvu.mp3 1.724
  'magnit': 1100, // magnit.mp3 1.071
  'malozvezd': 1250, // malozvezd.mp3 1.228
  'molnii': 950, // molnii.mp3 0.914
  'molniyabistree': 1900, // molniyabistree.mp3 1.881
  'molodec': 1000, // 0.960
  'molodeceto': 1650, // molodeceto.mp3 1.646
  'molodecpredlozheniesobrano': 2450, // molodecpredlozheniesobrano.mp3 2.429
  'molodectiprochital': 2000, // molodectiprochital.mp3 1.959
  'molodecteppotrislova': 2600, // 2.600
  'molodectusobralslovo': 2300, // molodectusobralslovo.mp3 2.273
  'molodecvseparynaideny': 2550, // molodecvseparynaideny.mp3 2.508
  'mozayka': 1000, // 0.960
  'myau': 1000, // 0.960
  'myaudogony': 1650, // myaudogony.mp3 1.646
  'naidiparikartinok': 1750, // naidiparikartinok.mp3 1.724
  'naidibukvu': 1250, // naidibukvu.mp3 1.228
  'naidiparybukv': 1600, // naidiparybukv.mp3 1.567
  'naidybukvu': 1250, // naidybukvu.mp3 1.228
  'naydikarinkunabukvu': 2000, // naydikarinkunabukvu.mp3 1.959
  'najminabolshuyubombu': 2200, // 2.160
  'najminakartinu': 1450, // najminakartinu.mp3 1.411
  'narisui': 950, // narisui.mp3 0.914
  'narisuibukvu': 1250, // narisuibukvu.mp3 1.228
  'nazhmisyuda': 1150, // 1.120 (первая подсказка меню, ffprobe 2026-11-09)
  'netak': 1100, // netak.mp3 1.071
  'neveroyatno': 1500, // neveroyatno.mp3 1.489
  'noch': 850, // noch.mp3 0.836
  'osen': 1000, // 0.960
  'oshibakaneudalosotkritigru': 2700, // oshibakaneudalosotkritigru.mp3 2.691
  'otdat30zvezd': 1500, // otdat30zvezd.mp3 1.489
  'otlichno': 1150, // 1.120
  'otlichnoseria': 1900, // otlichnoseria.mp3 1.881
  'otlichnotypoluchaeshzvezdu': 2700, // otlichnotypoluchaeshzvezdu.mp3 2.691
  'oyzastryal': 1900, // oyzastryal.mp3 1.881
  'peretashikartinkiisoberitrivryad': 2950, // peretashikartinkiisoberitrivryad.mp3 2.926
  'pobeda': 950, // pobeda.mp3 0.914
  'podarokpoluchen': 1600, // podarokpoluchen.mp3 1.567
  'podarokuzePoluchenovozvrashchaisya': 3650, // podarokuzePoluchenovozvrashchaisya.mp3 3.631
  'podarokzasegodnya5zvezd': 2550, // podarokzasegodnya5zvezd.mp3 2.508
  'poprobuiesherazpoteryalasbikva': 2800, // poprobuiesherazpoteryalasbikva.mp3 2.769
  'poprobuietoslovo': 1650, // poprobuietoslovo.mp3 1.646
  'poprobuietotslog': 1650, // poprobuietotslog.mp3 1.646
  'poprobuiwshe': 1250, // poprobuiwshe.mp3 1.228
  'poprobuiwshevotetabukva': 2700, // poprobuiwshevotetabukva.mp3 2.691
  'poteryalasbukva': 1650, // poteryalasbukva.mp3 1.646
  'predmetu': 950, // predmetu.mp3 0.914
  'premiumzakrytabukvapoteryalas': 4950, // premiumzakrytabukvapoteryalas.mp3 4.911
  'premiumzakryta3vryad': 4600, // 4.560
  'premiumzakrytamemori': 4450, // premiumzakrytamemori.mp3 4.441
  'premiumzakrytasoberislovo': 4850, // premiumzakrytasoberislovo.mp3 4.833
  'progreszmeikisbroshen': 2000, // progreszmeikisbroshen.mp3 1.959
  'pyatpodryad': 1450, // pyatpodryad.mp3 1.411
  'raduga': 850, // raduga.mp3 0.836
  'raskraski': 1100, // raskraski.mp3 1.071
  'razdeldlyaroditeleynajminazvezdu3raza': 3900, // razdeldlyaroditeleynajminazvezdu3raza.mp3 3.866
  'rastu': 950, // rastu.mp3 0.914
  'reklamanedostupnapoprobuypozzhe': 2700, // reklamanedostupnapoprobuypozzhe.mp3 2.691
  'risovalka': 1150, // 1.120
  'risovalkazakrita': 3400, // 3.360 (ffprobe 2026-11-10, «Рисовалка закрыта…»)
  'slot1': 1350, // slot1.mp3 1.306
  'slot2': 1350, // slot2.mp3 1.306
  'slot3': 1250, // slot3.mp3 1.228
  'shariki': 950, // shariki.mp3 0.914
  'sneg': 850, // sneg.mp3 0.836
  'soberikartinku': 1450, // soberikartinku.mp3 1.411
  'soberipredlozhenie': 1500, // soberipredlozhenie.mp3 1.489
  'soberislovo': 1350, // soberislovo.mp3 1.306
  'solnce': 950, // solnce.mp3 0.914
  'solnechno': 1150, // 1.120
  'super': 1000, // 0.960
  'tripodryad': 1250, // tripodryad.mp3 1.228
  'trizvezdy': 1100, // trizvezdy.mp3 1.071
  'trofei': 1100, // trofei.mp3 1.071
  'tuman': 1100, // tuman.mp3 1.071
  'tuspravilsya': 1350, // tuspravilsya.mp3 1.306
  'tysobral10slov': 2050, // tysobral10slov.mp3 2.038
  'uchimsya': 950, // uchimsya.mp3 0.914
  'uhhty': 1150, // 1.120
  'umniza': 950, // umniza.mp3 0.914
  'umnizavsebukvisobranu': 2600, // 2.560
  'uratiugadaldesyatslov': 2850, // uratiugadaldesyatslov.mp3 2.847
  'uratyviuchilvsebukvu': 3050, // uratyviuchilvsebukvu.mp3 3.004
  'uroven2': 2700, // uroven2.mp3 2.691
  'uroven3': 2850, // uroven3.mp3 2.847
  'vidionedosmotreno': 4600, // 4.560
  'vidioneudosmotrenopoluchitnagradu': 4700, // vidioneudosmotrenopoluchitnagradu.mp3 4.676
  'vidioneudosmotrenopoluchitpodarok': 4800, // vidioneudosmotrenopoluchitpodarok.mp3 4.754
  'vidioneudosmotrenoudvoitnagradu': 5000, // 4.960 (ffprobe 2026-11-17)
  'votetoda': 1600, // votetoda.mp3 1.567
  'votetodaesheodnazvezda': 2950, // votetodaesheodnazvezda.mp3 2.926
  'vse': 700, // vse.mp3 0.679
  'zdesbudetpervoeslovo': 2000, // zdesbudetpervoeslovo.mp3 1.959
  'zdesbudettretieslovo': 1900, // zdesbudettretieslovo.mp3 1.881
  'zdesbudetvtoroeslovo': 2050, // zdesbudetvtoroeslovo.mp3 2.038
  'zdorovo': 950, // zdorovo.mp3 0.914
  'zdorovopoluchilos': 1600, // zdorovopoluchilos.mp3 1.567
  'zima': 950, // zima.mp3 0.914
  'zmeyka': 1000, // 0.960
  'gde-spryatalsya-zvuk': 4640, // frazy 4.640
  'ne-tot-vagon-popytay-eshchyo': 2320, // frazy 2.320
  'kladem-gruz-v-vagon-verno': 2640, // frazy 2.640
  'verno-gruz-v-nachale': 2640, // frazy 2.640
  'verno-gruz-v-seredine': 2080, // frazy 2.080
  'verno-gruz-v-konce': 2240, // frazy 2.240
  'molodets-vse-gruzy-v-vagonah': 2560, // frazy 2.560
  // Логопедия, фразы-подсказки (2026-12-23, ffprobe после пережима)
  'logopediya-gs-molodec-vse-bukvy-v-domikah': 2650, // frazy logopediya-gs-molodec-vse-bukvy-v-domikah.mp3 2.640
  'logopediya-gs-glasnyj': 1000, // frazy logopediya-gs-glasnyj.mp3 0.960
  'logopediya-gs-soglasnyj': 1050, // frazy logopediya-gs-soglasnyj.mp3 1.040
  'logopediya-gs-podumaj-ewyo': 1300, // frazy logopediya-gs-podumaj-ewyo.mp3 1.280
  'logopediya-tm-tverdyj': 800, // frazy logopediya-tm-tverdyj.mp3 0.800
  'logopediya-tm-myagkij': 900, // frazy logopediya-tm-myagkij.mp3 0.880
};

/** Длительность записи фразы в мс или null - ключа нет (TTS-фраза).
 *  EN-режим: записи те же русские (см. getActionAudio) - длительности
 *  общие, никакой EN-ветки не нужно. */
export function getActionAudioDuration(key: string): number | null {
  const ms = ACTION_DURATIONS_MS[key];
  return typeof ms === 'number' ? ms : null;
}
