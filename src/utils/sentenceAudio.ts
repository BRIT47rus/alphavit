// ─────────────────────────────────────────────────────────
// АудиоФРАЗ «Собери предложение» (build-sentence.tsx) —
// assets/audio/sentences/, набор 2026-11-05 (владелец).
//
// Один mp3 = ОДНА целая фраза («мальчик играет»), а не склейка слов:
// живой голос в естественной интонации на тапе по карточке
// и в победной цепочке (после слов по одному).
//
// Ключ = sentence.id из src/data/buildSentences.ts (единый источник:
// тот же id защищает раздачу от повторов). Slug = id с `-` → `_`,
// файл — `<slug>.mp3`. Ничего не выдумывать: нет id в карте —
// caller (playSentenceSound) вернёт false и проставит
// reportMissingVoice('sentence', id); TTS-подмены в игре нет.
//
// Не путать: слова этой игры лежат в bukvi/words/ (letterAudio.ts,
// wordChannel), фразы-события — в actions/ (actionAudio.ts) — каналы
// разные, чтобы слово не обрывало фразу и наоборот. «Стихи» —
// styhi/ (буквы) и styhi_words/ (слова build-word), к build-sentence
// не относятся.
//
// Формат: mp3 44.1 кГц моно 192 кбит/с, 1.05–1.85 с (ffprobe
// 2026-11-05). Играют через playSentenceAsset (свой канал:
// предложение не обрывает слово/букву/фразу) на громкости 1 и
// rate 1 — в SOUND_PARAMS НЕ вносятся, это записи «голоса».
// ─────────────────────────────────────────────────────────

/**
 * Записи предложений: ключ = sentence.id РОВНО как в данных
 * (buildSentences.ts, дефисы: 'kot-spit'); файл всегда
 * assets/audio/sentences/<id с '-' → '_'>.mp3 — так назвал владелец.
 * Ключ ≠ имя файла — карту это не волнует, require(…) держит путь;
 * lookup в playSentenceSound идёт по `sentence.id`.
 */
export const SENTENCE_AUDIO: Record<string, number> = {
  'kot-spit': require('../../assets/audio/sentences/kot_spit.mp3'),
  'mama-doma': require('../../assets/audio/sentences/mama_doma.mp3'),
  'papa-est': require('../../assets/audio/sentences/papa_est.mp3'),
  'sobaka-laet': require('../../assets/audio/sentences/sobaka_laet.mp3'),
  'ptica-letit': require('../../assets/audio/sentences/ptica_letit.mp3'),
  'solnce-svetit': require('../../assets/audio/sentences/solnce_svetit.mp3'),
  'dozhd-idet': require('../../assets/audio/sentences/dojd_idet.mp3'),
  'devochka-poet': require('../../assets/audio/sentences/devochka_poet.mp3'),
  'malchik-igraet': require('../../assets/audio/sentences/malchik_igraet.mp3'),
  'myshka-bezhit': require('../../assets/audio/sentences/myshka_bezhit.mp3'),
  // ─── Уровень 2: три слова ───────────────────────────────
  'mama-moet-ramu': require('../../assets/audio/sentences/mama_moet_ramu.mp3'),
  'kot-pet-moloko': require('../../assets/audio/sentences/kot_pet_moloko.mp3'),
  'ptica-est-hleb': require('../../assets/audio/sentences/ptica_est_hleb.mp3'),
  'papa-chitaet-knigu': require('../../assets/audio/sentences/papa_chitaet_knigu.mp3'),
  'devochka-risuet-dom': require('../../assets/audio/sentences/devochka_risuet_dom.mp3'),
  'sobaka-est-kost': require('../../assets/audio/sentences/sobaka_est_kost.mp3'),
  'babushka-vyazhet-sharf': require('../../assets/audio/sentences/babushka_vyazhet_sharf.mp3'),
  'malchik-lovit-rybu': require('../../assets/audio/sentences/malchik_lovit_rybu.mp3'),
  'koshka-lovit-myshku': require('../../assets/audio/sentences/koshka_lovit_myshku.mp3'),
  'deti-igrayut-vmeste': require('../../assets/audio/sentences/deti_igrayut_vmeste.mp3'),
  'papa-chinit-stul': require('../../assets/audio/sentences/papa_chinit_stul.mp3'),
  'mama-varit-sup': require('../../assets/audio/sentences/mama_varit_sup.mp3'),
  'brat-risuet-kota': require('../../assets/audio/sentences/brat_risuet_kota.mp3'),
  'olya-est-yabloko': require('../../assets/audio/sentences/olya_est_yabloko.mp3'),
  'myshka-est-syr': require('../../assets/audio/sentences/myshka_est_syr.mp3'),
};

/**
 * Длительности записей предложений в мс (ffprobe 2026-11-05,
 * округление вверх до 50 мс; при перезаписи mp3 — обновить).
 * Ключи — ровно как в `SENTENCE_AUDIO` (sentence.id), можно проверить
 * инвариант «два списка ключей равны». Кто читает: победная цепочка
 * build-sentence — предложение целиком стартует сразу после последнего
 * победного слова (t + 100 мс); тайминги не ждут «на глаз», потому что
 * склейки больше нет.
 */
export const SENTENCE_DURATIONS_MS: Record<string, number> = {
  'kot-spit': 1300, // kot_spit.mp3 1.30
  'mama-doma': 1050, // mama_doma.mp3 1.05
  'papa-est': 1200, // papa_est.mp3 1.20
  'sobaka-laet': 1200, // sobaka_laet.mp3 1.20
  'ptica-letit': 1400, // ptica_letit.mp3 1.40
  'solnce-svetit': 1450, // solnce_svetit.mp3 1.45
  'dozhd-idet': 1300, // dojd_idet.mp3 1.30
  'devochka-poet': 1300, // devochka_poet.mp3 1.30
  'malchik-igraet': 1300, // malchik_igraet.mp3 1.30
  'myshka-bezhit': 1050, // myshka_bezhit.mp3 1.05
  'mama-moet-ramu': 1550, // mama_moet_ramu.mp3 1.55
  'kot-pet-moloko': 1550, // kot_pet_moloko.mp3 1.55
  'ptica-est-hleb': 1800, // ptica_est_hleb.mp3 1.80
  'papa-chitaet-knigu': 1600, // papa_chitaet_knigu.mp3 1.60
  'devochka-risuet-dom': 1850, // devochka_risuet_dom.mp3 1.85
  'sobaka-est-kost': 1850, // sobaka_est_kost.mp3 1.85
  'babushka-vyazhet-sharf': 1800, // babushka_vyazhet_sharf.mp3 1.80
  'malchik-lovit-rybu': 1600, // malchik_lovit_rybu.mp3 1.60
  'koshka-lovit-myshku': 1800, // koshka_lovit_myshku.mp3 1.80
  'deti-igrayut-vmeste': 1850, // deti_igrayut_vmeste.mp3 1.85
  'papa-chinit-stul': 1400, // papa_chinit_stul.mp3 1.40
  'mama-varit-sup': 1450, // mama_varit_sup.mp3 1.45
  'brat-risuet-kota': 1600, // brat_risuet_kota.mp3 1.60
  'olya-est-yabloko': 1700, // olya_est_yabloko.mp3 1.70
  'myshka-est-syr': 1550, // myshka_est_syr.mp3 1.55
};

/** Есть ли запись предложения (иначе — caller зовёт reportMissingVoice). */
export function hasSentenceAudio(id: string): boolean {
  return id in SENTENCE_AUDIO;
}

/** Asset-модуль записи предложения или null — записи нет. */
export function getSentenceAudio(id: string): number | null {
  return SENTENCE_AUDIO[id] ?? null;
}

/** Длительность записи предложения в мс или null — записи нет. */
export function getSentenceDuration(id: string): number | null {
  const ms = SENTENCE_DURATIONS_MS[id];
  return typeof ms === 'number' ? ms : null;
}
