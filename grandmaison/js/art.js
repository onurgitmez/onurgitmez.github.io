// Flat little drawings of everything your houses make, in the colour of the house.
(function (root) {
const ink = '#161b18', gold = '#c8a24a', steel = '#cfd5d2', paper = '#fbfbf8';
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const light = c => { const [r, g, b] = rgb(c); return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
const on = c => light(c) ? ink : paper;
const svg = (body, vb = '0 0 100 100') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;

function watch(kind, c) {
  const metal = kind === 'dress' || kind === 'grand' ? gold : steel, d = mix(c, ink, 0.15), t = on(d), hands = `<path d="M50 50L50 36M50 50L60 55" stroke="${t}" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="50" r="2" fill="${t}"/>`;
  const ticks = [...Array(12)].map((_, i) => `<path d="M50 30.5V${i % 3 ? 33 : 35.5}" stroke="${t}" stroke-width="${i % 3 ? 1.2 : 2.2}" transform="rotate(${i * 30} 50 50)"/>`).join('');
  const strap = kind === 'sport' ? `<path d="M38 4h24l3 24H35zM35 72h30l-3 24H38z" fill="${steel}"/><path d="M37 11h26M36 18h28M36 82h28M37 89h26" stroke="${ink}" stroke-opacity=".3" stroke-width="1.5"/>` : `<path d="M40 4h20l3 24H37zM37 72h26l-3 24H40z" fill="${mix(c, ink, 0.45)}"/>`;
  const shape = kind === 'sport' ? `<path d="M36 25h28l11 11v28L64 75H36L25 64V36z" fill="${metal}"/>` : `<circle cx="50" cy="50" r="27" fill="${metal}"/>`;
  const bezel = kind === 'diver' ? `<circle cx="50" cy="50" r="24.5" fill="none" stroke="${ink}" stroke-width="5"/><path d="M50 23l2.5 4h-5z" fill="${paper}"/>` : '';
  const sub = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${t}" stroke-width="1.3"/><path d="M${x} ${y}v-${r - 1.5}" stroke="${t}" stroke-width="1.2"/>`;
  const extra = kind === 'chrono' ? sub(41, 50) + sub(59, 50) + sub(50, 60) + `<path d="M75 36l5-3M75 64l5 3" stroke="${metal}" stroke-width="5"/>` : kind === 'grand' ? sub(42, 45, 4.5) + sub(58, 45, 4.5) + `<circle cx="50" cy="61" r="6" fill="${ink}"/><path d="M47 58a5 5 0 1 0 6 6 6 6 0 0 1-6-6z" fill="${gold}"/>` : '';
  return svg(`${strap}<rect x="76" y="46.5" width="5" height="7" rx="1.5" fill="${metal}"/>${shape}${bezel}<circle cx="50" cy="50" r="${kind === 'diver' ? 21 : 22}" fill="${d}"/>${ticks}${extra}${hands}`);
}
function bag(kind, c, leather) {
  const dark = mix(c, ink, 0.3), lock = `<rect x="46" y="54" width="8" height="10" rx="1" fill="${gold}"/><circle cx="50" cy="59" r="1.5" fill="${ink}"/>`;
  const skin = leather === 'exotic' ? `<pattern id="x${c.slice(1)}" width="9" height="7" patternUnits="userSpaceOnUse"><path d="M0 3.5L4.5 0 9 3.5 4.5 7z" fill="none" stroke="${ink}" stroke-opacity=".28"/></pattern>` : leather === 'grain' ? `<pattern id="g${c.slice(1)}" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".6" fill="${ink}" fill-opacity=".3"/><circle cx="3.7" cy="3.6" r=".6" fill="${ink}" fill-opacity=".3"/></pattern>` : '';
  const fill = leather === 'exotic' ? `url(#x${c.slice(1)})` : leather === 'grain' ? `url(#g${c.slice(1)})` : 'none';
  const body = { top: 'M22 42h56l8 44H14z', shoulder: 'M18 46h64v36a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z', tote: 'M20 34h60l-5 54H25z', clutch: 'M12 44h76v32a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z', back: 'M28 28q22-14 44 0l4 56a5 5 0 0 1-5 5H29a5 5 0 0 1-5-5z' }[kind];
  const handle = { top: `<path d="M34 42C34 12 66 12 66 42" fill="none" stroke="${dark}" stroke-width="5"/>`, shoulder: `<path d="M22 46C26 4 74 4 78 46" fill="none" stroke="${gold}" stroke-width="3" stroke-dasharray="5 2.5"/>`, tote: `<path d="M34 34C34 8 48 8 48 34M52 34C52 8 66 8 66 34" fill="none" stroke="${dark}" stroke-width="3.5"/>`, clutch: `<path d="M88 50q8 12 0 22" fill="none" stroke="${gold}" stroke-width="2.5"/>`, back: `<path d="M42 21q8-13 16 0" fill="none" stroke="${dark}" stroke-width="4"/>` }[kind];
  const flap = { top: `<path d="M21 46h58l2 13H54v-3h-8v3H19z" fill="${dark}"/>`, shoulder: `<path d="M18 46h64v18q-32 14-64 0z" fill="${dark}"/>`, tote: `<path d="M20 34h60l-.6 7H20.6z" fill="${dark}"/>`, clutch: `<path d="M12 44h76L50 66z" fill="${dark}"/>`, back: `<path d="M26 44q24-12 48 0v10q-24 8-48 0z" fill="${dark}"/><rect x="34" y="64" width="32" height="18" rx="2" fill="${dark}"/>` }[kind];
  return svg(`<defs>${skin}</defs>${handle}<path d="${body}" fill="${c}"/><path d="${body}" fill="${fill}"/>${flap}${kind === 'tote' ? `<rect x="42" y="56" width="16" height="9" fill="none" stroke="${gold}" stroke-width="1.5"/>` : kind === 'clutch' ? `<circle cx="50" cy="63" r="4" fill="${gold}"/>` : lock}`);
}
function bottle(fam, c) {
  const pale = mix(c, paper, 0.72), label = `<rect x="38" y="58" width="24" height="14" fill="${paper}"/><path d="M42 63h16M45 67.5h10" stroke="${ink}" stroke-width="1.3"/>`;
  const f = { fresh: [`<rect x="40" y="12" width="20" height="18" fill="${ink}"/><rect x="45" y="30" width="10" height="6" fill="${gold}"/>`, 'M28 36h44v52H28z'], floral: [`<circle cx="50" cy="20" r="11" fill="${c}"/><circle cx="50" cy="20" r="4.5" fill="${gold}"/><rect x="45" y="30" width="10" height="7" fill="${gold}"/>`, 'M50 37c22 0 30 14 30 27S68 90 50 90 20 78 20 64s8-27 30-27z'],
    warm: [`<path d="M38 28l12-18 12 18z" fill="${gold}"/><rect x="44" y="28" width="12" height="8" fill="${gold}"/>`, 'M36 36h28l12 16v32a5 5 0 0 1-5 5H29a5 5 0 0 1-5-5V52z'], smoky: [`<rect x="36" y="10" width="28" height="24" fill="${ink}"/>`, 'M32 34h36l8 8v40l-8 8H32l-8-8V42z'] }[fam];
  const id = 'b' + fam + c.slice(1);
  return svg(`<defs><clipPath id="${id}"><path d="${f[1]}"/></clipPath></defs>${f[0]}<path d="${f[1]}" fill="${pale}"/><rect x="0" y="50" width="100" height="50" fill="${c}" clip-path="url(#${id})"/><path d="${f[1]}" fill="none" stroke="${ink}" stroke-opacity=".25" stroke-width="1.5"/>${label}`);
}
function look(style, c) {
  const d = mix(c, ink, 0.4), head = `<circle cx="50" cy="13" r="6.5" fill="${mix(paper, ink, 0.22)}"/><rect x="47.5" y="18" width="5" height="6" fill="${mix(paper, ink, 0.22)}"/>`, legs = `<path d="M45 76v18M55 76v18" stroke="${ink}" stroke-width="4"/>`;
  return svg(head + ({
    minimal: `${legs}<path d="M38 24h24l5 56H33z" fill="${c}"/><path d="M50 24v56" stroke="${d}" stroke-width="1.2"/>`,
    opulent: `<path d="M41 24h18l-3 20 24 50H20l24-50z" fill="${c}"/><path d="M44 44h12" stroke="${gold}" stroke-width="3.5"/><path d="M34 70q16 8 32 0M28 84q22 9 44 0" stroke="${gold}" stroke-width="1.6" fill="none"/>`,
    avant: `${legs}<path d="M20 30L62 22l8 26-14 4 10 28H36l4-26-22 4z" fill="${c}"/><path d="M62 22l8 26-14 4z" fill="${d}"/>`,
    classic: `${legs}<path d="M36 24h28l8 34-6 2-2 20H36l-2-20-6-2z" fill="${c}"/><path d="M43 24l7 16 7-16" fill="${paper}"/><path d="M43 24l7 18 7-18M50 42v38" stroke="${d}" stroke-width="1.6" fill="none"/><path d="M36 54h28" stroke="${d}" stroke-width="3"/><circle cx="46" cy="48" r="1.3" fill="${gold}"/><circle cx="46" cy="62" r="1.3" fill="${gold}"/>`,
    street: `<path d="M41 62h8v32h-9zM51 62h8l1 32h-9z" fill="${ink}"/><path d="M34 26q16-7 32 0l10 28-8 4-3-7v15H35V51l-3 7-8-4z" fill="${c}"/><path d="M42 25q8 10 16 0" fill="${d}"/><path d="M40 48h20v10H40z" fill="${d}"/><path d="M38 95h12M50 95h12" stroke="${paper}" stroke-width="3"/>`
  })[style]);
}
const draw = (cat, kind, color, leather) => ({ watches: watch, bags: bag, fragrance: bottle, rtw: look })[cat](kind, color, leather);
// the gift box: every house has its own colour, ribbon and monogram
const initials = n => { const w = n.replace(/[^\p{L} ]/gu, ' ').split(/\s+/).filter(x => x && !/^(maison|casa|the|de|la|le)$/i.test(x)); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || n || 'M')[0]).toUpperCase().replace(/[^\p{L}]/gu, 'M'); };
function box(name, c) {
  const rib = light(c) ? ink : paper, side = mix(c, ink, 0.22), m = initials(name);
  return svg(`<rect x="9" y="40" width="82" height="52" fill="${c}"/><rect x="9" y="40" width="82" height="7" fill="${side}"/><rect x="5" y="24" width="90" height="17" fill="${c}"/><path d="M5 40.5h90" stroke="${side}" stroke-width="1.5"/><path d="M50 24v17" stroke="${rib}" stroke-width="6"/>
    <path d="M50 24C44 8 26 6 28 16c1 6 14 8 22 8zM50 24c6-16 24-18 22-8-1 6-14 8-22 8z" fill="none" stroke="${rib === paper ? mix(c, ink, 0.35) : rib}" stroke-width="3.5"/><text x="50" y="80" text-anchor="middle" font-family="'Bodoni Moda Variable',Didot,serif" font-size="${m.length > 1 ? 27 : 32}" font-weight="500" fill="${rib}">${m}</text>`);
}
const api = { draw, box, on, mix, light };
if (typeof module !== 'undefined') module.exports = api; else root.Art = api;
})(this);
