import { searchGame } from './picture-search.mjs';
import { paintGame, recording } from './letter-paint.mjs';

const names = ['Найди картинки', 'По буквам', 'Кисточка'];
export const tabs = `<div class="lp-tabs js-only" role="tablist" aria-label="Выбери игру">
  ${names.map((name,i)=>`<button class="btn btn--outline" type="button" role="tab" aria-controls="lp-${i}" id="lp-tab-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-lp-tab="${i}">${name}</button>`).join('')}
</div>`;

export function pictureGames(r,index,nextUrl) {
  const {board,bank,targets}=searchGame(r,index);
  const {pictures,legend,names:subjects}=paintGame(r,index);
  const instructions=[
    'Найди в букве шесть картинок из кружков. Нажми на каждую.',
    'Выбери карандаш и нажимай на части рисунков с такой же буквой.',
  ];
  const paper=[
    'Найди картинки из кружков внутри буквы. Обведи их и раскрась.',
    'Посмотри на буквы под карандашами. Раскрась каждую часть своим цветом.',
  ];
  return [0,1].map(i=>`<section class="section-card lp-panel" id="lp-${i}" data-lp-game="${i}" role="tabpanel" aria-labelledby="lp-tab-${i}">
    <div class="lp-paper">
      <div class="lp-head">
        <img width="110" height="110" loading="eager" alt="" src="/img/propisi/${r.slug}-0.webp">
        <div><b>БУКВОША · БУКВА ${r.letter}</b>
          <h2>${i?'Прочитай и раскрась':'Найди, обведи и раскрась'}</h2></div>
        <img width="110" height="110" loading="eager" alt="" src="/img/propisi/${i?'pencil':'bear'}.webp">
      </div>
      <p class="lp-print-only">${paper[i]}</p>
      <p class="lp-instruction">${instructions[i]}</p>
      <div class="lp-tools js-only">
        <button type="button" class="btn btn--outline" data-lp-sound data-say="${recording(r.letter)}" aria-label="Послушать букву ${r.letter}">🔊 ${r.letter}</button>
        <span class="lp-score"></span>
        <button type="button" class="btn btn--outline" data-lp-hint>Подсказка</button>
        <button type="button" class="btn btn--outline" data-lp-reset aria-label="Начать заново">↻</button>
      </div>
      <div class="lp-feedback js-only" role="status" aria-live="polite"></div>
      ${i?`<div class="lp-legend" role="group" aria-label="Карандаши">${legend}</div>
        <div class="lp-pictures">${pictures}</div>`:`<div class="ph-search">${board}<div class="ph-bank">${bank}</div></div>`}
      <div class="lp-print-only lp-paper-foot">Буквоша · bukwosha.ru · Буква ${r.letter}</div>
    </div>
    <div class="lp-foot">
      <div class="lp-win" hidden><strong>Получилось!</strong>
        ${i?`<a class="btn" href="${nextUrl}#colors">Следующая буква →</a>`:'<button class="btn" type="button" data-play-colors>Раскрась по буквам →</button>'}
      </div>
      <button type="button" class="btn js-only" data-lp-print>Распечатать чистый лист А4</button>
      <p class="subscribe__note">В окне печати можно выбрать «Сохранить как PDF».</p>
      <p class="lp-note">${i?'На рисунках':'Слова с буквой '+r.letter} — ${(i?subjects:targets).join(', ')}.</p>
    </div>
  </section>`).join('\n');
}
