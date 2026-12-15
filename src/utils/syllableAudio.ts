// ─────────────────────────────────────────────────────────
// Аудио СЛОГОВ игр (assets/audio/slogi/, набор 2026-10-30).
// build-word («Собери слово»), zaitsev-cubes («Кубики Зайцева»),
// memory («Мемори», 2026-11-03) и match3 («3 в ряд», тап по собранной
// плитке, 2026-11-09).
//
// Ключ - слог в нижнем регистре ('ма', 'ши', 'тё'), файл - транслит в
// slogi/. Транслит owner'а (отличается от bukvi/ и styhi/): ж=j, х=h,
// ц=c, ч=ch, ш=щ=sh, ы=yi, ё=yo, ю-начальная=yu, ю-после согласной=u
// ('дюк'→duk), й-финальная=ii ('чай'→chaii).
//
// Три оды неоднозначных соответствий - файл выбран по исключению
// (никакого другого кандидата у файла нет; ПРОВЕРИТЬ НА СЛУХ):
//   'ми' → mii.mp3 ('ми' отсутствует в папке, mii.mp3 - единственный файл
//          этой серии; 'мий' в играх не встречается);
//   'ви' → vii.mp3 (аналогично);
//   'ры' → ryu.mp3 ( conventional 'ryi' отсутствует; 'рю' в играх не встречается).
// Коллизии разрешены по приоритету «слог слова важнее дистрактора»:
//   te.mp3 → 'тё' (файл по исключению: 'те' - кубик-дистрактор). История
//            закрыта 2026-11-03: у 'тё' теперь своя запись tyo.mp3
//            (конвенция ё=yo), у 'те' - tye.mp3 (с 2026-10-30); te.mp3 -
//            сирота, удалён 2026-12-04 (0 require; откат - git-история);
//   sha.mp3 → 'ша' ('ща' - дистрактор; с 2026-10-30 у 'ща' есть своя
//            запись shcha.mp3).
// Набор 2026-10-30 (Audio2.md § «Нужно записать: слоги»): +27 ключей -
// группа 1 (односложные слова EASY, «по желанию владельца» - записаны все 9),
// группа 2 (слоги слов: ка/га/зе/бра/бла/ски) и группа 3 (дистракторы).
// Сирота koshka.mp3 (slogi/, 0.40 с - «возможен слог 'ка'») удалён
// 2026-12-04: у 'ка' своя запись ka.mp3, файла в картах не было.
//
// Одинарные гласные ('а','о','у','и','ы','э','я','ё','ю','е') в slogi/
// не лежат - играют записью буквы из bukvi/ (для гласных имя = звук)
// через playLetterSound.
//
// Формат: mp3 44.1 кГц моно ~206–227 кбит/с, 0.40–1.20 с (ffprobe
// 2026-10-30). Играют через playSyllableAsset (свой канал: слог не
// обрывает букву/слово, которое доигрывает) на громкости 1, rate 1 -
// в SOUND_PARAMS НЕ вносятся, это записи «голоса», а не SFX.
// ─────────────────────────────────────────────────────────

import { getLang } from '../i18n/language';

/** Записи слогов: ключ = слог в нижнем регистре, файл - assets/audio/slogi/. */
export const SYLLABLE_AUDIO: Record<string, number> = {
  'ар': require('../../assets/audio/slogi/ar.mp3'),
  'ба': require('../../assets/audio/slogi/ba.mp3'),
  'боч': require('../../assets/audio/slogi/boch.mp3'),
  'буз': require('../../assets/audio/slogi/buz.mp3'),
  'ва': require('../../assets/audio/slogi/va.mp3'),
  'ведь': require('../../assets/audio/slogi/ved.mp3'),
  'вер': require('../../assets/audio/slogi/ver.mp3'),
  'ви': require('../../assets/audio/slogi/vii.mp3'),            // ⚠ см. шапку (vii = 'ви')
  'виш': require('../../assets/audio/slogi/vish.mp3'),
  'во': require('../../assets/audio/slogi/vo.mp3'),
  'гвин': require('../../assets/audio/slogi/gvin.mp3'),
  'го': require('../../assets/audio/slogi/go.mp3'),
  'град': require('../../assets/audio/slogi/grad.mp3'),
  // «Ребусы» (2026-12-15, владелец): чип-слог «-ИК» (КОТИК/ТОРТИК/МЯЧИК/
  // ДОМИК/ШАРИК/ЁЖИК). «ник»/«нок» уже были в наборе build-word (ниже).
  'ик': require('../../assets/audio/slogi/ik.mp3'),
  'гру': require('../../assets/audio/slogi/gru.mp3'),
  'гурт': require('../../assets/audio/slogi/gurt.mp3'),
  'гуш': require('../../assets/audio/slogi/gush.mp3'),
  'да': require('../../assets/audio/slogi/da.mp3'),
  'де': require('../../assets/audio/slogi/de.mp3'),
  'дель': require('../../assets/audio/slogi/del.mp3'),
  'ди': require('../../assets/audio/slogi/di.mp3'),
  'дор': require('../../assets/audio/slogi/dor.mp3'),
  'дюк': require('../../assets/audio/slogi/duk.mp3'),
  'езд': require('../../assets/audio/slogi/ezd.mp3'),
  'ёл': require('../../assets/audio/slogi/yol.mp3'),
  'жа': require('../../assets/audio/slogi/ja.mp3'),
  'жи': require('../../assets/audio/slogi/ji.mp3'),
  'жик': require('../../assets/audio/slogi/jik.mp3'),
  'за': require('../../assets/audio/slogi/za.mp3'),
  'зеб': require('../../assets/audio/slogi/zeb.mp3'),
  'зи': require('../../assets/audio/slogi/zi.mp3'),
  'зме': require('../../assets/audio/slogi/zme.mp3'),
  'иг': require('../../assets/audio/slogi/ig.mp3'),
  'ин': require('../../assets/audio/slogi/in.mp3'),
  'йо': require('../../assets/audio/slogi/yo.mp3'),
  'кар': require('../../assets/audio/slogi/kar.mp3'),
  'ке': require('../../assets/audio/slogi/ke.mp3'),
  'ки': require('../../assets/audio/slogi/ki.mp3'),
  'ко': require('../../assets/audio/slogi/ko.mp3'),
  'ковь': require('../../assets/audio/slogi/kov.mp3'),
  'кош': require('../../assets/audio/slogi/kosh.mp3'),
  'кро': require('../../assets/audio/slogi/kro.mp3'),
  'ку': require('../../assets/audio/slogi/ku.mp3'),
  'ла': require('../../assets/audio/slogi/la.mp3'),
  'ле': require('../../assets/audio/slogi/le.mp3'),
  'лё': require('../../assets/audio/slogi/lyo.mp3'),
  'лень': require('../../assets/audio/slogi/len.mp3'),
  'лёт': require('../../assets/audio/slogi/lyot.mp3'),
  'ли': require('../../assets/audio/slogi/li.mp3'),
  'лик': require('../../assets/audio/slogi/lik.mp3'),
  'лит': require('../../assets/audio/slogi/lit.mp3'),
  'ло': require('../../assets/audio/slogi/lo.mp3'),
  'лож': require('../../assets/audio/slogi/loj.mp3'),
  'лу': require('../../assets/audio/slogi/lu.mp3'),
  'лубь': require('../../assets/audio/slogi/lub.mp3'),
  'ля': require('../../assets/audio/slogi/lya.mp3'),
  'ма': require('../../assets/audio/slogi/ma.mp3'),
  'маш': require('../../assets/audio/slogi/mash.mp3'),
  'мед': require('../../assets/audio/slogi/med.mp3'),
  'ми': require('../../assets/audio/slogi/mii.mp3'),            // ⚠ см. шапку (mii = 'ми')
  'мин': require('../../assets/audio/slogi/min.mp3'),
  'мо': require('../../assets/audio/slogi/mo.mp3'),
  'мон': require('../../assets/audio/slogi/mon.mp3'),
  'мор': require('../../assets/audio/slogi/mor.mp3'),
  'мыш': require('../../assets/audio/slogi/myish.mp3'),
  'на': require('../../assets/audio/slogi/na.mp3'),
  'нан': require('../../assets/audio/slogi/nan.mp3'),
  'нарь': require('../../assets/audio/slogi/nar.mp3'),
  'нас': require('../../assets/audio/slogi/nas.mp3'),
  'ни': require('../../assets/audio/slogi/ni.mp3'),
  'ник': require('../../assets/audio/slogi/nik.mp3'),
  'но': require('../../assets/audio/slogi/no.mp3'),
  'ног': require('../../assets/audio/slogi/nog.mp3'),
  'нож': require('../../assets/audio/slogi/noj.mp3'),
  'нок': require('../../assets/audio/slogi/nok.mp3'),
  'нос': require('../../assets/audio/slogi/nos.mp3'),
  'нот': require('../../assets/audio/slogi/not.mp3'),
  'ня': require('../../assets/audio/slogi/nya.mp3'),
  'об': require('../../assets/audio/slogi/ob.mp3'),
  'ось': require('../../assets/audio/slogi/os.mp3'),
  'па': require('../../assets/audio/slogi/pa.mp3'),
  'пард': require('../../assets/audio/slogi/pard.mp3'),
  'пе': require('../../assets/audio/slogi/pe.mp3'),
  'пин': require('../../assets/audio/slogi/pin.mp3'),
  'по': require('../../assets/audio/slogi/po.mp3'),
  'пче': require('../../assets/audio/slogi/pche.mp3'),
  'ра': require('../../assets/audio/slogi/ra.mp3'),
  'раф': require('../../assets/audio/slogi/raf.mp3'),
  'ре': require('../../assets/audio/slogi/re.mp3'),
  'ри': require('../../assets/audio/slogi/ri.mp3'),
  'рил': require('../../assets/audio/slogi/ril.mp3'),
  'ро': require('../../assets/audio/slogi/ro.mp3'),
  'рог': require('../../assets/audio/slogi/rog.mp3'),
  'рок': require('../../assets/audio/slogi/rok.mp3'),
  'руш': require('../../assets/audio/slogi/rush.mp3'),
  'ры': require('../../assets/audio/slogi/ryu.mp3'),            // ⚠ см. шапку (ryu = 'ры')
  'са': require('../../assets/audio/slogi/sa.mp3'),
  'со': require('../../assets/audio/slogi/so.mp3'),
  'сы': require('../../assets/audio/slogi/syi.mp3'),
  'та': require('../../assets/audio/slogi/ta.mp3'),
  'тё': require('../../assets/audio/slogi/tyo.mp3'),        // 2026-11-03: запись владельца 'тё' (tyo.mp3, конвенция ё=yo) - замена стопгапа te.mp3 (УТЁНОК «у-те-нок», отчёт build-word §3)
  'ти': require('../../assets/audio/slogi/ti.mp3'),
  'то': require('../../assets/audio/slogi/to.mp3'),
  'ток': require('../../assets/audio/slogi/tok.mp3'),
  'тор': require('../../assets/audio/slogi/tor.mp3'),
  'трак': require('../../assets/audio/slogi/trak.mp3'),
  'тух': require('../../assets/audio/slogi/tuh.mp3'),
  'фин': require('../../assets/audio/slogi/fin.mp3'),
  'фла': require('../../assets/audio/slogi/fla.mp3'),
  'фо': require('../../assets/audio/slogi/fo.mp3'),
  'ха': require('../../assets/audio/slogi/ha.mp3'),
  'ца': require('../../assets/audio/slogi/ca.mp3'),
  'цве': require('../../assets/audio/slogi/cve.mp3'),
  'цы': require('../../assets/audio/slogi/cyi.mp3'),
  'цып': require('../../assets/audio/slogi/cyip.mp3'),
  'ча': require('../../assets/audio/slogi/cha.mp3'),
  'чай': require('../../assets/audio/slogi/chaii.mp3'),
  'чаш': require('../../assets/audio/slogi/chash.mp3'),
  'че': require('../../assets/audio/slogi/che.mp3'),
  'ша': require('../../assets/audio/slogi/sha.mp3'),
  'шап': require('../../assets/audio/slogi/shap.mp3'),
  'ши': require('../../assets/audio/slogi/shi.mp3'),
  'ще': require('../../assets/audio/slogi/she.mp3'),
  'щёт': require('../../assets/audio/slogi/shet.mp3'),          // ⚠ shet.mp3 = 'щёт' (единственный кандидат; cf. 'ще' = she.mp3)
  'щу': require('../../assets/audio/slogi/shu.mp3'),
  'эс': require('../../assets/audio/slogi/es.mp3'),
  'юб': require('../../assets/audio/slogi/yub.mp3'),
  'яб': require('../../assets/audio/slogi/yab.mp3'),
  'яц': require('../../assets/audio/slogi/yac.mp3'),

  // Набор 2026-10-30 (коммит «add audio», перечень - Audio2.md § «Нужно
  // записать: слоги»): +27 ключей. 'ща' → shcha.mp3 и 'те' → tye.mp3 -
  // записи дистракторов на свободных именах (sha.mp3/te.mp3 заняты 'ша'/'тё').
  // группа 1 - односложные слова (build-word EASY; «по желанию владельца» - записаны все 9)
  'дом': require('../../assets/audio/slogi/dom.mp3'),
  'ель': require('../../assets/audio/slogi/el.mp3'),
  'мяч': require('../../assets/audio/slogi/myach.mp3'),
  'кит': require('../../assets/audio/slogi/kit.mp3'),
  'лев': require('../../assets/audio/slogi/lev.mp3'),
  'слон': require('../../assets/audio/slogi/slon.mp3'),
  'сыр': require('../../assets/audio/slogi/syr.mp3'),
  'торт': require('../../assets/audio/slogi/tort.mp3'),
  'кот': require('../../assets/audio/slogi/kot.mp3'),
  // группа 2 - слоги слов
  'ка': require('../../assets/audio/slogi/ka.mp3'),
  'га': require('../../assets/audio/slogi/ga.mp3'),
  'зе': require('../../assets/audio/slogi/ze.mp3'),
  'бра': require('../../assets/audio/slogi/bra.mp3'),
  'бла': require('../../assets/audio/slogi/bla.mp3'),
  'ски': require('../../assets/audio/slogi/ski.mp3'),
  // группа 3 - кубики-дистракторы
  'ну': require('../../assets/audio/slogi/nu.mp3'),
  'до': require('../../assets/audio/slogi/do.mp3'),
  'ту': require('../../assets/audio/slogi/tu.mp3'),
  'фа': require('../../assets/audio/slogi/fa.mp3'),
  'мя': require('../../assets/audio/slogi/mya.mp3'),
  'тя': require('../../assets/audio/slogi/tya.mp3'),
  'си': require('../../assets/audio/slogi/si.mp3'),
  'ща': require('../../assets/audio/slogi/shcha.mp3'),
  'чу': require('../../assets/audio/slogi/chu.mp3'),
  'те': require('../../assets/audio/slogi/tye.mp3'),
  'ве': require('../../assets/audio/slogi/ve.mp3'),
  'бе': require('../../assets/audio/slogi/be.mp3'),

  // Набор 2026-11-03 (волна 2 «Мемори», перечень - отчёт
  // docs/memory-no-tts-wave2-2026-11-03.diff + чат): +24 ключа -
  // закрыли последние ~25 слоговых вхождений пула EMOJI_POOL (48 слов).
  // Транслит slug'ов по конвенции карты: е после согласной → ye ('це' = cye.mp3,
  // cf. 'те' = tye.mp3), 'ы' → yi ('тыш' = tyish.mp3, cf. 'мыш' = myish.mp3).
  'пёс': require('../../assets/audio/slogi/pes.mp3'),
  'миш': require('../../assets/audio/slogi/mish.mp3'),
  'пан': require('../../assets/audio/slogi/pan.mp3'),
  'тигр': require('../../assets/audio/slogi/tigr.mp3'),
  'свин': require('../../assets/audio/slogi/svin.mp3'),
  'мар': require('../../assets/audio/slogi/mar.mp3'),
  'тыш': require('../../assets/audio/slogi/tyish.mp3'),
  'клуб': require('../../assets/audio/slogi/klub.mp3'),
  'пель': require('../../assets/audio/slogi/pel.mp3'),
  'син': require('../../assets/audio/slogi/sin.mp3'),
  'пер': require('../../assets/audio/slogi/per.mp3'),
  'сик': require('../../assets/audio/slogi/sik.mp3'),
  'солн': require('../../assets/audio/slogi/soln.mp3'),
  'це': require('../../assets/audio/slogi/cye.mp3'),
  'тюль': require('../../assets/audio/slogi/tyul.mp3'),
  'гриб': require('../../assets/audio/slogi/grib.mp3'),
  'ду': require('../../assets/audio/slogi/du.mp3'),
  'звез': require('../../assets/audio/slogi/zvez.mp3'),
  'ав': require('../../assets/audio/slogi/av.mp3'),
  'бус': require('../../assets/audio/slogi/bus.mp3'),
  'так': require('../../assets/audio/slogi/tak.mp3'),
  'воз': require('../../assets/audio/slogi/voz.mp3'),
  'рус': require('../../assets/audio/slogi/rus.mp3'),
  'цикл': require('../../assets/audio/slogi/cicl.mp3'),

  // Набор 2026-11-09 (волна B «3 в ряд», перечень - отчёт
  // docs/tts-audit-2026-11-09.md §6 P1-1): +19 ключей - слоги тапа по
  // собранной плитке match3 (TILE_POOL + LETTER_TILES в data/match3.ts;
  // код вызывает playSyllableSound, ключи приходят в ВЕРХНЕМ регистре -
  // играют через toLowerCase()/hasSyllableAudio). 'езд' уже был в карте
  // (slog слова «Поезд», build-word/zaitsev) - файл ezd.mp3 перезаписан
  // владельцем под match3 (замер 2026-11-09: 0.80 с, было 0.64).
  'зем': require('../../assets/audio/slogi/zem.mp3'),
  'реш': require('../../assets/audio/slogi/resh.mp3'),
  'ция': require('../../assets/audio/slogi/ciya.mp3'),
  'рабль': require('../../assets/audio/slogi/rabl.mp3'),
  'вать': require('../../assets/audio/slogi/vat.mp3'),
  'стул': require('../../assets/audio/slogi/stul.mp3'),
  'дверь': require('../../assets/audio/slogi/dver.mp3'),
  'ок': require('../../assets/audio/slogi/ok.mp3'),
  'баскет': require('../../assets/audio/slogi/basket.mp3'),
  'бол': require('../../assets/audio/slogi/bol.mp3'),
  'рик': require('../../assets/audio/slogi/rik.mp3'),
  'крас': require('../../assets/audio/slogi/kras.mp3'),
  'груш': require('../../assets/audio/slogi/grush.mp3'),
  'ут': require('../../assets/audio/slogi/ut.mp3'),
  'флаг': require('../../assets/audio/slogi/flag.mp3'),
  'хлеб': require('../../assets/audio/slogi/hleb.mp3'),
  'цап': require('../../assets/audio/slogi/cap.mp3'),
  'под': require('../../assets/audio/slogi/pod.mp3'),
  'конь': require('../../assets/audio/slogi/kon.mp3'),
};

/** Длительности слогов в мс (ffprobe 2026-10-30, округление вверх до 50).
 *  Используются цепочками «собранная часть» в zaitsev-cubes, чтобы mp3
 *  слоги не наезжали друг на друга. Нет ключа → fallback 700 мс. */
export const SYLLABLE_DURATIONS_MS: Record<string, number> = {
  'ар': 700, // ar.mp3 0.679
  'ба': 550, // ba.mp3 0.522
  'боч': 1100, // boch.mp3 1.071
  'буз': 1000, // buz.mp3 0.96
  'ва': 800, // va.mp3 0.758
  'ик': 500, // ik.mp3 («Ребусы», перезапись владельца 2026-12-15)
  'ведь': 700, // ved.mp3 0.679
  'вер': 650, // ver.mp3 0.601
  'ви': 950, // vii.mp3 0.914
  'виш': 800, // vish.mp3 0.758
  'во': 550, // vo.mp3 0.522
  'гвин': 800, // gvin.mp3 0.758
  'го': 450, // go.mp3 0.444
  'град': 650, // grad.mp3 0.601
  'гру': 700, // gru.mp3 0.679
  'гурт': 800, // gurt.mp3 0.758
  'гуш': 700, // gush.mp3 0.679
  'да': 550, // da.mp3 0.522
  'де': 650, // de.mp3 0.601
  'дель': 700, // del.mp3 0.679
  'ди': 550, // di.mp3 0.522
  'дор': 650, // dor.mp3 0.601
  'дюк': 700, // duk.mp3 0.679
  //'езд': was 650 (ezd.mp3 0.64) - файл перезаписан владельцем 2026-11-09 под match3, замер 0.80 с.
  'езд': 850, // ezd.mp3 0.836
  'ёл': 700, // yol.mp3 0.679
  'жа': 800, // ja.mp3 0.758
  'жи': 800, // ji.mp3 0.758
  'жик': 1100, // jik.mp3 1.071
  'за': 700, // za.mp3 0.679
  'зеб': 700, // zeb.mp3 0.679
  'зи': 700, // zi.mp3 0.679
  'зме': 700, // zme.mp3 0.679
  'иг': 700, // ig.mp3 0.679
  'ин': 700, // in.mp3 0.679
  'йо': 650, // yo.mp3 0.601
  'кар': 550, // kar.mp3 0.522
  'ке': 800, // ke.mp3 0.758
  'ки': 650, // ki.mp3 0.601
  'ко': 700, // ko.mp3 0.679
  'ковь': 700, // kov.mp3 0.679
  'кош': 950, // kosh.mp3 0.914
  'кро': 800, // kro.mp3 0.758
  'ку': 650, // ku.mp3 0.601
  'ла': 700, // la.mp3 0.679
  'ле': 550, // le.mp3 0.522
  'лё': 700, // lyo.mp3 0.679
  'лень': 700, // len.mp3 0.679
  'лёт': 550, // lyot.mp3 0.522
  'ли': 700, // li.mp3 0.679
  'лик': 700, // lik.mp3 0.679
  'лит': 550, // lit.mp3 0.522
  'ло': 550, // lo.mp3 0.522
  'лож': 650, // loj.mp3 0.601
  'лу': 700, // lu.mp3 0.679
  'лубь': 650, // lub.mp3 0.601
  'ля': 800, // lya.mp3 0.758
  'ма': 950, // ma.mp3 0.914
  'маш': 700, // mash.mp3 0.679
  'мед': 850, // med.mp3 0.836
  'ми': 650, // mii.mp3 0.601
  'мин': 800, // min.mp3 0.758
  'мо': 450, // mo.mp3 0.444
  'мон': 650, // mon.mp3 0.601
  'мор': 1000, // mor.mp3 0.96
  'мыш': 800, // myish.mp3 0.758
  'на': 550, // na.mp3 0.522
  'нан': 700, // nan.mp3 0.679
  'нарь': 700, // nar.mp3 0.679
  'нас': 700, // nas.mp3 0.679
  'ни': 700, // ni.mp3 0.679
  'ник': 550, // nik.mp3 0.522  'но': 950, // no.mp3 0.914
  'ног': 800, // nog.mp3 0.758
  'нож': 1000, // noj.mp3 0.96
  'нок': 700, // nok.mp3 0.679
  'нос': 800, // nos.mp3 0.758
  'нот': 700, // not.mp3 0.679
  'ня': 650, // nya.mp3 0.601
  'об': 700, // ob.mp3 0.679
  'ось': 650, // os.mp3 0.601
  'па': 700, // pa.mp3 0.679
  'пард': 800, //pard.mp3 0.758
  'пе': 800, // pe.mp3 0.758
  'пин': 650, // pin.mp3 0.601
  'по': 800, // po.mp3 0.758
  'пче': 700, // pche.mp3 0.679
  'ра': 650, // ra.mp3 0.601
  'раф': 550, // raf.mp3 0.522
  'ре': 700, // re.mp3 0.679
  'ри': 550, // ri.mp3 0.522
  'рил': 650, // ril.mp3 0.601
  'ро': 650, // ro.mp3 0.601
  'рог': 650, // rog.mp3 0.601
  'рок': 650, // rok.mp3 0.601
  'руш': 1250, // rush.mp3 1.228
  'ры': 650, // ryu.mp3 0.601
  'са': 650, // sa.mp3 0.601
  'со': 450, // so.mp3 0.444
  'сы': 800, // syi.mp3 0.758
  'та': 450, // ta.mp3 0.444
  'тё': 650, // tyo.mp3 0.601 (запись владельца 2026-11-03; прежний te.mp3 0.64 - решение судьбы файла за владельцем)
  'ти': 700, // ti.mp3 0.679
  'то': 550, // to.mp3 0.522
  'ток': 650, // tok.mp3 0.601
  'тор': 550, // tor.mp3 0.522
  'трак': 700, // trak.mp3 0.679
  'тух': 800, // tuh.mp3 0.758
  'фин': 700, // fin.mp3 0.679
  'фла': 550, // fla.mp3 0.522
  'фо': 650, // fo.mp3 0.601
  'ха': 800, // ha.mp3 0.758
  'ца': 550, // ca.mp3 0.522
  'цве': 700, // cve.mp3 0.679
  'цы': 650, // cyi.mp3 0.601
  'цып': 700, // cyip.mp3 0.679
  'ча': 800, // cha.mp3 0.758
  'чай': 800, // chaii.mp3 0.758
  'чаш': 700, // chash.mp3 0.679
  'че': 700, // che.mp3 0.679
  'ша': 700, // sha.mp3 0.679
  'шап': 700, // shap.mp3 0.679
  'ши': 650, // shi.mp3 0.601
  'ще': 1000, // she.mp3 0.96
  'щёт': 800, // shet.mp3 0.758
  'щу': 650, // shu.mp3 0.601
  'эс': 950, // es.mp3 0.914
  'юб': 550, // yub.mp3 0.522
  'яб': 700, // yab.mp3 0.679
  'яц': 800, // yac.mp3 0.758

  // 27 новых записей (набор 2026-10-30, ffprobe 2026-10-30, ceil до 50 мс)
  'дом': 550, // slogi/dom.mp3 0.522
  'ель': 650, // el.mp3 0.601
  'мяч': 550, // myach.mp3 0.522
  'кит': 700, // kit.mp3 0.679
  'лев': 650, // lev.mp3 0.601
  'слон': 950, // slon.mp3 0.914
  'сыр': 650, // syr.mp3 0.601
  'торт': 650, // tort.mp3 0.601
  'кот': 650, // kot.mp3 0.601
  'ка': 800, // ka.mp3 0.758
  'га': 800, // ga.mp3 0.758
  'зе': 800, // ze.mp3 0.758
  'бра': 800, // bra.mp3 0.758
  'бла': 650, // bla.mp3 0.601
  'ски': 950, // ski.mp3 0.914
  'ну': 800, // nu.mp3 0.758
  'до': 650, // do.mp3 0.601
  'ту': 700, // tu.mp3 0.679
  'фа': 650, // fa.mp3 0.601
  'мя': 700, // mya.mp3 0.679
  'тя': 700, // tya.mp3 0.679
  'си': 550, // si.mp3 0.522
  'ща': 650, // shcha.mp3 0.601
  'чу': 650, // chu.mp3 0.601
  'те': 950, // tye.mp3 0.914
  'ве': 700, // ve.mp3 0.679
  'бе': 650, // be.mp3 0.601

  // Набор 2026-11-03 (волна 2 «Мемори») - ffprobe, округление вверх до 50
  'пёс': 1100, // pes.mp3 1.071
  'миш': 950, // mish.mp3 0.914
  'пан': 700, // pan.mp3 0.679
  'тигр': 850, // tigr.mp3 0.836
  'свин': 850, // svin.mp3 0.836
  'мар': 850, // mar.mp3 0.836
  'тыш': 700, // tyish.mp3 0.679
  'клуб': 950, // klub.mp3 0.914
  'пель': 850, // pel.mp3 0.836
  'син': 850, // sin.mp3 0.836
  'пер': 700, // per.mp3 0.679
  'сик': 850, // sik.mp3 0.836
  'солн': 850, // soln.mp3 0.836
  'це': 700, // cye.mp3 0.679
  'тюль': 700, // tyul.mp3 0.679
  'гриб': 850, // grib.mp3 0.836
  'ду': 800, // du.mp3 0.758
  'звез': 950, // zvez.mp3 0.914
  'ав': 800, // av.mp3 0.758
  'бус': 950, // bus.mp3 0.914
  'так': 850, // tak.mp3 0.836
  'воз': 850, // voz.mp3 0.836
  'рус': 800, // rus.mp3 0.758
  'цикл': 850, // cicl.mp3 0.836

  // Набор 2026-11-09 (волна B «3 в ряд») - ffprobe 2026-11-09, округление вверх до 50 мс
  'зем': 1000, // zem.mp3 0.96
  'реш': 850, // resh.mp3 0.836
  'ция': 800, // ciya.mp3 0.758
  'рабль': 800, // rabl.mp3 0.758
  'вать': 800, // vat.mp3 0.758
  'стул': 850, // stul.mp3 0.836
  'дверь': 800, // dver.mp3 0.758
  'ок': 850, // ok.mp3 0.836
  'баскет': 950, // basket.mp3 0.914
  'бол': 850, // bol.mp3 0.836
  'рик': 850, // rik.mp3 0.836
  'крас': 850, // kras.mp3 0.836
  'груш': 950, // grush.mp3 0.914
  'ут': 800, // ut.mp3 0.758
  'флаг': 950, // flag.mp3 0.914
  'хлеб': 950, // hleb.mp3 0.914
  'цап': 850, // cap.mp3 0.836
  'под': 700, // pod.mp3 0.679
  'конь': 700, // kon.mp3 0.679
};

/** Есть ли запись слога (регистр не важен: 'ма' и 'МА' - одно и то же). */
export function hasSyllableAudio(syllable: string): boolean {
  return syllable.toLowerCase() in SYLLABLE_AUDIO;
}

/** Asset-модуль записи слога или undefined, если записи нет. */
export function getSyllableAudio(syllable: string): number | undefined {
  return SYLLABLE_AUDIO[syllable.toLowerCase()];
}

/**
 * Длительность записи слога в мс - для цепочек «собранная часть»
 * (zaitsev-cubes коммитит слог и произносит накопленное).
 * Нет записи (TTS-слог или одинарная гласная) → 700 мс.
 * EN-режим: карты слогов нет - 0 (как в en-game), чтобы TTS-слоги
 * «3 в ряд» не тянули фантомные паузы по 700 мс.
 */
export function getSyllableDuration(syllable: string): number {
  return SYLLABLE_DURATIONS_MS[syllable.trim().toLowerCase()] ?? (getLang() === 'en' ? 0 : 700);
}
