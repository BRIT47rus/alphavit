// Силуэты предметов из комнат. Все рисунки можно вставить на одну страницу
// несколько раз — у них нет внешних ссылок и общих идентификаторов SVG.
const star = '<path d="M0-10 3-4 10-3 5 2 6 9 0 6-6 9-5 2-10-3-3-4Z"/>';
const glint = '<path fill="#fffdf3" d="M0-7 Q1-1 6 0 Q1 1 0 7 Q-1 1-6 0 Q-1-1 0-7"/>';
const bubble = `<circle r="8" fill="#ace6f6" stroke="#6abfdc" stroke-width="1.5"/>
  <path d="M-5-1Q-4-5 0-5" fill="none" stroke="#fff" stroke-width="3"/>`;

const pictures = {
  hall: `
    <path fill="#298e81" d="M12 43 Q10 58 22 64 C39 75 92 75 108 62 Q118 55 116 41Z"/>
    <ellipse cx="64" cy="42" rx="52" ry="25" fill="#59c6ab"/>
    <ellipse cx="64" cy="38" rx="51" ry="23" fill="#8de1c7"/>
    <ellipse cx="64" cy="39" rx="40" ry="16.5" fill="#3ba194"/>
    <ellipse cx="64" cy="43" rx="37" ry="11" fill="#ffdfa1"/>
    <path d="M22 30 Q31 22 50 21 M108 32 Q106 28 99 26" fill="none" stroke="#d4f8e6" stroke-width="4"/>
    <path fill="#ef866a" d="M36 39 Q44 32 70 36 Q53 50 58 70 Q37 71 24 61 Q23 47 36 39"/>
    <path fill="none" stroke="#ffe0ba" stroke-width="5" d="M42 37 Q29 49 32 64 M57 36 Q41 50 46 68 M29 49 Q43 55 57 54 M26 58 Q42 65 56 63"/>
    <path fill="none" stroke="#ffb99b" stroke-width="3" d="M41 39 Q50 43 61 43"/>
    <g transform="translate(78 29) rotate(10)" stroke-width="4" stroke-linejoin="round">
      <g transform="translate(0 3) scale(1.7)" fill="#f3a133" stroke="#e99537">${star}</g>
      <g transform="scale(1.7)" fill="#ffdc54" stroke="#ffdc54">${star}</g>
      <path d="M-11-6 -5-7 -2-13" fill="none" stroke="#fff6ae"/>
    </g>`,

  kitchen: `
    <path d="M37 24 C31 17 42 13 38 7 M51 23 C45 16 56 12 53 5" fill="none" stroke="#fff" stroke-width="5"/>
    <path d="M36 39 H21 C8 39 15 53 31 52 M78 39 H98 C109 39 103 52 84 52" fill="none" stroke="#904a3c" stroke-width="6"/>
    <path fill="#bf3e37" d="M24 33 Q24 66 40 69 Q58 73 76 68 Q91 64 91 33Z"/>
    <path fill="#f96548" d="M24 33 Q25 60 39 64 Q55 68 69 63 Q81 59 82 35Z"/>
    <ellipse fill="#923f36" cx="57.5" cy="34" rx="34" ry="8" stroke="#fff2cb" stroke-width="3"/>
    <path fill="none" stroke="#ffa17b" stroke-width="5" d="M33 45 Q34 55 39 58"/>
    <g fill="#fff1d2" transform="translate(58 54)">
      <path d="M-6 2 Q-4-4 0-4 Q4-4 6 2 C9 10 2 6 0 6 S-9 10-6 2"/>
      <circle cx="-7" cy="-4" r="2.5"/><circle cy="-8" r="2.5"/><circle cx="7" cy="-4" r="2.5"/>
    </g>
    <g transform="rotate(13 64 21)">
      <rect x="57" y="6" width="17" height="11" rx="5" fill="#904a3c"/>
      <path fill="#fc7c54" d="M32 25 Q39 12 65 12 Q91 12 99 25Z"/>
      <path d="M35 25 H98" stroke="#c74639" stroke-width="7"/>
      <path d="M46 19 Q52 15 61 16" fill="none" stroke="#ffc28d" stroke-width="3"/>
    </g>
    <path fill="#4a9771" d="M98 51 Q97 37 112 39 Q109 50 98 51"/>
    <path d="M97 53 Q97 47 92 43" fill="none" stroke="#874e3b" stroke-width="3"/>
    <path fill="#f8a627" d="M97 50 C78 41 80 74 97 70 C114 74 116 41 97 50"/>
    <ellipse cx="92" cy="58" rx="8" ry="9" fill="#ffcb4e"/>
    <path d="M88 57 Q89 53 92 53" fill="none" stroke="#fff8b6" stroke-width="3"/>`,

  bath: `
    <path d="M35 60 30 69 M90 60 95 69" stroke="#df9437" stroke-width="8"/>
    <g transform="translate(29 24)">${bubble}</g>
    <g transform="translate(42 11) scale(.6)">${bubble}</g>
    <g transform="translate(97 16) scale(.82)">${bubble}</g>
    <path fill="#58b3cf" d="M19 39 C20 60 30 69 61 68 Q104 69 107 39Z"/>
    <path fill="#acf1f2" d="M19 39 C25 62 32 64 59 64 Q90 65 98 42Z"/>
    <ellipse cx="63" cy="38" rx="48" ry="12" fill="#fffdf5" stroke="#65c7d4" stroke-width="2"/>
    <ellipse cx="63" cy="38" rx="41" ry="8" fill="#49abd0"/>
    <path fill="#efa21d" d="M41 26 Q46 33 60 28 C78 20 94 43 65 44 Q38 45 41 26"/>
    <circle cx="69" cy="21" r="15" fill="#ffcf36"/>
    <path fill="#ffcf36" d="M41 25 Q45 31 60 26 L79 30 Q81 41 61 42 Q42 42 41 25"/>
    <path fill="#ff8529" d="M76 22 Q83 21 91 23 Q86 33 77 28 Q74 26 76 22"/>
    <circle cx="72" cy="18" r="3" fill="#483241"/><circle cx="73" cy="17" r="1" fill="#fff"/>
    <path d="M60 16 Q62 11 67 11" fill="none" stroke="#fff59a" stroke-width="3"/>
    <path d="M48 32 Q53 40 65 35 Q59 29 48 32" fill="#ffad20"/>
    <path d="M17 39 Q20 44 31 44 Q38 32 46 42 Q52 40 58 46 Q79 48 85 43 Q92 27 101 40 L110 38 Q116 49 97 51 Q72 57 34 52 Q12 49 17 39" fill="#fffdf6"/>
    <path d="M33 55 Q37 60 46 60" fill="none" stroke="#e5ffff" stroke-width="4"/>`,

  bedroom: `
    <path d="M23 66 V22 Q23 14 33 14 H44 Q52 14 52 22 V59 M102 66 V41" stroke="#9e553d" stroke-width="9" fill="#e7a573"/>
    <path fill="#e5a56d" d="M23 27 H50 V50 H23Z"/>
    <path d="M25 57 H103" stroke="#ab6045" stroke-width="12"/>
    <path d="M25 55 H102" stroke="#e89c66" stroke-width="7"/>
    <rect x="26" y="35" width="76" height="18" rx="8" fill="#e17cb1"/>
    <path fill="#fff7df" d="M27 37 Q27 25 31 23 Q35 20 54 28 Q61 29 57 39 Q47 44 27 37"/>
    <path fill="#7355b4" d="M50 33 Q70 28 98 35 L99 56 Q84 62 45 55Z"/>
    <path fill="#a38aea" d="M48 32 Q80 26 97 35 L97 51 Q80 57 47 51Z"/>
    <path d="M54 31 Q47 37 48 54" stroke="#e4caff" stroke-width="9" fill="none"/>
    <path d="M24 24 V51 M104 40 V56" stroke="#db8c5a" stroke-width="6"/>
    <circle cx="23" cy="17" r="6" fill="#ffc354"/><circle cx="104" cy="37" r="6" fill="#ffc354"/>
    <g fill="#fff1d8" transform="translate(70 43) scale(.7)">${star}</g>
    <g transform="translate(86 40) scale(.63)">${glint}</g>
    <path d="M85 4 C64 5 66 30 83 30 Q95 30 97 19 C83 26 76 12 85 4" fill="#f2a334"/>
    <path d="M85 4 C67 4 66 26 83 27 Q93 27 97 19 C83 25 76 12 85 4" fill="#ffdc58"/>
    <path d="M74 15 Q74 11 78 9" fill="none" stroke="#fff5aa" stroke-width="3"/>
    <g fill="#ffae32" transform="translate(59 15) scale(.6)">${star}</g>`,

  games: `
    <ellipse cx="55" cy="53" rx="22" ry="19" fill="#b16340"/>
    <ellipse cx="55" cy="56" rx="13" ry="12" fill="#ffda94"/>
    <path d="M42 42 Q31 42 28 54 M67 42 Q74 43 79 53" fill="none" stroke="#cf8250" stroke-width="13"/>
    <circle cx="35" cy="16" r="12" fill="#b8653f"/><circle cx="75" cy="16" r="12" fill="#b8653f"/>
    <circle cx="35" cy="16" r="6.5" fill="#f9b685"/><circle cx="75" cy="16" r="6.5" fill="#f9b685"/>
    <ellipse cx="55" cy="28" rx="25" ry="21" fill="#ab573a"/>
    <ellipse cx="54" cy="26.5" rx="24" ry="20" fill="#dd9055"/>
    <ellipse cx="55" cy="35" rx="13" ry="10" fill="#ffddaa"/>
    <circle cx="45" cy="25" r="3" fill="#412d36"/><circle cx="65" cy="25" r="3" fill="#412d36"/>
    <circle cx="44" cy="24" r="1" fill="#fff"/><circle cx="64" cy="24" r="1" fill="#fff"/>
    <path d="M50 32 Q55 29 60 32 Q59 36 55 37 Q51 36 50 32" fill="#412d36"/>
    <path d="M55 36 V38 M50 38 Q55 43 60 38" stroke="#854533" fill="none" stroke-width="1.75"/>
    <path d="M38 33h2 M70 33h2" stroke="#ffac85" stroke-width="4"/>
    <path fill="#e94354" d="M55 49 Q73 37 69 55 Q67 60 55 53 Q40 64 41 47 Q42 42 55 49"/>
    <circle cx="55" cy="51" r="4" fill="#ffca41"/>
    <ellipse cx="35" cy="62" rx="12" ry="11" fill="#cd7948"/><ellipse cx="35" cy="62" rx="7" ry="6" fill="#ffcf95"/>
    <g transform="rotate(-8 89 56)">
      <path fill="#238b85" d="M74 39 H100 L111 46 V70 H80 L72 62Z"/>
      <rect x="71" y="36" width="30" height="31" rx="4" fill="#52cbb5"/>
      <rect x="74" y="39" width="24" height="25" rx="3" fill="#fff3cc"/>
      <path d="M80 59 86 44 92 59 M82 54 H90" fill="none" stroke="#db4a40" stroke-width="4"/>
    </g>`,

  attic: `
    <path fill="#ae5834" d="M22 45 V26 Q22 13 35 13 H92 Q105 13 105 26 V45Z"/>
    <path d="M26 39 V25 Q26 18 34 18 H93 Q101 18 101 25 V39Z" fill="#753a37" stroke="#ffb337" stroke-width="5"/>
    <path d="M42 42 35 22 43 13 55 19 60 41Z" fill="#4bcbb6"/>
    <path d="M43 13 45 24 35 22Z" fill="#b3ffea"/><path d="M45 24 55 19 60 41 50 41Z" fill="#189b9a"/>
    <path d="M65 41 76 15 93 13 95 27 84 42Z" fill="#9985f5"/>
    <path d="M76 15 82 24 93 13Z" fill="#e9ccff"/><path d="M82 24 95 27 83 41 73 41Z" fill="#7860d4"/>
    <path d="M53 40 51 18 64 5 77 18 76 42Z" fill="#ff82a4"/>
    <path d="M51 18 64 5 61 20Z" fill="#ffd1ca"/><path d="M61 20 77 18 76 41 61 42Z" fill="#df4776"/>
    <g transform="translate(58 25) scale(.88)">${glint}</g>
    <path d="M23 40 H105 V62 Q105 70 98 70 H30 Q23 70 23 62Z" fill="#ac5032"/>
    <path d="M27 43 H101 V60 Q101 65 94 65 H34 Q27 65 27 60Z" fill="#df7d41"/>
    <path d="M27 55 H101" stroke="#b25630" stroke-width="3"/>
    <path d="M36 42 V65 M92 42 V65" stroke="#ffc453" stroke-width="8"/>
    <rect x="20" y="36" width="88" height="10" rx="4" fill="#f9a534"/>
    <path d="M24 39 H103" stroke="#ffdb6b" stroke-width="4"/>
    <rect x="54" y="40" width="20" height="21" rx="5" fill="#b46225"/>
    <rect x="54" y="38" width="20" height="20" rx="5" fill="#ffe075"/>
    <circle cx="64" cy="46" r="3.5" fill="#743f35"/><path d="M64 46 V52" stroke="#743f35" stroke-width="4"/>
    <g transform="translate(99 15)">${glint}</g>`
};

export function roomPicture(key) {
  if (!Object.hasOwn(pictures, key)) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 80" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="64" cy="69" rx="44" ry="6" fill="#81445a" opacity=".14"/>
    ${pictures[key]}
  </svg>`;
}
