// ─────────────────────────────────────────────────────────
// forLive-видео (assets/videos/forLive/) - «живые награды»:
// mp4-петли, заменяющие картинку на карточке победы.
// EN-версия (2026-11-23): файлы те же (контент языконезависимый - пингвин
// есть пингвин), ключи перемаплены на АНГЛИЙСКИЕ слова.
// Нет слова в карте → getForLiveVideo вернёт null, и компонент
// ForLiveVideo покажет fallback (старую Image) - не выдумываем источники.
// ─────────────────────────────────────────────────────────

export const FOR_LIVE_VIDEOS: Record<string, number> = {
  pineapple: require('../../assets/videos/forLive/ananas.mp4'),
  watermelon: require('../../assets/videos/forLive/arbuz.mp4'),
  butterfly: require('../../assets/videos/forLive/babochka.mp4'),
  kettle: require('../../assets/videos/forLive/chaynik.mp4'),
  turtle: require('../../assets/videos/forLive/cherepaha.mp4'),
  flower: require('../../assets/videos/forLive/cvetok.mp4'),
  dolphin: require('../../assets/videos/forLive/delfin.mp4'),
  unicorn: require('../../assets/videos/forLive/edinorog.mp4'),
  raccoon: require('../../assets/videos/forLive/enot.mp4'),
  cheetah: require('../../assets/videos/forLive/gepard.mp4'),
  pigeon: require('../../assets/videos/forLive/golub.mp4'),
  bathrobe: require('../../assets/videos/forLive/halat.mp4'),
  giraffe: require('../../assets/videos/forLive/jiraf.mp4'),
  koala: require('../../assets/videos/forLive/koala.mp4'),
  cat: require('../../assets/videos/forLive/kot.mp4'),
  lion: require('../../assets/videos/forLive/lev.mp4'),
  bear: require('../../assets/videos/forLive/medved.mp4'),
  cloud: require('../../assets/videos/forLive/oblako.mp4'),
  deer: require('../../assets/videos/forLive/olen.mp4'),
  rooster: require('../../assets/videos/forLive/petuh.mp4'),
  penguin: require('../../assets/videos/forLive/pingvin.mp4'),
  rocket: require('../../assets/videos/forLive/raketa.mp4'),
  airplane: require('../../assets/videos/forLive/samolet.mp4'),
  balloon: require('../../assets/videos/forLive/shar.mp4'),
  elephant: require('../../assets/videos/forLive/slon.mp4'),
  dog: require('../../assets/videos/forLive/sobaka.mp4'),
  owl: require('../../assets/videos/forLive/sova.mp4'),
  wolf: require('../../assets/videos/forLive/volk.mp4'),
};

export function getForLiveVideo(word: string): number | null {
  return FOR_LIVE_VIDEOS[word.toLowerCase().trim()] ?? null;
}

export function hasForLiveVideo(word: string): boolean {
  return getForLiveVideo(word) !== null;
}
