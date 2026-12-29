import { playSpeech, stopSpeech } from './audioEngine';

// Letter pronunciations (Bukvosha voiceover) keyed by letter.
const LETTER_AUDIO: Record<string, number> = {
  'А': require('../../assets/audio/bukvi/A.mp3'),
  'Б': require('../../assets/audio/bukvi/b.mp3'),
  'В': require('../../assets/audio/bukvi/v.mp3'),
  'Г': require('../../assets/audio/bukvi/g.mp3'),
  'Д': require('../../assets/audio/bukvi/d.mp3'),
  'Е': require('../../assets/audio/bukvi/e.mp3'),
  'Ё': require('../../assets/audio/bukvi/yo.mp3'),
  'Ж': require('../../assets/audio/bukvi/je.mp3'),
  'З': require('../../assets/audio/bukvi/ze.mp3'),
  'И': require('../../assets/audio/bukvi/i.mp3'),
  'Й': require('../../assets/audio/bukvi/iii.mp3'),
  'К': require('../../assets/audio/bukvi/ka.mp3'),
  'Л': require('../../assets/audio/bukvi/l.mp3'),
  'М': require('../../assets/audio/bukvi/m.mp3'),
  'Н': require('../../assets/audio/bukvi/n.mp3'),
  'О': require('../../assets/audio/bukvi/o.mp3'),
  'П': require('../../assets/audio/bukvi/pe.mp3'),
  'Р': require('../../assets/audio/bukvi/r.mp3'),
  'С': require('../../assets/audio/bukvi/s.mp3'),
  'Т': require('../../assets/audio/bukvi/t.mp3'),
  'У': require('../../assets/audio/bukvi/u.mp3'),
  'Ф': require('../../assets/audio/bukvi/f.mp3'),
  'Х': require('../../assets/audio/bukvi/kh.mp3'),
  'Ц': require('../../assets/audio/bukvi/ts.mp3'),
  'Ч': require('../../assets/audio/bukvi/ch.mp3'),
  'Ш': require('../../assets/audio/bukvi/sha.mp3'),
  'Щ': require('../../assets/audio/bukvi/sh.mp3'),
  'Ы': require('../../assets/audio/bukvi/iu.mp3'),
  'Ь': require('../../assets/audio/bukvi/soft.mp3'),
  'Ъ': require('../../assets/audio/bukvi/tvznak.mp3'),
  'Э': require('../../assets/audio/bukvi/eu.mp3'),
  'Ю': require('../../assets/audio/bukvi/yu.mp3'),
  'Я': require('../../assets/audio/bukvi/ya.mp3'),
};

// Word pronunciations keyed by level slug.
const WORD_AUDIO: Record<string, number> = {
  a: require('../../assets/audio/words/arbuz.mp3'),
  b: require('../../assets/audio/words/babochka.mp3'),
  v: require('../../assets/audio/words/vorobey.mp3'),
  g: require('../../assets/audio/words/grib.mp3'),
  d: require('../../assets/audio/words/dom.mp3'),
  e: require('../../assets/audio/words/enot.mp3'),
  yo: require('../../assets/audio/words/ejik.mp3'),
  zh: require('../../assets/audio/words/juk.mp3'),
  z: require('../../assets/audio/words/zayaz.mp3'),
  i: require('../../assets/audio/words/induk.mp3'),
  j: require('../../assets/audio/words/yogurt.mp3'),
  k: require('../../assets/audio/words/kot.mp3'),
  l: require('../../assets/audio/words/lev.mp3'),
  m: require('../../assets/audio/words/mishka.mp3'),
  n: require('../../assets/audio/words/nosorog.mp3'),
  o: require('../../assets/audio/words/oblako.mp3'),
  p: require('../../assets/audio/words/pingvin.mp3'),
  r: require('../../assets/audio/words/ryba.mp3'),
  s: require('../../assets/audio/words/solnce.mp3'),
  t: require('../../assets/audio/words/tiger.mp3'),
  u: require('../../assets/audio/words/ulitka.mp3'),
  f: require('../../assets/audio/words/flag.mp3'),
  kh: require('../../assets/audio/words/homyak.mp3'),
  ts: require('../../assets/audio/words/cyplenok.mp3'),
  ch: require('../../assets/audio/words/cherepaha.mp3'),
  sh: require('../../assets/audio/words/shariki.mp3'),
  shch: require('../../assets/audio/words/shenok.mp3'),
  eh: require('../../assets/audio/words/eskomo.mp3'),
  yu: require('../../assets/audio/words/yula.mp3'),
  ya: require('../../assets/audio/words/yabloko.mp3'),
};

const PRAISE_AUDIO = require('../../assets/audio/actions/molodec.mp3');

// ─── «Словарный лабиринт» ────────────────────────────────
// Записи слов и предложений второго режима (assets/audio/run/):
// слова - голос азбуки (bukvi/words), предложения - готовые фразы
// (sentences/). Ключ слова - слово заглавными (как в данных уровня),
// ключ предложения - id (как в RUN_SENTENCES).
const RUN_WORD_AUDIO: Record<string, number> = {
  'БАБУШКА': require('../../assets/audio/run/words/babushka.mp3'),
  'БЕЖИТ': require('../../assets/audio/run/words/bejit.mp3'),
  'БРАТ': require('../../assets/audio/run/words/brat.mp3'),
  'ВАРИТ': require('../../assets/audio/run/words/varit.mp3'),
  'ВМЕСТЕ': require('../../assets/audio/run/words/vmeste.mp3'),
  'ВЯЖЕТ': require('../../assets/audio/run/words/vyajet.mp3'),
  'ДЕВОЧКА': require('../../assets/audio/run/words/devochka.mp3'),
  'ДЕТИ': require('../../assets/audio/run/words/deti.mp3'),
  'ДОЖДЬ': require('../../assets/audio/run/words/dojd.mp3'),
  'ДОМ': require('../../assets/audio/run/words/dom.mp3'),
  'ДОМА': require('../../assets/audio/run/words/doma.mp3'),
  'ЕСТ': require('../../assets/audio/run/words/est.mp3'),
  'ИГРАЕТ': require('../../assets/audio/run/words/igraet.mp3'),
  'ИГРАЮТ': require('../../assets/audio/run/words/igrayut.mp3'),
  'ИДЁТ': require('../../assets/audio/run/words/idet.mp3'),
  'КНИГУ': require('../../assets/audio/run/words/knigu.mp3'),
  'КОСТЬ': require('../../assets/audio/run/words/kost.mp3'),
  'КОТ': require('../../assets/audio/run/words/kot.mp3'),
  'КОТА': require('../../assets/audio/run/words/kota.mp3'),
  'КОШКА': require('../../assets/audio/run/words/koshka.mp3'),
  'ЛАЕТ': require('../../assets/audio/run/words/laet.mp3'),
  'ЛЕТИТ': require('../../assets/audio/run/words/letit.mp3'),
  'ЛОВИТ': require('../../assets/audio/run/words/lovit.mp3'),
  'МАЛЬЧИК': require('../../assets/audio/run/words/malchik.mp3'),
  'МАМА': require('../../assets/audio/run/words/mama.mp3'),
  'МОЕТ': require('../../assets/audio/run/words/moet.mp3'),
  'МОЛОКО': require('../../assets/audio/run/words/moloko.mp3'),
  'МЫШКА': require('../../assets/audio/run/words/mishka.mp3'),
  'МЫШКУ': require('../../assets/audio/run/words/myshku.mp3'),
  'ОЛЯ': require('../../assets/audio/run/words/olya.mp3'),
  'ПАПА': require('../../assets/audio/run/words/papa.mp3'),
  'ПОЁТ': require('../../assets/audio/run/words/poet.mp3'),
  'ПТИЦА': require('../../assets/audio/run/words/ptica.mp3'),
  'ПЬЁТ': require('../../assets/audio/run/words/pet.mp3'),
  'РАМУ': require('../../assets/audio/run/words/ramu.mp3'),
  'РИСУЕТ': require('../../assets/audio/run/words/risuet.mp3'),
  'РЫБУ': require('../../assets/audio/run/words/rybu.mp3'),
  'СВЕТИТ': require('../../assets/audio/run/words/svetit.mp3'),
  'СОБАКА': require('../../assets/audio/run/words/sobaka.mp3'),
  'СОЛНЦЕ': require('../../assets/audio/run/words/solnce.mp3'),
  'СПИТ': require('../../assets/audio/run/words/spit.mp3'),
  'СТУЛ': require('../../assets/audio/run/words/stul.mp3'),
  'СУП': require('../../assets/audio/run/words/sup.mp3'),
  'СЫР': require('../../assets/audio/run/words/syr.mp3'),
  'ХЛЕБ': require('../../assets/audio/run/words/hleb.mp3'),
  'ЧИНИТ': require('../../assets/audio/run/words/chinit.mp3'),
  'ЧИТАЕТ': require('../../assets/audio/run/words/chitaet.mp3'),
  'ШАРФ': require('../../assets/audio/run/words/sharf.mp3'),
  'ЯБЛОКО': require('../../assets/audio/run/words/yabloko.mp3'),
};

const RUN_SENTENCE_AUDIO: Record<string, number> = {
  'kot-spit': require('../../assets/audio/run/sentences/kot_spit.mp3'),
  'mama-doma': require('../../assets/audio/run/sentences/mama_doma.mp3'),
  'papa-est': require('../../assets/audio/run/sentences/papa_est.mp3'),
  'sobaka-laet': require('../../assets/audio/run/sentences/sobaka_laet.mp3'),
  'ptica-letit': require('../../assets/audio/run/sentences/ptica_letit.mp3'),
  'solnce-svetit': require('../../assets/audio/run/sentences/solnce_svetit.mp3'),
  'dozhd-idet': require('../../assets/audio/run/sentences/dojd_idet.mp3'),
  'devochka-poet': require('../../assets/audio/run/sentences/devochka_poet.mp3'),
  'malchik-igraet': require('../../assets/audio/run/sentences/malchik_igraet.mp3'),
  'myshka-bezhit': require('../../assets/audio/run/sentences/myshka_bezhit.mp3'),
  'mama-moet-ramu': require('../../assets/audio/run/sentences/mama_moet_ramu.mp3'),
  'kot-pet-moloko': require('../../assets/audio/run/sentences/kot_pet_moloko.mp3'),
  'ptica-est-hleb': require('../../assets/audio/run/sentences/ptica_est_hleb.mp3'),
  'papa-chitaet-knigu': require('../../assets/audio/run/sentences/papa_chitaet_knigu.mp3'),
  'devochka-risuet-dom': require('../../assets/audio/run/sentences/devochka_risuet_dom.mp3'),
  'sobaka-est-kost': require('../../assets/audio/run/sentences/sobaka_est_kost.mp3'),
  'babushka-vyazhet-sharf': require('../../assets/audio/run/sentences/babushka_vyazhet_sharf.mp3'),
  'malchik-lovit-rybu': require('../../assets/audio/run/sentences/malchik_lovit_rybu.mp3'),
  'koshka-lovit-myshku': require('../../assets/audio/run/sentences/koshka_lovit_myshku.mp3'),
  'deti-igrayut-vmeste': require('../../assets/audio/run/sentences/deti_igrayut_vmeste.mp3'),
  'papa-chinit-stul': require('../../assets/audio/run/sentences/papa_chinit_stul.mp3'),
  'mama-varit-sup': require('../../assets/audio/run/sentences/mama_varit_sup.mp3'),
  'brat-risuet-kota': require('../../assets/audio/run/sentences/brat_risuet_kota.mp3'),
  'olya-est-yabloko': require('../../assets/audio/run/sentences/olya_est_yabloko.mp3'),
  'myshka-est-syr': require('../../assets/audio/run/sentences/myshka_est_syr.mp3'),
};

// ─── Слоги обоих режимов ─────────────────────────────────
// Записи слогов из Буквоши (assets/audio/slogi/, набор слов забега).
// Есть не у всех слогов: нет записи - экран играет звук буквы/SFX.
// Ключ - слог строчными, как в корневой syllableAudio.ts.
const SYLLABLE_AUDIO: Record<string, number> = {
  'жук': WORD_AUDIO.zh!,
  'ар': require('../../assets/audio/slogi/ar.mp3'),
  'ба': require('../../assets/audio/slogi/ba.mp3'),
  'бе': require('../../assets/audio/slogi/be.mp3'),
  'боч': require('../../assets/audio/slogi/boch.mp3'),
  'буз': require('../../assets/audio/slogi/buz.mp3'),
  'ва': require('../../assets/audio/slogi/va.mp3'),
  'во': require('../../assets/audio/slogi/vo.mp3'),
  'гриб': require('../../assets/audio/slogi/grib.mp3'),
  'гурт': require('../../assets/audio/slogi/gurt.mp3'),
  'де': require('../../assets/audio/slogi/de.mp3'),
  'до': require('../../assets/audio/slogi/do.mp3'),
  'дом': require('../../assets/audio/slogi/dom.mp3'),
  'дюк': require('../../assets/audio/slogi/duk.mp3'),
  'жик': require('../../assets/audio/slogi/jik.mp3'),
  'за': require('../../assets/audio/slogi/za.mp3'),
  'ин': require('../../assets/audio/slogi/in.mp3'),
  'йо': require('../../assets/audio/slogi/yo.mp3'),
  'ка': require('../../assets/audio/slogi/ka.mp3'),
  'ки': require('../../assets/audio/slogi/ki.mp3'),
  'ко': require('../../assets/audio/slogi/ko.mp3'),
  'кот': require('../../assets/audio/slogi/kot.mp3'),
  'ла': require('../../assets/audio/slogi/la.mp3'),
  'ле': require('../../assets/audio/slogi/le.mp3'),
  'лев': require('../../assets/audio/slogi/lev.mp3'),
  'лит': require('../../assets/audio/slogi/lit.mp3'),
  'ло': require('../../assets/audio/slogi/lo.mp3'),
  'ля': require('../../assets/audio/slogi/lya.mp3'),
  'лё': require('../../assets/audio/slogi/lyo.mp3'),
  'ма': require('../../assets/audio/slogi/ma.mp3'),
  'мо': require('../../assets/audio/slogi/mo.mp3'),
  'мыш': require('../../assets/audio/slogi/myish.mp3'),
  'но': require('../../assets/audio/slogi/no.mp3'),
  'нок': require('../../assets/audio/slogi/nok.mp3'),
  'нот': require('../../assets/audio/slogi/not.mp3'),
  'об': require('../../assets/audio/slogi/ob.mp3'),
  'па': require('../../assets/audio/slogi/pa.mp3'),
  'по': require('../../assets/audio/slogi/po.mp3'),
  'ра': require('../../assets/audio/slogi/ra.mp3'),
  'ре': require('../../assets/audio/slogi/re.mp3'),
  'ри': require('../../assets/audio/slogi/ri.mp3'),
  'ро': require('../../assets/audio/slogi/ro.mp3'),
  'рог': require('../../assets/audio/slogi/rog.mp3'),
  'ры': require('../../assets/audio/slogi/ryu.mp3'),
  'со': require('../../assets/audio/slogi/so.mp3'),
  'солн': require('../../assets/audio/slogi/soln.mp3'),
  'стул': require('../../assets/audio/slogi/stul.mp3'),
  'сыр': require('../../assets/audio/slogi/syr.mp3'),
  'та': require('../../assets/audio/slogi/ta.mp3'),
  'ти': require('../../assets/audio/slogi/ti.mp3'),
  'тигр': require('../../assets/audio/slogi/tigr.mp3'),
  'флаг': require('../../assets/audio/slogi/flag.mp3'),
  'ха': require('../../assets/audio/slogi/ha.mp3'),
  'хлеб': require('../../assets/audio/slogi/hleb.mp3'),
  'хо': require('../../assets/audio/slogi/kho.mp3'),
  'ца': require('../../assets/audio/slogi/ca.mp3'),
  'це': require('../../assets/audio/slogi/cye.mp3'),
  'цып': require('../../assets/audio/slogi/cyip.mp3'),
  'че': require('../../assets/audio/slogi/che.mp3'),
  'ша': require('../../assets/audio/slogi/sha.mp3'),
  'ще': require('../../assets/audio/slogi/she.mp3'),
  'эс': require('../../assets/audio/slogi/es.mp3'),
  'яб': require('../../assets/audio/slogi/yab.mp3'),
  'яц': require('../../assets/audio/slogi/yac.mp3'),
};

// Готовые записи из раздела «Гласный или согласный?» в реестре Буквоши.
// Для букв без отдельной фонемы оставляем задание на название буквы.
const SOUNDS: Record<string, number> = {
  'А': require('../../assets/audio/zvuki/a.mp3'),
  'О': require('../../assets/audio/zvuki/o.mp3'),
  'У': require('../../assets/audio/zvuki/u.mp3'),
  'Я': require('../../assets/audio/zvuki/ya.mp3'),
  'Ё': require('../../assets/audio/zvuki/yo.mp3'),
  'Ю': require('../../assets/audio/zvuki/yu.mp3'),
  'Э': require('../../assets/audio/zvuki/eh.mp3'),
  'Ы': require('../../assets/audio/zvuki/y.mp3'),
  'Ж': require('../../assets/audio/zvuki/zh.mp3'),
  'Й': require('../../assets/audio/zvuki/j.mp3'),
  'Щ': require('../../assets/audio/zvuki/shch.mp3'),
  'Г': require('../../assets/audio/zvuki/g.mp3'),
  'К': require('../../assets/audio/zvuki/ka.mp3'),
  'Л': require('../../assets/audio/zvuki/l.mp3'),
  'М': require('../../assets/audio/zvuki/m.mp3'),
  'Н': require('../../assets/audio/zvuki/n.mp3'),
  'П': require('../../assets/audio/zvuki/pe.mp3'),
  'Р': require('../../assets/audio/zvuki/r.mp3'),
  'С': require('../../assets/audio/zvuki/s.mp3'),
  'Т': require('../../assets/audio/zvuki/t.mp3'),
  'Ф': require('../../assets/audio/zvuki/f.mp3'),
  'Х': require('../../assets/audio/zvuki/kh.mp3'),
  'Ц': require('../../assets/audio/zvuki/ts.mp3'),
  'Ч': require('../../assets/audio/zvuki/ch.mp3'),
  'Ш': require('../../assets/audio/zvuki/sh.mp3'),
};

export function hasPracticeClip(unit: string): boolean {
  return unit.length === 1 ? LETTER_AUDIO[unit] !== undefined : SYLLABLE_AUDIO[unit.toLowerCase()] !== undefined;
}

export function playPracticeClip(unit: string) {
  if (unit.length > 1) playSyllableVoice(unit);
  else if (SOUNDS[unit] !== undefined) playSpeech([SOUNDS[unit]]);
  else playHintVoice(unit);
}

/** Озвучить слог записью; нет записи - false (звук решает экран). */
export function playSyllableVoice(syllable: string, finalWordSlug?: string): boolean {
  const source = SYLLABLE_AUDIO[syllable.toLowerCase()] ?? LETTER_AUDIO[syllable.toUpperCase()]
    ?? (finalWordSlug ? WORD_AUDIO[finalWordSlug] : undefined);
  if (source === undefined) return false;
  playSpeech([source]);
  return true;
}

const PRAISE = [
  PRAISE_AUDIO,
  require('../../assets/audio/actions/otlichno.mp3'),
  require('../../assets/audio/actions/zdorovo.mp3'),
  require('../../assets/audio/actions/umniza.mp3'),
];

export function playMission(slug: string): void {
  playSpeech([require('../../assets/audio/actions/soberislovo.mp3'), WORD_AUDIO[slug]]);
}

export function playHintVoice(letter: string): void {
  playSpeech([require('../../assets/audio/actions/naidibukvu.mp3'), LETTER_AUDIO[letter.toUpperCase()]]);
}

export function playIncompleteVoice(): void {
  playSpeech([require('../../assets/audio/actions/etoslovoeshenesobrano.mp3')]);
}

export function playVictoryVoice(slug: string, level: number): void {
  playSpeech([PRAISE[(level - 1) % PRAISE.length], WORD_AUDIO[slug]], 0.38);
}

export function playLetterVoice(letter: string): void {
  playSpeech([LETTER_AUDIO[letter.toUpperCase()]]);
}

export function playWordVoice(slug: string): void {
  playSpeech([WORD_AUDIO[slug]]);
}

/** Слово второго режима («Словарный лабиринт»); нет записи - тишина. */
export function playRunWordVoice(word: string): void {
  playSpeech([RUN_WORD_AUDIO[word.toUpperCase()]]);
}

/** Предложение второго режима целиком; нет записи - тишина. */
export function playRunSentenceVoice(id: string, delay = 0): void {
  playSpeech([RUN_SENTENCE_AUDIO[id]], delay);
}

export function stopVoicePlayback(): void {
  stopSpeech();
}
