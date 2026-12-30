import { SIZES as S } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';

const c = T.lostStar;

export const sketchStyles = `
.dl-book, .dl-book button, .dl-row, .dl-meter, .dl-palette, .dl-result, .dl-praise, .dl-listen, .dl-rings {
  display:flex; align-items:center; justify-content:center;
}
.dl-book {
  font:900 18px/1.1 Nunito,sans-serif; color:${c.keys[0].ink};
  min-height:0; position:relative; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;
}
.dl-book button {
  padding:0; margin:0; flex:none; gap:7px; color:inherit; font:inherit; cursor:pointer; touch-action:manipulation;
  border:none; background:none; box-sizing:border-box; border-radius:${S.radiusRound}px;
  min-height:44px; min-width:44px; -webkit-tap-highlight-color:transparent;
}
.dl-book button > * {pointer-events:none}
.dl-book button:disabled {cursor:default}
.dl-book button:focus-visible {outline:3px solid ${T.cloudCard.gold}; outline-offset:3px}
.dl-book .dl-control:disabled:not(.dl-task) {opacity:.55}
.dl-row {gap:10px; flex:none}
.dl-book .dl-control, .dl-meter, .dl-listen {background:${T.white}; box-shadow:${S.shadowSoapControl}}
.dl-book .dl-task {padding:4px 11px; color:${T.cloudCard.consonants[0]}}
.dl-wide .dl-task {flex-wrap:wrap; padding:9px 10px 12px; border-radius:${S.radiusXl}px}
.dl-wide .dl-task span:first-child:not(.dl-letter) {width:100%}
.dl-letter {display:grid; place-items:center; background:linear-gradient(${c.sun},${c.honey}); color:${c.keys[0].ink};
  box-shadow:${S.shadowPuzzleKey(c.toasted)}; border-radius:${S.radiusMd}px; margin-bottom:4px}
.dl-meter {gap:12px; padding:0 7px 0 14px; box-sizing:border-box; flex:none; border-radius:${S.radiusRound}px}
.dl-sheet {
  flex:none; position:relative; isolation:isolate; touch-action:none; box-sizing:border-box;
  background-image:radial-gradient(circle,${T.sky.tileShadow} 1.3px,transparent 1.6px);
  border:4px solid; box-shadow:${S.shadowPuzzleKey(c.keys[0].edge)};
}
.dl-rings {position:absolute; left:10%; right:10%; justify-content:space-around; top:-3.6%; pointer-events:none; z-index:2}
.dl-paper, .dl-result {position:absolute; inset:0}
.dl-paper svg {display:block}
.dl-palette {position:relative; z-index:2; border-radius:${S.radiusLg}px; background:${T.soap.frost};
  box-shadow:${S.shadowSticker}}
.dl-pencil span {display:flex; transform:translateY(3%)}
.dl-wide .dl-pencil span {transform:translateX(5%) rotate(-90deg)}
.dl-wide .dl-check {transform:rotate(90deg); transform-origin:21px 49px}
.dl-pencil[aria-pressed=true] span {transform:translateY(-13%) scale(1.09)}
.dl-wide .dl-pencil[aria-pressed=true] span {transform:translateX(-14%) rotate(-90deg) scale(1.09)}
.dl-pencil:focus-visible {z-index:2}
.dl-spray {position:absolute; top:50%; left:50%; z-index:4; pointer-events:none}
.dl-spray > span {position:absolute; display:flex; opacity:0}
.dl-motion .dl-spray > span {animation:dl-pop .61s ease-out both}
.dl-result {flex-direction:column; justify-content:space-evenly; padding:5% 0 2%}
.dl-praise {color:${T.cloudCard.consonants[0]}; gap:.26em; padding:0 .4em; border-radius:${S.radiusRound}px; background:${T.white}}
.dl-picture {flex-direction:column}
.dl-listen {position:absolute; right:-6%; bottom:0; border-radius:${S.radiusRound}px; background:${c.sky}}
.dl-book .dl-next {padding:0 1.15em; background:linear-gradient(${c.sun},${c.honey});box-shadow:${S.shadowPuzzleKey(c.toasted)}}
.dl-finished .dl-paper {opacity:0}
.dl-motion .dl-finished .dl-paper {animation:dl-fold .53s ease-in both}
.dl-motion .dl-result {animation:dl-open .47s .46s cubic-bezier(.15,.83,.3,1.18) backwards}
.dl-motion .dl-result .dl-spray > span {animation-duration:1s; animation-delay:.5s !important}
.dl-motion button, .dl-motion .dl-pencil span {transition:transform .19s ease-out}
.dl-motion button:enabled:active {transform:translateY(3px) scale(.96)}
@media(hover:hover) {
  .dl-motion button:enabled:hover:not(:active) {transform:translateY(-2px)}
}
@keyframes dl-fold {0%,48%{opacity:1;transform:none} to{opacity:0;transform:scale(.62) rotate(6deg)}}
@keyframes dl-open {from{opacity:0;transform:scale(.56) rotate(-5deg)} to{opacity:1;transform:none}}
@keyframes dl-pop {
  0% { opacity:0; transform:translate(-50%,-50%) scale(.3) }
  31% { opacity:1 }
  100% { opacity:0; transform:translate(calc(var(--dx) - 50%),calc(var(--dy) - 50%)) rotate(60deg) }
}
@media (prefers-reduced-motion:reduce) {
  .dl-book * { animation:none !important; transition:none !important }
}
`;
