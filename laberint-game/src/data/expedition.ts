export const EXPEDITION_KEY = '@laberint_expedition';
export const DRAFT_KEY = '@laberint_expedition_draft';

export const WORLDS = [
  { title: 'Подводное царство', short: 'Море', intro: 'Осьминог потерял жемчужину. Пройдём через кораллы!',
    prize: 'Волшебная жемчужина', help: 'Пузырьки защитят от осьминога. Течение несёт вперёд.',
    words: ['КИТ', 'КРАБ', 'РИФ', 'РЫБА', 'ВОЛНА', 'ЖЕМЧУГ'] },
  { title: 'Египет', short: 'Египет', intro: 'Под песком спит древний город. Найдём солнечный ключ!',
    prize: 'Солнечный ключ', help: 'Ключ защищает от мумии. На песке теряешь ход.',
    words: ['НИЛ', 'КОТ', 'ПЕСОК', 'ХРАМ', 'СФИНКС', 'СОЛНЦЕ'] },
  { title: 'Мир динозавров', short: 'Дино', intro: 'Вулкан проснулся! Поможем малышу вернуться в гнездо.',
    prize: 'Яйцо динозавра', help: 'Яйцо даёт защиту. Когда падает камень, обойди его.',
    words: ['ЛЕС', 'ЯЙЦО', 'ЛАВА', 'СКАЛА', 'ДИНО', 'ВУЛКАН'] },
  { title: 'Пиратский остров', short: 'Пираты', intro: 'В бутылке письмо с корабля. Отправляемся за кладом!',
    prize: 'Сундук капитана', help: 'Карта покажет путь. После выстрела пушки беги мимо.',
    words: ['БОТ', 'МАЯК', 'КАРТА', 'ПАРУС', 'ЯКОРЬ', 'КЛАД'] },
  { title: 'Небесный город', short: 'Небо', intro: 'Мост из облаков растаял. Полетим к городу на радуге!',
    prize: 'Радужные крылья', help: 'Крылья позволяют перелететь стенку. Ветер несёт вперёд.',
    words: ['ЛУЧ', 'НЕБО', 'ВЕТЕР', 'ОБЛАКО', 'ПОЛЁТ', 'РАДУГА'] },
] as const;

export const MODES = {
  story: 'Путешествие', hide: 'Прятки', rescue: 'Спасатель', mini: 'Для малышей', custom: 'Конструктор',
  treasure: 'Охота за сокровищами', memory: 'Лабиринт на память', endless: 'Бесконечное путешествие', duo: 'Вдвоём',
};
export type Mode = keyof typeof MODES;
export const EPISODES = WORLDS.flatMap((w, index) =>
  w.words.map((word, i) => ({ id: index * 6 + i + 1, world: index, part: i + 1, word })));
export type Draft = { start: number; end: number; walls: number[] };
export const BLANK: Draft = { start: 0, end: 24, walls: [] };
export type Voyage = { origin: number; lap: number };
export type Progress = { won: number[]; badges: string[]; voyage?: Voyage };
/** Каждый новый остров меняет мир и рисунок. Через тридцать раундов
 * вернётся знакомое слово, а маршрут строится заново по номеру остановки. */
export function voyageLevel({ origin, lap }: Voyage) {
  return ((origin - 1 + ((lap - 1) % 30) * 7) % 30) + 1;
}

export function readProgress(raw: string | null): Progress {
  try {
    const data = JSON.parse(raw ?? '{}');
    const won = EPISODES.map(e => e.id).filter(id => Array.isArray(data?.won) && data.won.includes(id));
    const badges = [...new Set<string>((Array.isArray(data?.badges) ? data.badges : [])
      .filter((b: unknown) => typeof b === 'string' && /^(hide|rescue|custom|mini|treasure|memory|duo|endless)-([1-9]|[12]\d|30)$/.test(b)))];
    const voyage = data?.voyage;
    if (voyage && Number.isInteger(voyage.origin) && voyage.origin >= 1 && voyage.origin <= 30
      && Number.isSafeInteger(voyage.lap) && voyage.lap >= 1 && voyage.lap < Number.MAX_SAFE_INTEGER) {
      return { won, badges, voyage: { origin: voyage.origin, lap: voyage.lap } };
    }
    return { won, badges };
  } catch { return { won: [], badges: [] }; }
}
