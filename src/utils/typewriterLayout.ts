// The paper, roller and keyboard are a single machine. Hold space for each part
// before sizing keys so the paper never covers the first row or the back button.
export function typewriterLayout(width: number, height: number, keys: number, letters: number) {
  const maxWidth = Math.min(1100, width - 12);
  const gap = maxWidth < 590 ? 4 : 6;
  const cols = maxWidth >= 546 ? 11 : maxWidth >= 416 ? 8 : maxWidth >= 310 ? 6 : 5;
  const rowCount = Math.max(1, Math.ceil(keys / cols));
  const short = height < 460;
  const railH = Math.min(short ? 37 : 90, Math.round(maxWidth * 0.107));
  const paperH = short ? 48 : Math.max(62, Math.min(118, Math.floor(height * 0.14)));
  const free = height - 52 - paperH - railH - 34 - gap * (rowCount - 1);
  const cap = Math.floor((maxWidth - 20 - gap * (cols - 1)) / cols);
  const keyH = Math.max(40, Math.min(88, Math.floor(free / rowCount), cap));
  const keyW = Math.min(cap, Math.round(keyH * 1.48));
  const bodyW = cols * keyW + gap * (cols - 1) + 20;
  const paperW = Math.floor(bodyW * .76);
  const icon = Math.min(Math.floor(paperH * .72), Math.floor(paperW * .19));
  const pitch = Math.min(paperH * .72, (paperW - icon - 20) / Math.max(1, letters));
  const start = (bodyW - (pitch * letters + icon + 6)) / 2 + icon + 6;
  const hammer = Math.min(railH * 1.12, pitch * 1.05);
  return { gap, cols, keyW, keyH, bodyW, paperW, railH, paperH, icon, pitch, start, hammer };
}

export function printKey(key: string, alphabet: string[]): string | null {
  const letter = key.toUpperCase();
  return /^[А-ЯЁ]$/.test(letter) && alphabet.includes(letter) ? letter : null;
}
