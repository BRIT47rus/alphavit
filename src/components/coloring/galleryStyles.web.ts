import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';

const c = T.lostStar;
export const galleryStyles = `
.pg-gallery {
  position:relative; flex:1; min-height:0; display:flex; flex-direction:column; overflow:clip;
  font:900 17px/1.1 Nunito,sans-serif; color:${T.accentBlueDark};
  user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;
}
.pg-title, .pg-gallery button, .pg-tools, .pg-caption, .pg-letter, .pg-stamp {
  display:flex; align-items:center; justify-content:center;
}
.pg-title, .pg-gallery button {
  flex:none; border:0; margin:0; padding:0; box-sizing:border-box; border-radius:${S.radiusRound}px;
  background:${T.surface}; color:inherit; font:inherit; gap:5px; box-shadow:${S.shadowSoapControl};
}
.pg-title { padding:0 12px 0 8px; gap:4px }
.pg-tools { gap:8px }
.pg-gallery button { cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent }
.pg-gallery button > * { pointer-events:none }
.pg-gallery button:focus-visible { outline:3px solid ${T.cloudCard.gold}; outline-offset:3px }
.pg-tools button[aria-pressed=true] {
  background:linear-gradient(${c.sun},${c.honey}); color:${c.keys[0].ink};
  box-shadow:${S.shadowPuzzleKey(c.toasted)};
}
.pg-scroll {
  flex:1; min-height:0; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain;
  scrollbar-width:thin; scrollbar-color:${T.soap.frost} transparent; touch-action:pan-y;
}
.pg-grid {
  margin:auto; padding:8px 0 max(26px, env(safe-area-inset-bottom)); display:grid; justify-content:center;
}
.pg-gallery .pg-sheet {
  position:relative; min-width:0; background:linear-gradient(145deg,var(--pg-paint),var(--pg-rim) 76%);
}
.pg-paper {
  position:relative; display:block; overflow:hidden; width:100%; isolation:isolate; background:${T.white};
}
.pg-picture {
  display:block; background:radial-gradient(ellipse at 34% 50%,var(--pg-paint) -70%,${T.white} 76%);
}
/* Цвет чернил и лёгкая акварельная подложка только на чистых листах.
   Готовую работу показываем с исходной палитрой ребёнка. */
.pg-ink { display:block; background:var(--pg-ink); mix-blend-mode:multiply }
.pg-ink > * { mix-blend-mode:screen }
.pg-caption {
  padding:0 5px 5px; gap:6px; white-space:nowrap; background:${T.surface}; color:${T.accentBlueDark};
}
.pg-letter {
  border-radius:${S.radiusSm}px; background:var(--pg-paint); color:var(--pg-ink); flex:none;
}
.pg-stamp { position:absolute; right:-3px; top:-4px; background:${T.white};
  padding:3px; border-radius:${S.radiusRound}px; box-shadow:${S.shadowSoapControl} }
.pg-gleam { position:absolute; display:flex; top:5%; right:5% }
.pg-motion button { transition:transform .18s ease-out }
.pg-motion .pg-sheet { animation:pg-arrive .35s var(--pg-delay) cubic-bezier(.15,.83,.3,1.15) backwards }
.pg-motion .pg-dice svg { animation:pg-roll 1s .6s ease-in-out }
.pg-motion button:active { transform:translateY(3px) scale(.97) }
@media(hover:hover) {
  .pg-motion button:hover:not(:active) { transform:translateY(-3px) }
  .pg-motion .pg-gleam { transition:transform .36s ease-out }
  .pg-motion .pg-sheet:hover .pg-gleam { transform:scale(1.25) rotate(90deg) }
  .pg-motion .pg-dice:hover svg { animation:pg-roll .7s ease-out infinite }
}
@keyframes pg-roll { 20%,60% { transform:rotate(12deg) } 40%,80% { transform:rotate(-12deg) } }
@keyframes pg-arrive { from { opacity:0; transform:translateY(7px) scale(.94) } to { opacity:1; transform:none } }
@media (prefers-reduced-motion:reduce) {
  .pg-gallery * { animation:none !important; transition:none !important }
}
`;
