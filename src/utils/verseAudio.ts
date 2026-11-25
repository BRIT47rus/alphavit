// ─────────────────────────────────────────────────────────
// Аудио СТИХОВ слов «Собери слово» (assets/audio/styhi_words/,
// набор 2026-11-03, 89 записей - весь пул build-word).
//
// Ключ - слово в нижнем регистре (как в WORD_AUDIO в letterAudio.ts),
// файл - транслит slug'а слова (тот же, что в bukvi/words/):
// один slug ведёт и к слову, и к его стиху. Транслит владельца
// местами неочевиден (ejik, zayaz, ybka, nojnizi, gorrila, eskomo,
// utenok, cyplenok, shetka, morkov) - сверять с bukvi/words/,
// а не «по правилам».
//
// Не путать: assets/audio/styhi/ - стихи на БУКВЫ Алфавита
// (rhymeAudio.ts, study); эта папка - на СЛОВА build-word
// (кнопка «🎵 Стих» на карточке победы).
//
// Формат: mp3 44.1 кГц моно, двустишия 3.68–5.76 с (ffprobe
// 2026-11-03, округление вверх до 50 мс). Играют через
// playVerseAsset (свой канал: стих не обрывает букву/слово/фразу)
// на громкости 1, rate 1 - в SOUND_PARAMS НЕ вносятся, это
// записи «голоса».
//
// Перечень и рекомендации - AUDIO_stihi_build-words.md (корень).
// ─────────────────────────────────────────────────────────

/** Записи стихов: ключ = слово в нижнем регистре, файл - assets/audio/styhi_words/. */
export const VERSE_AUDIO: Record<string, number> = {
  'ананас': require('../../assets/audio/styhi_words/ananas.mp3'),
  'арбуз': require('../../assets/audio/styhi_words/arbuz.mp3'),
  'бабочка': require('../../assets/audio/styhi_words/babochka.mp3'),
  'банан': require('../../assets/audio/styhi_words/banan.mp3'),
  'вертолёт': require('../../assets/audio/styhi_words/vertolet.mp3'),
  'виноград': require('../../assets/audio/styhi_words/vinograd.mp3'),
  'вишня': require('../../assets/audio/styhi_words/vishnya.mp3'),
  'голубь': require('../../assets/audio/styhi_words/golub.mp3'),
  'горилла': require('../../assets/audio/styhi_words/gorrila.mp3'),
  'груша': require('../../assets/audio/styhi_words/grusha.mp3'),
  'дельфин': require('../../assets/audio/styhi_words/delfin.mp3'),
  'дерево': require('../../assets/audio/styhi_words/derevo.mp3'),
  'дом': require('../../assets/audio/styhi_words/dom.mp3'),
  'единорог': require('../../assets/audio/styhi_words/edinorog.mp3'),
  'ёжик': require('../../assets/audio/styhi_words/ejik.mp3'),
  'ёлка': require('../../assets/audio/styhi_words/elka.mp3'),
  'ель': require('../../assets/audio/styhi_words/el.mp3'),
  'енот': require('../../assets/audio/styhi_words/enot.mp3'),
  'жаба': require('../../assets/audio/styhi_words/jaba.mp3'),
  'жираф': require('../../assets/audio/styhi_words/jiraf.mp3'),
  'заяц': require('../../assets/audio/styhi_words/zayaz.mp3'),
  'зебра': require('../../assets/audio/styhi_words/zebra.mp3'),
  'зима': require('../../assets/audio/styhi_words/zima.mp3'),
  'змея': require('../../assets/audio/styhi_words/zmeya.mp3'),
  'игрушка': require('../../assets/audio/styhi_words/igrushka.mp3'),
  'индюк': require('../../assets/audio/styhi_words/induk.mp3'),
  'йога': require('../../assets/audio/styhi_words/yoga.mp3'),
  'йогурт': require('../../assets/audio/styhi_words/yogurt.mp3'),
  'картина': require('../../assets/audio/styhi_words/kartina.mp3'),
  'кит': require('../../assets/audio/styhi_words/kit.mp3'),
  'коала': require('../../assets/audio/styhi_words/koala.mp3'),
  'корова': require('../../assets/audio/styhi_words/korova.mp3'),
  'кошка': require('../../assets/audio/styhi_words/koshka.mp3'),
  'кролик': require('../../assets/audio/styhi_words/krolik.mp3'),
  'курица': require('../../assets/audio/styhi_words/kurica.mp3'),
  'лев': require('../../assets/audio/styhi_words/lev.mp3'),
  'леопард': require('../../assets/audio/styhi_words/leopard.mp3'),
  'лимон': require('../../assets/audio/styhi_words/limon.mp3'),
  'лиса': require('../../assets/audio/styhi_words/lisa.mp3'),
  'ложка': require('../../assets/audio/styhi_words/lozhka.mp3'),
  'луна': require('../../assets/audio/styhi_words/luna.mp3'),
  'лягушка': require('../../assets/audio/styhi_words/lyagushka.mp3'),
  'машина': require('../../assets/audio/styhi_words/mashina.mp3'),
  'медведь': require('../../assets/audio/styhi_words/medved.mp3'),
  'молоко': require('../../assets/audio/styhi_words/moloko.mp3'),
  'морковь': require('../../assets/audio/styhi_words/morkov.mp3'),
  'мышка': require('../../assets/audio/styhi_words/mishka.mp3'),
  'мяч': require('../../assets/audio/styhi_words/myach.mp3'),
  'ножницы': require('../../assets/audio/styhi_words/nojnizi.mp3'),
  'носки': require('../../assets/audio/styhi_words/noski.mp3'),
  'носорог': require('../../assets/audio/styhi_words/nosorog.mp3'),
  'облако': require('../../assets/audio/styhi_words/oblako.mp3'),
  'олень': require('../../assets/audio/styhi_words/olen.mp3'),
  'осьминог': require('../../assets/audio/styhi_words/osminog.mp3'),
  'петух': require('../../assets/audio/styhi_words/petuh.mp3'),
  'пингвин': require('../../assets/audio/styhi_words/pingvin.mp3'),
  'подарок': require('../../assets/audio/styhi_words/podarok.mp3'),
  'поезд': require('../../assets/audio/styhi_words/poezd.mp3'),
  'помидор': require('../../assets/audio/styhi_words/pomidor.mp3'),
  'пчела': require('../../assets/audio/styhi_words/pchela.mp3'),
  'ракета': require('../../assets/audio/styhi_words/raketa.mp3'),
  'роза': require('../../assets/audio/styhi_words/roza.mp3'),
  'ромашка': require('../../assets/audio/styhi_words/romashka.mp3'),
  'рыба': require('../../assets/audio/styhi_words/ryba.mp3'),
  'самолёт': require('../../assets/audio/styhi_words/samolet.mp3'),
  'слон': require('../../assets/audio/styhi_words/slon.mp3'),
  'собака': require('../../assets/audio/styhi_words/sobaka.mp3'),
  'сова': require('../../assets/audio/styhi_words/sova.mp3'),
  'сыр': require('../../assets/audio/styhi_words/syr.mp3'),
  'торт': require('../../assets/audio/styhi_words/tort.mp3'),
  'трактор': require('../../assets/audio/styhi_words/traktor.mp3'),
  'улитка': require('../../assets/audio/styhi_words/ulitka.mp3'),
  'утёнок': require('../../assets/audio/styhi_words/utenok.mp3'),
  'фламинго': require('../../assets/audio/styhi_words/flamingo.mp3'),
  'фонарь': require('../../assets/audio/styhi_words/fonar.mp3'),
  'цветок': require('../../assets/audio/styhi_words/cvetok.mp3'),
  'цыплёнок': require('../../assets/audio/styhi_words/cyplenok.mp3'),
  'чайник': require('../../assets/audio/styhi_words/chainik.mp3'),
  'часы': require('../../assets/audio/styhi_words/chasy.mp3'),
  'чашка': require('../../assets/audio/styhi_words/chashka.mp3'),
  'черепаха': require('../../assets/audio/styhi_words/cherepaha.mp3'),
  'шапка': require('../../assets/audio/styhi_words/shapka.mp3'),
  'щётка': require('../../assets/audio/styhi_words/shetka.mp3'),
  'щука': require('../../assets/audio/styhi_words/shuka.mp3'),
  'эскимо': require('../../assets/audio/styhi_words/eskomo.mp3'),
  'юбка': require('../../assets/audio/styhi_words/ybka.mp3'),
  'юла': require('../../assets/audio/styhi_words/yula.mp3'),
  'яблоко': require('../../assets/audio/styhi_words/yabloko.mp3'),
  'ящерица': require('../../assets/audio/styhi_words/yasherica.mp3'),
};

/** Длительности стихов в мс (ffprobe 2026-11-03, округление вверх до 50).
 *  Используются цепочками «стих → следующий звук» (как ACTION_DURATIONS_MS).
 *  Нет ключа → fallback 8000 мс (оценка двустишия). */
export const VERSE_DURATIONS_MS: Record<string, number> = {
  'ананас': 5200, // ananas.mp3 5.20
  'арбуз': 4600, // arbuz.mp3 4.56
  'бабочка': 5050, // babochka.mp3 5.04
  'банан': 5800, // banan.mp3 5.76
  'вертолёт': 5600, // vertolet.mp3 5.60
  'виноград': 4250, // vinograd.mp3 4.24
  'вишня': 5400, // vishnya.mp3 5.36
  'голубь': 3950, // golub.mp3 3.92
  'горилла': 3600, // gorrila.mp3 3.60
  'груша': 3950, // grusha.mp3 3.92
  'дельфин': 4100, // delfin.mp3 4.08
  'дерево': 3950, // derevo.mp3 3.92
  'дом': 4000, // dom.mp3 4.00
  'единорог': 4250, // edinorog.mp3 4.24
  'ёжик': 3700, // ejik.mp3 3.68
  'ёлка': 4400, // elka.mp3 4.40
  'ель': 4250, // el.mp3 4.24
  'енот': 4750, // enot.mp3 4.72
  'жаба': 4600, // jaba.mp3 4.56
  'жираф': 3800, // jiraf.mp3 3.76
  'заяц': 3700, // zayaz.mp3 3.68
  'зебра': 4750, // zebra.mp3 4.72
  'зима': 4800, // zima.mp3 4.80
  'змея': 4250, // zmeya.mp3 4.24
  'игрушка': 4250, // igrushka.mp3 4.24
  'индюк': 3850, // induk.mp3 3.84
  'йога': 4400, // yoga.mp3 4.40
  'йогурт': 5550, // yogurt.mp3 5.52
  'картина': 5150, // kartina.mp3 5.12
  'кит': 4400, // kit.mp3 4.40
  'коала': 3600, // koala.mp3 3.60
  'корова': 3600, // korova.mp3 3.60
  'кошка': 3150, // koshka.mp3 3.12
  'кролик': 4400, // krolik.mp3 4.40
  'курица': 4350, // kurica.mp3 4.32
  'лев': 5000, // lev.mp3 4.96
  'леопард': 4600, // leopard.mp3 4.56
  'лимон': 4600, // limon.mp3 4.56
  'лиса': 4400, // lisa.mp3 4.40
  'ложка': 3850, // lozhka.mp3 3.84
  'луна': 4650, // luna.mp3 4.64
  'лягушка': 4800, // lyagushka.mp3 4.80
  'машина': 4250, // mashina.mp3 4.24
  'медведь': 5050, // medved.mp3 5.04
  'молоко': 4600, // moloko.mp3 4.56
  'морковь': 4650, // morkov.mp3 4.64
  'мышка': 3800, // mishka.mp3 3.76
  'мяч': 4000, // myach.mp3 4.00
  'ножницы': 4800, // nojnizi.mp3 4.80
  'носки': 4650, // noski.mp3 4.64
  'носорог': 4600, // nosorog.mp3 4.56
  'облако': 4350, // oblako.mp3 4.32
  'олень': 4350, // olen.mp3 4.32
  'осьминог': 4600, // osminog.mp3 4.56
  'петух': 4100, // petuh.mp3 4.08
  'пингвин': 4400, // pingvin.mp3 4.40
  'подарок': 4100, // podarok.mp3 4.08
  'поезд': 3300, // poezd.mp3 3.28
  'помидор': 4350, // pomidor.mp3 4.32
  'пчела': 4000, // pchela.mp3 4.00
  'ракета': 4800, // raketa.mp3 4.80
  'роза': 4400, // roza.mp3 4.40
  'ромашка': 5150, // romashka.mp3 5.12
  'рыба': 3950, // ryba.mp3 3.92
  'самолёт': 4400, // samolet.mp3 4.40
  'слон': 5200, // slon.mp3 5.20
  'собака': 4250, // sobaka.mp3 4.24
  'сова': 3850, // sova.mp3 3.84
  'сыр': 4800, // syr.mp3 4.80
  'торт': 3950, // tort.mp3 3.92
  'трактор': 4600, // traktor.mp3 4.56
  'улитка': 4350, // ulitka.mp3 4.32
  'утёнок': 4750, // utenok.mp3 4.72
  'фламинго': 4500, // flamingo.mp3 4.48
  'фонарь': 4250, // fonar.mp3 4.24
  'цветок': 4250, // cvetok.mp3 4.24
  'цыплёнок': 4000, // cyplenok.mp3 4.00
  'чайник': 4800, // chainik.mp3 4.80
  'часы': 4250, // chasy.mp3 4.24
  'чашка': 3700, // chashka.mp3 3.68
  'черепаха': 3850, // cherepaha.mp3 3.84
  'шапка': 4250, // shapka.mp3 4.24
  'щётка': 3800, // shetka.mp3 3.76
  'щука': 3400, // shuka.mp3 3.36
  'эскимо': 4600, // eskomo.mp3 4.56
  'юбка': 5000, // ybka.mp3 4.96
  'юла': 3550, // yula.mp3 3.52
  'яблоко': 4100, // yabloko.mp3 4.08
  'ящерица': 4400, // yasherica.mp3 4.40
};

/** Есть ли запись стиха (регистр не важен: 'арбуз' и 'АРБУЗ' - одно и то же). */
export function hasVerseAudio(word: string): boolean {
  return word.toLowerCase() in VERSE_AUDIO;
}

/** Asset-модуль записи стиха или undefined, если записи нет. */
export function getVerseAudio(word: string): number | undefined {
  return VERSE_AUDIO[word.toLowerCase()];
}

/**
 * Длительность записи стиха в мс - для цепочек «стих → следующий звук».
 * Нет записи (TTS или тишина) → 8000 мс, оценка двустишия.
 */
export function getVerseDuration(word: string): number {
  return VERSE_DURATIONS_MS[word.toLowerCase()] ?? 8000;
}
