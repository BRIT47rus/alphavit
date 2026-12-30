import { SIZES as S } from '../../utils/sharedStyles';
import { APP_THEME as T } from '../../utils/theme';

export const albumStyles = `
.sp-album, .sp-detail {
  font: 900 18px/1.16 Nunito,sans-serif;
  color: ${T.accentBlueDark};
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.sp-album { position:relative; flex:1; min-height:0; display:flex; flex-direction:column; overflow:clip }
.sp-album button {
  position:relative; display:flex; align-items:center; justify-content:center;
  gap:6px; flex:none; margin:0; padding:0; min-width:44px; min-height:44px;
  color:inherit; font:inherit; background:${T.surface}; border:0;
  touch-action:manipulation; cursor:pointer; box-sizing:border-box;
  border-radius:${S.radiusRound}px; box-shadow:${S.shadowSoapControl};
  -webkit-tap-highlight-color:transparent;
}
.sp-album button:disabled { cursor:default }
.sp-album button:focus-visible {outline:3px solid ${T.cloudCard.gold}; outline-offset:3px}
.sp-album button > * { pointer-events:none }
.sp-album .sp-actions { display:flex; align-items:center; gap:9px; flex-shrink:0 }
.sp-album .sp-target { background:linear-gradient(${T.lostStar.sun},${T.lostStar.honey});
  color:${T.lostStar.keys[0].ink}; box-shadow:${S.shadowPuzzleKey(T.lostStar.toasted)};
  flex:none; display:grid; place-items:center; line-height:1 }
.sp-album .sp-card { background:linear-gradient(160deg,var(--light),var(--rim));
  box-shadow:${S.shadowPuzzleKey('var(--edge)')}; isolation:isolate; }
.sp-album .sp-paper {
  position:absolute; inset:var(--border); overflow:hidden; isolation:isolate;
  display:flex; align-items:center; justify-content:center;
  background:radial-gradient(ellipse at 50% 43%,${T.white} 29%,var(--paper) 98%);
  border:2px solid ${T.white};
}
.sp-album .sp-card:enabled:active, .sp-album button:enabled:active { translate:0 3px }
.sp-animate button { transition:translate .18s ease,scale .18s ease }
/* Оставляем появление первым в списке, чтобы сброс подсказки или промаха не запускал его заново. */
.sp-animate .sp-card {
  --deal:spot-deal .38s cubic-bezier(.15,.83,.3,1.26) var(--delay) backwards;
  animation:var(--deal);
}
.sp-animate .sp-card:enabled:active { scale:.96 }
.sp-animate .sp-found { animation:var(--deal),spot-cheer .5s ease-out }
.sp-animate .sp-miss { animation:var(--deal),spot-wobble .42s ease-in-out }
.sp-animate .sp-guide { animation:var(--deal),spot-glow 1.15s ease-in-out 3 }
.sp-animate .sp-label { animation:spot-deal .27s ease-out }
.sp-animate .sp-idea { animation:spot-nudge 1.4s 7.5s ease-in-out 2 }
.sp-animate .sp-task { animation:spot-deal .39s ease-out }
.sp-animate .sp-paper::after {
  content:''; position:absolute; inset:0; transform:translateX(-140%) skewX(-20deg);
  background:linear-gradient(90deg,transparent 25%,${T.soap.film},transparent 75%);
}
.sp-animate .sp-found .sp-paper::after { animation:spot-sheen .7s ease-out }
@media(hover:hover) {
  .sp-animate button:enabled:hover:not(:active) {translate:0 -3px}
  .sp-animate .sp-card:enabled:hover .sp-paper::after { animation:spot-sheen .65s ease-out }
}
.sp-detail { position:fixed; margin:auto; padding:0; border:0; overflow:visible; background:transparent }
.sp-detail::backdrop {background:${T.lostStar.veiling}; backdrop-filter:blur(4px)}
@keyframes spot-deal { from {opacity:0; transform:translateY(7px) scale(.8)} to {opacity:1; transform:none} }
@keyframes spot-cheer { 40%{ transform:translateY(-5%) rotate(2deg) scale(1.035)} }
@keyframes spot-wobble { 26%,78% {transform:rotate(-4deg)} 52% {transform:rotate(4deg)} }
@keyframes spot-glow { 50% { scale:1.04; translate:0 -2px } }
@keyframes spot-sheen { to {transform:translateX(140%) skewX(-20deg)} }
@keyframes spot-nudge { 20%,60% { transform:rotate(12deg) } 40% { transform:rotate(-12deg) } }
@keyframes spot-spark {
  0% { opacity:0; transform:translate(-50%,-50%) scale(.3) }
  37% { opacity:1 }
  100% { opacity:0; transform:translate(var(--spot-x),var(--spot-y)) rotate(55deg) }
}
@media (prefers-reduced-motion:reduce) {
  .sp-album *, .sp-album *::after { animation:none !important; transition:none !important }
}
`;
