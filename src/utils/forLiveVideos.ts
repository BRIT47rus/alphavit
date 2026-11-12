// ─────────────────────────────────────────────────────────
// forLive-видео (assets/videos/forLive/) — «живые награды»:
// mp4-петли, заменяющие картинку на карточке победы.
// Названы по видимому контенту в транслите (pingvin.mp4 = «пингвин»);
// транслит совпадает с файлами озвучки в WORD_AUDIO (utils/letterAudio.ts).
// Ключ карты — русское слово в нижнем регистре (где есть «ё» — «ё»).
// require() возвращает номер bundled-модуля (как в WORD_AUDIO):
// на web Metro отдаёт ассет по URL, на native — по модулю expo-asset.
// Нет слова в карте → getForLiveVideo вернёт null, и компонент
// ForLiveVideo покажет fallback (старую Image) — не выдумываем источники.
// ─────────────────────────────────────────────────────────

export const FOR_LIVE_VIDEOS: Record<string, number> = {
  'ананас': require('../../assets/videos/forLive/ananas.mp4'),
  'арбуз': require('../../assets/videos/forLive/arbuz.mp4'),
  'бабочка': require('../../assets/videos/forLive/babochka.mp4'),
  'чайник': require('../../assets/videos/forLive/chaynik.mp4'),
  'черепаха': require('../../assets/videos/forLive/cherepaha.mp4'),
  'цветок': require('../../assets/videos/forLive/cvetok.mp4'),
  'дельфин': require('../../assets/videos/forLive/delfin.mp4'),
  'единорог': require('../../assets/videos/forLive/edinorog.mp4'),
  'енот': require('../../assets/videos/forLive/enot.mp4'),
  'гепард': require('../../assets/videos/forLive/gepard.mp4'),
  'голубь': require('../../assets/videos/forLive/golub.mp4'),
  'халат': require('../../assets/videos/forLive/halat.mp4'),
  'жираф': require('../../assets/videos/forLive/jiraf.mp4'),
  'коала': require('../../assets/videos/forLive/koala.mp4'),
  'кот': require('../../assets/videos/forLive/kot.mp4'),
  'лев': require('../../assets/videos/forLive/lev.mp4'),
  'медведь': require('../../assets/videos/forLive/medved.mp4'),
  'облако': require('../../assets/videos/forLive/oblako.mp4'),
  'олень': require('../../assets/videos/forLive/olen.mp4'),
  'петух': require('../../assets/videos/forLive/petuh.mp4'),
  'пингвин': require('../../assets/videos/forLive/pingvin.mp4'),
  'ракета': require('../../assets/videos/forLive/raketa.mp4'),
  'самолёт': require('../../assets/videos/forLive/samolet.mp4'),
  'шар': require('../../assets/videos/forLive/shar.mp4'),
  'слон': require('../../assets/videos/forLive/slon.mp4'),
  'собака': require('../../assets/videos/forLive/sobaka.mp4'),
  'сова': require('../../assets/videos/forLive/sova.mp4'),
  'волк': require('../../assets/videos/forLive/volk.mp4'),
};

export function getForLiveVideo(word: string): number | null {
  return FOR_LIVE_VIDEOS[word.toLowerCase().trim()] ?? null;
}

export function hasForLiveVideo(word: string): boolean {
  return getForLiveVideo(word) !== null;
}
