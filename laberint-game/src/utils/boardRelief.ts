import type { Landscape } from '../data/gameArt';
import type { DecorCell, WallSegment } from './mazeEngine';

const inset = 0.118;
const anchor = (x: number, y: number) => `M${Math.round(x * 1000) / 1000} ${Math.round(y * 1000) / 1000}`;

/** Скруглённая рама и внутренние перегородки отбрасывают общую тень.
 * Ширина и высота независимы, в том числе в узком поле телефона. */
export function wallContour(interior: string, columns: number, rows: number, radius: number) {
  const r = Math.max(0.15, radius - inset);
  const a = inset;
  const x = columns - a;
  const y = rows - a;
  return `${anchor(a + r, a)}H${x - r}q${r} 0 ${r} ${r}V${y - r}q0 ${r} ${-r} ${r}H${a + r}q${-r} 0 ${-r} ${-r}V${a + r}q0 ${-r} ${r} ${-r}Z ${interior}`;
}

// Относительные команды позволяют собрать весь рисунок материала в один
// SVG-путь. Число нарисованных элементов не зависит от числа клеток.
const floorMark: Record<Landscape, string> = {
  meadow: 'm-.17.09q0-.13.1-.12l.07.08q-.03-.16.08-.21v.2q.08-.13.14-.06l-.07.12Z',
  forest: 'm0 .18q-.29-.2-.08-.37q.1.05.11.23q.11-.17.2-.09q-.01.15-.23.23Z',
  candy: 'm0 .18l-.17-.18q-.08-.18.09-.17l.08.08q.13-.16.2-.01q.03.09-.2.28Z',
  space: 'm-.16 0q.13-.02.16-.19q.03.17.16.19q-.13.02-.16.19q-.03-.17-.16-.19Z',
  castle: 'm0-.19l.13.19-.13.19-.13-.19Z',
  winter: 'm0-.2l.05.15.15.05-.15.05-.05.15-.05-.15-.15-.05.15-.05Z',
};

const ruby = 'm-.052 0l.052-.054.052.054-.052.054Z';
const bead = 'm-.04 0a.04 .04 0 1 0 .08 0a.04 .04 0 1 0-.08 0Z';
const dot = 'm-.124 0a.124 .124 0 1 0 .248 0a.124 .124 0 1 0-.248 0Z';
const coping: Record<Landscape, string> = {
  meadow: 'm-.13 0q-.013-.093.07-.097q.062-.08.13.005q.097.02.046.117q-.01.103-.11.08q-.11.034-.136-.105Z',
  forest: 'm0-.142q.13.027.13.152q-.094.166-.237.065q-.067-.135.107-.217Z',
  candy: dot,
  space: 'm0-.129l.11.064v.13l-.11.064-.11-.064v-.13Z',
  castle: 'm-.095-.115h.19l.026.026v.178l-.026.026h-.19l-.026-.026v-.178Z',
  winter: 'm0-.142l.13.085-.028.127-.1.06-.113-.06-.016-.124Z',
};

export function boardRelief(scene: Landscape, walls: readonly WallSegment[], rows: number, columns: number,
  decor: readonly DecorCell[], light: boolean) {
  const hedge = scene === 'forest' || scene === 'meadow';
  const rim: string[] = [];
  const inlay: string[] = [];
  const floor: string[] = [];
  const flecks: string[] = [];
  const facets: string[] = [];
  const posts: string[] = [];
  const foliage: string[] = [];
  const bevel: string[] = [];
  const connections = new Uint8Array((columns + 1) * (rows + 1));
  const connect = (x: number, y: number) => {
    const index = y * (columns + 1) + x;
    connections[index] = connections[index]! + 1;
  };

  for (const { x1, y1, x2, y2 } of walls) {
    const vertical = x1 === x2;
    const length = vertical ? y2 - y1 : x2 - x1;
    const outer = vertical ? x1 === 0 || x1 === columns : y1 === 0 || y1 === rows;
    const delta = outer ? (x1 === columns || y1 === rows ? -inset : inset) : 0;
    if (!outer) {
      connect(x1, y1);
      connect(x2, y2);
    }
    for (let j = 0; j < length; j++) {
      const x = x1 + (vertical ? delta : j);
      const y = y1 + (vertical ? j : delta);
      const at = (u: number, v: number) => anchor(x + (vertical ? v : u), y + (vertical ? u : v));
      const salt = x1 + y1 * 5 + j + Number(vertical);
      // Верхняя грань ловит свет со стороны левого верхнего угла.
      // Стыки остаются гладкими, а просвет в коридоре не сужается.
      if (!outer && !light && !hedge) {
        bevel.push(at(.095, -.065) + (vertical ? 'v.81' : 'h.81'));
      }
      // На торцах камня, льда и леденцов продолжается рисунок верхней
      // грани. Материал виден и вдоль вертикальных стенок.
      if (!light && !outer && !hedge) {
        facets.push(vertical ? at(.16, .08) + 'l.06.119v.27l-.06-.115Z'
          : at(.1,.063) + 'h.31l.046.121h-.31Z');
      }
      if (scene === 'candy') {
        for (const step of light ? [.3, .7] : [.21, .5, .79]) {
          inlay.push(at(step - .118, vertical ? -.088 : .086)
            + (vertical ? 'l.176.127v.102l-.176-.127Z' : 'l.127-.172h.1l-.127.172Z'));
        }
      } else if (hedge) {
        // Общий силуэт стриженой изгороди. Сдвиг вдоль стены разбивает
        // повторяемость листьев, не меняя расположение торцов и поворотов.
        if (!outer) {
          for (let k = 0; k < (light ? 2 : 3); k++) {
            const phase = (salt * 7 + k * 3) % 5;
            const u = (k + .5) / (light ? 2 : 3) + (phase - 2) * .014;
            foliage.push(at(u, (phase - 2) * .014) + (phase % 2
              ? 'm-.15.014q-.024-.11.078-.115q.058-.084.123-.012q.134.005.087.139q-.029.133-.151.084q-.118.038-.137-.096Z'
              : 'm-.122.024q-.044-.108.063-.122q.081-.101.147.019q.102.085-.002.155q-.055.111-.142.037q-.059-.01-.066-.089Z'));
          }
        }
        for (const step of light ? [.28, .72] : [.22, .52, .81]) {
          const flip = (salt + Math.round(step * 10)) % 2;
          rim.push(at(step, outer ? .012 : -.008) + (flip ? 'q-.15-.02-.1-.105q.12-.02.1.105Z' : 'q.12-.01.112-.1q-.115-.025-.112.1Z'));
        }
        if (!light && salt % 4 === 1) inlay.push(at(.52,.018) + bead);
      } else if (scene === 'space') {
        rim.push(at(.5, 0) + (vertical ? 'm-.017-.32h.034v.64h-.034Z' : 'm-.32-.017v.034h.64v-.034Z'));
        if (salt % 2 === 0) inlay.push(at(.5, 0) + ruby);
      } else if (scene === 'castle') {
        for (const step of [.26, .74]) {
          rim.push(at(step, 0) + (vertical ? 'm-.09-.015h.18v.03h-.18Z' : 'm-.015-.09h.03v.18h-.03Z'));
        }
        if (!light && salt % 3 === 0) inlay.push(at(.5, 0) + ruby);
      } else {
        rim.push(at(.26, 0) + 'm-.078 0l.08-.085.075.085-.075.082Z');
        if (!light) rim.push(at(.6, 0) + (vertical ? 'm-.086-.12l.13.13-.13.19Z' : 'm-.12-.086l.13.13.19-.13Z'));
      }
    }
  }

  // Столбики только на свободных концах. После нажатия плиты заново
  // считаются оба узла удалённого ребра, без пеньков посреди прохода.
  for (let y = 1; y < rows; y++) {
    for (let x = 1; x < columns; x++) {
      if (connections[y * (columns + 1) + x] !== 1) continue;
      const at = anchor(x, y);
      posts.push(at + coping[scene]);
      inlay.push(at + (hedge || scene === 'candy' ? bead : ruby));
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const salt = (x * 31 + y * 17 + x * y) % 19;
      if (!light && salt < 8) {
        const at = anchor(x + .21 + salt * .06, y + (salt % 2 ? .24 : .74));
        flecks.push(at + (scene === 'candy' ? 'l.06-.04.03.05-.06.04Z m.15.01l.035.061-.05.024-.035-.061Z'
          : scene === 'castle' ? 'h.17v.027h-.17Z m-.12.05h.16v.028h-.16Z'
          : scene === 'space' || scene === 'winter' ? 'l.02-.065.02.065.065.02-.065.02-.02.065-.02-.065-.065-.02Z'
          : 'q-.013-.06-.075-.09q.065-.005.092.043q.003-.088.065-.098l-.043.15Z'));
      }
      if ((x + y) % 2) floor.push(anchor(x, y) + 'h1v1h-1Z');
    }
  }
  const stamps = decor.map(({ cell }) => anchor(cell.x + .5, cell.y + .5) + floorMark[scene]);
  return {
    flecks: flecks.join(' '), rim: rim.join(' '), inlay: inlay.join(' '), floor: floor.join(' '),
    posts: posts.join(' '), facets: facets.join(' '), stamps: stamps.join(' '),
    foliage: foliage.join(' '), bevel: bevel.join(' '),
  };
}
