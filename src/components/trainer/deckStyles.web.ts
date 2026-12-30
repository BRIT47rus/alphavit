import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';

const c = T.lostStar;
export const deckStyles = `
.td-deck {
  --gap:16px; --step-gap:15px; --action:66px; --pad:14px;
  position:relative; display:flex; flex-direction:column; overflow:clip;
  font:900 23px/1.1 Nunito,sans-serif; color:${T.accentBlueDark};
  user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;
}
.td-small { --gap:11px; --step-gap:9px; --action:50px; --pad:10px; font-size:17px }
.td-deck button, .td-deck span, .td-deck div { box-sizing:border-box }
.td-deck button {
  background:transparent; color:inherit; border:0; padding:0; margin:0; font:inherit;
  cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent;
}
.td-deck button > * { pointer-events:none }
.td-deck button:disabled { cursor:default }
.td-deck button:focus-visible { outline:3px solid ${c.toasted}; outline-offset:2px }
.td-title,.td-total,.td-tools,.td-progress,.td-actions,.td-deck .td-button,.td-index,.td-step,.td-speaker,.td-word,.td-message {
  display:flex; align-items:center; justify-content:center;
}
.td-tools { gap:16px }
.td-title,.td-total,.td-progress,.td-message,.td-deck .td-button {
  background:${T.surface}; padding:0 var(--pad); border-radius:${S.radiusRound}px;
  box-shadow:${S.shadowSoapControl}; gap:8px;
}
.td-title,.td-total { min-height:2.22em }
.td-total { gap:4px; font-variant-numeric:tabular-nums }
.td-main {
  width:100%; flex:1; min-height:0; padding:6px 12px 14px; display:flex; flex-direction:column;
  align-items:center; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin;
}
.td-main > :first-child { margin-top:auto }
.td-main > :last-child { margin-bottom:auto }
.td-track {
  position:relative; width:100%; max-width:942px; display:flex; gap:clamp(16px,3vw,36px);
  flex:1 0 0; min-height:416px; max-height:610px;
}
.td-small .td-track { min-height:322px; max-height:460px }
.td-left,.td-right { display:flex; flex-direction:column; gap:var(--gap); min-width:0 }
.td-left { width:44% }
.td-right { flex:1 }
.td-track.td-stack { flex-direction:column; min-height:463px; max-height:760px; max-width:530px; gap:var(--gap) }
.td-stack .td-left { width:100%; flex:1 0 145px }
.td-stack .td-right { flex:1.75 0 318px }
.td-track.td-short { --gap:10px; --action:44px; --step-gap:8px; min-height:252px; max-height:394px }
.td-short .td-left { width:43% }
.td-card {
  position:relative; flex:1; min-height:0; display:flex; flex-direction:column; container-type:size;
  background:radial-gradient(ellipse at 50% 60%, ${T.white} 18%, ${c.sky} 90%);
  border:4px solid ${T.white}; border-radius:${S.radiusPicture}px; overflow:clip;
  box-shadow:${S.shadowPuzzleKey(c.skyEdge)};
}
.theme-night .td-card { background:radial-gradient(ellipse at 50% 65%,${T.surface},${c.deepSlot}); border-color:${c.deepEdge} }
.td-small .td-card { border-radius:${S.radiusXl}px; border-width:3px }
.td-horizontal { flex-direction:row }
.td-letter,.td-picture { position:relative; display:flex; align-items:center; justify-content:center; min-height:0; min-width:0 }
.td-letter { flex:0 0 42% }
.td-glyph { font-size:min(56cqw,48cqh); line-height:1; font-weight:1000; color:${T.accentBlueDark} }
.td-horizontal .td-glyph { font-size:min(34cqw,76cqh) }
.td-picture { flex:1; flex-direction:column; padding-bottom:min(5cqw,3cqh)!important; gap:2cqh }
.td-art { display:flex; align-items:center; justify-content:center; width:88%; flex:1; min-height:0; font-size:30cqh }
.td-word { color:${T.accentBlueDark}; white-space:nowrap; padding:.12em .26em; letter-spacing:.02em }
.td-word > span { padding:.04em .1em; border-radius:${S.radiusSm}px }
.td-speaker {
  position:absolute; top:7%; right:5%; width:44px; height:44px; border-radius:${S.radiusRound}px;
  box-shadow:${S.shadowSoapControl};
}
.td-horizontal .td-speaker { right:-8%; top:4%; width:35px; height:35px }
.td-twinkle { position:absolute; left:6%; top:9%; pointer-events:none }
.td-list { flex:1; display:grid; grid-template-rows:repeat(5,minmax(44px,1fr)); gap:var(--step-gap) }
.td-deck .td-step {
  border:3px solid; justify-content:flex-start; border-radius:${S.radiusXl}px; overflow:hidden;
  background:${T.surface}; min-width:0; text-align:left; gap:clamp(10px,2vw,24px); padding-right:var(--pad);
}
.td-small .td-step { border-width:2px; border-radius:${S.radiusMd}px; font-size:clamp(15px,3vw,19px) }
.td-icon { display:grid; place-items:center; height:100%; width:26%; max-width:132px; font-size:1.8em; overflow:hidden }
.td-index { margin-left:auto; height:65%; max-height:44px; aspect-ratio:1; border-radius:${S.radiusRound}px }
.td-step[aria-current=step] { border-color:${c.honey}!important }
.td-actions { gap:12px; height:var(--action); flex:none }
.td-button,.td-progress { min-height:var(--action); white-space:nowrap }
.td-deck .td-play {
  color:${c.keys[0].ink}; flex:1; font-size:1.28em; background:linear-gradient(${c.sun},${c.honey});
  box-shadow:${S.shadowPuzzleKey(c.toasted)};
}
.td-deck .td-choose { color:${T.accentBlueDark}; gap:12px; font-size:1em }
.td-abc { color:${c.keys[3].ink}; background:${c.keys[3].top}; border-radius:${S.radiusSm}px; padding:.2em }
.td-deck .td-mix { width:var(--action); padding:0 }
.td-deck .td-pay { min-width:38%; font-size:1.12em }
.td-deck .td-short .td-button { padding:0 7px; gap:6px }
.td-short .td-choose { font-size:16px }
.td-message { padding:8px 14px; font-size:.9em; margin-bottom:var(--gap); text-align:center; flex-wrap:wrap }
.td-end { text-align:center; display:grid; justify-items:center; gap:20px; padding:var(--gap); border-radius:${S.radiusXl}px; background:${T.surface} }
.td-grid { display:grid; flex:none; margin:auto; padding-bottom:6px }
.td-deck .td-tile { position:relative; padding:0 }
.td-tile > span { position:absolute; right:-3px; top:-5px }
.td-tile[aria-pressed=true] { outline:3px solid ${c.toasted}; outline-offset:1px }
.td-prize,.td-spray,.td-deck .dl-spray,.td-deck .dl-spray > span { position:absolute; pointer-events:none; z-index:2 }
.td-prize { left:50%; top:46% }
.td-spray { left:50%; top:40% }
.td-deck .dl-spray > span { animation:td-stars .74s ease-out both }
.td-motion .td-art,.td-motion .td-glyph { animation:td-show .43s cubic-bezier(.15,.83,.3,1.35) both }
.td-motion .td-twinkle { animation:td-glitter 3s ease-in-out infinite }
.td-motion .td-button,.td-motion .td-step { transition:transform .18s ease }
@media (hover:hover) {
  .td-motion .td-step:enabled:hover,.td-motion .td-button:enabled:hover { transform:translateY(-3px) }
}
.td-motion button:enabled:active { transform:scale(.97) }
@keyframes td-stars { from { transform:scale(.4); opacity:0 } 15% { opacity:1 } to { transform:translate(var(--dx),var(--dy)) rotate(60deg); opacity:0 } }
@keyframes td-glitter { 50% { transform:scale(.6) rotate(35deg) } }
@keyframes td-show { from { opacity:.15; transform:translateY(4px) scale(.8) } to { opacity:1; transform:none } }
@media (max-width:380px) {
  .td-title,.td-total { padding:0 7px; gap:2px }
  .td-total { font-size:15px }
}
@media (max-height:360px) {
  .td-main { padding-top:2px; padding-bottom:10px }
}
`;
