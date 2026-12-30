import { APP_THEME as T } from '../../utils/theme';
import { SIZES as S } from '../../utils/sharedStyles';

const c = T.lostStar;

export const studioStyles = `
.cp-studio, .cp-studio button, .cp-row, .cp-hint, .cp-hand, .cp-reward, .cp-praise, .cp-pot span {
  display:flex; align-items:center; justify-content:center;
}
.cp-studio {
  position:relative; flex:1; min-height:0; align-self:center; flex-direction:column;
  font:900 18px/1.1 Nunito,sans-serif; color:${c.keys[0].ink};
  user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;
}
.cp-studio.cp-wide { flex-direction:row }
.cp-row {gap:6px; flex:none}
.cp-studio button {
  position:relative; flex:none; margin:0; padding:0; gap:5px; background:none; color:inherit; font:inherit;
  min-width:44px; min-height:44px; border:none; border-radius:${S.radiusRound}px;
  box-sizing:border-box; touch-action:manipulation; cursor:pointer; -webkit-tap-highlight-color:transparent;
}
.cp-studio button > * {pointer-events:none}
.cp-studio button:disabled {cursor:default; opacity:.55}
.cp-studio button:focus-visible {outline:3px solid ${T.cloudCard.gold}; outline-offset:3px}
.cp-studio .cp-key, .cp-hint, .cp-praise, .cp-warning {
  background:${T.white}; box-shadow:${S.shadowSoapControl}; border-radius:${S.radiusRound}px;
}
.cp-studio .cp-gold, .cp-studio .cp-key[aria-pressed=true], .cp-studio .cp-small[aria-pressed=true] {
  background:linear-gradient(${c.sun},${c.honey}); box-shadow:${S.shadowPuzzleKey(c.toasted)};
}
.cp-studio .cp-key[aria-pressed=true], .cp-studio .cp-small[aria-pressed=true] {
  outline:2px solid ${T.white}; outline-offset:-2px;
}
.cp-tip {background:linear-gradient(135deg,${c.keys[1].edge},${c.honey},${c.keys[2].base},${c.keys[3].edge});
  outline:1.5px solid ${T.sky.keyShade}; border-radius:${S.radiusRound}px}
.cp-title {white-space:nowrap; color:${T.sky.caption}}
.cp-hint {box-sizing:border-box; gap:5px; text-align:center; padding:0 12px; color:${T.cloudCard.consonants[0]}}
.cp-wide .cp-hint {padding:0 7px; width:100%}
.cp-pots {
  display:grid; gap:4px; padding:6px; flex:none; background:${T.white};
  border-radius:${S.radiusXl}px; box-shadow:${S.shadowSticker};
}
.cp-pot span {border-radius:${S.radiusRound}px}
.cp-pot .cp-tick {width:57%; height:57%; background:${T.white}}
.cp-board {
  flex:none; position:relative; isolation:isolate; box-sizing:border-box; padding:5px;
  background:linear-gradient(130deg,${c.keys[0].top},${c.keys[0].base} 59%,${c.keys[3].base});
}
.cp-board::before, .cp-board::after {
  content:''; pointer-events:none; position:absolute; top:1.8%; width:18%; height:5%;
  opacity:.88; border:1px solid ${T.soap.glint}; box-shadow:${S.shadowStarSlot};
  background:repeating-linear-gradient(45deg,${c.keys[1].base} 0 7px,${c.keys[1].top} 7px 14px);
}
.cp-board::before {left:-2%; transform:rotate(-30deg)}
.cp-board::after {right:-2%; transform:rotate(30deg);
  background:repeating-linear-gradient(45deg,${c.honey} 0 7px,${c.sun} 7px 14px)}
.cp-sheet {position:relative; width:100%; height:100%; border-radius:inherit; overflow:hidden;
  background:${T.white}; touch-action:none; isolation:isolate}
.cp-sheet img, .cp-sheet canvas {position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none}
.cp-sheet img {mix-blend-mode:multiply; pointer-events:none}
.cp-loading,.cp-studio .cp-retry {position:absolute; left:50%; top:50%; transform:translate(-50%,-50%)}
.cp-loading {font-size:44px; color:${c.keys[0].edge}}
.cp-reward {flex-direction:column; width:100%; max-width:295px; flex:none}
.cp-reward button {width:100%; min-height:44px}
.cp-praise {white-space:nowrap; width:100%; gap:4px; min-height:44px; color:${T.cloudCard.consonants[0]}}
.cp-warning {position:absolute; bottom:3px; padding:4px 10px; font-size:12px; pointer-events:none}
.cp-framed {background:linear-gradient(145deg,${c.sun},${c.honey},${c.toasted}); padding:9px}
.cp-motion .cp-framed {animation:cp-celebrate .56s ease-out}
.cp-motion .cp-hand {animation:cp-tap 1.7s ease-out 3}
.cp-motion button:not(.cp-retry) {transition:transform .16s ease}
.cp-motion button:enabled:active:not(.cp-retry) {transform:translateY(3px) scale(.96)}
.cp-board .dl-spray {position:absolute; left:50%; top:50%; pointer-events:none; z-index:4}
.cp-board .dl-spray > span {position:absolute; display:flex; opacity:0}
.cp-motion .dl-spray > span {animation:cp-drop .55s ease-out both}
.cp-motion .cp-framed .dl-spray > span {animation-duration:1.2s}
@media (hover:hover) {
  .cp-motion button:enabled:hover:not(:active):not(.cp-retry) {transform:translateY(-2px)}
}
@keyframes cp-tap {35%,65%{transform:translateY(2px) scale(.93)} 50%{transform:translateY(-3px)}}
@keyframes cp-celebrate {40%{transform:scale(.97) rotate(-1.6deg)} 72%{transform:rotate(1deg)}}
@keyframes cp-drop {
  0% { opacity:0; transform:translate(-50%,-50%) scale(.3) }
  31% { opacity:1 }
  100% { opacity:0; transform:translate(calc(var(--dx) - 50%),calc(var(--dy) - 50%)) rotate(75deg) }
}
@media (prefers-reduced-motion:reduce) {
  .cp-studio * { animation:none !important; transition:none !important }
}
`;
