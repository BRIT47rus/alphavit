// Небольшие пиктограммы в разметке кнопок. Подпись или aria-label задаёт сам элемент.
const drawings = {
  search: '<path d="m16 16 6 6" stroke-width="4"/><circle cx="10.5" cy="10.5" r="7.5" fill="var(--bg-section-alt)"/><path d="M7 10a4 4 0 0 1 3-3" stroke="var(--letter-б)" stroke-width="2.5"/>',
  video: '<path d="m8 2 4 4 4-4M7 20v2m10-2v2"/><rect x="2" y="6" width="20" height="14" rx="4" fill="var(--bg-card)"/><path d="m10 10 5 3-5 3z" fill="var(--letter-у)" stroke-width="1.5"/>',
  print: '<path fill="var(--bg-card)" d="M6 9V2h12v7"/><rect x="2" y="7" width="20" height="11" rx="3" fill="var(--letter-б)"/><path d="M6 14h12v8H6z" fill="var(--bg-card)"/><path d="M9 18h6M17 10.5h1"/>',
  share: '<path d="m7 11 9-5M7 13l9 5"/><g fill="var(--letter-в)"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></g>',
  play: '<circle cx="12" cy="12" r="10" fill="var(--bg-card)"/><path d="M10 7.5 17 12l-7 4.5z" fill="var(--letter-б)" stroke-width="1.6"/>',
  pencil: '<path d="m3 21 1-6L16 3q2-2 5 1 2 2 0 4L9 20z" fill="var(--letter-у)"/><path d="m4 15 5 5M14 5l5 5M3 21h7"/>',
  book: '<path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2Z" fill="var(--bg-card)"/><path d="M12 6v15M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
};

export function withButtonIcons(html) {
  return html.replace(/<!--ICON:([a-z]+)-->/g, (_, key) => {
    if (!Object.hasOwn(drawings, key)) throw new Error('Unknown button icon ' + key);
    return `<svg class="action-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${drawings[key]}</svg>`;
  });
}
