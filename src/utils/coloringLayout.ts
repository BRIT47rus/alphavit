export function coloringLayout(width: number, height: number) {
  const wide = width >= 480 && width >= height;
  const small = width < 750 || height < 510;
  const gap = small ? 8 : 16;
  const maxButton = small ? 52 : 64;
  const edge = wide ? height : width;
  const button = Math.max(44, Math.min(maxButton, Math.floor((edge - 2 * gap - 12 - 5 * 4) / 6),
    wide ? maxButton : Math.floor(height / 12)));
  const paletteShort = button * 2 + 16;
  const paletteLong = button * 6 + 32;
  const controls = button * 3 + (small ? 12 : 28);
  const size = Math.floor(Math.min(980, wide
    ? Math.min(height - 2 * gap, width - controls - paletteShort - gap * 4)
    : Math.min(width - 2 * gap, height - 3 * button - paletteShort - 6 * gap)));
  const contentWidth = wide ? size + controls + paletteShort + 2 * gap : Math.max(size, paletteLong);
  return { wide, small, gap, button, controls, size, contentWidth, paletteShort, paletteLong };
}
