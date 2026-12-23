// ─────────────────────────────────────────────────────────
// Видео-петли карточек «Собери предложение»
// (assets/videos/forLive/sentenses/ - папка с опечаткой «sentenses»,
// так назвал владелец; НЕ переименовывать).
//
// Ключ карты - sentence.id из SENTENCES (buildSentences.ts, с дефисами).
// Значение - require()-модуль mp4: в бандле число (native), на web Metro
// отдаёт URI-строку/дескриптор - поэтому тип значения широкий, как в
// mediaWarm (фильтровать по typeof запрещено - bug волны 2026-11-09).
//
// Записи ТОЛЬКО для реально существующих файлов: require отсутствующего
// файла роняет бандл. Нет видео → карточка показывает эмодзи (fallback):
//  - 'olya-est-yabloko' - файла olya_est_yabloko.mp4 нет;
//  - 'malchik-lovit-rybu' - файла malchik_lovit_rybu.mp4 нет.
//
// Особенности имён (транслит совпадает с mp3-картой sentenceAudio.ts):
//  - 'dozhd-idet' → dojd_idet.mp4 (владелец записал «дожд» как dojd);
//  - 'deti-igrayut-vmeste' → eti_igrayut_vmeste.mp4 (опечатка в имени
//    файла: «eti» вместо «deti»; mp3 той же фразы называется
//    deti_igrayut_vmeste.mp3 - видео по содержанию то же).
// ─────────────────────────────────────────────────────────

export const SENTENCE_VIDEOS: Record<string, number | { uri: string }> = {
  'kot-spit': require('../../assets/videos/forLive/sentenses/kot_spit.mp4'),
  'mama-doma': require('../../assets/videos/forLive/sentenses/mama_doma.mp4'),
  'papa-est': require('../../assets/videos/forLive/sentenses/papa_est.mp4'),
  'sobaka-laet': require('../../assets/videos/forLive/sentenses/sobaka_laet.mp4'),
  'ptica-letit': require('../../assets/videos/forLive/sentenses/ptica_letit.mp4'),
  'solnce-svetit': require('../../assets/videos/forLive/sentenses/solnce_svetit.mp4'),
  'dozhd-idet': require('../../assets/videos/forLive/sentenses/dojd_idet.mp4'),
  'devochka-poet': require('../../assets/videos/forLive/sentenses/devochka_poet.mp4'),
  'malchik-igraet': require('../../assets/videos/forLive/sentenses/malchik_igraet.mp4'),
  'myshka-bezhit': require('../../assets/videos/forLive/sentenses/myshka_bezhit.mp4'),
  'mama-moet-ramu': require('../../assets/videos/forLive/sentenses/mama_moet_ramu.mp4'),
  'kot-pet-moloko': require('../../assets/videos/forLive/sentenses/kot_pet_moloko.mp4'),
  'ptica-est-hleb': require('../../assets/videos/forLive/sentenses/ptica_est_hleb.mp4'),
  'papa-chitaet-knigu': require('../../assets/videos/forLive/sentenses/papa_chitaet_knigu.mp4'),
  'devochka-risuet-dom': require('../../assets/videos/forLive/sentenses/devochka_risuet_dom.mp4'),
  'sobaka-est-kost': require('../../assets/videos/forLive/sentenses/sobaka_est_kost.mp4'),
  'babushka-vyazhet-sharf': require('../../assets/videos/forLive/sentenses/babushka_vyazhet_sharf.mp4'),
  'koshka-lovit-myshku': require('../../assets/videos/forLive/sentenses/koshka_lovit_myshku.mp4'),
  'deti-igrayut-vmeste': require('../../assets/videos/forLive/sentenses/eti_igrayut_vmeste.mp4'),
  'papa-chinit-stul': require('../../assets/videos/forLive/sentenses/papa_chinit_stul.mp4'),
  'mama-varit-sup': require('../../assets/videos/forLive/sentenses/mama_varit_sup.mp4'),
  'brat-risuet-kota': require('../../assets/videos/forLive/sentenses/brat_risuet_kota.mp4'),
  'myshka-est-syr': require('../../assets/videos/forLive/sentenses/myshka_est_syr.mp4'),
};

/**
 * Картинки-карточки для предложений без видео-петли (2026-12-23): две
 * сюжетные иллюстрации вместо эмодзи-сцены. Эмодзи остаётся страховкой.
 */
export const SENTENCE_IMAGES: Record<string, number> = {
  'olya-est-yabloko': require('../../assets/images/sentences/olya-est-yabloko.webp'),
  'malchik-lovit-rybu': require('../../assets/images/sentences/malchik-lovit-rybu.webp'),
};

/** Есть ли у предложения видео-петля (нет - картинка SENTENCE_IMAGES или эмодзи). */
export function hasSentenceVideo(id: string): boolean {
  return id in SENTENCE_VIDEOS;
}
