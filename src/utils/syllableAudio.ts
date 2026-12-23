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
  // Набор 2026-12-23 (логопедия, «Тренажёр. Задания по буквам»): 215 новых слогов из temp (96 кбит/с mono).
  'аб': require('../../assets/audio/slogi/ab.mp3'),
  'аг': require('../../assets/audio/slogi/ag.mp3'),
  'ад': require('../../assets/audio/slogi/ad.mp3'),
  'аж': require('../../assets/audio/slogi/azh.mp3'),
  'аз': require('../../assets/audio/slogi/az.mp3'),
  'ай': require('../../assets/audio/slogi/aj.mp3'),
  'ак': require('../../assets/audio/slogi/ak.mp3'),
  'ал': require('../../assets/audio/slogi/al.mp3'),
  'ам': require('../../assets/audio/slogi/am.mp3'),
  'ан': require('../../assets/audio/slogi/an.mp3'),
  'ап': require('../../assets/audio/slogi/ap.mp3'),
  'ас': require('../../assets/audio/slogi/as.mp3'),
  'ат': require('../../assets/audio/slogi/at.mp3'),
  'аф': require('../../assets/audio/slogi/af.mp3'),
  'ах': require('../../assets/audio/slogi/akh.mp3'),
  'ац': require('../../assets/audio/slogi/ats.mp3'),
  'ач': require('../../assets/audio/slogi/ach.mp3'),
  'аш': require('../../assets/audio/slogi/ash.mp3'),
  'ащ': require('../../assets/audio/slogi/ashch.mp3'),
  'бё': require('../../assets/audio/slogi/byo.mp3'),
  'би': require('../../assets/audio/slogi/bi.mp3'),
  'бо': require('../../assets/audio/slogi/bo.mp3'),
  'бу': require('../../assets/audio/slogi/bu.mp3'),
  'бы': require('../../assets/audio/slogi/by.mp3'),
  'бэ': require('../../assets/audio/slogi/beh.mp3'),
  'бю': require('../../assets/audio/slogi/byu.mp3'),
  'бя': require('../../assets/audio/slogi/bya.mp3'),
  'вё': require('../../assets/audio/slogi/vyo.mp3'),
  'ву': require('../../assets/audio/slogi/vu.mp3'),
  'вы': require('../../assets/audio/slogi/vy.mp3'),
  'вэ': require('../../assets/audio/slogi/veh.mp3'),
  'вю': require('../../assets/audio/slogi/vyu.mp3'),
  'вя': require('../../assets/audio/slogi/vya.mp3'),
  'ге': require('../../assets/audio/slogi/ge.mp3'),
  'гё': require('../../assets/audio/slogi/gyo.mp3'),
  'ги': require('../../assets/audio/slogi/gi.mp3'),
  'гу': require('../../assets/audio/slogi/gu.mp3'),
  'гы': require('../../assets/audio/slogi/gy.mp3'),
  'гэ': require('../../assets/audio/slogi/geh.mp3'),
  'гю': require('../../assets/audio/slogi/gyu.mp3'),
  'гя': require('../../assets/audio/slogi/gya.mp3'),
  'дё': require('../../assets/audio/slogi/dyo.mp3'),
  'ды': require('../../assets/audio/slogi/dy.mp3'),
  'дэ': require('../../assets/audio/slogi/deh.mp3'),
  'дю': require('../../assets/audio/slogi/dyu.mp3'),
  'дя': require('../../assets/audio/slogi/dya.mp3'),
  'еж': require('../../assets/audio/slogi/ezh.mp3'),
  'ёж': require('../../assets/audio/slogi/yozh.mp3'),
  'ец': require('../../assets/audio/slogi/ets.mp3'),
  'еч': require('../../assets/audio/slogi/ech.mp3'),
  'еш': require('../../assets/audio/slogi/esh.mp3'),
  'ёш': require('../../assets/audio/slogi/yosh.mp3'),
  'ещ': require('../../assets/audio/slogi/eshch.mp3'),
  'же': require('../../assets/audio/slogi/zhe.mp3'),
  'жё': require('../../assets/audio/slogi/zhyo.mp3'),
  'жо': require('../../assets/audio/slogi/zho.mp3'),
  'жу': require('../../assets/audio/slogi/zhu.mp3'),
  'жэ': require('../../assets/audio/slogi/zheh.mp3'),
  'зё': require('../../assets/audio/slogi/zyo.mp3'),
  'зо': require('../../assets/audio/slogi/zo.mp3'),
  'зу': require('../../assets/audio/slogi/zu.mp3'),
  'зы': require('../../assets/audio/slogi/zy.mp3'),
  'зэ': require('../../assets/audio/slogi/zeh.mp3'),
  'зю': require('../../assets/audio/slogi/zyu.mp3'),
  'зя': require('../../assets/audio/slogi/zya.mp3'),
  'иб': require('../../assets/audio/slogi/ib.mp3'),
  'ив': require('../../assets/audio/slogi/iv.mp3'),
  'ид': require('../../assets/audio/slogi/id.mp3'),
  'иж': require('../../assets/audio/slogi/izh.mp3'),
  'из': require('../../assets/audio/slogi/iz.mp3'),
  'ий': require('../../assets/audio/slogi/ij.mp3'),
  'ил': require('../../assets/audio/slogi/il.mp3'),
  'им': require('../../assets/audio/slogi/im.mp3'),
  'ип': require('../../assets/audio/slogi/ip.mp3'),
  'ир': require('../../assets/audio/slogi/ir.mp3'),
  'ис': require('../../assets/audio/slogi/is.mp3'),
  'ит': require('../../assets/audio/slogi/it.mp3'),
  'иф': require('../../assets/audio/slogi/if.mp3'),
  'их': require('../../assets/audio/slogi/ikh.mp3'),
  'иц': require('../../assets/audio/slogi/its.mp3'),
  'ич': require('../../assets/audio/slogi/ich.mp3'),
  'иш': require('../../assets/audio/slogi/ish.mp3'),
  'ищ': require('../../assets/audio/slogi/ishch.mp3'),
  'кё': require('../../assets/audio/slogi/kyo.mp3'),
  'кы': require('../../assets/audio/slogi/ky.mp3'),
  'кэ': require('../../assets/audio/slogi/keh.mp3'),
  'кю': require('../../assets/audio/slogi/kyu.mp3'),
  'кя': require('../../assets/audio/slogi/kya.mp3'),
  'лэ': require('../../assets/audio/slogi/leh.mp3'),
  'ме': require('../../assets/audio/slogi/me.mp3'),
  'мё': require('../../assets/audio/slogi/myo.mp3'),
  'му': require('../../assets/audio/slogi/mu.mp3'),
  'мы': require('../../assets/audio/slogi/my.mp3'),
  'мэ': require('../../assets/audio/slogi/meh.mp3'),
  'мю': require('../../assets/audio/slogi/myu.mp3'),
  'не': require('../../assets/audio/slogi/ne.mp3'),
  'нё': require('../../assets/audio/slogi/nyo.mp3'),
  'ны': require('../../assets/audio/slogi/ny.mp3'),
  'нэ': require('../../assets/audio/slogi/neh.mp3'),
  'ню': require('../../assets/audio/slogi/nyu.mp3'),
  'ов': require('../../assets/audio/slogi/ov.mp3'),
  'ог': require('../../assets/audio/slogi/og.mp3'),
  'од': require('../../assets/audio/slogi/od.mp3'),
  'ож': require('../../assets/audio/slogi/ozh.mp3'),
  'оз': require('../../assets/audio/slogi/oz.mp3'),
  'ой': require('../../assets/audio/slogi/oj.mp3'),
  'ол': require('../../assets/audio/slogi/ol.mp3'),
  'ом': require('../../assets/audio/slogi/om.mp3'),
  'он': require('../../assets/audio/slogi/on.mp3'),
  'оп': require('../../assets/audio/slogi/op.mp3'),
  'ор': require('../../assets/audio/slogi/or.mp3'),
  'ос': require('../../assets/audio/slogi/os2.mp3'),
  'от': require('../../assets/audio/slogi/ot.mp3'),
  'оф': require('../../assets/audio/slogi/of.mp3'),
  'ох': require('../../assets/audio/slogi/okh.mp3'),
  'оц': require('../../assets/audio/slogi/ots.mp3'),
  'оч': require('../../assets/audio/slogi/och.mp3'),
  'ош': require('../../assets/audio/slogi/osh.mp3'),
  'ощ': require('../../assets/audio/slogi/oshch.mp3'),
  'пё': require('../../assets/audio/slogi/pyo.mp3'),
  'пи': require('../../assets/audio/slogi/pi.mp3'),
  'пу': require('../../assets/audio/slogi/pu.mp3'),
  'пы': require('../../assets/audio/slogi/py.mp3'),
  'пэ': require('../../assets/audio/slogi/peh.mp3'),
  'пю': require('../../assets/audio/slogi/pyu.mp3'),
  'пя': require('../../assets/audio/slogi/pya.mp3'),
  'рэ': require('../../assets/audio/slogi/reh.mp3'),
  'ря': require('../../assets/audio/slogi/rya.mp3'),
  'се': require('../../assets/audio/slogi/se.mp3'),
  'сё': require('../../assets/audio/slogi/syo.mp3'),
  'сэ': require('../../assets/audio/slogi/seh.mp3'),
  'сю': require('../../assets/audio/slogi/syu.mp3'),
  'ся': require('../../assets/audio/slogi/sya.mp3'),
  'ты': require('../../assets/audio/slogi/ty.mp3'),
  'тэ': require('../../assets/audio/slogi/teh.mp3'),
  'тю': require('../../assets/audio/slogi/tyu.mp3'),
  'уб': require('../../assets/audio/slogi/ub.mp3'),
  'ув': require('../../assets/audio/slogi/uv.mp3'),
  'уг': require('../../assets/audio/slogi/ug.mp3'),
  'уд': require('../../assets/audio/slogi/ud.mp3'),
  'уж': require('../../assets/audio/slogi/uzh.mp3'),
  'уз': require('../../assets/audio/slogi/uz.mp3'),
  'уй': require('../../assets/audio/slogi/uj.mp3'),
  'ук': require('../../assets/audio/slogi/uk.mp3'),
  'ул': require('../../assets/audio/slogi/ul.mp3'),
  'ум': require('../../assets/audio/slogi/um.mp3'),
  'ун': require('../../assets/audio/slogi/un.mp3'),
  'уп': require('../../assets/audio/slogi/up.mp3'),
  'ур': require('../../assets/audio/slogi/ur.mp3'),
  'ус': require('../../assets/audio/slogi/us.mp3'),
  'уф': require('../../assets/audio/slogi/uf.mp3'),
  'ух': require('../../assets/audio/slogi/ukh.mp3'),
  'уц': require('../../assets/audio/slogi/uts.mp3'),
  'уч': require('../../assets/audio/slogi/uch.mp3'),
  'уш': require('../../assets/audio/slogi/ush.mp3'),
  'ущ': require('../../assets/audio/slogi/ushch.mp3'),
  'фе': require('../../assets/audio/slogi/fe.mp3'),
  'фё': require('../../assets/audio/slogi/fyo.mp3'),
  'фи': require('../../assets/audio/slogi/fi.mp3'),
  'фу': require('../../assets/audio/slogi/fu.mp3'),
  'фы': require('../../assets/audio/slogi/fy.mp3'),
  'фэ': require('../../assets/audio/slogi/feh.mp3'),
  'фю': require('../../assets/audio/slogi/fyu.mp3'),
  'фя': require('../../assets/audio/slogi/fya.mp3'),
  'хи': require('../../assets/audio/slogi/khi.mp3'),
  'хо': require('../../assets/audio/slogi/kho.mp3'),
  'ху': require('../../assets/audio/slogi/khu.mp3'),
  'хы': require('../../assets/audio/slogi/khy.mp3'),
  'хэ': require('../../assets/audio/slogi/kheh.mp3'),
  'ци': require('../../assets/audio/slogi/tsi.mp3'),
  'цо': require('../../assets/audio/slogi/tso.mp3'),
  'цу': require('../../assets/audio/slogi/tsu.mp3'),
  'чё': require('../../assets/audio/slogi/chyo.mp3'),
  'чи': require('../../assets/audio/slogi/chi.mp3'),
  'ше': require('../../assets/audio/slogi/she2.mp3'),
  'шё': require('../../assets/audio/slogi/shyo.mp3'),
  'шо': require('../../assets/audio/slogi/sho.mp3'),
  'шу': require('../../assets/audio/slogi/shu2.mp3'),
  'шэ': require('../../assets/audio/slogi/sheh.mp3'),
  'щё': require('../../assets/audio/slogi/shchyo.mp3'),
  'щи': require('../../assets/audio/slogi/shchi.mp3'),
  'ыб': require('../../assets/audio/slogi/yb.mp3'),
  'ыв': require('../../assets/audio/slogi/yv.mp3'),
  'ыг': require('../../assets/audio/slogi/yg.mp3'),
  'ыд': require('../../assets/audio/slogi/yd.mp3'),
  'ыз': require('../../assets/audio/slogi/yz.mp3'),
  'ый': require('../../assets/audio/slogi/yj.mp3'),
  'ык': require('../../assets/audio/slogi/yk.mp3'),
  'ыл': require('../../assets/audio/slogi/yl.mp3'),
  'ым': require('../../assets/audio/slogi/ym.mp3'),
  'ын': require('../../assets/audio/slogi/yn.mp3'),
  'ып': require('../../assets/audio/slogi/yp.mp3'),
  'ыр': require('../../assets/audio/slogi/yr.mp3'),
  'ыс': require('../../assets/audio/slogi/ys.mp3'),
  'ыт': require('../../assets/audio/slogi/yt.mp3'),
  'ыф': require('../../assets/audio/slogi/yf.mp3'),
  'ых': require('../../assets/audio/slogi/ykh.mp3'),
  'ыц': require('../../assets/audio/slogi/yts.mp3'),
  'эб': require('../../assets/audio/slogi/ehb.mp3'),
  'эв': require('../../assets/audio/slogi/ehv.mp3'),
  'эг': require('../../assets/audio/slogi/ehg.mp3'),
  'эд': require('../../assets/audio/slogi/ehd.mp3'),
  'эз': require('../../assets/audio/slogi/ehz.mp3'),
  'эй': require('../../assets/audio/slogi/ehj.mp3'),
  'эк': require('../../assets/audio/slogi/ehk.mp3'),
  'эл': require('../../assets/audio/slogi/ehl.mp3'),
  'эм': require('../../assets/audio/slogi/ehm.mp3'),
  'эн': require('../../assets/audio/slogi/ehn.mp3'),
  'эп': require('../../assets/audio/slogi/ehp.mp3'),
  'эр': require('../../assets/audio/slogi/ehr.mp3'),
  'эт': require('../../assets/audio/slogi/eht.mp3'),
  'эф': require('../../assets/audio/slogi/ehf.mp3'),
  'эх': require('../../assets/audio/slogi/ehkh.mp3'),
  'яч': require('../../assets/audio/slogi/yach.mp3'),
  'ящ': require('../../assets/audio/slogi/yashch.mp3'),
  // Набор 2026-12-23: готовые файлы, которые уже лежали в slogi/ (логопедия).
  'лы': require('../../assets/audio/slogi/ly.mp3'),
  'ру': require('../../assets/audio/slogi/ru.mp3'),
  'су': require('../../assets/audio/slogi/su.mp3'),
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
  'ник': 550, // nik.mp3 0.522
  'но': 950, // no.mp3 0.914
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
  // Набор 2026-12-23 (логопедия: 215 новых слогов, ffprobe после пережима)
  'аб': 750, // ab.mp3 0.720
  'аг': 1000, // ag.mp3 0.960
  'ад': 800, // ad.mp3 0.800
  'аж': 700, // azh.mp3 0.697
  'аз': 700, // az.mp3 0.650
  'ай': 750, // aj.mp3 0.743
  'ак': 700, // ak.mp3 0.697
  'ал': 900, // al.mp3 0.882
  'ам': 700, // am.mp3 0.697
  'ан': 800, // an.mp3 0.789
  'ап': 750, // ap.mp3 0.743
  'ас': 650, // as.mp3 0.604
  'ат': 700, // at.mp3 0.697
  'аф': 650, // af.mp3 0.604
  'ах': 900, // akh.mp3 0.882
  'ац': 700, // ats.mp3 0.650
  'ач': 800, // ach.mp3 0.789
  'аш': 700, // ash.mp3 0.650
  'ащ': 850, // ashch.mp3 0.836
  'бё': 650, // byo.mp3 0.640
  'би': 650, // bi.mp3 0.640
  'бо': 500, // bo.mp3 0.480
  'бу': 600, // bu.mp3 0.560
  'бы': 650, // by.mp3 0.640
  'бэ': 500, // beh.mp3 0.480
  'бю': 1000, // byu.mp3 0.960
  'бя': 650, // bya.mp3 0.640
  'вё': 650, // vyo.mp3 0.640
  'ву': 1050, // vu.mp3 1.040
  'вы': 600, // vy.mp3 0.560
  'вэ': 650, // veh.mp3 0.640
  'вю': 750, // vyu.mp3 0.720
  'вя': 650, // vya.mp3 0.640
  'ге': 600, // ge.mp3 0.560
  'гё': 650, // gyo.mp3 0.640
  'ги': 650, // gi.mp3 0.640
  'гу': 900, // gu.mp3 0.880
  'гы': 600, // gy.mp3 0.560
  'гэ': 650, // geh.mp3 0.640
  'гю': 600, // gyu.mp3 0.560
  'гя': 600, // gya.mp3 0.560
  'дё': 750, // dyo.mp3 0.720
  'ды': 400, // dy.mp3 0.400
  'дэ': 650, // deh.mp3 0.640
  'дю': 600, // dyu.mp3 0.560
  'дя': 900, // dya.mp3 0.880
  'еж': 900, // ezh.mp3 0.880
  'ёж': 750, // yozh.mp3 0.720
  'ец': 750, // ets.mp3 0.720
  'еч': 600, // ech.mp3 0.560
  'еш': 650, // esh.mp3 0.640
  'ёш': 750, // yosh.mp3 0.720
  'ещ': 650, // eshch.mp3 0.640
  'же': 900, // zhe.mp3 0.880
  'жё': 650, // zhyo.mp3 0.640
  'жо': 650, // zho.mp3 0.640
  'жу': 650, // zhu.mp3 0.640
  'жэ': 750, // zheh.mp3 0.720
  'зё': 750, // zyo.mp3 0.720
  'зо': 650, // zo.mp3 0.640
  'зу': 600, // zu.mp3 0.560
  'зы': 650, // zy.mp3 0.640
  'зэ': 650, // zeh.mp3 0.640
  'зю': 400, // zyu.mp3 0.400
  'зя': 900, // zya.mp3 0.880
  'иб': 600, // ib.mp3 0.560
  'ив': 500, // iv.mp3 0.480
  'ид': 650, // id.mp3 0.640
  'иж': 650, // izh.mp3 0.640
  'из': 650, // iz.mp3 0.640
  'ий': 1550, // ij.mp3 1.520
  'ил': 1200, // il.mp3 1.200
  'им': 1550, // im.mp3 1.520
  'ип': 1450, // ip.mp3 1.440
  'ир': 1200, // ir.mp3 1.200
  'ис': 750, // is.mp3 0.720
  'ит': 1850, // it.mp3 1.840
  'иф': 500, // if.mp3 0.480
  'их': 400, // ikh.mp3 0.400
  'иц': 750, // its.mp3 0.720
  'ич': 650, // ich.mp3 0.640
  'иш': 750, // ish.mp3 0.720
  'ищ': 1000, // ishch.mp3 0.960
  'кё': 750, // kyo.mp3 0.720
  'кы': 600, // ky.mp3 0.560
  'кэ': 650, // keh.mp3 0.640
  'кю': 600, // kyu.mp3 0.560
  'кя': 750, // kya.mp3 0.720
  'лэ': 600, // leh.mp3 0.560
  'ме': 650, // me.mp3 0.640
  'мё': 600, // myo.mp3 0.560
  'му': 400, // mu.mp3 0.400
  'мы': 650, // my.mp3 0.640
  'мэ': 650, // meh.mp3 0.640
  'мю': 500, // myu.mp3 0.480
  'не': 650, // ne.mp3 0.640
  'нё': 750, // nyo.mp3 0.720
  'ны': 650, // ny.mp3 0.640
  'нэ': 650, // neh.mp3 0.640
  'ню': 600, // nyu.mp3 0.560
  'ов': 650, // ov.mp3 0.640
  'ог': 650, // og.mp3 0.640
  'од': 1300, // od.mp3 1.280
  'ож': 650, // ozh.mp3 0.640
  'оз': 750, // oz.mp3 0.720
  'ой': 1050, // oj.mp3 1.040
  'ол': 1000, // ol.mp3 0.960
  'ом': 650, // om.mp3 0.640
  'он': 650, // on.mp3 0.640
  'оп': 1600, // op.mp3 1.600
  'ор': 650, // or.mp3 0.640
  'ос': 650, // os2.mp3 0.640
  'от': 500, // ot.mp3 0.480
  'оф': 600, // of.mp3 0.560
  'ох': 900, // okh.mp3 0.880
  'оц': 1600, // ots.mp3 1.600
  'оч': 750, // och.mp3 0.720
  'ош': 650, // osh.mp3 0.640
  'ощ': 1000, // oshch.mp3 0.960
  'пё': 650, // pyo.mp3 0.640
  'пи': 750, // pi.mp3 0.720
  'пу': 500, // pu.mp3 0.480
  'пы': 650, // py.mp3 0.640
  'пэ': 600, // peh.mp3 0.560
  'пю': 650, // pyu.mp3 0.640
  'пя': 650, // pya.mp3 0.640
  'рэ': 650, // reh.mp3 0.640
  'ря': 600, // rya.mp3 0.560
  'се': 1000, // se.mp3 0.960
  'сё': 650, // syo.mp3 0.640
  'сэ': 650, // seh.mp3 0.640
  'сю': 1050, // syu.mp3 1.040
  'ся': 1050, // sya.mp3 1.040
  'ты': 650, // ty.mp3 0.640
  'тэ': 1450, // teh.mp3 1.440
  'тю': 500, // tyu.mp3 0.480
  'уб': 1700, // ub.mp3 1.680
  'ув': 650, // uv.mp3 0.640
  'уг': 1200, // ug.mp3 1.200
  'уд': 500, // ud.mp3 0.480
  'уж': 750, // uzh.mp3 0.720
  'уз': 650, // uz.mp3 0.640
  'уй': 600, // uj.mp3 0.560
  'ук': 500, // uk.mp3 0.480
  'ул': 650, // ul.mp3 0.640
  'ум': 600, // um.mp3 0.560
  'ун': 650, // un.mp3 0.640
  'уп': 600, // up.mp3 0.560
  'ур': 750, // ur.mp3 0.720
  'ус': 1200, // us.mp3 1.200
  'уф': 650, // uf.mp3 0.640
  'ух': 750, // ukh.mp3 0.720
  'уц': 1150, // uts.mp3 1.120
  'уч': 650, // uch.mp3 0.640
  'уш': 750, // ush.mp3 0.720
  'ущ': 750, // ushch.mp3 0.720
  'фе': 600, // fe.mp3 0.560
  'фё': 750, // fyo.mp3 0.720
  'фи': 650, // fi.mp3 0.640
  'фу': 650, // fu.mp3 0.640
  'фы': 750, // fy.mp3 0.720
  'фэ': 500, // feh.mp3 0.480
  'фю': 500, // fyu.mp3 0.480
  'фя': 1850, // fya.mp3 1.840
  'хи': 600, // khi.mp3 0.560
  'хо': 500, // kho.mp3 0.480
  'ху': 500, // khu.mp3 0.480
  'хы': 500, // khy.mp3 0.480
  'хэ': 650, // kheh.mp3 0.640
  'ци': 750, // tsi.mp3 0.720
  'цо': 1300, // tso.mp3 1.280
  'цу': 600, // tsu.mp3 0.560
  'чё': 750, // chyo.mp3 0.720
  'чи': 650, // chi.mp3 0.640
  'ше': 600, // she2.mp3 0.560
  'шё': 500, // shyo.mp3 0.480
  'шо': 750, // sho.mp3 0.720
  'шу': 600, // shu2.mp3 0.560
  'шэ': 1000, // sheh.mp3 0.960
  'щё': 650, // shchyo.mp3 0.640
  'щи': 600, // shchi.mp3 0.560
  'ыб': 750, // yb.mp3 0.720
  'ыв': 600, // yv.mp3 0.560
  'ыг': 650, // yg.mp3 0.640
  'ыд': 750, // yd.mp3 0.720
  'ыз': 750, // yz.mp3 0.720
  'ый': 900, // yj.mp3 0.880
  'ык': 1000, // yk.mp3 0.960
  'ыл': 650, // yl.mp3 0.640
  'ым': 650, // ym.mp3 0.640
  'ын': 650, // yn.mp3 0.640
  'ып': 750, // yp.mp3 0.720
  'ыр': 1000, // yr.mp3 0.960
  'ыс': 600, // ys.mp3 0.560
  'ыт': 750, // yt.mp3 0.720
  'ыф': 600, // yf.mp3 0.560
  'ых': 500, // ykh.mp3 0.480
  'ыц': 900, // yts.mp3 0.880
  'эб': 500, // ehb.mp3 0.480
  'эв': 500, // ehv.mp3 0.480
  'эг': 1050, // ehg.mp3 1.040
  'эд': 650, // ehd.mp3 0.640
  'эз': 1150, // ehz.mp3 1.120
  'эй': 1400, // ehj.mp3 1.360
  'эк': 650, // ehk.mp3 0.640
  'эл': 900, // ehl.mp3 0.880
  'эм': 750, // ehm.mp3 0.720
  'эн': 650, // ehn.mp3 0.640
  'эп': 750, // ehp.mp3 0.720
  'эр': 600, // ehr.mp3 0.560
  'эт': 900, // eht.mp3 0.880
  'эф': 500, // ehf.mp3 0.480
  'эх': 650, // ehkh.mp3 0.640
  'яч': 900, // yach.mp3 0.880
  'ящ': 750, // yashch.mp3 0.720
  // Набор 2026-12-23: готовые файлы slogi/ (ffprobe 2026-12-23)
  'лы': 900, // ly.mp3 0.880
  'ру': 800, // ru.mp3 0.800
  'су': 900, // su.mp3 0.880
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
