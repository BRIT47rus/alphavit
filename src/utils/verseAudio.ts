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
  'ананас': 5300, // ananas.mp3 5.251
  'арбуз': 4600, // arbuz.mp3 4.56
  'бабочка': 5100, // babochka.mp3 5.068
  'банан': 5800, // banan.mp3 5.76
  'вертолёт': 5650, // vertolet.mp3 5.642
  'виноград': 4300, // vinograd.mp3 4.284
  'вишня': 5450, // vishnya.mp3 5.407
  'голубь': 4000, // golub.mp3 3.971
  'горилла': 3650, // gorrila.mp3 3.631
  'груша': 4000, // grusha.mp3 3.971
  'дельфин': 4150, // delfin.mp3 4.127
  'дерево': 4000, // derevo.mp3 3.971
  'дом': 4050, // dom.mp3 4.049
  'единорог': 4300, // edinorog.mp3 4.284
  'ёжик': 3750, // ejik.mp3 3.709
  'ёлка': 4450, // elka.mp3 4.441
  'ель': 4300, // el.mp3 4.284
  'енот': 4800, // enot.mp3 4.754
  'жаба': 4600, // jaba.mp3 4.56
  'жираф': 3800, // jiraf.mp3 3.76
  'заяц': 3750, // zayaz.mp3 3.709
  'зебра': 4800, // zebra.mp3 4.754
  'зима': 4850, // zima.mp3 4.833
  'змея': 4300, // zmeya.mp3 4.284
  'игрушка': 4300, // igrushka.mp3 4.284
  'индюк': 3900, // induk.mp3 3.866
  'йога': 4450, // yoga.mp3 4.441
  'йогурт': 5600, // yogurt.mp3 5.564
  'картина': 5150, // kartina.mp3 5.12
  'кит': 4450, // kit.mp3 4.441
  'коала': 3650, // koala.mp3 3.631
  'корова': 3650, // korova.mp3 3.631
  'кошка': 3200, // koshka.mp3 3.161
  'кролик': 4450, // krolik.mp3 4.441
  'курица': 4400, // kurica.mp3 4.362
  'лев': 5000, // lev.mp3 4.96
  'леопард': 4600, // leopard.mp3 4.56
  'лимон': 4600, // limon.mp3 4.56
  'лиса': 4450, // lisa.mp3 4.441
  'ложка': 3900, // lozhka.mp3 3.866
  'луна': 4700, // luna.mp3 4.676
  'лягушка': 4850, // lyagushka.mp3 4.833
  'машина': 4300, // mashina.mp3 4.284
  'медведь': 5100, // medved.mp3 5.068
  'молоко': 4600, // moloko.mp3 4.56
  'морковь': 4700, // morkov.mp3 4.676
  'мышка': 3800, // mishka.mp3 3.76
  'мяч': 4050, // myach.mp3 4.049
  'ножницы': 4850, // nojnizi.mp3 4.833
  'носки': 4700, // noski.mp3 4.676
  'носорог': 4600, // nosorog.mp3 4.56
  'облако': 4400, // oblako.mp3 4.362
  'олень': 4400, // olen.mp3 4.362
  'осьминог': 4600, // osminog.mp3 4.56
  'петух': 4150, // petuh.mp3 4.127
  'пингвин': 4450, // pingvin.mp3 4.441
  'подарок': 4150, // podarok.mp3 4.127
  'поезд': 3350, // poezd.mp3 3.318
  'помидор': 4400, // pomidor.mp3 4.362
  'пчела': 4050, // pchela.mp3 4.049
  'ракета': 4850, // raketa.mp3 4.833
  'роза': 4450, // roza.mp3 4.441
  'ромашка': 5150, // romashka.mp3 5.12
  'рыба': 4000, // ryba.mp3 3.971
  'самолёт': 4450, // samolet.mp3 4.441
  'слон': 5300, // slon.mp3 5.251
  'собака': 4300, // sobaka.mp3 4.284
  'сова': 3900, // sova.mp3 3.866
  'сыр': 4850, // syr.mp3 4.833
  'торт': 4000, // tort.mp3 3.971
  'трактор': 4600, // traktor.mp3 4.56
  'улитка': 4400, // ulitka.mp3 4.362
  'утёнок': 4800, // utenok.mp3 4.754
  'фламинго': 4550, // flamingo.mp3 4.519
  'фонарь': 4300, // fonar.mp3 4.284
  'цветок': 4300, // cvetok.mp3 4.284
  'цыплёнок': 4050, // cyplenok.mp3 4.049
  'чайник': 4850, // chainik.mp3 4.833
  'часы': 4300, // chasy.mp3 4.284
  'чашка': 3750, // chashka.mp3 3.709
  'черепаха': 3900, // cherepaha.mp3 3.866
  'шапка': 4300, // shapka.mp3 4.284
  'щётка': 3800, // shetka.mp3 3.76
  'щука': 3400, // shuka.mp3 3.36
  'эскимо': 4600, // eskomo.mp3 4.56
  'юбка': 5000, // ybka.mp3 4.96
  'юла': 3600, // yula.mp3 3.553
  'яблоко': 4150, // yabloko.mp3 4.127
  'ящерица': 4450, // yasherica.mp3 4.441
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
