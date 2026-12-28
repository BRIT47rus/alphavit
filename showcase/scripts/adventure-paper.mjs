import { alphabet } from './adventure-data.mjs';
import { AVTO_SOUNDS } from '../src/data/avtomatizatsiya.mjs';
import { KRUGI } from '../src/data/kruzhochki.mjs';
import { PZ_SHEETS } from '../src/data/pervyj-zvuk.mjs';
import { esc } from './pechat-pages.mjs';

const image = (name,alt='') => `<img src="/img/${name}.webp" width="104" height="104" alt="${esc(alt)}" loading="lazy">`;
const toy = name => image('logogames/play/'+name);
const cut = (items,cols=4) => `<div class="ap-cut" style="--cols:${cols}">${items.map(item=>`<div>${item}</div>`).join('')}</div>`;
const write = '<div class="lg-lines"></div>';
const stars = '☆　☆　☆';
const words = PZ_SHEETS[0].items;
const cards = words.map(it=>image(it.folder+'/'+it.slug,it.word));
const net = (letter,i) => {
  // Четыре боковые грани, верх и низ. Семь клапанов на свободных рёбрах.
  const sides = [[0,1],[1,1],[2,1],[3,1],[1,0],[1,2]];
  const faces = [letter,letter.toLowerCase(),letter,letter.toLowerCase(),letter,letter];
  return `<svg class="ap-net" viewBox="-16 -18 434 336" aria-label="Развёртка кубика с буквой ${letter}" role="img">
    <g fill="none" stroke="currentColor" stroke-width=".9">
      <path d="M0 100V200M100 100V0H200V100M400 100L414 114V186L400 200M200 200V300H100V200"/>
      ${[0,200,300].map(x=>`<path d="M${x} 100l13 -14h74l13 14M${x} 200l13 14h74l13 -14" fill="white"/>`).join('')}
      <path d="M0 100H400M0 200H400M100 100V200M200 100V200M300 100V200M400 100V200" stroke-dasharray="4 3"/>
    </g>
    ${sides.map(([x,y],j)=>`<text x="${50+100*x}" y="${68+100*y}" text-anchor="middle" font-size="55" font-weight="900">${faces[j]}</text>`).join('')}
  </svg><div class="ap-example">${toy('abc-'+i)}<p>Раскрась грани разными цветами. Найди пары больших и маленьких букв.</p></div>`;
};
const board = Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>{
  const n=5*r+(r%2?4-c:c);
  return `<b>${n+1}</b>${n===0?'Старт':n===24?'Финиш':['РА','ЛО','СА','ШУ','РУ','ЛА','СО','ШИ'][n%8]}`;
})).flat();
const puzzle = ['ЛИ|СА','ВА|ТА','КО|ЗА','МА|МА','ЗИ|МА','ЛУ|НА','РА|МА','КА|ША'];
const sets = [
  ['houses','Бумажные домики для букв','Вырежьте домики и карточки. Положите гласные в один дом, согласные в другой. Назовите каждую букву.',
    cut([toy('house-coral')+'Гласные',toy('house-blue')+'Согласные'],2)+cut([...'АМОСУТЯРЁБИКЭНЮЛЫПЕВ'],5)],
  ['train','Паровозик со слогами','Вырежьте паровоз и вагончики. Назовите слог, повторите его и прицепите вагон. Составьте поезд для каждого звука.',
    cut([toy('engine'),...KRUGI.flatMap(s=>[...new Set(s.rows.map(x=>x.syllable.toUpperCase()))]).map(s=>`<span class="ap-car">${toy('car')}<b>${s}</b></span>`)],4)],
  ['memory','Мемори с картинками','Вырежьте пары и перемешайте их. Разложите рубашкой вверх. Открывайте по две карточки, называйте предметы и ищите одинаковые.',
    cut([...cards,...cards],3)],
  ['puzzles','Разрезные слова','Разрежьте карточки по пунктиру и перемешайте половинки. Составьте восемь слов. Какие ещё слова получаются?',
    cut(puzzle.flatMap(w=>w.split('|')),4)+`<h3>Запиши три слова</h3>${write.repeat(3)}`],
  ['code','Тайная карта сокровищ','Замени числа буквами из ключа. Прочитай пароль. Пройди от звезды на две клетки вправо и на одну вниз. Нарисуй там клад.',
    cut(['1 · Д','2 · Л','3 · А','4 · К'])+cut(['4','2','3','1'])+write+cut(['★','','','','','','','','','','',''])+`<p>Для проверки сложи первые буквы слов «кот», «лиса», «арбуз», «дом».</p>`],
  ['board','Ходилка «Дорожка звуков»','Поставьте фишки на старт. Бросайте кубик и идите по номерам. Читайте вслух каждый слог, где остановились. Дойдите до финиша.',
    `<div class="ap-board">${cut(board,5)}</div><p>Фишки для вырезания</p>${cut(['★','●','▲','◆'])}`],
  ['abc','Объёмные буквы из бумаги','Попроси взрослого вырезать развёртку по внешнему контуру. Согните по пунктиру и приклейте клапаны изнутри.',
    [...alphabet].map((l,i)=>[`Буква ${l}`,net(l,i)])],
  ['diploma','Диплом за звук','',
    AVTO_SOUNDS.map(s=>[s.short,`<div class="ap-award">${toy('medal')}<h3>Я дружу со звуком ${s.letter}!</h3>
      <p>Диплом получает</p>${write}<p>За старание, внимание и успехи в речевых играх</p><p>${stars}</p><p>Дата __________　 Подпись __________</p></div>`])],
  ['passport','Мой логопедический паспорт','Вместе со взрослым отметь любимые занятия. Закрашивай по одной звезде каждый раз, когда повторяешь звук.',
    cut(AVTO_SOUNDS.map(s=>`${s.letter}<small>${stars}</small>`),3)+`<h3>Моё любимое слово</h3>${write}<h3>Мой рисунок</h3><div class="lg-draw"></div>`],
  ['stickers','Наклейки за старание','Распечатайте на самоклеящейся бумаге или приклейте в тетрадь. Выбирайте наклейку после каждого занятия.',
    cut(['engine','car','bug','butterfly','star','medal','treasure','coin','gem-rose','potion','wand','island','stone','cloud','house-coral','house-blue'].map(toy))],
];
export const paperSets = sets.map(([id,name,intro,body])=>({
  id,name,intro,pages:Array.isArray(body)?body:[['',body]]
}));
export function printKit(activities,themes) {
  return paperSets.map(({id,name,intro,pages})=>{
    const multi=pages.length>1;
    const select=multi?`<label>Выбери вариант <select data-lg-variant>${pages.map(([label])=>`<option>${label}</option>`).join('')}</select></label>`:'';
    const html = pages.map(([label,body],i)=>`<div data-lg-option${i?' hidden':''}>
      <article class="lg-paper ap-sheet">
        <header><b>Буквоша · Игра на бумаге</b><span>${label}</span></header>
        <h2>${name}</h2>${intro?`<p>${intro}</p>`:''}${body}
        <footer><b>Буквоша</b><span>bukwosha.ru</span></footer>
      </article></div>`).join('');
    const links=activities.filter(([key])=>themes[key][4]===id);
    if (!links.length) links.push(activities.find(([key])=>key==='letters'));
    return `<details id="paper-${id}" class="lg-bonus ap-kit">
      <summary><b>А4 · ${pages.length}</b><span>${name}</span></summary>
      <div class="lg-preview">${select}${html}</div>
      <button class="btn js-only" type="button" data-lg-print>Печать / сохранить PDF</button>
      <p>Игра на сайте · ${links.map(([,url,,,title])=>`<a href="${url}">${title}</a>`).join(' · ')}</p>
    </details>`;
  }).join('');
}
