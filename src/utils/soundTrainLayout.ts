/** Высота поля уже исключает шапку, «Дальше» и зарезервированную рекламу. */
export function soundTrainLayout(width: number, fieldHeight: number, soundHeight: number) {
  // На коротком экране кнопки стоят рядом с грузом, на остальных под ним.
  const compact = width >= 460 && fieldHeight < 290;
  const stationRatio = compact ? 0.94 : 1.08; // локомотив, шпалы и место для пара
  const space = fieldHeight - (compact ? 12 : soundHeight + 34);
  const wagonBudget = compact ? space - 92 : space * 0.51;
  const wagonW = Math.floor(Math.min(
    (width - 12) / 4.12, width / 4.2, compact ? 106 : 198,
    Math.max(72, wagonBudget / stationRatio),
  ));
  const cargoSize = Math.floor(Math.max(72, Math.min(
    width * 0.4, compact ? 115 : 180, space - wagonW * stationRatio,
  )));
  return { compact, wagonW, cargoSize };
}
