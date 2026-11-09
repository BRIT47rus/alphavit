// Чистые хелперы времени главного меню (перенос из src/app/index.tsx).

/** «1 день / 2 дня / 5 дней» для модалки серии «С возвращением!». */
export function declOfDays(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'дня';
  return 'дней';
}

/** Короткий таймер кулдауна награды за видео: «12м» / «2ч». */
export function formatShortTimer(ms: number): string {
  if (ms <= 0) return '0м';
  const minutes = Math.ceil(ms / 60000);
  if (minutes >= 60) {
    const hours = Math.ceil(minutes / 60);
    return `${hours}ч`;
  }
  return `${minutes}м`;
}
