/* Слоговое деление для материалов «чтение по слогам» (2026-12-08).
   Правило букваря: сколько гласных - столько слогов; граница между двумя
   гласными ставится:
   - после гласной, если между ними нет согласных (Я|ИЧ-КО: Я-ИЧ-КО);
   - после первого согласного, если их два и больше (АР-БУЗ, КОШ-КА, НЕМ-НОЖ-КО);
   - перед согласным, если он один (РЫ-БА, ЛУ-НА);
   - сразу после Й/Ь/Ъ, когда знак есть в группе (МАЙ-КА, ПИСЬ-МО, ПОДЪ-ЕЗД).
   Деление условное (как в букварных материалах): иначе бы понадобился
   словарь исключений. Слова-исключения обрабатываются вручную в данных. */

const VOWELS = new Set(['а', 'е', 'ё', 'и', 'о', 'у', 'ы', 'э', 'ю', 'я']);
const SIGNS = new Set(['й', 'ь', 'ъ']);
const WORD_RE = /[а-яё\u0301]+(?:-[а-яё\u0301]+)*/g;

/* Знак ударения (U+0301) - отдельный код-поинт, но часть НАПИСАНИЯ гласной.
   Без склейки деление разрезало пару «гласная + ударение»: ЗА́ЯЦ → ЗА-́ЯЦ
   (знак уезжал в начало второго слога). Теперь единица деления - графема:
   буква вместе со следующими за ней комбинирующими знаками. */
const graphemes = (s) => {
  const out = [];
  for (const ch of s) {
    if (/[\u0300-\u036f\u0483-\u0489]/.test(ch) && out.length > 0) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
};

/* Один кусок без знаков препинания и пробелов (может содержать дефис). */
export function syllabifyChunk(chunk) {
  return chunk
    .split('-')
    .map((part) => {
      const w = graphemes(part);
      const vi = [];
      w.forEach((ch, i) => {
        if (VOWELS.has(ch[0])) vi.push(i);
      });
      if (vi.length <= 1) return part;
      const bounds = [];
      for (let k = 0; k < vi.length - 1; k++) {
        const a = vi[k];
        const b = vi[k + 1];
        const cluster = [];
        for (let i = a + 1; i < b; i++) cluster.push(i);
        const signs = cluster.filter((i) => SIGNS.has(w[i][0]));
        const plain = cluster.filter((i) => !SIGNS.has(w[i][0]));
        let cut;
        if (signs.length > 0) cut = signs[signs.length - 1] + 1;
        else if (plain.length >= 2) cut = plain[0] + 1;
        else if (plain.length === 1) cut = plain[0];
        else cut = b; /* знаков и согласных нет - после гласной */
        bounds.push(cut);
      }
      /* соседние границы и граница на краях слова не нужны */
      const parts = [];
      let prev = 0;
      for (const cut of bounds) {
        if (cut > prev && cut < w.length) {
          parts.push(w.slice(prev, cut).join(''));
          prev = cut;
        }
      }
      parts.push(w.slice(prev).join(''));
      return parts.filter((p) => p.length > 0).join('-');
    })
    .join('-');
}

/* HTML куска: слоги через дефис, гласные выделены <b class="vow">.
   Вызывается ПОСЛЕ esc() текста (буквы не затрагиваются экранированием). */
export function syllableHtml(chunk) {
  return chunk.replace(WORD_RE, (word) => {
    const syl = syllabifyChunk(word.toLowerCase());
    /* регистр не важен для выделения гласных - берём как в тексте */
    const out = graphemes(syl)
      .map((ch) => (VOWELS.has(ch[0]) ? `<b class="vow">${ch}</b>` : ch))
      .join('');
    return out;
  });
}

/* Весь абзац: экранирование + разметка слогов. */
export function paragraphSyllHtml(text) {
  return syllableHtml(esc(text));
}

/* Слоги в спанах (2026-12-16): то же деление, но каждый слог обёрнут
   <span class="syl"> - за них цепляется режим «Волшебный фонарик»
   (/js/flashlight.js на /skazki/po-slogam/): луч света подсвечивает слог
   под пальцем и озвучивает его долгим нажатием. Дефис между спанами -
   обычный текст, переносы строк работают как раньше. */
export function syllableSpansHtml(chunk) {
  return chunk.replace(WORD_RE, (word) => {
    const syl = syllabifyChunk(word.toLowerCase());
    const inner = syl.split('-').map((part) => {
      const out = graphemes(part)
        .map((ch) => (VOWELS.has(ch[0]) ? `<b class="vow">${ch}</b>` : ch))
        .join('');
      return `<span class="fsyl">${out}</span>`;
    }).join('-');
    return `<span class="fword">${inner}</span>`;
  });
}

/* Весь абзац в спанах слогов: экранирование + разметка. */
export function paragraphSyllSpansHtml(text) {
  return syllableSpansHtml(esc(text));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
