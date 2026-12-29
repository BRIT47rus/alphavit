/** Размеры по самой карточке. В портрете она широкая, сбоку от сетки — узкая. */
export function cloudLayout(width: number, height: number) {
  const horizontal = width >= height * 1.3;
  const narrow = !horizontal && (width < 200 || height < 300);
  const textWidth = Math.floor(horizontal ? width * 0.51 : width - 12);
  const moreHeight = narrow || height < 150 ? 30 : 36;
  const word = Math.floor(Math.min(34, textWidth * 0.155, height * (horizontal ? 0.185 : 0.095)));
  const letter = Math.floor(Math.min(124, height * (horizontal ? 0.42 : 0.23), textWidth * 0.48));
  const picture = Math.floor(Math.min(
    horizontal ? width * 0.43 : width * 0.87,
    horizontal ? height * 0.87 : Math.max(40, height - moreHeight - letter - word * 1.15 - 16),
    330,
  ));
  return { horizontal, narrow, textWidth, picture, letter, word, moreHeight };
}
