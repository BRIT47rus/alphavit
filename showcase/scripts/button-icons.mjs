// Небольшие пиктограммы в разметке кнопок. Подпись или aria-label задаёт сам элемент.
// Цветная лицевая сторона, нижний кант и блик остаются видны в обеих темах.
const badges = {
  calendar: '<rect x="2" y="4" width="20" height="18" rx="4" fill="var(--text-inverse)"/><path d="M2 10V8q0-4 4-4h12q4 0 4 4v2Z" fill="var(--letter-о)"/><path d="M7 2v4m10-4v4" stroke-width="2.4"/><path d="m8 15 3 3 5-5" stroke="var(--accent-green-dark)" stroke-width="2.5"/><path d="M4.6 7.3h.1" stroke="white"/>',
  discussion: '<path fill="var(--accent-yellow)" d="M6 13q0-5 5-5h7q5 0 5 5v2q0 3-3 4v3l-5-3h-4q-5 0-5-5Z"/><path fill="var(--letter-б)" d="M1 7q0-5 5-5h7q5 0 5 5v2q0 5-5 5h-3l-6 4v-4q-3-1-3-5Z"/><path d="M5 8h.1m4.4 0h.1m4.4 0h.1" stroke-width="2.4"/><path d="M4 5.5q.7-1.4 2.5-1.4" stroke="white" fill="none"/>',
  shelf: '<rect x="2" y="4" width="5" height="15" rx="1.5" fill="var(--letter-о)"/><rect x="7" y="2" width="6" height="17" rx="1.5" fill="var(--letter-б)"/><path fill="var(--accent-green)" d="M13 6l5-1 4 13-5 1Z"/><path d="M4.5 7v5M9 6h2m5.5 3 2 6" stroke="white"/><rect x="1" y="19" width="22" height="3" rx="1.4" fill="var(--accent-yellow)"/>',
  games: '<path fill="var(--letter-б)" d="M7 5h10q4 0 5 8l.6 4c.5 4-3 5-5 2l-2.2-3H8.6l-2.2 3c-2 3-5.5 2-5-2l.6-4q1-8 5-8Z"/><path fill="var(--letter-а)" stroke="none" d="M7 6h10q3 0 4 7l.5 4q-3-4-6-4h-7q-3 0-6 4l.5-4q1-7 4-7"/><path d="M5 11h5m-2.5-2.5v5" stroke-width="2.2"/><circle cx="15" cy="12" r="1.55" fill="var(--accent-yellow)"/><circle cx="18" cy="9" r="1.55" fill="var(--letter-о)"/><path d="M8 7h5" stroke="white"/>',
  book: '<path fill="var(--letter-в)" d="M1 7q6-1 11 2 5-3 11-2v14q-6-1-11 1-5-2-11-1Z"/><path fill="var(--text-inverse)" d="M3 5q6 0 9 4 3-3 9-3v12q-5-.5-9 2-4-3-9-3Z"/><path d="M12 9v11M6 10l3 1m-3 2 3 1" stroke="var(--letter-в)"/><path fill="var(--accent-yellow)" d="m17 1 1.5 4L22 6.5 18.5 8 17 12l-1.5-4L12 6.5 15.5 5Z" stroke="var(--letter-deep-ё)"/>',
  print: '<rect x="5" y="1" width="14" height="10" rx="2" fill="var(--text-inverse)"/><rect x="1" y="7" width="22" height="11" rx="4" fill="var(--letter-в)"/><rect x="2" y="8" width="20" height="6" rx="3" fill="var(--letter-б)" stroke="none"/><path d="M5 10h4" stroke="white"/><circle cx="18" cy="11" r="1.2" stroke="none" fill="var(--accent-yellow)"/><path fill="var(--text-inverse)" d="M5 14h14v8H5z"/><path d="M8 17h8m-8 2.5h5" stroke="var(--letter-ш)"/>',
  heart: '<path fill="var(--letter-ш)" d="M12 6C5-2-3 7 4 15l6 6q2 2 4 0l6-6C27 7 19-2 12 6Z"/><path fill="var(--letter-о)" stroke="none" d="M12 7c-6-7-13 2 0 11C25 9 18 0 12 7"/><path d="M5 9q.3-3 3-3" stroke="white" stroke-width="2"/>',
  house: '<path fill="var(--accent-yellow)" d="M4 10v9q0 3 3 3h10q3 0 3-3v-9l-8-6Z"/><path fill="var(--accent-coral)" d="M3 9V2l6 2 3-2 3 2 6-2v7l1.5 1.5q1 3-2 3L12 7l-8.5 6.5q-3 0-2-3Z"/><path d="M5 9l6-4" stroke="var(--text-inverse)"/><path fill="var(--letter-а)" d="M9 22v-5a3 3 0 0 1 6 0v5Z"/>',
  star: '<path fill="var(--letter-к)" d="M10 3q2-4 4 0l2 4 5 1q4 1 1 4l-3.5 3.5.5 4.5q.5 4-3 2l-4-2-4 2q-3.5 2-3-2l.5-4.5L2 12Q-1 9 3 8l5-1Z"/><path fill="var(--accent-yellow)" stroke="none" d="M12 3 15 8l6 1-4.5 4.5.5 6-5-3-5 3 .5-6L3 9l6-1Z"/><path stroke="white" stroke-width="2" d="m7 10 3-.5 1.5-3"/>',
};

const drawings = {
  search: '<path d="m16 16 6 6" stroke-width="4"/><circle cx="10.5" cy="10.5" r="7.5" fill="var(--bg-section-alt)"/><path d="M7 10a4 4 0 0 1 3-3" stroke="var(--letter-б)" stroke-width="2.5"/>',
  video: '<path d="m8 2 4 4 4-4M7 20v2m10-2v2"/><rect x="2" y="6" width="20" height="14" rx="4" fill="var(--bg-card)"/><path d="m10 10 5 3-5 3z" fill="var(--letter-у)" stroke-width="1.5"/>',
  ...badges,
  share: '<path d="m7 11 9-5M7 13l9 5"/><g fill="var(--letter-в)"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></g>',
  play: '<circle cx="12" cy="12" r="10" fill="var(--bg-card)"/><path d="M10 7.5 17 12l-7 4.5z" fill="var(--letter-б)" stroke-width="1.6"/>',
  pencil: '<path d="m3 21 1-6L16 3q2-2 5 1 2 2 0 4L9 20z" fill="var(--letter-у)"/><path d="m4 15 5 5M14 5l5 5M3 21h7"/>',
};

export function withButtonIcons(html) {
  return html.replace(/<!--ICON:([a-z]+)-->/g, (_, key) => {
    if (!Object.hasOwn(drawings, key)) throw new Error('Unknown button icon ' + key);
    const badge = Object.hasOwn(badges, key);
    const stroke = badge ? 'var(--on-letter)' : 'currentColor';
    return `<svg class="action-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${stroke}" stroke-width="${badge ? 1.5 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${drawings[key]}</svg>`;
  });
}
