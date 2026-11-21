/* Генератор английского раздела «Игры»: /en/igry/ и 12 страниц мини-игр.
   Русские страницы остаются рукописными в src/pages/igry/; здесь — их английские версии.
   Слаги сохраняем русские, чтобы пара RU/EN и hreflang собирались один-к-одному. */

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SITE_NAME = 'Bukwosha';
const PLAY = 'https://game.bukwosha.ru';

const GAMES = [
  {
    slug: 'shariki',
    h1: 'Bubbles: pop letters and train attention',
    title: 'Bubbles game — letters online | Bukwosha',
    description: 'Bubbles: pop the bubble a voice names and train attention. A lively voiced game for kids aged 2–7, free in the browser on a phone or a computer.',
    keywords: 'bubbles game, letters game for kids, attention game, pop bubbles, educational game for toddlers',
    lead: '“Bubbles” is a cheerful attention game: bubbles float across the screen while a voice names a letter or a task.',
    image: '/img/games/bubbles.webp', imageAlt: 'Bubbles game logo', logo: true,
    play: `${PLAY}/bubbles`,
    sections: [
      { h: 'What to do', p: 'The child listens to the task and pops the right bubble. Some bubbles are special, and the weather on the screen changes. A mistake is no disaster: the bubble just pops and the game goes on.' },
      { h: 'What it trains', p: 'The game develops attention and listening: the child hears a sound and quickly finds it on the screen. For little ones who find it hard to sit still, this is a short and lively format.' },
      { h: 'Tips for parents', p: 'Check the sound before playing: the voice gives the task. If the child gets distracted, calmly come back to the game a few minutes later. A short session of five to seven minutes suits Bubbles well.' },
    ],
  },
  {
    slug: 'tri-v-ryad',
    h1: 'Match 3: find three matching toys',
    title: 'Match 3 game — three in a row | Bukwosha',
    description: 'Match 3: swap neighbouring toys to line up three of a kind. A bright attention game for kids aged 2–7, free in the browser, no sign-up or reading needed.',
    keywords: 'match 3 game for kids, three in a row, attention game, toys game, free browser game for toddlers',
    lead: '“Match 3” is an attention game with bright toys: swap two neighbouring pieces to line up three of a kind.',
    image: '/img/screens/bukvosha/03-match3.webp', imageAlt: 'Match 3 game: lining up three matching toys',
    play: `${PLAY}/match3`,
    sections: [
      { h: 'How to play', p: 'The child drags a toy onto the neighbouring square. If three of a kind line up, they disappear and new ones appear in their place. The goal is to find a move and enjoy the sound and the flash.' },
      { h: 'Why a toddler needs it', p: 'The game teaches a child to notice what is alike and to tell objects apart by colour and shape. It is a warm-up for attention between the other Bukwosha games, and it needs no knowledge of letters.' },
      { h: 'Tips for parents', p: 'The game goes well in a calm setting, without rushing. Praise the search for a move, not the speed. If it is hard, show one move together: after that the child manages alone.' },
    ],
  },
  {
    slug: 'najdi-bukvu',
    h1: 'Find the letter: listen and spot it',
    title: 'Find the letter game — listening | Bukwosha',
    description: 'Find the letter: a voice names a letter and the child taps it among the others. A short listening game for kids aged 3–7, free in the browser, no sign-up.',
    keywords: 'find the letter game, letters by ear, listening game for kids, learn letters online, educational game',
    lead: 'In “Find the letter” a voice names a letter, and the child finds it among the other options.',
    image: '/img/games/game.webp', imageAlt: 'Find the letter game logo', logo: true,
    play: `${PLAY}/game`,
    sections: [
      { h: 'How to play', p: 'The screen shows several letters. The child hears a task, for example “Find the letter M”, and taps the right one. A correct answer is followed by a praise sound, and after a mistake the game offers another try.' },
      { h: 'What it teaches', p: 'The game trains listening: the link between a sound and a letter. It suits children who already know some letters but do not yet tell them apart by ear. The session is short and easy to fit into the day.' },
      { h: 'Tips for parents', p: 'Give the task aloud too: “Where is the letter O?” Let the child answer with a voice and then touch the screen. If the answer is wrong, calmly repeat the letter and try together.' },
    ],
  },
  {
    slug: 'bukva-poteryalas',
    h1: 'The missing letter: guess the vanished letter',
    title: 'The missing letter game — guess it | Bukwosha',
    description: 'The missing letter: a picture and a word with one letter gone, and the child picks the right one. A voiced game for kids aged 3–7, free in the browser.',
    keywords: 'missing letter game, guess the letter, word game for kids, reading game, educational game for toddlers',
    lead: 'There is an empty space in the word, and the child has to work out which letter has gone. For example, in the Russian word for “rocket”.',
    image: '/img/screens/bukvosha/01-missing-letter.webp', imageAlt: 'The missing letter game: guessing the vanished letter in a word',
    play: `${PLAY}/missing-letter`,
    sections: [
      { h: 'How to play', p: 'The screen shows a picture and a word with one letter missing. The child picks a letter from the options. A voice says the word aloud, so the hint is always there.' },
      { h: 'What it teaches', p: 'The game teaches a child to guess a letter from its sound and meaning. It trains attention and lays the base for reading: the child links the word, the picture and the letters.' },
      { h: 'Tips for parents', p: 'Say the word aloud before and after the answer. Ask: “Which sound has gone?” That way the child links sound and letter, not just the picture. Finished words can be repeated any day.' },
    ],
  },
  {
    slug: 'sobiraem-slova',
    h1: 'Build a word: make words from syllables',
    title: 'Build a word game — syllables | Bukwosha',
    description: 'Build a word: drag syllables into place and hear the finished word read aloud. Tasks with 2, 3 and 4 syllables for kids aged 3–7, free in the browser.',
    keywords: 'build a word game, syllables for kids, learn to read syllables, word game, reading game for toddlers',
    lead: 'In “Build a word” the child puts a word together from syllables. The picture hints at which word is needed.',
    image: '/img/games/build-word.webp', imageAlt: 'Build a word game logo', logo: true,
    play: `${PLAY}/build-word`,
    sections: [
      { h: 'How to play', p: 'Under the picture there are empty cells, and at the bottom, syllables. The child drags the syllables into the right order. When the word is built, it is said aloud in full, and the little one hears the result.' },
      { h: 'What it teaches', p: 'The game shows that a word is made of syllables and teaches a child to join them. This is one of the steps to reading: first syllables, then whole words. Tasks have 2, 3 or 4 syllables, so progress can be gradual.' },
      { h: 'Tips for parents', p: 'Start with a short word the child already knows from the picture, for example MAMA. Let the child choose the syllables while you say them aloud. Move on gradually to words of three and four syllables.' },
    ],
  },
  {
    slug: 'sobiraem-predlozheniya',
    h1: 'Build a sentence: put the words in order',
    title: 'Build a sentence game — word order | Bukwosha',
    description: 'Build a sentence: put the mixed-up words in order to match the picture. A voiced reading game for kids aged 4–7, free in the browser, no sign-up.',
    keywords: 'build a sentence game, word order for kids, reading sentences, learn to read phrases, educational game',
    lead: 'In “Build a sentence” the child puts words in the right order to make a phrase that fits the picture.',
    image: '/img/games/build-sentence.webp', imageAlt: 'Build a sentence game logo', logo: true,
    play: `${PLAY}/build-sentence`,
    sections: [
      { h: 'How to play', p: 'The words are mixed up, and the child picks them one by one and puts them in place. The picture helps to understand the meaning of the phrase. The finished sentence is read aloud in full, and the little one hears how it sounds.' },
      { h: 'Why it helps', p: 'The child learns to read phrases with understanding: to see that words follow a certain order and make sense. The game suits the stage when single words already come together but sentences are still unusual.' },
      { h: 'Tips for parents', p: 'Read the sentence aloud together with the child and ask what came out. If the order is wrong, do not correct it for the child: let them hear that the phrase sounds different. The game works best without hurry.' },
    ],
  },
  {
    slug: 'memory',
    h1: 'Memory: find the matching pairs',
    title: 'Memory game — matching pairs | Bukwosha',
    description: 'Memory: the classic pair-matching game with letters and pictures for kids aged 2–7. Trains memory and attention, free in the browser, no sign-up needed.',
    keywords: 'memory game for kids, matching pairs, find a pair, memory and attention, educational game for toddlers',
    lead: '“Memory” is the classic memory game: the cards lie face down, and the child has to find the matching pairs.',
    image: '/img/games/memory.webp', imageAlt: 'Memory game logo', logo: true,
    play: `${PLAY}/memory`,
    sections: [
      { h: 'How to play', p: 'The child turns over two cards. If they match, the pair stays open. If not, the cards are turned back and the little one tries to remember where everything is.' },
      { h: 'What it teaches', p: 'The game trains memory and attention. Together with letters and pictures it helps remember the link “letter — sound — picture”. Mistakes are not punished here: they are part of the game.' },
      { h: 'Tips for parents', p: 'Start with a small number of pairs and add more later. Name the pictures aloud when the child turns a card over. Remembering together is easier and more fun than alone.' },
    ],
  },
  {
    slug: 'risovalka',
    h1: 'Drawing: trace letters with a finger',
    title: 'Drawing game — trace the letters | Bukwosha',
    description: 'Drawing: trace letters along their outline with a finger or the mouse. First steps in writing, fine motor skills and colour choice, free for kids aged 3–7.',
    keywords: 'trace letters game, drawing game for kids, learn to write letters, fine motor skills, educational game',
    lead: 'In “Drawing” the child traces a letter along its outline. This is the first meeting with writing a letter.',
    image: '/img/games/trace-letter.webp', imageAlt: 'Drawing game logo', logo: true,
    play: `${PLAY}/trace-letter`,
    sections: [
      { h: 'How to play', p: 'The screen shows the outline of a letter, and the child follows it with a finger or the mouse. There are coloured stamps, and you can choose the colour and the line width. When the tracing is done, it is time for the next letter.' },
      { h: 'Why it helps', p: 'The movement of the hand helps remember the shape of a letter. Tracing trains fine motor skills and prepares the hand for writing. If another letter is wanted, there is a change button, large and easy to see.' },
      { h: 'Tips for parents', p: 'Keep a sample of the letter nearby if the child needs a hint. Praise a neat line and the wish to try. Tracing can be repeated many times: that is how the hand remembers the movement.' },
    ],
  },
  {
    slug: 'zmeyka',
    h1: 'Snake: collect letters and words',
    title: 'Snake game — letters and words | Bukwosha',
    description: 'Snake: steer the snake, eat the right letters and collect words in an album. A moving letter game for kids aged 4–7, free in the browser, no sign-up.',
    keywords: 'snake game for kids, letters game, word album, collect letters, educational game for kids',
    lead: '“Snake” is the familiar game with letters: the snake grows when it eats the right letter, and the words it finds go into an album.',
    image: '/img/games/snake.webp', imageAlt: 'Snake game logo', logo: true,
    play: `${PLAY}/snake`,
    sections: [
      { h: 'How to play', p: 'The child steers the snake with a joystick or the buttons. The task is to eat the right letters. Words that are built open cards in the word album.' },
      { h: 'What it teaches', p: 'The game joins letters into words and adds movement. The album helps to come back to the words already found and to repeat them. Parents can set the snake speed in the parent zone.' },
      { h: 'Tips for parents', p: 'Set the speed in the parent zone to suit the child age. Before playing, recall the words from the album together. Do not scold for a loss: the snake grows even with mistakes.' },
    ],
  },
  {
    slug: 'mozaika',
    h1: 'Mosaic: build a picture from pieces',
    title: 'Mosaic game — picture puzzle | Bukwosha',
    description: 'Mosaic: a calm picture puzzle for kids aged 2–7. Drag the pieces into place, hear a praise and move on to the next picture. Free, no timers, no sign-up.',
    keywords: 'mosaic game for kids, picture puzzle, drag and drop game, spatial thinking, educational game for toddlers',
    lead: 'In “Mosaic” a picture is put together from pieces. The child drags each piece to its place.',
    image: '/img/screens/bukvosha/02-mosaic.webp', imageAlt: 'Mosaic game: the child drags pieces of a picture into place',
    play: `${PLAY}/mosaic`,
    sections: [
      { h: 'How to play', p: 'The pieces lie next to the board. The child drags them with a finger or the mouse. When a piece goes to the right place, it clicks into position and a voice praises the child. A picture can be finished completely, and then it is time for the next one.' },
      { h: 'What it teaches', p: 'Mosaic develops spatial thinking and fine motor skills, and teaches a child to look both at the whole and at its parts. The game is calm, with no timers: it can be played at one’s own pace.' },
      { h: 'Tips for parents', p: 'Start with a simple picture and ask the child to name what is on it. You can hint where a piece roughly belongs, but let the child place it. That is how you see attention growing.' },
    ],
  },
  {
    slug: 'najdi-i-pokazhi',
    h1: 'Find and show: spot the objects in a picture',
    title: 'Find and show game — spot it | Bukwosha',
    description: 'Find and show: an attention game where the child finds the object a voice names in a busy picture. Voiced tasks, no reading needed, free for kids aged 2–7.',
    keywords: 'find and show game, spot the object, attention game for kids, look and find, educational game for toddlers',
    lead: '“Find and show” is an attention game: the picture is full of objects, and the child has to find the one the voice names.',
    image: '/img/games/spot-it.webp', imageAlt: 'Find and show game logo', logo: true,
    play: `${PLAY}/spot-it`,
    sections: [
      { h: 'How to play', p: 'At the bottom there is a task, for example to find a certain object. The child looks for it in the big picture and touches it. The task is voiced, so no reading is needed.' },
      { h: 'What it teaches', p: 'The game teaches a child to look and listen carefully and to link a word with an object. This is important preparation for reading: the child learns to find the right thing among many details.' },
      { h: 'Tips for parents', p: 'Before the search, say the object from the task aloud. Ask where it might be and look at the picture together. Praise patience: searching a big picture takes time.' },
    ],
  },
  {
    slug: 'narisuy-bukvu',
    h1: 'Draw the letter: writing with a finger',
    title: 'Draw the letter game — writing | Bukwosha',
    description: 'Draw the letter: the child writes letters with a finger or the mouse, following a sample. Trains the hand and memory, free for kids aged 3–7, no sign-up.',
    keywords: 'draw the letter game, learn to write letters, finger writing, letter shapes, educational game for toddlers',
    lead: 'In “Draw the letter” the child tries to write a letter alone: with a finger or the mouse, following a sample.',
    image: '/img/games/draw-letter.webp', imageAlt: 'Draw the letter game logo', logo: true,
    play: `${PLAY}/draw-letter`,
    sections: [
      { h: 'How to play', p: 'The child draws a line along the letter. The game shows where to go and marks the progress. If the little one goes off track, the hint helps find the right direction.' },
      { h: 'Why it helps', p: 'Writing trains the hand and links the shape of a letter with its sound. Drawing with a finger helps remember letters better than just looking at them.' },
      { h: 'Tips for parents', p: 'Let the child first hear the name of the letter, then trace it with a finger. Together say what the letter looks like. Do not demand a perfect line: the attempt and the repetition matter more.' },
    ],
  },
];

const head = ({ site, url, title, description, keywords, jsonld }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="${esc(keywords)}">
  <link rel="canonical" href="${site}${url}">
  <!--HREFLANG-->
  <meta name="theme-color" content="#a8d8ff">

  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${site}${url}">
  <meta property="og:image" content="${site}/img/og-cover.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Bukwosha game logo on the brand gradient">
  <meta property="og:locale" content="en_US">
  <meta property="og:site_name" content="${SITE_NAME}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${site}/img/og-cover.jpg">

  <link rel="icon" href="/img/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/img/icons/apple-touch-icon-180.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/css/theme.css">
  <link rel="stylesheet" href="/css/main.css">
${jsonld.map((o) => `  <script type="application/ld+json">\n  ${JSON.stringify(o, null, 2).split('\n').join('\n  ')}\n  </script>`).join('\n')}
</head>`;

const body = (inner) => `<body>
  <!--HEADER-->

  <main id="main">
    <div class="page page--narrow">
${inner}
    </div>
  </main>

  <!--FOOTER-->

  <script src="/js/main.js" defer></script>
</body>
</html>
`;

const crumbs = (items) =>
  `<nav class="crumbs" aria-label="Section navigation">\n        ` +
  items.map((it, i) => (i === items.length - 1 ? `<span>${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a><span aria-hidden="true">›</span>`)).join('') +
  `\n      </nav>`;

const crumbsLd = (site, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: site + it.url })),
});

/* Соседние игры для блока «Другие игры»: три игры рядом по кругу + общие ссылки. */
const relatedFor = (slug) => {
  const idx = GAMES.findIndex((g) => g.slug === slug);
  const picks = [1, 2, 3].map((n) => GAMES[(idx + n) % GAMES.length]);
  return [
    ...picks.map((g) => `<li><a href="/en/igry/${g.slug}/">${esc(g.h1.split(':')[0])}</a></li>`),
    '<li><a href="/en/bukvosha/">The Bukwosha game</a></li>',
    '<li><a href="/en/igry/">All mini-games</a></li>',
  ].join('\n          ');
};

const INDEX_GROUPS = [
  {
    id: 'learn',
    h: 'Learn',
    items: [
      { name: 'Alphabet: Russian letters for kids aged 3–5', href: `${PLAY}/study`, external: true },
      { name: 'Find the letter: listen and spot it', href: '/en/igry/najdi-bukvu/' },
      { name: 'The missing letter: guess the vanished letter', href: '/en/igry/bukva-poteryalas/' },
      { name: 'Find and show: spot the objects in a picture', href: '/en/igry/najdi-i-pokazhi/' },
      { name: 'Draw the letter: writing with a finger', href: '/en/igry/narisuy-bukvu/' },
    ],
  },
  {
    id: 'play',
    h: 'Play',
    items: [
      { name: 'Bubbles: pop letters and train attention', href: '/en/igry/shariki/' },
      { name: 'Match 3: find three matching toys', href: '/en/igry/tri-v-ryad/' },
      { name: 'Memory: find the matching pairs', href: '/en/igry/memory/' },
      { name: 'Drawing: trace letters with a finger', href: '/en/igry/risovalka/' },
      { name: 'Snake: collect letters and words', href: '/en/igry/zmeyka/' },
      { name: 'Mosaic: build a picture from pieces', href: '/en/igry/mozaika/' },
    ],
  },
  {
    id: 'read',
    h: 'Read',
    items: [
      { name: 'Zaitsev cubes: syllables and reading by blocks', href: `${PLAY}/zaitsev-cubes`, external: true },
      { name: 'Syllables: the letter piano', href: `${PLAY}/letter-piano`, external: true },
      { name: 'Build a word: make words from syllables', href: '/en/igry/sobiraem-slova/' },
      { name: 'Build a sentence: put the words in order', href: '/en/igry/sobiraem-predlozheniya/' },
    ],
  },
];

export function igryPages(site) {
  const pages = [];
  const home = { name: 'Home', url: '/en/' };
  const games = { name: 'Games', url: '/en/igry/' };

  /* Индекс раздела */
  {
    const url = '/en/igry/';
    const title = 'All Bukwosha mini-games — online and free';
    const description = 'All 15 Bukwosha mini-games for kids aged 2–7: letters, syllables, words and sentences. Free in the browser, no sign-up, on a phone or a computer.';
    const keywords = 'mini-games for kids, letters games, reading games, free browser games for kids, educational games for toddlers';
    const groups = INDEX_GROUPS.map((g) => `      <section class="section-card" aria-labelledby="g-${g.id}">
        <h2 id="g-${g.id}">${g.h}</h2>
        <ul>
          ${g.items.map((it) => `<li><a href="${it.href}"${it.external ? ' target="_blank" rel="noopener"' : ''}>${esc(it.name)}</a></li>`).join('\n          ')}
        </ul>
      </section>`).join('\n\n');
    const inner = `      ${crumbs([home, games])}
      <div class="page-panel hero-panel">
        <h1>All Bukwosha mini-games</h1>
        <p class="lead">Bukwosha has 15 mini-games. The basic games are free, and every task is voiced in Russian. Pick a game and open its page.</p>
      </div>

${groups}

      <section class="section-card" aria-labelledby="play">
        <h2 id="play">Start with the first game</h2>
        <p>If you are choosing a game for the first time, start with the Alphabet: there the child meets letters one by one, with sounds and pictures.</p>
        <div class="btn-row">
          <a class="btn btn-cta" href="${PLAY}/" target="_blank" rel="noopener" data-game-link>▶ Play Bukwosha</a>
        </div>
      </section>`;
    pages.push({
      url, dist: 'en/igry/index.html', lang: 'en', ru: '/igry/',
      html: head({
        site, url, title, description, keywords,
        jsonld: [
          { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: site + url, inLanguage: 'en', isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: site + '/en/' } },
          crumbsLd(site, [home, games]),
        ],
      }) + '\n' + body(inner),
    });
  }

  /* Страницы игр */
  for (const g of GAMES) {
    const url = `/en/igry/${g.slug}/`;
    const items = [home, games, { name: g.h1, url }];
    const sections = g.sections.map((s, i) => `      <section class="section-card${i === 0 ? ' accent-edge--blue' : ''}" aria-labelledby="s${i}">
        <h2 id="s${i}">${esc(s.h)}</h2>
        <p>${esc(s.p)}</p>
      </section>`).join('\n\n');
    const inner = `      ${crumbs(items)}
      <div class="page-panel hero-panel">
        <h1>${esc(g.h1)}</h1>
        <p class="lead">${esc(g.lead)}</p>
        <img class="game-hero${g.logo ? ' game-hero--logo' : ''}" src="${g.image}" alt="${esc(g.imageAlt)}" width="${g.logo ? 512 : 1200}" height="${g.logo ? 512 : 750}">
        <div class="cta-wrap">
          <a class="btn btn-cta" href="${g.play}" target="_blank" rel="noopener" data-game-link>▶ Play</a>
          <p class="cta-note">Free in the browser. No sign-up.</p>
        </div>
      </div>

${sections}

      <section class="section-card" aria-labelledby="related">
        <h2 id="related">Other Bukwosha games</h2>
        <ul>
          ${relatedFor(g.slug)}
        </ul>
      </section>`;
    pages.push({
      url, dist: `en/igry/${g.slug}/index.html`, lang: 'en', ru: `/igry/${g.slug}/`,
      html: head({
        site, url, title: g.title, description: g.description, keywords: g.keywords,
        jsonld: [
          { '@context': 'https://schema.org', '@type': 'WebPage', name: g.title, url: site + url, inLanguage: 'en', isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: site + '/en/' } },
          crumbsLd(site, items),
        ],
      }) + '\n' + body(inner),
    });
  }

  return pages;
}
