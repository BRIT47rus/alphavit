/* Тест готовности к чтению (3-5 лет) и школе (5-7 лет) (/poleznoe/test-gotov-k-shkole/).
   Без зависимостей: рендер вопросов, подсчёт, результат с рекомендациями.
   Ответы никуда не отправляются. */

const MODES = {
  chtenie: {
    title: 'Часть 1. Готовность к чтению (3-5 лет)',
    questions: [
      'Ребёнок узнаёт знакомые буквы на вывесках и упаковках (А, М, О) и радуется им?',
      'Может назвать первый звук в простом слове: «мама», «сок», «дом»?',
      'Слушает короткую книжку до конца и отвечает, про кого она?',
      'Различает на слух похожие слова: «мишка» и «миска», «коза» и «коса»?',
      'Лепит, обводит, рисует линии: рука слушается карандаша?',
      'Играет со звуками: изображает, кто как «говорит» (ж-ж-ж, с-с-с)?',
      'Сам просит показать буквы или спросить, что написано?',
    ],
    bands: [
      {
        min: 11,
        title: 'Буквы уже знакомы - самое время складывать их в слоги',
        text: 'Основа есть: звук, картинка и рука работают вместе. Дальше двигаемся к слогам и первым словам.',
        links: [
          ['/kubiki-zayceva/', 'Кубики Зайцева онлайн: складываем слова из слогов'],
          ['/poleznoe/slova-iz-3-i-4-bukv/', 'Слова из 3 и 4 букв для первого чтения'],
          ['/poleznoe/trenazher-bukv/', 'Тренажёр одной буквы - дособучить пропущенные'],
        ],
      },
      {
        min: 6,
        title: 'Начало положено - закрепляем буквы без давления',
        text: 'Ребёнок уже тянется к буквам, но часть ещё не закрепилась. Короткие занятия по 10 минут в день быстро закроют пробелы.',
        links: [
          ['/alfavit-online/', 'Алфавит онлайн: буква, звук и слова на неё'],
          ['/pechat/propisi/', 'Прописи всех букв: обводка и строчки'],
          ['/poleznoe/stihi-dlya-bukv/', 'Стихи для букв: образы для запоминания'],
        ],
      },
      {
        min: 0,
        title: 'Пока рано - и это нормально',
        text: 'В 3-4 года ответ «пока нет» на большинство вопросов - норма. Задача сейчас не учить буквы, а копить опыт: звуки, картинки, слушание книжек. Тест можно повторить через 2-3 месяца.',
        links: [
          ['/igry/najdi-i-pokazhi/', '«Найди и покажи»: слушаем и находим'],
          ['/raskraski/', 'Раскраски-азбука: буква через картинку'],
          ['/poleznoe/kak-nauchit-rebenka-chitat/', 'Как научить ребёнка читать: с чего начать'],
        ],
      },
    ],
  },
  shkola: {
    title: 'Часть 2. Готовность к школе (5-7 лет)',
    questions: [
      'Называет своё имя, фамилию, возраст и город, где живёт?',
      'Узнаёт и называет большинство букв алфавита?',
      'Пересказывает короткую сказку и отвечает на вопросы «почему»?',
      'Считает до 10 и обратно, понимает вопрос «сколько»?',
      'Отличает лево и право, верх и низ?',
      'Держит ручку и обводит по линиям, не уставая за 10 минут?',
      'Может 10-15 минут заниматься за столом без капризов?',
      'Сам одевается и убирает за собой, хотя бы с напоминанием?',
      'Дослушивает задание до конца и повторяет его своими словами?',
      'Сам интересуется буквами, цифрами и книжками?',
    ],
    bands: [
      {
        min: 16,
        title: 'Хорошая готовность - укрепляем навыки',
        text: 'Ребёнок уже умеет главное: слушать задание, доводить дело до конца и держать ручку. Летом полезно закрепить буквы и счёт, чтобы первый класс начался уверенно.',
        links: [
          ['/poleznoe/chek-list-k-shkole/', 'Чек-лист к школе: полный список навыков'],
          ['/poleznoe/trenazher-bukv/', 'Тренажёр одной буквы: до автоматизма'],
          ['/pechat/propisi/', 'Прописи: посадка, обводка, строчки'],
        ],
      },
      {
        min: 8,
        title: 'Часть навыков уже есть - добираем остальное',
        text: 'Посмотрите, на какие вопросы ответ был «пока нет»: это и есть план на ближайшие месяцы. Речь - сказки вслух, счёт - игры с количеством, усидчивость - спокойные настольные занятия.',
        links: [
          ['/poleznoe/skazki-po-vozrastam/', 'Сказки по возрастам: тренируем пересказ'],
          ['/poleznoe/schitat-do-10/', 'Как научить считать до 10'],
          ['/pechat/labirinty/', 'Бумажные лабиринты: тренируем усидчивость'],
        ],
      },
      {
        min: 0,
        title: 'Времени достаточно - идём спокойным темпом',
        text: 'Такой результат у 5-6-летнего ребёнка - повод не спешить, а не тревожиться. Больше игр без принуждения, книжек вслух и бытовой самостоятельности. Пересдайте тест через 2-3 месяца и следите за динамикой.',
        links: [
          ['/poleznoe/razvivashki-dlya-rebenka-1-5-goda/', 'Спокойные развивашки без зубрёжки'],
          ['/poleznoe/slovesnye-igry-v-dorogu/', 'Словесные игры в дорогу'],
          ['/poleznoe/rebenok-ne-hochet-uchit-bukvy/', 'Если буквы пока не хочется учить'],
        ],
      },
    ],
  },
};

const OPTIONS = [
  ['2', 'да'],
  ['1', 'иногда'],
  ['0', 'пока нет'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-quiz]');
  if (root) {
    const start = root.querySelector('[data-quiz-start]');
    const form = root.querySelector('[data-quiz-form]');
    const holder = root.querySelector('[data-quiz-questions]');
    const counter = root.querySelector('[data-quiz-counter]');
    const resultBox = root.querySelector('[data-quiz-result]');
    const backBtn = form.querySelector('[data-quiz-back]');
    let mode = null;

    const renderQuestions = (m) => {
      const data = MODES[m];
      holder.innerHTML = data.questions
        .map((q, i) => `
        <fieldset class="quiz__q">
          <legend>${i + 1}. ${esc(q)}</legend>
          ${OPTIONS.map(([val, label]) => `
          <label class="quiz__opt"><input type="radio" name="q${i}" value="${val}" required> ${label}</label>`).join('')}
        </fieldset>`)
        .join('');
    };

    const updateCounter = () => {
      const total = MODES[mode].questions.length;
      const done = MODES[mode].questions.filter((_, i) => form.querySelector(`input[name="q${i}"]:checked`)).length;
      counter.textContent = `Отвечено: ${done} из ${total}`;
    };

    const score = () =>
      MODES[mode].questions.reduce(
        (sum, _, i) => sum + Number((form.querySelector(`input[name="q${i}"]:checked`) || {}).value || 0),
        0,
      );

    const renderResult = () => {
      const data = MODES[mode];
      const total = data.questions.length * 2;
      const points = score();
      const band = data.bands.find((b) => points >= b.min) || data.bands[data.bands.length - 1];
      resultBox.innerHTML = `
        <h3>${esc(band.title)}</h3>
        <p class="quiz__score">${points} из ${total} баллов · ${esc(data.title.split('. ')[1] || '')}</p>
        <p>${esc(band.text)}</p>
        <p><strong>С чего начать:</strong></p>
        <ul>${band.links.map(([href, label]) => `<li><a href="${href}">${esc(label)}</a></li>`).join('')}</ul>
        <div class="btn-row">
          <button class="btn btn--outline" type="button" data-quiz-again>Пройти ещё раз</button>
          <a class="btn btn-cta" href="/bukvosha/">Играть в «Буквошу»</a>
        </div>`;
      form.hidden = true;
      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    start.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-mode]');
      if (!btn) return;
      mode = btn.dataset.mode;
      renderQuestions(mode);
      start.hidden = true;
      form.hidden = false;
      resultBox.hidden = true;
      updateCounter();
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    form.addEventListener('change', updateCounter);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      renderResult();
    });
    backBtn.addEventListener('click', () => {
      form.hidden = true;
      resultBox.hidden = true;
      start.hidden = false;
      start.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    resultBox.addEventListener('click', (event) => {
      if (!event.target.closest('[data-quiz-again]')) return;
      resultBox.hidden = true;
      start.hidden = false;
      start.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}
