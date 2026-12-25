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
const line = (d, c = ink, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const STONE = { gold: gold, sapphire: '#2f5fb3', emerald: '#1f8a5b', diamond: '#dfeaf0' };
const gem = (x, y, r, c) => fill(`M${x - r} ${y - r * 0.3}l${r * 0.5}-${r * 0.6}h${r}l${r * 0.5} ${r * 0.6}L${x} ${y + r}z`, c) + line(`M${x - r} ${y - r * 0.3}h${2 * r}M${x - r * 0.4} ${y - r * 0.3}L${x} ${y + r}l${r * 0.4}-${r * 1.3}`, ink, 0.7, 'stroke-opacity=".4"');
// metal without stones: the surface does the work
function goldwork(kind, m, s = 'mirror') {
  const d = mix(m, ink, 0.45), w = mix(m, '#ffffff', 0.65), id = 'gw' + s + m.slice(1);
  const pat = { brush: `<pattern id="${id}" width="5" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><path d="M0 .7h4" stroke="${d}" stroke-width=".55" stroke-opacity=".7"/><path d="M1.500 2.200h3" stroke="${w}" stroke-width=".55"/></pattern>`, hammer: `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M.5 2.200a2 1.700 0 0 1 3.600-.6M4.600 5.600a1.900 1.700 0 0 1 3.200-.8" fill="none" stroke="${d}" stroke-width=".9"/><circle cx="2.500" cy="3" r="1.100" fill="${w}"/><circle cx="6.500" cy="6.500" r="1" fill="${w}"/><circle cx="6.200" cy="1.700" r=".8" fill="${d}" fill-opacity=".6"/></pattern>`, engrave: `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M1 6c0-5 6-5 6-1 0 3-4 3-4 .6M7 8.500q1-2 2-1.500" fill="none" stroke="${d}" stroke-width=".95" stroke-linecap="round"/></pattern>`, woven: `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="${d}" fill-opacity=".55"/><rect x="3" y="3" width="3" height="3" fill="${d}" fill-opacity=".55"/><path d="M0 1.500h3M3 4.500h3" stroke="${w}" stroke-width=".7"/></pattern>` }[s] || '';
  // a band along a path: the metal, its edge, then the surface
  const band = (p, t) => `<path d="${p}" fill="none" stroke="${d}" stroke-width="${t + 1.6}"/><path d="${p}" fill="none" stroke="${m}" stroke-width="${t}"/>` + (s === 'flute' ? `<path d="${p}" fill="none" stroke="${d}" stroke-width="${t}" stroke-dasharray="1.100 2.300"/>` : s === 'mirror' ? `<path d="${p}" fill="none" stroke="${w}" stroke-width="${(t * 0.28).toFixed(1)}" stroke-dasharray="26 13"/>` : `<path d="${p}" fill="none" stroke="url(#${id})" stroke-width="${t}"/>`);
  const oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0`;
  const links = [...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2; return `<g transform="translate(${(50 + Math.cos(a) * 26).toFixed(1)} ${(51 + Math.sin(a) * 23).toFixed(1)}) rotate(${(a * 180 / Math.PI + 90).toFixed(0)}) scale(${i % 2 ? '1 .55' : '1 1'})">${band(oval(0, 0, 5.4, 3.4), 2.6)}</g>`; }).join('');
  return `<defs>${pat}</defs>` + ({ ring: band(oval(50, 51, 20, 20), 11), necklace: band('M25 24C27 66 73 66 75 24', 9), earrings: line('M35 26v12M65 26v12', m, 2.2) + band(oval(35, 53, 9, 13), 6) + band(oval(65, 53, 9, 13), 6), bracelet: band(oval(50, 51, 26, 19), 9.5), cuff: band('M36 31C16 44 22 72 50 72S84 44 64 31', 18), chain: links, high: band('M23 25C22 72 78 72 77 25', 15) + band('M36 64L50 80 64 64', 6) })[kind];
}
function jewel(kind, c, alt) {
  const s = STONE[alt] || gold, pad = `<rect x="10" y="12" width="80" height="78" fill="${mix(c, ink, 0.2)}"/><rect x="15" y="17" width="70" height="68" fill="${c}"/>`;
  if (alt === 'gold') return svg(pad + goldwork(kind, gold));
  return svg(pad + ({
    cuff: goldwork('cuff', gold).replace(/<defs><\/defs>/, '') + gem(50, 71, 7, s) + gem(33, 66, 4.5, s) + gem(67, 66, 4.5, s), chain: goldwork('chain', gold).replace(/<defs><\/defs>/, '') + gem(50, 75, 8, s),
    ring: `<circle cx="50" cy="60" r="17" fill="none" stroke="${gold}" stroke-width="5"/>` + gem(50, 36, 11, s),
    necklace: line('M26 24C28 62 72 62 74 24', gold, 2.6) + [[33, 45], [41, 52], [59, 52], [67, 45]].map(p => gem(p[0], p[1], 4, s)).join('') + gem(50, 62, 9, s),
    earrings: [36, 64].map(x => line(`M${x} 28v12`, gold, 2.4) + dot(x, 27, 3, gold) + gem(x, 47, 7, s) + gem(x, 64, 9, s)).join(''),
    bracelet: `<ellipse cx="50" cy="51" rx="27" ry="19" fill="none" stroke="${gold}" stroke-width="7"/>` + [[30, 63], [43, 69], [57, 69], [70, 63]].map(p => gem(p[0], p[1], 4.5, s)).join(''),
    high: line('M22 66C30 52 70 52 78 66', gold, 4) + fill('M24 62l6-26 9 16 11-26 11 26 9-16 6 26C66 54 34 54 24 62z', gold) + gem(50, 42, 8, s) + gem(33, 50, 4.5, s) + gem(67, 50, 4.5, s) + dot(50, 24, 3, s) + dot(30, 34, 2.6, s) + dot(70, 34, 2.6, s)
  })[kind]);
}
function glasses(kind, c) {
  const lens = mix(c, ink, 0.62), arms = line('M8 42l-4 6M92 42l4 6', c, 4), two = d => `<g>${d}</g><g transform="translate(100 0) scale(-1 1)">${d}</g>`;
  const f = (d, w = 5) => two(`<path d="${d}" fill="${lens}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`);
  const shine = line('M20 52l8-9M66 52l8-9', paper, 2, 'stroke-opacity=".5"');
  return svg(arms + ({
    aviator: f('M10 39h33c3 0 3 6 1 12-3 10-8 14-16 14S9 55 10 39z', 2.6) + line('M43 40q7-5 14 0M38 34h24', c, 2.6), cat: f('M7 35c10 3 26 3 36 5 3 14-4 24-16 24C15 64 10 50 7 35z') + line('M43 44q7-5 14 0', c, 4),
    round: f('M10 50a17 17 0 1 0 34 0a17 17 0 1 0-34 0z', 3.4) + line('M44 47q6-5 12 0', c, 3.4), over: f('M6 34h38v18c0 12-8 18-19 18S6 62 6 52z', 6) + line('M44 42h12', c, 6), square: f('M9 38h34v18a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6z', 6) + line('M43 44h14', c, 5)
  })[kind] + shine);
}
function small(kind, c, alt) {
  const d = mix(c, ink, 0.3), t = on(c), id = 'm' + c.slice(1), tex = alt === 'mono' ? `<defs><pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M3.5 1l2.5 2.5-2.5 2.500L1 3.500zM10.5 8l2.5 2.5-2.5 2.500L8 10.500z" fill="${gold}"/></pattern></defs>` : '', over = p => alt === 'mono' ? fill(p, `url(#${id})`) : alt === 'colour' ? fill(p, mix(c, '#ffffff', 0.32)) : '';
  const P = { card: 'M18 34h64v38a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z', wallet: 'M10 30h80v40a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z', key: 'M36 40h28v36a14 14 0 0 1-28 0z', pouch: 'M14 34h72l-5 44H19z' }[kind];
  return svg(tex + (kind === 'card' ? rect(24, 24, 52, 20, paper, 2) + rect(24, 29, 52, 5, gold) : '') + fill(P, c) + over(P) + ({ card: line('M18 47q32 10 64 0', d, 2.4) + line('M18 57q32 10 64 0', d, 2.4), wallet: fill('M10 30h80v20L50 58 10 50z', d) + dot(50, 53, 3, gold), key: `<circle cx="50" cy="24" r="12" fill="none" stroke="${gold}" stroke-width="3.5"/>` + rect(46, 35, 8, 9, gold) + line('M41 48v30M59 48v30', t, 1.2, 'stroke-dasharray="3 3"'), pouch: line('M14 36h72', gold, 3.2) + line('M80 36l5 13', gold, 3) })[kind]);
}
function shoe(kind, c) {
  const d = mix(c, ink, 0.4), sole = ink;
  return svg({
    pump: fill('M12 34c4 22 24 22 40 32 10 6 24 4 36 8l-4 6H52C40 76 32 62 24 58l-4 24h-5z', c) + line('M15 82l4-22', d, 3) + line('M52 80h34', sole, 3),
    loafer: fill('M12 48c10 4 18-2 24-4 14 14 28 12 44 18 9 3 10 9 10 13H12z', c) + fill('M34 45l14-3 10 14-12 6z', d) + rect(40, 48, 14, 4, gold, 1) + fill('M10 75h82v6H34v3H10z', sole),
    sneaker: fill('M12 42c8 5 16 3 22-4l8 2c10 14 24 18 38 21 8 2 10 7 10 12H12z', c) + line('M42 46l8-5M48 53l8-6M55 59l7-7', paper, 2.6) + fill('M9 70h83v7a7 7 0 0 1-7 7H15a6 6 0 0 1-6-6z', paper) + line('M10 77h81', d, 2) + fill('M16 56q14 8 30 4l-4 8H16z', d),
    sandal: fill('M8 70c22-8 32 4 52 0 14-3 26 0 32 6l-2 5H8z', d) + line('M18 68C18 40 34 34 40 40M40 40C44 52 34 62 28 69M58 69C60 54 72 52 80 71', c, 5) + dot(40, 41, 3.4, gold) + rect(8, 78, 14, 8, d),
    boot: fill('M28 10h30l-1 40c10 8 24 10 32 16 4 3 4 7 4 11H28z', c) + fill('M28 10h30v8H28z', d) + line('M58 44c-8 4-18 4-29 2', d, 2.4) + fill('M26 77h68v6H46v4H26z', sole)
  }[kind]);
}
const MOTIF = (alt, c, id) => { const p = mix(c, '#ffffff', 0.72), g = mix(c, ink, 0.45); return `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse">` + ({ horses: `<path d="M3 9a6 6 0 0 1 12 0v4M3 9v4" fill="none" stroke="${gold}" stroke-width="2"/><circle cx="3" cy="14" r="1.5" fill="${p}"/>`, flowers: [[9, 4], [14, 9], [9, 14], [4, 9]].map(q => dot(q[0], q[1], 3, p)).join('') + dot(9, 9, 2.6, gold), geometry: fill('M0 0h9v9H0z', p) + fill('M9 9h9v9H9z', g), sea: `<path d="M0 6q4.5-6 9 0t9 0M0 15q4.5-6 9 0t9 0" fill="none" stroke="${p}" stroke-width="2"/>`, dots: dot(5, 5, 2.6, p) + dot(14, 14, 2.6, p) })[alt] + '</pattern>'; };
function extra(kind, c, alt) {
  const id = 'p' + alt + c.slice(1), d = mix(c, ink, 0.35), both = p => fill(p, c) + fill(p, `url(#${id})`);
  return svg(`<defs>${MOTIF(alt, c, id)}</defs>` + ({
    scarf: both('M14 14h72v72H14z') + `<path d="M14 14h72v72H14z" fill="none" stroke="${d}" stroke-width="6"/>` + fill('M86 58v28H58z', d), tie: both('M42 8h16l5 14-6 6 11 46-18 20-18-20 11-46-6-6z') + fill('M42 8h16l5 14-6 6H43l-6-6z', d),
    hat: fill('M4 66q46 18 92 0-4 14-46 16T4 66z', d) + both('M24 66c0-30 6-46 16-44l10 5 10-5c10-2 16 14 16 44q-26 9-52 0z') + line('M24 60q26 9 52 0', gold, 5), gloves: `<g transform="rotate(-10 40 60)">${both('M26 88V50l-8-12c3-6 8-3 11 2l3 4V16q3-5 6 0v20-24q3-5 6 0v24-20q3-5 6 0v24-14q3-5 6 0v34l-4 12v16z')}${rect(25, 80, 28, 8, gold)}</g>`,
    belt: `<circle cx="50" cy="50" r="32" fill="none" stroke="${c}" stroke-width="14"/><circle cx="50" cy="50" r="32" fill="none" stroke="url(#${id})" stroke-width="14"/>` + `<rect x="38" y="71" width="24" height="22" fill="none" stroke="${gold}" stroke-width="4.5"/>` + line('M50 82h11', gold, 3)
  })[kind]);
}
function beauty(kind, c, alt) {
  const p = mix(c, paper, 0.7), sign = { science: line('M46 0v5l-5 9h18l-5-9V0', c, 1.8), nature: fill('M50 0c9 4 9 11 0 16-9-5-9-12 0-16z', c), glamour: fill('M50 0l3 6 6 2-6 2-3 6-3-6-6-2 6-2z', gold), ritual: `<circle cx="50" cy="8" r="6.5" fill="none" stroke="${c}" stroke-width="2"/>` }[alt] || '', at = (y, k = 1) => `<g transform="translate(${50 - 50 * k} ${y}) scale(${k})">${sign}</g>`;
  return svg({
    lipstick: fill('M41 44V22q12-14 18-8v30z', c) + rect(38, 42, 24, 14, gold) + rect(34, 56, 32, 34, ink) + rect(34, 60, 32, 3, gold), cream: rect(20, 28, 60, 18, ink, 3) + rect(20, 42, 60, 3, gold) + fill('M16 46h68v32a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z', p) + at(57),
    powder: `<circle cx="50" cy="34" r="25" fill="${c}"/><circle cx="50" cy="34" r="19" fill="${steel}"/>` + line('M40 42l14-16', paper, 3) + `<circle cx="50" cy="72" r="23" fill="${ink}"/><circle cx="50" cy="72" r="17.5" fill="${mix('#e8b79a', c, 0.18)}"/>` + rect(44, 53, 12, 4, gold), shave: rect(24, 44, 7, 38, gold, 2) + fill('M14 32h28v12H14z', steel) + fill('M58 12q14-5 28 0l-5 34H63z', paper) + line('M63 16l3 28M72 14v30M81 16l-3 28', mix(paper, ink, 0.25), 1.4) + rect(61, 46, 22, 38, c, 5) + rect(61, 50, 22, 4, gold)
  }[kind]);
}
function house(kind, c) {
  const d = mix(c, ink, 0.35), p = mix(c, paper, 0.72);
  return svg({
    candle: fill('M50 8c7 9 7 16 0 18-7-2-7-9 0-18z', gold) + line('M50 26v9', ink, 2) + fill('M24 34h52v44a10 10 0 0 1-10 10H34a10 10 0 0 1-10-10z', c) + rect(36, 50, 28, 18, paper) + line('M41 56h18M44 62h12', ink, 1.6), china: `<circle cx="50" cy="52" r="39" fill="${paper}" stroke="${c}" stroke-width="5"/><circle cx="50" cy="52" r="25" fill="none" stroke="${gold}" stroke-width="1.5"/>` + [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a} 50 52)">${fill('M50 18c4 3 4 6 0 9-4-3-4-6 0-9z', c)}</g>`).join('') + dot(50, 52, 6, c),
    lamp: fill('M32 12h36l14 34H18z', c) + line('M18 46h64', d, 3) + rect(48, 46, 4, 32, gold) + fill('M30 88c0-8 10-10 20-10s20 2 20 10z', ink), chair: fill('M24 18q26-10 52 0v40H24z', c) + rect(12, 42, 18, 34, d, 7) + rect(70, 42, 18, 34, d, 7) + rect(26, 54, 48, 18, p, 5) + line('M20 76l-3 14M80 76l3 14', gold, 4),
    blanket: fill('M16 26h68v14H16z', p) + fill('M16 40h68v14H16z', c) + fill('M16 54h68v14H16z', p) + fill('M16 68h68v14H16z', c) + line('M16 26v56M84 26v56', d, 4) + line('M20 88v-5M30 88v-5M40 88v-5M50 88v-5M60 88v-5M70 88v-5M80 88v-5', c, 2.4)
  }[kind]);
}
function pen(kind, c, alt) {
  const m = alt === 'silver' ? steel : gold, b = alt === 'resin' ? mix(c, ink, 0.6) : c, nib = kind === 'ball' ? fill('M45 78h10l-4 14h-2z', m) : fill('M42 70h16l-4 14-4 11-4-11z', m) + line('M50 76v14', ink, 1.2) + dot(50, 76, 1.8, ink);
  return svg(`<g transform="rotate(38 50 50)">${rect(42, 34, 16, 38, b, 2)}${rect(41, 2, 18, 34, b, 5)}${rect(41, 32, 18, 4, m)}${rect(42, 68, 16, 4, m)}${line('M62 8v22', m, 3)}${line('M58 8h4', m, 3)}${nib}${alt === 'lacquer' ? line('M46 42c6 4 0 10 6 14M52 10c-6 5 2 9-3 15', gold, 1.8) : ''}${kind === 'limited' ? rect(42, 48, 16, 9, paper) + `<text x="50" y="55" font-size="6.5" text-anchor="middle" fill="${ink}" font-family="Didot,serif">7/88</text>` : ''}</g>`);
}
function wine(kind, c) {
  const glass = kind === 'rose' ? '#e3a59a' : kind === 'blend' ? '#24503d' : '#16281f', foil = kind === 'prestige' ? gold : c, lab = kind === 'prestige' ? 'M50 50l16 12-16 18-16-18z' : 'M33 54h34v22H33z';
  return svg(fill('M43 10h14v22c0 8 12 12 12 26v28a5 5 0 0 1-5 5H36a5 5 0 0 1-5-5V58c0-14 12-18 12-26z', glass) + fill('M42 8h16v26l-8 5-8-5z', foil) + rect(41, 13, 18, 4, kind === 'prestige' ? ink : gold) + fill(lab, kind === 'prestige' ? gold : paper) + (kind === 'prestige' ? dot(50, 64, 5, c) : rect(33, 54, 34, 4, c) + line('M39 64h22M43 70h14', ink, 1.5)));
}
function hotel(kind, c) {
  const p = mix(c, paper, 0.75), d = mix(c, ink, 0.35), win = (x, y, w = 5, h = 8) => rect(x, y, w, h, gold), sky = `<rect x="4" y="8" width="92" height="84" fill="${mix(c, paper, 0.82)}"/>`, land = col => rect(4, 82, 92, 10, col);
  return svg(sky + ({
    paris: fill('M20 34l6-14h48l6 14z', ink) + rect(20, 34, 60, 48, c) + [28, 40, 55, 67].map(x => win(x, 41) + win(x, 56) + line(`M${x - 2} 65h9`, ink, 1.4)).join('') + rect(46, 68, 8, 14, ink) + [30, 47, 64].map(x => rect(x, 23, 6, 7, p)).join('') + land(d), venice: rect(16, 26, 68, 52, c) + [22, 36, 50, 64].map(x => fill(`M${x} 52V40q5-9 10 0v12z`, gold)).join('') + rect(44, 58, 12, 20, ink) + rect(4, 78, 92, 14, '#2f6f86') + line('M8 85q6-4 12 0t12 0 12 0 12 0 12 0 12 0 12 0', paper, 1.6) + fill('M58 80q14 6 28-2l-3 8H62z', ink),
    istanbul: rect(22, 52, 56, 30, c) + fill('M30 52a20 20 0 0 1 40 0z', d) + dot(50, 29, 2.4, gold) + [14, 82].map(x => rect(x, 28, 5, 54, c) + fill(`M${x - 1} 28l3.5-12 3.5 12z`, d)).join('') + [30, 41, 54, 65].map(x => fill(`M${x} 74V64q3-5 6 0v10z`, gold)).join('') + land('#2f6f86'), kyoto: [[14, 24, 72], [22, 46, 56], [18, 66, 64]].slice(0, 2).map(q => fill(`M${q[0]} ${q[1] + 10}q8-2 14-12h${q[2] - 28}q6 10 14 12z`, d)).join('') + rect(30, 34, 40, 14, c) + rect(26, 56, 48, 26, c) + [32, 44, 57].map(x => rect(x, 61, 10, 21, paper) + line(`M${x + 5} 61v21M${x} 71h10`, ink, 0.9)).join('') + dot(82, 22, 7, '#d8452f') + land('#7a8c6a'),
    marrakech: rect(16, 32, 68, 50, c) + [16, 28, 40, 52, 64, 76].map(x => rect(x, 26, 8, 7, c)).join('') + fill('M36 82V58q14-22 28 0v24z', d) + fill('M42 82V62q8-14 16 0v20z', ink) + win(24, 44) + win(71, 44) + line('M90 82V46', '#6b4a2b', 3) + line('M90 46q-10-6-14 2M90 46q8-8 6 4M90 46q-4-12-10-10', '#3e7a4c', 3) + land('#d9b27c'), maldives: rect(4, 60, 92, 32, '#3aa5a8') + [18, 56].map(x => fill(`M${x - 5} 50l17-20 17 20z`, d) + rect(x, 50, 24, 12, c) + line(`M${x + 3} 62v14M${x + 21} 62v14`, ink, 2) + win(x + 9, 53, 6, 9)).join('') + line('M4 63h92', '#8a6a45', 3) + dot(82, 20, 7, gold),
    newyork: rect(38, 24, 24, 58, c) + rect(42, 14, 16, 10, c) + line('M50 14V4', d, 2.4) + rect(14, 46, 20, 36, d) + rect(66, 38, 20, 44, d) + [30, 40, 50, 60, 70].map(y => win(42, y, 4, 5) + win(48, y, 4, 5) + win(54, y, 4, 5)).join('') + [50, 60, 70].map(y => win(18, y, 4, 5) + win(26, y, 4, 5) + win(70, y, 4, 5) + win(78, y, 4, 5)).join('') + land(ink), alps: fill('M4 82L30 20l18 34 14-22 34 50z', '#9db0b5') + fill('M30 20l9 17-7 3-5-4-6 5z', paper) + fill('M62 32l9 14-9 1-6-4z', paper) + fill('M26 62l24-16 24 16z', d) + rect(31, 61, 38, 21, c) + [36, 47, 58].map(x => win(x, 66, 6, 7)).join('') + land(paper)
  })[kind]);
}
function yacht(kind, c) {
  const sea = rect(0, 76, 100, 24, '#2f6f86') + line('M4 84q8-5 16 0t16 0 16 0 16 0 16 0 12 0', paper, 1.6, 'stroke-opacity=".6"'), d = mix(c, ink, 0.35), wood = '#8a4f2a';
  return svg(`<rect x="0" y="4" width="100" height="74" fill="${mix(c, paper, 0.78)}"/>` + {
    sail: line('M48 8v60', wood, 3) + fill('M45 12v50H18z', paper) + fill('M51 16v46h30z', c) + fill('M12 66h78q-6 13-18 13H26q-9 0-14-13z', d), run: fill('M6 58h52l34 6q-6 15-20 15H18Q8 79 6 58z', wood) + line('M10 64h74', gold, 2.4) + fill('M40 58l8-12h4l4 12z', '#bcd8de') + rect(20, 53, 16, 6, c, 2) + line('M12 58V44', ink, 1.6) + fill('M12 44h11v7H12z', c),
    motor: fill('M6 58h86q-6 21-20 21H20Q10 79 6 58z', c) + fill('M22 46h44l10 12H22z', paper) + rect(28, 49, 34, 5, ink) + fill('M30 36h24l7 10H30z', paper) + rect(34, 39, 16, 4, ink) + line('M42 36V24', ink, 2), super: fill('M2 60h95q-7 19-20 19H14Q4 79 2 60z', c) + fill('M12 48h62l12 12H12z', paper) + fill('M18 37h46l9 11H18z', paper) + fill('M26 26h28l8 11H26z', paper) + rect(18, 52, 54, 4, ink) + rect(24, 40, 38, 4, ink) + rect(32, 29, 20, 4, ink) + line('M42 26V13M36 17h12', ink, 2) + line('M8 66h82', gold, 1.6)
  }[kind] + sea);
}
// third argument: the second choice (leather, stone, pattern, material)
const draw = (cat, kind, color, alt) => ({ watches: watch, bags: bag, fragrance: bottle, rtw: look, jewelry: jewel, eyewear: glasses, slg: small, footwear: shoe, accessories: extra, beauty, home: house, writing: pen, champagne: wine, hotels: hotel, yachts: yacht })[cat](kind, color, alt);
// the gift box: every house has its own colour, ribbon and monogram
const initials = n => { const w = n.replace(/[^\p{L} ]/gu, ' ').split(/\s+/).filter(x => x && !/^(maison|casa|the|de|la|le)$/i.test(x)); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || n || 'M')[0]).toUpperCase().replace(/[^\p{L}]/gu, 'M'); };
function box(name, c) {
  const rib = light(c) ? ink : paper, side = mix(c, ink, 0.22), m = initials(name);
  return svg(`<rect x="9" y="40" width="82" height="52" fill="${c}"/><rect x="9" y="40" width="82" height="7" fill="${side}"/><rect x="5" y="24" width="90" height="17" fill="${c}"/><path d="M5 40.5h90" stroke="${side}" stroke-width="1.5"/><path d="M50 24v17" stroke="${rib}" stroke-width="6"/>
    <path d="M50 24C44 8 26 6 28 16c1 6 14 8 22 8zM50 24c6-16 24-18 22-8-1 6-14 8-22 8z" fill="none" stroke="${rib === paper ? mix(c, ink, 0.35) : rib}" stroke-width="3.5"/><text x="50" y="80" text-anchor="middle" font-family="'Bodoni Moda Variable',Didot,serif" font-size="${m.length > 1 ? 27 : 32}" font-weight="500" fill="${rib}">${m}</text>`);
}
const api = { goldwork, draw, box, on, mix, light };
if (typeof module !== 'undefined') module.exports = api; else root.Art = api;
})(this);
