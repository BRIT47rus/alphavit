// Размеры крупного плана в единицах сцены, включая запас под уши и шляпу.
const shots = {
  kitten:   { width: 3.65, height: 4.25, azimuth: .56, polar: 1.15 },
  wardrobe: { width: 4.1,  height: 4.14, azimuth: 1.15, polar: 1.14 },
  toybox:   { width: 3.85, height: 3.35, azimuth: .21, polar: 1.08 },
  bowl:     { width: 4.25, height: 4.3,  azimuth: .32, polar: .9 },
  perch:    { width: 4.8,  height: 6.25, azimuth: .52, polar: 1.14 },
  window:   { width: 4.55, height: 4.94, azimuth: 1.18, polar: 1.15 },
};

// Центр проекции смещён от центра экрана из-за HUD. Дополнительно
// исключаем панель предметов, которая может оказаться справа или снизу.
export function detailFrame(name, width, height, insets, unit, panel) {
  const shot = shots[name];
  const bottom = height - insets.bottom;
  const side = panel && panel.left > width * .44;
  const x = side ? panel.left - 8 : width;
  const y = panel && !side ? Math.min(bottom, panel.top - 8) : bottom;
  const zoom = Math.min(3.35, Math.max(1, Math.min(x / shot.width, (y - insets.top) / shot.height) / unit));
  // Справа от окна и домика комната заканчивается. На широком экране
  // оставляем в кадре часть ковра, на телефоне сохраняем цель по центру.
  const extra = Math.max(0, width - shot.width * unit * zoom);
  const shift = (name==='perch' || name==='window') ? Math.min(width * .15, extra * .28) : 0;
  return {
    azimuth: shot.azimuth, polar: shot.polar, zoom,
    right: ((width - x) / 2 - shift) / (zoom * unit),
    up: ((y - bottom) / 2 - .32 * unit) / (zoom * unit),
  };
}
