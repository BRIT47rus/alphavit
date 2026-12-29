// ─────────────────────────────────────────────────────────
import { LETTER_AUDIO_EN, WORD_AUDIO_EN, EN_LETTER_DURATIONS_MS, EN_WORD_DURATIONS_MS } from './letterAudioEn';
// Аудиофайлы: имена букв (assets/audio/bukvi/) и слова
// (assets/audio/bukvi/words/) - как их произносит TTS в
// `LETTER_VARIANTS[letter].sound` / `[...].word` (data/alphabet.ts).
// Если буквы/слова нет в картах - экраны используют TTS fallback.
//
// Схема имён букв (транслит названия буквы): a=А, b=Б, v=В… ka=К, pe=П,
// ze=З, je=Ж, sha=Ш, sh=Щ, tvznak=Ъ, iu=Ы, eu=Э, yu=Ю, ya=Я, yo=Ё,
// iii=Й, kh=Х, ts=Ц, soft=Ь, u=У. Формат: mp3, 44.1 кГц моно,
// 200–227 кбит/с, 0.40–1.28 с (ffprobe 2026-10-29).
// Сироты h.mp3/c.mp3 удалены владельцем 2026-10-29 (коммит ab9395b).
//
// Покрытие: 33/33 имени буквы; 186 слов (`bukvi/words/`) = 84 уникальных
// из `LETTER_VARIANTS` («Медведь» у М и Ь - один файл medved.mp3) + 102 из
// пулов bubbles / пазлов missing-letter / build-sentence / BASE_SENTENCE_WORDS
// (набор 2026-10-30, ffprobe 2026-10-30; Audio2.md § «Нужно записать: слова»).
// Слова вне этих пулов - TTS fallback.
// Чтобы добавить запись: положить mp3 в нужную папку и добавить строку
// в LETTER_AUDIO / WORD_AUDIO ниже.
//
// require() возвращает номер bundled-модуля (как в audioEngine.SOUND_SOURCES);
// на web Metro отдаёт ассет по URL, на native - по модулю expo-asset.
// ─────────────────────────────────────────────────────────

export const LETTER_AUDIO: Record<string, number> = {
  А: require('../../assets/audio/bukvi/A.mp3'),
  Б: require('../../assets/audio/bukvi/b.mp3'),
  В: require('../../assets/audio/bukvi/v.mp3'),
  Г: require('../../assets/audio/bukvi/g.mp3'),
  Д: require('../../assets/audio/bukvi/d.mp3'),
  Е: require('../../assets/audio/bukvi/e.mp3'),
  Ё: require('../../assets/audio/bukvi/yo.mp3'),
  Ж: require('../../assets/audio/bukvi/je.mp3'),
  З: require('../../assets/audio/bukvi/ze.mp3'),
  И: require('../../assets/audio/bukvi/i.mp3'),
  Й: require('../../assets/audio/bukvi/iii.mp3'),
  К: require('../../assets/audio/bukvi/ka.mp3'),
  Л: require('../../assets/audio/bukvi/l.mp3'),
  М: require('../../assets/audio/bukvi/m.mp3'),
  Н: require('../../assets/audio/bukvi/n.mp3'),
  О: require('../../assets/audio/bukvi/o.mp3'),
  П: require('../../assets/audio/bukvi/pe.mp3'),
  Р: require('../../assets/audio/bukvi/r.mp3'),
  С: require('../../assets/audio/bukvi/s.mp3'),
  Т: require('../../assets/audio/bukvi/t.mp3'),
  У: require('../../assets/audio/bukvi/u.mp3'),
  Ф: require('../../assets/audio/bukvi/f.mp3'),
  Х: require('../../assets/audio/bukvi/kh.mp3'),
  Ц: require('../../assets/audio/bukvi/ts.mp3'),
  Ч: require('../../assets/audio/bukvi/ch.mp3'),
  Ш: require('../../assets/audio/bukvi/sha.mp3'),
  Щ: require('../../assets/audio/bukvi/sh.mp3'),
  Ъ: require('../../assets/audio/bukvi/tvznak.mp3'),
  Ы: require('../../assets/audio/bukvi/iu.mp3'),
  Ь: require('../../assets/audio/bukvi/soft.mp3'),
  Э: require('../../assets/audio/bukvi/eu.mp3'),
  Ю: require('../../assets/audio/bukvi/yu.mp3'),
  Я: require('../../assets/audio/bukvi/ya.mp3'),
};

/**
 * Записи СЛОВ (assets/audio/bukvi/words/), ключ - слово в нижнем регистре
 * ровно так, как оно записано в данных:
 *   • `LETTER_VARIANTS[letter][i].word` (84 чт. на 85 вариантов, «Медведь»
 *     у М и Ь - один медведь-файл на оба);
 *   • пулы bubbles / пазлов missing-letter / build-sentence / словарь
 *     BASE_SENTENCE_WORDS (102 записи, набор 2026-10-30).
 * Нет слова в карте - TTS (как раньше).
 */
export const WORD_AUDIO: Record<string, number> = {
  // А–Ё (17 записей из прежнего набора, пути и файлы не менялись)
  арбуз: require('../../assets/audio/bukvi/words/arbuz.mp3'),
  ананас: require('../../assets/audio/bukvi/words/ananas.mp3'),
  банан: require('../../assets/audio/bukvi/words/banan.mp3'),
  бабочка: require('../../assets/audio/bukvi/words/babochka.mp3'),
  виноград: require('../../assets/audio/bukvi/words/vinograd.mp3'),
  волк: require('../../assets/audio/bukvi/words/volk.mp3'),
  вертолёт: require('../../assets/audio/bukvi/words/vertolet.mp3'),
  воробей: require('../../assets/audio/bukvi/words/vorobey.mp3'),
  гриб: require('../../assets/audio/bukvi/words/grib.mp3'),
  горилла: require('../../assets/audio/bukvi/words/gorrila.mp3'),
  голубь: require('../../assets/audio/bukvi/words/golub.mp3'),
  дом: require('../../assets/audio/bukvi/words/dom.mp3'),
  дельфин: require('../../assets/audio/bukvi/words/delfin.mp3'),
  дерево: require('../../assets/audio/bukvi/words/derevo.mp3'),
  енот: require('../../assets/audio/bukvi/words/enot.mp3'),
  единорог: require('../../assets/audio/bukvi/words/edinorog.mp3'),
  ёжик: require('../../assets/audio/bukvi/words/ejik.mp3'),
  ёлка: require('../../assets/audio/bukvi/words/elka.mp3'),
  // Ж–Ъ (набор 2026-10-29, коммит ab9395b)
  жираф: require('../../assets/audio/bukvi/words/jiraf.mp3'),
  жук: require('../../assets/audio/bukvi/words/juk.mp3'),
  жаба: require('../../assets/audio/bukvi/words/jaba.mp3'),
  зебра: require('../../assets/audio/bukvi/words/zebra.mp3'),
  заяц: require('../../assets/audio/bukvi/words/zayaz.mp3'),
  змея: require('../../assets/audio/bukvi/words/zmeya.mp3'),
  индюк: require('../../assets/audio/bukvi/words/induk.mp3'),
  игрушка: require('../../assets/audio/bukvi/words/igrushka.mp3'),
  йогурт: require('../../assets/audio/bukvi/words/yogurt.mp3'),
  йога: require('../../assets/audio/bukvi/words/yoga.mp3'),
  корова: require('../../assets/audio/bukvi/words/korova.mp3'),
  кот: require('../../assets/audio/bukvi/words/kot.mp3'),
  коала: require('../../assets/audio/bukvi/words/koala.mp3'),
  лев: require('../../assets/audio/bukvi/words/lev.mp3'),
  лимон: require('../../assets/audio/bukvi/words/limon.mp3'),
  леопард: require('../../assets/audio/bukvi/words/leopard.mp3'),
  мышка: require('../../assets/audio/bukvi/words/mishka.mp3'),
  медведь: require('../../assets/audio/bukvi/words/medved.mp3'),
  мороженое: require('../../assets/audio/bukvi/words/morojenoe.mp3'),
  носорог: require('../../assets/audio/bukvi/words/nosorog.mp3'),
  носки: require('../../assets/audio/bukvi/words/noski.mp3'),
  ножницы: require('../../assets/audio/bukvi/words/nojnizi.mp3'),
  облако: require('../../assets/audio/bukvi/words/oblako.mp3'),
  осьминог: require('../../assets/audio/bukvi/words/osminog.mp3'),
  олень: require('../../assets/audio/bukvi/words/olen.mp3'),
  пингвин: require('../../assets/audio/bukvi/words/pingvin.mp3'),
  петух: require('../../assets/audio/bukvi/words/petuh.mp3'),
  помидор: require('../../assets/audio/bukvi/words/pomidor.mp3'),
  рыба: require('../../assets/audio/bukvi/words/ryba.mp3'),
  ромашка: require('../../assets/audio/bukvi/words/romashka.mp3'),
  ракета: require('../../assets/audio/bukvi/words/raketa.mp3'),
  слон: require('../../assets/audio/bukvi/words/slon.mp3'),
  сова: require('../../assets/audio/bukvi/words/sova.mp3'),
  собака: require('../../assets/audio/bukvi/words/sobaka.mp3'),
  самолёт: require('../../assets/audio/bukvi/words/samolet.mp3'),
  тигр: require('../../assets/audio/bukvi/words/tiger.mp3'),
  торт: require('../../assets/audio/bukvi/words/tort.mp3'),
  трактор: require('../../assets/audio/bukvi/words/traktor.mp3'),
  улитка: require('../../assets/audio/bukvi/words/ulitka.mp3'),
  утёнок: require('../../assets/audio/bukvi/words/utenok.mp3'),
  фламинго: require('../../assets/audio/bukvi/words/flamingo.mp3'),
  фотоаппарат: require('../../assets/audio/bukvi/words/fotoapparat.mp3'),
  фонарь: require('../../assets/audio/bukvi/words/fonar.mp3'),
  хлеб: require('../../assets/audio/bukvi/words/hleb.mp3'),
  халат: require('../../assets/audio/bukvi/words/halat.mp3'),
  холодильник: require('../../assets/audio/bukvi/words/holodilnik.mp3'),
  цветок: require('../../assets/audio/bukvi/words/cvetok.mp3'),
  цыплёнок: require('../../assets/audio/bukvi/words/cyplenok.mp3'),
  цирк: require('../../assets/audio/bukvi/words/cyrk.mp3'),
  часы: require('../../assets/audio/bukvi/words/chasy.mp3'),
  черепаха: require('../../assets/audio/bukvi/words/cherepaha.mp3'),
  чайник: require('../../assets/audio/bukvi/words/chainik.mp3'),
  шапка: require('../../assets/audio/bukvi/words/shapka.mp3'),
  шар: require('../../assets/audio/bukvi/words/shar.mp3'),
  щука: require('../../assets/audio/bukvi/words/shuka.mp3'),
  щётка: require('../../assets/audio/bukvi/words/shetka.mp3'),
  подъезд: require('../../assets/audio/bukvi/words/podezd.mp3'),
  въезд: require('../../assets/audio/bukvi/words/vezd.mp3'),
  объявление: require('../../assets/audio/bukvi/words/obyavlenie.mp3'),
  сыр: require('../../assets/audio/bukvi/words/syr.mp3'),
  мышь: require('../../assets/audio/bukvi/words/mysh.mp3'),
  лось: require('../../assets/audio/bukvi/words/los.mp3'),
  эскимо: require('../../assets/audio/bukvi/words/eskomo.mp3'),
  экскаватор: require('../../assets/audio/bukvi/words/ekskavator.mp3'),
  юбка: require('../../assets/audio/bukvi/words/ybka.mp3'),
  юла: require('../../assets/audio/bukvi/words/yula.mp3'),
  яблоко: require('../../assets/audio/bukvi/words/yabloko.mp3'),
  ящерица: require('../../assets/audio/bukvi/words/yasherica.mp3'),

  // Набор 2026-10-30 (коммит «add audio», перечень - Audio2.md § «Нужно
  // записать: слова»): 102 записи пулов bubbles / пазлов missing-letter /
  // build-sentence / словаря BASE_SENTENCE_WORDS. Ключ = слово в нижнем
  // регистре ровно как в данных (словоформы: «книгу», «рыбу», «раму»…).
  // aist.mp3 - файл, записанный владельцем под GUID-именем
  // (d33bac5cba2a367adc085ad4a7c7a895_9a…fdf.mp3), переименован `git mv`
  // по подтверждению владельца 2026-10-30, что это «аист».
  аист: require('../../assets/audio/bukvi/words/aist.mp3'),
  астра: require('../../assets/audio/bukvi/words/astra.mp3'),
  бабушка: require('../../assets/audio/bukvi/words/babushka.mp3'),
  барабан: require('../../assets/audio/bukvi/words/baraban.mp3'),
  бежит: require('../../assets/audio/bukvi/words/bejit.mp3'),
  белка: require('../../assets/audio/bukvi/words/belka.mp3'),
  брат: require('../../assets/audio/bukvi/words/brat.mp3'),
  цапля: require('../../assets/audio/bukvi/words/caplya.mp3'),
  чай: require('../../assets/audio/bukvi/words/chay.mp3'),
  чинит: require('../../assets/audio/bukvi/words/chinit.mp3'),
  читает: require('../../assets/audio/bukvi/words/chitaet.mp3'),
  дети: require('../../assets/audio/bukvi/words/deti.mp3'),
  девочка: require('../../assets/audio/bukvi/words/devochka.mp3'),
  дождь: require('../../assets/audio/bukvi/words/dojd.mp3'),
  дома: require('../../assets/audio/bukvi/words/doma.mp3'),
  дверь: require('../../assets/audio/bukvi/words/dver.mp3'),
  дятел: require('../../assets/audio/bukvi/words/dyatel.mp3'),
  ежевика: require('../../assets/audio/bukvi/words/ejevika.mp3'),
  ель: require('../../assets/audio/bukvi/words/el.mp3'),
  ест: require('../../assets/audio/bukvi/words/est.mp3'),
  этаж: require('../../assets/audio/bukvi/words/etaj.mp3'),
  флаг: require('../../assets/audio/bukvi/words/flag.mp3'),
  футбол: require('../../assets/audio/bukvi/words/futbol.mp3'),
  гном: require('../../assets/audio/bukvi/words/gnom.mp3'),
  гора: require('../../assets/audio/bukvi/words/gora.mp3'),
  груша: require('../../assets/audio/bukvi/words/grusha.mp3'),
  хомяк: require('../../assets/audio/bukvi/words/homyak.mp3'),
  хвост: require('../../assets/audio/bukvi/words/hvost.mp3'),
  идёт: require('../../assets/audio/bukvi/words/idet.mp3'),
  играет: require('../../assets/audio/bukvi/words/igraet.mp3'),
  играют: require('../../assets/audio/bukvi/words/igrayut.mp3'),
  ива: require('../../assets/audio/bukvi/words/iva.mp3'),
  картина: require('../../assets/audio/bukvi/words/kartina.mp3'),
  кит: require('../../assets/audio/bukvi/words/kit.mp3'),
  книгу: require('../../assets/audio/bukvi/words/knigu.mp3'),
  коньки: require('../../assets/audio/bukvi/words/konki.mp3'),
  кошка: require('../../assets/audio/bukvi/words/koshka.mp3'),
  кость: require('../../assets/audio/bukvi/words/kost.mp3'),
  кота: require('../../assets/audio/bukvi/words/kota.mp3'),
  коза: require('../../assets/audio/bukvi/words/koza.mp3'),
  кровать: require('../../assets/audio/bukvi/words/krovat.mp3'),
  курица: require('../../assets/audio/bukvi/words/kurica.mp3'),
  лает: require('../../assets/audio/bukvi/words/laet.mp3'),
  лес: require('../../assets/audio/bukvi/words/les.mp3'),
  летит: require('../../assets/audio/bukvi/words/letit.mp3'),
  лиса: require('../../assets/audio/bukvi/words/lisa.mp3'),
  ловит: require('../../assets/audio/bukvi/words/lovit.mp3'),
  луна: require('../../assets/audio/bukvi/words/luna.mp3'),
  мальчик: require('../../assets/audio/bukvi/words/malchik.mp3'),
  мама: require('../../assets/audio/bukvi/words/mama.mp3'),
  машина: require('../../assets/audio/bukvi/words/mashina.mp3'),
  моет: require('../../assets/audio/bukvi/words/moet.mp3'),
  молоко: require('../../assets/audio/bukvi/words/moloko.mp3'),
  море: require('../../assets/audio/bukvi/words/more.mp3'),
  морковь: require('../../assets/audio/bukvi/words/morkov.mp3'),
  мяч: require('../../assets/audio/bukvi/words/myach.mp3'),
  мышку: require('../../assets/audio/bukvi/words/myshku.mp3'),
  нос: require('../../assets/audio/bukvi/words/nos.mp3'),
  обезьяна: require('../../assets/audio/bukvi/words/obezyana.mp3'),
  окно: require('../../assets/audio/bukvi/words/okno.mp3'),
  оля: require('../../assets/audio/bukvi/words/olya.mp3'),
  орех: require('../../assets/audio/bukvi/words/oreh.mp3'),
  панда: require('../../assets/audio/bukvi/words/panda.mp3'),
  папа: require('../../assets/audio/bukvi/words/papa.mp3'),
  пёс: require('../../assets/audio/bukvi/words/pes.mp3'),
  пьёт: require('../../assets/audio/bukvi/words/pet.mp3'),
  пицца: require('../../assets/audio/bukvi/words/picca.mp3'),
  поёт: require('../../assets/audio/bukvi/words/poet.mp3'),
  поезд: require('../../assets/audio/bukvi/words/poezd.mp3'),
  птица: require('../../assets/audio/bukvi/words/ptica.mp3'),
  рак: require('../../assets/audio/bukvi/words/rak.mp3'),
  раму: require('../../assets/audio/bukvi/words/ramu.mp3'),
  река: require('../../assets/audio/bukvi/words/reka.mp3'),
  рисует: require('../../assets/audio/bukvi/words/risuet.mp3'),
  робот: require('../../assets/audio/bukvi/words/robot.mp3'),
  роза: require('../../assets/audio/bukvi/words/roza.mp3'),
  рыбу: require('../../assets/audio/bukvi/words/rybu.mp3'),
  шарф: require('../../assets/audio/bukvi/words/sharf.mp3'),
  шарик: require('../../assets/audio/bukvi/words/sharik.mp3'),
  щенок: require('../../assets/audio/bukvi/words/shenok.mp3'),
  шоколад: require('../../assets/audio/bukvi/words/shokolad.mp3'),
  снег: require('../../assets/audio/bukvi/words/sneg.mp3'),
  солнце: require('../../assets/audio/bukvi/words/solnce.mp3'),
  спит: require('../../assets/audio/bukvi/words/spit.mp3'),
  стул: require('../../assets/audio/bukvi/words/stul.mp3'),
  суп: require('../../assets/audio/bukvi/words/sup.mp3'),
  светит: require('../../assets/audio/bukvi/words/svetit.mp3'),
  телефон: require('../../assets/audio/bukvi/words/telefon.mp3'),
  трава: require('../../assets/audio/bukvi/words/trava.mp3'),
  тучи: require('../../assets/audio/bukvi/words/tuchi.mp3'),
  ухо: require('../../assets/audio/bukvi/words/uho.mp3'),
  утка: require('../../assets/audio/bukvi/words/utka.mp3'),
  варит: require('../../assets/audio/bukvi/words/varit.mp3'),
  вместе: require('../../assets/audio/bukvi/words/vmeste.mp3'),
  вода: require('../../assets/audio/bukvi/words/voda.mp3'),
  ворона: require('../../assets/audio/bukvi/words/vorona.mp3'),
  вяжет: require('../../assets/audio/bukvi/words/vyajet.mp3'),
  ягода: require('../../assets/audio/bukvi/words/yagoda.mp3'),
  'йо-йо': require('../../assets/audio/bukvi/words/yoyo.mp3'),
  зима: require('../../assets/audio/bukvi/words/zima.mp3'),
  зонтик: require('../../assets/audio/bukvi/words/zontik.mp3'),
  звезда: require('../../assets/audio/bukvi/words/zvezda.mp3'),

  // Набор 2026-11-03 (волна 2 «Мемори», 15 слов пула EMOJI_POOL, перечень -
  // чат-отчёт «НУЖНО ЗАПИСАТЬ»): файлы владельца пришли в корень bukvi/,
  // перемещены в words/; mishka2.mp3 - «мишка» (медвежонок 🐻), т.к.
  // mishka.mp3 уже занят словом «мышка» 🐭 (разовое решение владельца в чате).
  мишка: require('../../assets/audio/bukvi/words/mishka2.mp3'),
  свинка: require('../../assets/audio/bukvi/words/svinka.mp3'),
  мартышка: require('../../assets/audio/bukvi/words/martyshka.mp3'),
  клубника: require('../../assets/audio/bukvi/words/klubnika.mp3'),
  апельсин: require('../../assets/audio/bukvi/words/apelsin.mp3'),
  вишня: require('../../assets/audio/bukvi/words/vishnya.mp3'),
  персик: require('../../assets/audio/bukvi/words/persik.mp3'),
  киви: require('../../assets/audio/bukvi/words/kivi.mp3'),
  тюльпан: require('../../assets/audio/bukvi/words/tyulpan.mp3'),
  радуга: require('../../assets/audio/bukvi/words/raduga.mp3'),
  автобус: require('../../assets/audio/bukvi/words/avtobus.mp3'),
  такси: require('../../assets/audio/bukvi/words/taksi.mp3'),
  паровоз: require('../../assets/audio/bukvi/words/paravoz.mp3'),
  парусник: require('../../assets/audio/bukvi/words/parusnik.mp3'),
  мотоцикл: require('../../assets/audio/bukvi/words/motocikl.mp3'),

  // Набор 2026-11-03 (волна build-word): 6 слов пула «Собери слово», которых
  // не было в карте (перечень - docs/build-word-audit-2026-11-03.md §2.2 -
  // теперь покрытие пулов build-word полное: 89/89). Файлы владельца пришли
  // в корень bukvi/, перемещены в words/ (как набор «Мемори» выше).
  ложка: require('../../assets/audio/bukvi/words/lozhka.mp3'),
  чашка: require('../../assets/audio/bukvi/words/chashka.mp3'),
  пчела: require('../../assets/audio/bukvi/words/pchela.mp3'),
  кролик: require('../../assets/audio/bukvi/words/krolik.mp3'),
  лягушка: require('../../assets/audio/bukvi/words/lyagushka.mp3'),
  подарок: require('../../assets/audio/bukvi/words/podarok.mp3'),

  // Набор 2026-12-15 (волна «Ребусы»): слова-элементы и ответы пула
  // data/rebuses.ts, которых не было в карте. Файлы владельца пришли в
  // temp/, пережаты в 96 кбит/с mono (как весь набор) и положены в words/.
  // Питч/громкость не трогаем (правило 5: записи играют volume 1 / rate 1).
  ёж: require('../../assets/audio/bukvi/words/ezh.mp3'),
  котик: require('../../assets/audio/bukvi/words/kotik.mp3'),
  тортик: require('../../assets/audio/bukvi/words/tortik.mp3'),
  мячик: require('../../assets/audio/bukvi/words/myachik.mp3'),
  сырок: require('../../assets/audio/bukvi/words/syrok.mp3'),
  грибок: require('../../assets/audio/bukvi/words/gribok.mp3'),
  китёнок: require('../../assets/audio/bukvi/words/kitenok.mp3'),
  котёнок: require('../../assets/audio/bukvi/words/kotenok.mp3'),
  слонёнок: require('../../assets/audio/bukvi/words/slonenok.mp3'),
  тигрёнок: require('../../assets/audio/bukvi/words/tigrenok.mp3'),
  жуки: require('../../assets/audio/bukvi/words/juki.mp3'),
  грибы: require('../../assets/audio/bukvi/words/griby.mp3'),
  рыбак: require('../../assets/audio/bukvi/words/rybak.mp3'),
  домик: require('../../assets/audio/bukvi/words/domik.mp3'),
  сырник: require('../../assets/audio/bukvi/words/syrnik.mp3'),
  // Набор 2026-12-23 (логопедия: 102 новых слова, пережаты из temp 96 кбит/с mono):
  атом: require('../../assets/audio/bukvi/words/atom.mp3'),
  бант: require('../../assets/audio/bukvi/words/bant.mp3'),
  беда: require('../../assets/audio/bukvi/words/beda.mp3'),
  бочки: require('../../assets/audio/bukvi/words/bochki.mp3'),
  брюки: require('../../assets/audio/bukvi/words/bryuki.mp3'),
  бусы: require('../../assets/audio/bukvi/words/busy.mp3'),
  ведро: require('../../assets/audio/bukvi/words/vedro.mp3'),
  ветер: require('../../assets/audio/bukvi/words/veter.mp3'),
  гитара: require('../../assets/audio/bukvi/words/gitara.mp3'),
  глаз: require('../../assets/audio/bukvi/words/glaz.mp3'),
  гол: require('../../assets/audio/bukvi/words/gol.mp3'),
  гроза: require('../../assets/audio/bukvi/words/groza.mp3'),
  грот: require('../../assets/audio/bukvi/words/grot.mp3'),
  диван: require('../../assets/audio/bukvi/words/divan.mp3'),
  дочки: require('../../assets/audio/bukvi/words/dochki.mp3'),
  дуэт: require('../../assets/audio/bukvi/words/duet.mp3'),
  жара: require('../../assets/audio/bukvi/words/zhara.mp3'),
  зайка: require('../../assets/audio/bukvi/words/zajka.mp3'),
  зрачок: require('../../assets/audio/bukvi/words/zrachok.mp3'),
  изюм: require('../../assets/audio/bukvi/words/izyum.mp3'),
  ирис: require('../../assets/audio/bukvi/words/iris.mp3'),
  какаду: require('../../assets/audio/bukvi/words/kakadu.mp3'),
  карандаш: require('../../assets/audio/bukvi/words/karandash.mp3'),
  кеды: require('../../assets/audio/bukvi/words/kedy.mp3'),
  клён: require('../../assets/audio/bukvi/words/klyon.mp3'),
  клещ: require('../../assets/audio/bukvi/words/kleshch.mp3'),
  ключ: require('../../assets/audio/bukvi/words/klyuch.mp3'),
  комар: require('../../assets/audio/bukvi/words/komar.mp3'),
  коса: require('../../assets/audio/bukvi/words/kosa.mp3'),
  кофта: require('../../assets/audio/bukvi/words/kofta.mp3'),
  кочки: require('../../assets/audio/bukvi/words/kochki.mp3'),
  крот: require('../../assets/audio/bukvi/words/krot.mp3'),
  лёд: require('../../assets/audio/bukvi/words/lyod.mp3'),
  лужа: require('../../assets/audio/bukvi/words/luzha.mp3'),
  люстра: require('../../assets/audio/bukvi/words/lyustra.mp3'),
  лямка: require('../../assets/audio/bukvi/words/lyamka.mp3'),
  майка: require('../../assets/audio/bukvi/words/majka.mp3'),
  мак: require('../../assets/audio/bukvi/words/mak.mp3'),
  марка: require('../../assets/audio/bukvi/words/marka.mp3'),
  мёд: require('../../assets/audio/bukvi/words/myod.mp3'),
  мель: require('../../assets/audio/bukvi/words/mel.mp3'),
  миска: require('../../assets/audio/bukvi/words/miska.mp3'),
  моряк: require('../../assets/audio/bukvi/words/moryak.mp3'),
  муж: require('../../assets/audio/bukvi/words/muzh.mp3'),
  муравей: require('../../assets/audio/bukvi/words/muravej.mp3'),
  муха: require('../../assets/audio/bukvi/words/mukha.mp3'),
  мухи: require('../../assets/audio/bukvi/words/mukhi.mp3'),
  нива: require('../../assets/audio/bukvi/words/niva.mp3'),
  нить: require('../../assets/audio/bukvi/words/nit.mp3'),
  ноги: require('../../assets/audio/bukvi/words/nogi.mp3'),
  овца: require('../../assets/audio/bukvi/words/ovtsa.mp3'),
  огурец: require('../../assets/audio/bukvi/words/ogurets.mp3'),
  омар: require('../../assets/audio/bukvi/words/omar.mp3'),
  орёл: require('../../assets/audio/bukvi/words/oryol.mp3'),
  орехи: require('../../assets/audio/bukvi/words/orekhi.mp3'),
  оса: require('../../assets/audio/bukvi/words/osa.mp3'),
  ось: require('../../assets/audio/bukvi/words/os.mp3'),
  палец: require('../../assets/audio/bukvi/words/palets.mp3'),
  пара: require('../../assets/audio/bukvi/words/para.mp3'),
  плащ: require('../../assets/audio/bukvi/words/plashch.mp3'),
  плуг: require('../../assets/audio/bukvi/words/plug.mp3'),
  порт: require('../../assets/audio/bukvi/words/port.mp3'),
  почки: require('../../assets/audio/bukvi/words/pochki.mp3'),
  поэт: require('../../assets/audio/bukvi/words/poet2.mp3'),
  путник: require('../../assets/audio/bukvi/words/putnik.mp3'),
  рачок: require('../../assets/audio/bukvi/words/rachok.mp3'),
  ролик: require('../../assets/audio/bukvi/words/rolik.mp3'),
  роса: require('../../assets/audio/bukvi/words/rosa.mp3'),
  рот: require('../../assets/audio/bukvi/words/rot.mp3'),
  роща: require('../../assets/audio/bukvi/words/roshcha.mp3'),
  село: require('../../assets/audio/bukvi/words/selo.mp3'),
  сено: require('../../assets/audio/bukvi/words/seno.mp3'),
  склад: require('../../assets/audio/bukvi/words/sklad.mp3'),
  скот: require('../../assets/audio/bukvi/words/skot.mp3'),
  смех: require('../../assets/audio/bukvi/words/smekh.mp3'),
  спорт: require('../../assets/audio/bukvi/words/sport.mp3'),
  спутник: require('../../assets/audio/bukvi/words/sputnik.mp3'),
  сурок: require('../../assets/audio/bukvi/words/surok.mp3'),
  сцена: require('../../assets/audio/bukvi/words/stsena.mp3'),
  том: require('../../assets/audio/bukvi/words/tom.mp3'),
  точки: require('../../assets/audio/bukvi/words/tochki.mp3'),
  тыква: require('../../assets/audio/bukvi/words/tykva.mp3'),
  угол: require('../../assets/audio/bukvi/words/ugol.mp3'),
  улица: require('../../assets/audio/bukvi/words/ulitsa.mp3'),
  урок: require('../../assets/audio/bukvi/words/urok.mp3'),
  усы: require('../../assets/audio/bukvi/words/usy.mp3'),
  уха: require('../../assets/audio/bukvi/words/ukha.mp3'),
  фара: require('../../assets/audio/bukvi/words/fara.mp3'),
  фиалка: require('../../assets/audio/bukvi/words/fialka.mp3'),
  филин: require('../../assets/audio/bukvi/words/filin.mp3'),
  фрак: require('../../assets/audio/bukvi/words/frak.mp3'),
  хлев: require('../../assets/audio/bukvi/words/khlev.mp3'),
  цель: require('../../assets/audio/bukvi/words/tsel.mp3'),
  цена: require('../../assets/audio/bukvi/words/tsena.mp3'),
  шпион: require('../../assets/audio/bukvi/words/shpion.mp3'),
  шутка: require('../../assets/audio/bukvi/words/shutka.mp3'),
  щель: require('../../assets/audio/bukvi/words/shchel.mp3'),
  экран: require('../../assets/audio/bukvi/words/ekran.mp3'),
  эхо: require('../../assets/audio/bukvi/words/ekho.mp3'),
  яма: require('../../assets/audio/bukvi/words/yama.mp3'),
  ямка: require('../../assets/audio/bukvi/words/yamka.mp3'),
  ящик: require('../../assets/audio/bukvi/words/yashchik.mp3'),
  // Набор 2026-12-23: уже лежали в words/, но не были подключены (логопедия).
  ара: require('../../assets/audio/bukvi/words/ara.mp3'),
  арка: require('../../assets/audio/bukvi/words/arka.mp3'),
  бизон: require('../../assets/audio/bukvi/words/bizon.mp3'),
  ваза: require('../../assets/audio/bukvi/words/vaza.mp3'),
  варежки: require('../../assets/audio/bukvi/words/varezhki.mp3'),
  ворота: require('../../assets/audio/bukvi/words/vorota.mp3'),
  горка: require('../../assets/audio/bukvi/words/gorka.mp3'),
  город: require('../../assets/audio/bukvi/words/gorod.mp3'),
  горы: require('../../assets/audio/bukvi/words/gory.mp3'),
  депо: require('../../assets/audio/bukvi/words/depo.mp3'),
  дыня: require('../../assets/audio/bukvi/words/dynya.mp3'),
  забор: require('../../assets/audio/bukvi/words/zabor.mp3'),
  игра: require('../../assets/audio/bukvi/words/igra.mp3'),
  избушка: require('../../assets/audio/bukvi/words/izbushka.mp3'),
  йод: require('../../assets/audio/bukvi/words/yod.mp3'),
  клад: require('../../assets/audio/bukvi/words/klad.mp3'),
  книга: require('../../assets/audio/bukvi/words/kniga.mp3'),
  колесо: require('../../assets/audio/bukvi/words/koleso.mp3'),
  колосок: require('../../assets/audio/bukvi/words/kolosok.mp3'),
  кран: require('../../assets/audio/bukvi/words/kran.mp3'),
  крыша: require('../../assets/audio/bukvi/words/krysha.mp3'),
  лампа: require('../../assets/audio/bukvi/words/lampa.mp3'),
  ласты: require('../../assets/audio/bukvi/words/lasty.mp3'),
  лён: require('../../assets/audio/bukvi/words/lyon.mp3'),
  лещ: require('../../assets/audio/bukvi/words/lesh.mp3'),
  лодка: require('../../assets/audio/bukvi/words/lodka.mp3'),
  лопата: require('../../assets/audio/bukvi/words/lopata.mp3'),
  лошадь: require('../../assets/audio/bukvi/words/loshad.mp3'),
  луг: require('../../assets/audio/bukvi/words/lug.mp3'),
  лупа: require('../../assets/audio/bukvi/words/lupa.mp3'),
  лыжи: require('../../assets/audio/bukvi/words/lyzhi.mp3'),
  мех: require('../../assets/audio/bukvi/words/meh.mp3'),
  огород: require('../../assets/audio/bukvi/words/ogorod.mp3'),
  очки: require('../../assets/audio/bukvi/words/ochki.mp3'),
  пальто: require('../../assets/audio/bukvi/words/palto.mp3'),
  перо: require('../../assets/audio/bukvi/words/pero.mp3'),
  пион: require('../../assets/audio/bukvi/words/pion.mp3'),
  пирог: require('../../assets/audio/bukvi/words/pirog.mp3'),
  письмо: require('../../assets/audio/bukvi/words/pismo.mp3'),
  поле: require('../../assets/audio/bukvi/words/pole.mp3'),
  пони: require('../../assets/audio/bukvi/words/poni.mp3'),
  пылесос: require('../../assets/audio/bukvi/words/pylesos.mp3'),
  ракушка: require('../../assets/audio/bukvi/words/rakushka.mp3'),
  рис: require('../../assets/audio/bukvi/words/ris.mp3'),
  рубашка: require('../../assets/audio/bukvi/words/rubashka.mp3'),
  рука: require('../../assets/audio/bukvi/words/ruka.mp3'),
  рысь: require('../../assets/audio/bukvi/words/rys.mp3'),
  самовар: require('../../assets/audio/bukvi/words/samovar.mp3'),
  санки: require('../../assets/audio/bukvi/words/sanki.mp3'),
  сапоги: require('../../assets/audio/bukvi/words/sapogi.mp3'),
  свеча: require('../../assets/audio/bukvi/words/svecha.mp3'),
  сок: require('../../assets/audio/bukvi/words/sok.mp3'),
  соль: require('../../assets/audio/bukvi/words/sol.mp3'),
  стрекоза: require('../../assets/audio/bukvi/words/strekoza.mp3'),
  сумка: require('../../assets/audio/bukvi/words/sumka.mp3'),
  сундук: require('../../assets/audio/bukvi/words/sunduk.mp3'),
  топор: require('../../assets/audio/bukvi/words/topor.mp3'),
  туча: require('../../assets/audio/bukvi/words/tucha.mp3'),
  уж: require('../../assets/audio/bukvi/words/uzh.mp3'),
  цветы: require('../../assets/audio/bukvi/words/cvety.mp3'),
  шахматы: require('../../assets/audio/bukvi/words/shahmaty.mp3'),
  шина: require('../../assets/audio/bukvi/words/shina.mp3'),
  шип: require('../../assets/audio/bukvi/words/ship.mp3'),
  шкаф: require('../../assets/audio/bukvi/words/shkaf.mp3'),
  шуба: require('../../assets/audio/bukvi/words/shuba.mp3'),
  шут: require('../../assets/audio/bukvi/words/shut.mp3'),
  // Набор 2026-12-23: переиспользованы существующие записи (actions/ и slogi/).
  еда: require('../../assets/audio/actions/eda.mp3'),
  конь: require('../../assets/audio/slogi/kon.mp3'),
  шарики: require('../../assets/audio/actions/shariki.mp3'),
};

/** Есть ли для буквы записанный аудиофайл (иначе - TTS fallback). */
export function hasLetterAudio(letter: string): boolean {
  return letter in LETTER_AUDIO || letter in LETTER_AUDIO_EN;
}

/** Asset-модуль аудио буквы или null, если файла нет. Ключи RU и EN не пересекаются. */
export function getLetterAudio(letter: string): number | null {
  return LETTER_AUDIO[letter] ?? LETTER_AUDIO_EN[letter] ?? null;
}

/** Asset-модуль аудио слова или null, если файла нет. */
export function getWordAudio(word: string): number | null {
  const key = normalizeWordKey(word);
  return WORD_AUDIO[key] ?? WORD_AUDIO_EN[key] ?? null;
}

/**
 * Ключ карты слов: нижний регистр, без случайных пробелов по краям,
 * внутренние пробелы → дефис (имя файла `ice-cream.mp3` при слове
 * «Ice cream» в данных EN; конвенция en-game/letterAudio).
 * `WORD_AUDIO` заполнен ключами из `LETTER_VARIANTS[...].word` - там слова
 * с заглавной буквы («Арбуз»), поэтому нормализация обязательна.
 */
function normalizeWordKey(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Длительности записей букв в мс (источник - ffprobe 2026-10-29, округление
 * вверх до 50 мс; при перегенерации mp3 - обновить).
 * study.tsx ждёт конец записи и только потом говорит/играет слово - раньше
 * бралась константа 700 мс, и на длинных файлах слово накладывалось
 * на имя буквы (старый s.mp3 был 1.61 с, новый - 0.64 с).
 */
export const LETTER_DURATIONS_MS: Record<string, number> = {
  А: 700, // A.mp3 0.653 с
  Б: 800, // b.mp3 0.784
  В: 750, // v.mp3 0.731
  Г: 800, // g.mp3 0.784
  Д: 800, // d.mp3 0.784
  Е: 650, // e.mp3 0.601
  Ё: 700, // yo.mp3 0.679
  Ж: 800, // je.mp3 0.758
  З: 850, // ze.mp3 0.836
  И: 450, // i.mp3 0.444 - самый короткий
  Й: 950, // iii.mp3 0.914
  К: 650, // ka.mp3 0.601
  Л: 700, // l.mp3 0.679
  М: 950, // m.mp3 0.914
  Н: 700, // n.mp3 0.679
  О: 550, // o.mp3 0.522
  П: 700, // pe.mp3 0.679
  Р: 550, // r.mp3 0.522
  С: 700, // s.mp3 0.679
  Т: 550, // t.mp3 0.522
  У: 550, // u.mp3 0.522
  Ф: 550, // f.mp3 0.522
  Х: 700, // kh.mp3 0.679
  Ц: 800, // ts.mp3 0.758
  Ч: 550, // ch.mp3 0.522
  Ш: 700, // sha.mp3 0.679
  Щ: 700, // sh.mp3 0.679
  Ъ: 1350, // tvznak.mp3 1.306 - самый длинный
  Ы: 1150, // iu.mp3 1.120
  Ь: 950, // soft.mp3 0.914
  Э: 700, // eu.mp3 0.650
  Ю: 800, // yu.mp3 0.784
  Я: 700, // ya.mp3 0.653
};

/**
 * Длительности записей СЛОВ в мс (источник - ffprobe: набор 2026-10-29
 * по `bukvi/words/` для `LETTER_VARIANTS`, набор 2026-10-30 для 102 пулов;
 * округление вверх до 50 мс; при перегенерации mp3 - обновить).
 * Ключи - ровно как в `WORD_AUDIO` (слово в нижнем регистре), поэтому можно
 * проверить инвариант `Object.keys(WORD_DURATIONS_MS) === Object.keys(WORD_AUDIO)`.
 * Кто читает: `game.tsx` (запас, пока задание следующего раунда не заговорит)
 * и `missing-letter.tsx` (задержка фразы «Какая буква потерялась?» после слова-награды)
 * - раньше оба считали «на глаз» (1000 мс), и записи длиннее секунды («голубь» 1.36 с,
 * «лев» 1.68 с) обрезало бы первой же фразой.
 */
export const WORD_DURATIONS_MS: Record<string, number> = {
  // 17 записей прежнего набора - значения не менялись (файлы не менялись)
  арбуз: 1100, // arbuz.mp3 1.071
  ананас: 800, // ananas.mp3 0.758
  банан: 700, // banan.mp3 0.679
  бабочка: 1000, // babochka.mp3 0.960
  виноград: 800, // vinograd.mp3 0.758
  волк: 1000, // volk.mp3 0.960
  вертолёт: 1150, // vertolet.mp3 1.120
  воробей: 850, // vorobey.mp3 0.800 (ffprobe 2026-11-27, «Раскраски»)
  гриб: 700, // grib.mp3 0.679
  горилла: 800, // gorrila.mp3 0.758
  голубь: 1450, // golub.mp3 1.411
  дом: 800, // dom.mp3 0.758
  дельфин: 700, // delfin.mp3 0.679
  дерево: 800, // derevo.mp3 0.758
  енот: 700, // enot.mp3 0.679
  единорог: 1100, // edinorog.mp3 1.071
  ёжик: 800, // ejik.mp3 0.758
  ёлка: 700, // elka.mp3 0.679
  // 67 новых записей (набор 2026-10-29)
  жираф: 850, // jiraf.mp3 0.836
  жук: 900, // juk.mp3 0.862
  жаба: 950, // jaba.mp3 0.914
  зебра: 800, // zebra.mp3 0.758
  заяц: 700, // zayaz.mp3 0.679
  змея: 950, // zmeya.mp3 0.914
  индюк: 700, // induk.mp3 0.679
  игрушка: 700, // igrushka.mp3 0.679
  йогурт: 700, // yogurt.mp3 0.679
  йога: 700, // yoga.mp3 0.679
  корова: 1000, // korova.mp3 0.960
  кот: 650, // kot.mp3 0.601
  коала: 700, // koala.mp3 0.679
  лев: 1750, // lev.mp3 1.724 - самая длинная
  лимон: 700, // limon.mp3 0.679
  леопард: 950, // leopard.mp3 0.914
  мышка: 800, // mishka.mp3 0.758
  медведь: 650, // medved.mp3 0.601 - самая короткая
  мороженое: 1150, // morojenoe.mp3 1.120
  носорог: 1350, // nosorog.mp3 1.306
  носки: 700, // noski.mp3 0.679
  ножницы: 1000, // nojnizi.mp3 0.960
  облако: 1000, // oblako.mp3 0.960
  осьминог: 950, // osminog.mp3 0.914
  олень: 950, // olen.mp3 0.914
  пингвин: 950, // pingvin.mp3 0.914
  петух: 700, // petuh.mp3 0.679
  помидор: 1000, // pomidor.mp3 0.960
  рыба: 700, // ryba.mp3 0.679
  ромашка: 1000, // romashka.mp3 0.960
  ракета: 700, // raketa.mp3 0.679
  слон: 850, // slon.mp3 0.836
  сова: 1000, // sova.mp3 0.960
  собака: 950, // sobaka.mp3 0.914
  самолёт: 950, // samolet.mp3 0.914
  тигр: 700, // tiger.mp3 0.679
  торт: 850, // tort.mp3 0.836
  трактор: 950, // traktor.mp3 0.914
  улитка: 850, // ulitka.mp3 0.836
  утёнок: 950, // utenok.mp3 0.914
  фламинго: 1000, // flamingo.mp3 0.960
  фотоаппарат: 1100, // fotoapparat.mp3 1.071
  фонарь: 950, // fonar.mp3 0.914
  хлеб: 800, // hleb.mp3 0.758
  халат: 850, // halat.mp3 0.836
  холодильник: 1100, // holodilnik.mp3 1.071
  цветок: 1000, // cvetok.mp3 0.960
  цыплёнок: 1000, // cyplenok.mp3 0.960
  цирк: 850, // cyrk.mp3 0.836
  часы: 850, // chasy.mp3 0.836
  черепаха: 1000, // cherepaha.mp3 0.960
  чайник: 850, // chainik.mp3 0.836
  шапка: 850, // shapka.mp3 0.836
  шар: 700, // shar.mp3 0.679
  щука: 850, // shuka.mp3 0.836
  щётка: 850, // shetka.mp3 0.836
  подъезд: 850, // podezd.mp3 0.836
  въезд: 950, // vezd.mp3 0.914
  объявление: 1100, // obyavlenie.mp3 1.064
  сыр: 800, // syr.mp3 0.758
  мышь: 800, // mysh.mp3 0.758
  лось: 800, // los.mp3 0.758
  эскимо: 950, // eskomo.mp3 0.914
  экскаватор: 1250, // ekskavator.mp3 1.228
  юбка: 800, // ybka.mp3 0.758
  юла: 800, // yula.mp3 0.758
  яблоко: 950, // yabloko.mp3 0.914
  ящерица: 1100, // yasherica.mp3 1.071

  // 102 новых записи (набор 2026-10-30, ffprobe 2026-10-30, ceil до 50 мс)
  аист: 950, // aist.mp3 0.914
  астра: 800, // astra.mp3 0.758
  бабушка: 1250, // babushka.mp3 1.228
  барабан: 950, // baraban.mp3 0.914
  бежит: 800, // bejit.mp3 0.758
  белка: 700, // belka.mp3 0.679
  брат: 950, // brat.mp3 0.914
  цапля: 1100, // caplya.mp3 1.071
  чай: 700, // chay.mp3 0.679
  чинит: 1000, // chinit.mp3 0.960
  читает: 700, // chitaet.mp3 0.679
  дети: 950, // deti.mp3 0.914
  девочка: 800, // devochka.mp3 0.758
  дождь: 550, // dojd.mp3 0.522
  дома: 700, // doma.mp3 0.679
  дверь: 550, // dver.mp3 0.522
  дятел: 700, // dyatel.mp3 0.679
  ежевика: 950, // ejevika.mp3 0.914
  ель: 700, // el.mp3 0.679
  ест: 800, // est.mp3 0.758
  этаж: 1100, // etaj.mp3 1.071
  флаг: 1000, // flag.mp3 0.960
  футбол: 1000, // futbol.mp3 0.960
  гном: 800, // gnom.mp3 0.758
  гора: 700, // gora.mp3 0.679
  груша: 950, // grusha.mp3 0.914
  хомяк: 950, // homyak.mp3 0.914
  хвост: 800, // hvost.mp3 0.758
  идёт: 650, // idet.mp3 0.601
  играет: 800, // igraet.mp3 0.758
  играют: 700, // igrayut.mp3 0.679
  ива: 800, // iva.mp3 0.758
  картина: 950, // kartina.mp3 0.914
  кит: 650, // kit.mp3 0.601
  книгу: 700, // knigu.mp3 0.679
  коньки: 1100, // konki.mp3 1.071
  кошка: 1000, // koshka.mp3 0.960
  кость: 800, // kost.mp3 0.758
  кота: 650, // kota.mp3 0.601
  коза: 950, // koza.mp3 0.914
  кровать: 1150, // krovat.mp3 1.120
  курица: 950, // kurica.mp3 0.914
  лает: 800, // laet.mp3 0.758
  лес: 700, // les.mp3 0.679
  летит: 950, // letit.mp3 0.914
  лиса: 800, // lisa.mp3 0.758
  ловит: 800, // lovit.mp3 0.758
  луна: 800, // luna.mp3 0.758
  мальчик: 650, // malchik.mp3 0.601
  мама: 700, // mama.mp3 0.679
  машина: 1100, // mashina.mp3 1.071
  моет: 700, // moet.mp3 0.679
  молоко: 1000, // moloko.mp3 0.960
  море: 950, // more.mp3 0.914
  морковь: 1000, // morkov.mp3 0.960
  мяч: 700, // myach.mp3 0.679
  мышку: 650, // myshku.mp3 0.601
  нос: 700, // nos.mp3 0.679
  обезьяна: 1100, // obezyana.mp3 1.071
  окно: 700, // okno.mp3 0.679
  оля: 800, // olya.mp3 0.758
  орех: 700, // oreh.mp3 0.679
  панда: 700, // panda.mp3 0.679
  папа: 950, // papa.mp3 0.914
  пёс: 800, // pes.mp3 0.758
  пьёт: 650, // pet.mp3 0.601
  пицца: 1000, // picca.mp3 0.960
  поёт: 1000, // poet.mp3 0.960
  поезд: 1000, // poezd.mp3 0.960
  птица: 700, // ptica.mp3 0.679
  рак: 700, // rak.mp3 0.679
  раму: 800, // ramu.mp3 0.758
  река: 1450, // reka.mp3 1.411
  рисует: 800, // risuet.mp3 0.758
  робот: 650, // robot.mp3 0.601
  роза: 950, // roza.mp3 0.914
  рыбу: 650, // rybu.mp3 0.601
  шарф: 700, // sharf.mp3 0.679
  шарик: 1000, // sharik.mp3 0.960
  щенок: 950, // shenok.mp3 0.914
  шоколад: 950, // shokolad.mp3 0.914
  снег: 1250, // sneg.mp3 1.228
  солнце: 950, // solnce.mp3 0.914
  спит: 1100, // spit.mp3 1.071
  стул: 1150, // stul.mp3 1.120
  суп: 700, // sup.mp3 0.679
  светит: 800, // svetit.mp3 0.758
  телефон: 800, // telefon.mp3 0.758
  трава: 700, // trava.mp3 0.679
  тучи: 1000, // tuchi.mp3 0.960
  ухо: 700, // uho.mp3 0.679
  утка: 800, // utka.mp3 0.758
  варит: 650, // varit.mp3 0.601
  вместе: 700, // vmeste.mp3 0.679
  вода: 1000, // voda.mp3 0.960
  ворона: 700, // vorona.mp3 0.679
  вяжет: 1100, // vyajet.mp3 1.071
  ягода: 700, // yagoda.mp3 0.679
  'йо-йо': 800, // yoyo.mp3 0.758
  зима: 700, // zima.mp3 0.679
  зонтик: 650, // zontik.mp3 0.601
  звезда: 1100, // zvezda.mp3 1.071

  // Набор 2026-11-03 (волна 2 «Мемори») - ffprobe, округление вверх до 50
  мишка: 850, // mishka2.mp3 0.800
  свинка: 1000, // svinka.mp3 0.960
  мартышка: 1000, // martyshka.mp3 0.960
  клубника: 950, // klubnika.mp3 0.914
  апельсин: 1000, // apelsin.mp3 0.960
  вишня: 850, // vishnya.mp3 0.836
  персик: 1000, // persik.mp3 0.960
  киви: 700, // kivi.mp3 0.679
  тюльпан: 950, // tyulpan.mp3 0.914
  радуга: 850, // raduga.mp3 0.836
  автобус: 1100, // avtobus.mp3 1.071
  такси: 950, // taksi.mp3 0.914
  паровоз: 1000, // paravoz.mp3 0.960
  парусник: 1000, // parusnik.mp3 0.960
  мотоцикл: 1150, // motocikl.mp3 1.120

  // Набор 2026-11-03 (волна build-word) - ffprobe, округление вверх до 50
  ложка: 1000, // lozhka.mp3 0.960
  чашка: 850, // chashka.mp3 0.836
  пчела: 850, // pchela.mp3 0.836
  кролик: 800, // krolik.mp3 0.758
  лягушка: 1000, // lyagushka.mp3 0.960
  подарок: 950, // podarok.mp3 0.914

  // Набор 2026-12-15 (волна «Ребусы», ffprobe, округление до 50 мс)
  ёж: 750, // ezh.mp3
  котик: 900, // kotik.mp3
  тортик: 800, // tortik.mp3
  мячик: 800, // myachik.mp3
  сырок: 1000, // syrok.mp3
  грибок: 900, // gribok.mp3
  китёнок: 900, // kitenok.mp3
  котёнок: 900, // kotenok.mp3
  слонёнок: 1050, // slonenok.mp3
  тигрёнок: 1000, // tigrenok.mp3
  жуки: 800, // juki.mp3
  грибы: 800, // griby.mp3
  рыбак: 800, // rybak.mp3
  домик: 750, // domik.mp3
  сырник: 1000, // syrnik.mp3 (владелец 2026-12-15)
  // Набор 2026-12-23 (логопедия: 102 новых слова, ffprobe после пережима)
  атом: 750, // atom.mp3 0.720
  бант: 900, // bant.mp3 0.880
  беда: 900, // beda.mp3 0.880
  бочки: 800, // bochki.mp3 0.800
  брюки: 800, // bryuki.mp3 0.800
  бусы: 800, // busy.mp3 0.800
  ведро: 900, // vedro.mp3 0.880
  ветер: 1000, // veter.mp3 0.960
  гитара: 800, // gitara.mp3 0.800
  глаз: 800, // glaz.mp3 0.800
  гол: 800, // gol.mp3 0.800
  гроза: 1050, // groza.mp3 1.040
  грот: 900, // grot.mp3 0.880
  диван: 800, // divan.mp3 0.800
  дочки: 800, // dochki.mp3 0.800
  дуэт: 800, // duet.mp3 0.800
  жара: 1000, // zhara.mp3 0.960
  зайка: 800, // zajka.mp3 0.800
  зрачок: 900, // zrachok.mp3 0.880
  изюм: 900, // izyum.mp3 0.880
  ирис: 800, // iris.mp3 0.800
  какаду: 1000, // kakadu.mp3 0.960
  карандаш: 1000, // karandash.mp3 0.960
  кеды: 650, // kedy.mp3 0.640
  клён: 750, // klyon.mp3 0.720
  клещ: 900, // kleshch.mp3 0.880
  ключ: 650, // klyuch.mp3 0.640
  комар: 750, // komar.mp3 0.720
  коса: 900, // kosa.mp3 0.880
  кофта: 750, // kofta.mp3 0.720
  кочки: 800, // kochki.mp3 0.800
  крот: 800, // krot.mp3 0.800
  лёд: 900, // lyod.mp3 0.880
  лужа: 900, // luzha.mp3 0.880
  люстра: 900, // lyustra.mp3 0.880
  лямка: 800, // lyamka.mp3 0.800
  майка: 800, // majka.mp3 0.800
  мак: 800, // mak.mp3 0.800
  марка: 750, // marka.mp3 0.720
  мёд: 750, // myod.mp3 0.720
  мель: 800, // mel.mp3 0.800
  миска: 800, // miska.mp3 0.800
  моряк: 800, // moryak.mp3 0.800
  муж: 900, // muzh.mp3 0.880
  муравей: 900, // muravej.mp3 0.880
  муха: 900, // mukha.mp3 0.880
  мухи: 750, // mukhi.mp3 0.720
  нива: 750, // niva.mp3 0.720
  нить: 800, // nit.mp3 0.800
  ноги: 750, // nogi.mp3 0.720
  овца: 1000, // ovtsa.mp3 0.960
  огурец: 900, // ogurets.mp3 0.880
  омар: 750, // omar.mp3 0.720
  орёл: 750, // oryol.mp3 0.720
  орехи: 800, // orekhi.mp3 0.800
  оса: 750, // osa.mp3 0.720
  ось: 600, // os.mp3 0.560
  палец: 900, // palets.mp3 0.880
  пара: 650, // para.mp3 0.640
  плащ: 800, // plashch.mp3 0.800
  плуг: 750, // plug.mp3 0.720
  порт: 650, // port.mp3 0.640
  почки: 800, // pochki.mp3 0.800
  поэт: 800, // poet2.mp3 0.800
  путник: 1000, // putnik.mp3 0.960
  рачок: 800, // rachok.mp3 0.800
  ролик: 750, // rolik.mp3 0.720
  роса: 900, // rosa.mp3 0.880
  рот: 800, // rot.mp3 0.800
  роща: 800, // roshcha.mp3 0.800
  село: 800, // selo.mp3 0.800
  сено: 900, // seno.mp3 0.880
  склад: 800, // sklad.mp3 0.800
  скот: 1000, // skot.mp3 0.960
  смех: 900, // smekh.mp3 0.880
  спорт: 800, // sport.mp3 0.800
  спутник: 900, // sputnik.mp3 0.880
  сурок: 800, // surok.mp3 0.800
  сцена: 1050, // stsena.mp3 1.040
  том: 600, // tom.mp3 0.560
  точки: 750, // tochki.mp3 0.720
  тыква: 900, // tykva.mp3 0.880
  угол: 800, // ugol.mp3 0.800
  улица: 900, // ulitsa.mp3 0.880
  урок: 900, // urok.mp3 0.880
  усы: 750, // usy.mp3 0.720
  уха: 900, // ukha.mp3 0.880
  фара: 900, // fara.mp3 0.880
  фиалка: 900, // fialka.mp3 0.880
  филин: 800, // filin.mp3 0.800
  фрак: 750, // frak.mp3 0.720
  хлев: 900, // khlev.mp3 0.880
  цель: 800, // tsel.mp3 0.800
  цена: 800, // tsena.mp3 0.800
  шпион: 900, // shpion.mp3 0.880
  шутка: 750, // shutka.mp3 0.720
  щель: 800, // shchel.mp3 0.800
  экран: 750, // ekran.mp3 0.720
  эхо: 800, // ekho.mp3 0.800
  яма: 750, // yama.mp3 0.720
  ямка: 800, // yamka.mp3 0.800
  ящик: 800, // yashchik.mp3 0.800
  // Набор 2026-12-23: подключённые готовые файлы (ffprobe 2026-12-23)
  ара: 750, // ara.mp3 0.720
  арка: 750, // arka.mp3 0.720
  бизон: 900, // bizon.mp3 0.880
  ваза: 750, // vaza.mp3 0.720
  варежки: 1000, // varezhki.mp3 0.960
  ворота: 900, // vorota.mp3 0.880
  горка: 900, // gorka.mp3 0.880
  город: 900, // gorod.mp3 0.880
  горы: 750, // gory.mp3 0.720
  депо: 750, // depo.mp3 0.720
  дыня: 750, // dynya.mp3 0.720
  забор: 800, // zabor.mp3 0.800
  игра: 750, // igra.mp3 0.720
  избушка: 1150, // izbushka.mp3 1.120
  йод: 650, // yod.mp3 0.640
  клад: 650, // klad.mp3 0.640
  книга: 900, // kniga.mp3 0.880
  колесо: 800, // koleso.mp3 0.800
  колосок: 900, // kolosok.mp3 0.880
  кран: 800, // kran.mp3 0.800
  крыша: 750, // krysha.mp3 0.720
  лампа: 800, // lampa.mp3 0.800
  ласты: 800, // lasty.mp3 0.800
  лён: 750, // lyon.mp3 0.720
  лещ: 1000, // lesh.mp3 0.960
  лодка: 1000, // lodka.mp3 0.960
  лопата: 900, // lopata.mp3 0.880
  лошадь: 800, // loshad.mp3 0.800
  луг: 800, // lug.mp3 0.800
  лупа: 750, // lupa.mp3 0.720
  лыжи: 800, // lyzhi.mp3 0.800
  мех: 750, // meh.mp3 0.720
  огород: 800, // ogorod.mp3 0.800
  очки: 750, // ochki.mp3 0.720
  пальто: 750, // palto.mp3 0.720
  перо: 750, // pero.mp3 0.720
  пион: 900, // pion.mp3 0.880
  пирог: 750, // pirog.mp3 0.720
  письмо: 800, // pismo.mp3 0.800
  поле: 800, // pole.mp3 0.800
  пони: 750, // poni.mp3 0.720
  пылесос: 1050, // pylesos.mp3 1.040
  ракушка: 900, // rakushka.mp3 0.880
  рис: 750, // ris.mp3 0.720
  рубашка: 1000, // rubashka.mp3 0.960
  рука: 750, // ruka.mp3 0.720
  рысь: 900, // rys.mp3 0.880
  самовар: 900, // samovar.mp3 0.880
  санки: 900, // sanki.mp3 0.880
  сапоги: 900, // sapogi.mp3 0.880
  свеча: 900, // svecha.mp3 0.880
  сок: 800, // sok.mp3 0.800
  соль: 750, // sol.mp3 0.720
  стрекоза: 1000, // strekoza.mp3 0.960
  сумка: 800, // sumka.mp3 0.800
  сундук: 900, // sunduk.mp3 0.880
  топор: 900, // topor.mp3 0.880
  туча: 750, // tucha.mp3 0.720
  уж: 900, // uzh.mp3 0.880
  цветы: 800, // cvety.mp3 0.800
  шахматы: 900, // shahmaty.mp3 0.880
  шина: 800, // shina.mp3 0.800
  шип: 900, // ship.mp3 0.880
  шкаф: 800, // shkaf.mp3 0.800
  шуба: 750, // shuba.mp3 0.720
  шут: 800, // shut.mp3 0.800
  // Набор 2026-12-23: переиспользованные записи (ffprobe 2026-12-23)
  еда: 750, // eda.mp3 0.720
  конь: 650, // kon.mp3 0.640
  шарики: 900, // shariki.mp3 0.880
};

/** Длительность записи слова в мс или null - записи нет, caller говорит TTS.
 *  RU и EN карты: ключи не пересекаются (кириллица против латиницы). */
export function getWordDuration(word: string): number | null {
  const key = normalizeWordKey(word);
  const ms = WORD_DURATIONS_MS[key] ?? EN_WORD_DURATIONS_MS[key];
  return typeof ms === 'number' ? ms : null;
}

/** Длительность записи буквы в мс или null - записи нет (RU и EN карты). */
export function getLetterDuration(letter: string): number | null {
  const ms = LETTER_DURATIONS_MS[letter] ?? EN_LETTER_DURATIONS_MS[letter];
  return typeof ms === 'number' ? ms : null;
}
