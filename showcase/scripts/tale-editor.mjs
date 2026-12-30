import {SKAZKI_SECTIONS} from '../src/data/skazki.mjs';
import {DUET_SLUGS} from './skazki-pages.mjs';

// Only the original, already public text. Never blend studio drafts into the build.
// A blank line separates paragraphs, a single newline keeps the lines of a verse.
export function taleSources() {
  return SKAZKI_SECTIONS.flatMap(section => section.tales
    .filter(tale => !DUET_SLUGS.includes(tale.slug))
    .map(tale => ({
      path: '/skazki/' + section.slug + '/' + tale.slug + '/',
      title: tale.title,
      // HTML discards stray NUL characters in the source of «Конёк-Горбунок».
      // Omit them in the editor as well, before validating the draft as plain text.
      body: tale.paragraphs.map(p => typeof p === 'string' ? p : p.text).join('\n\n').replaceAll('\0',''),
    })));
}
