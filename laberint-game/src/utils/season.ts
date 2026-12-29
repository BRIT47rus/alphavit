/**
 * Сезон года для сезонных текстур поля (SVG-паттерны в MazeSurfacePatterns):
 * зима - снежные стены/черепица, весна - трава и цветы, лето - кусты и
 * травка, осень - листья. Сезон можно переопределить параметром `season`
 * в адресе экрана (удобно для проверки всех четырёх вариантов).
 */
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

/** Месяц 0–11 → сезон (декабрь–февраль зима, март–май весна и т.д.). */
export function seasonFromMonth(month: number): Season {
  if (month === 11 || month <= 1) return 'winter';
  if (month <= 4) return 'spring';
  if (month <= 7) return 'summer';
  return 'autumn';
}

export function currentSeason(date: Date = new Date()): Season {
  return seasonFromMonth(date.getMonth());
}

/** Разбор необязательного параметра `season` из адреса; иначе null. */
export function parseSeason(value: string | undefined): Season | null {
  return value === 'winter' || value === 'spring' || value === 'summer' || value === 'autumn'
    ? value
    : null;
}
