// Bigger pictures: your street, the museum and the covers of the magazine.
(function (root) {
const A = root.Art, { mix, on } = A, ink = '#161b18', gold = '#c8a24a', paper = '#fbfbf8';
const place = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STONES = ['#e8dfcf', '#d9d4c6', '#ead9cc', '#d5dcd8', '#e6e2d6', '#dccfc0'];
const COATS = ['#8c1c2c', '#1e3a6e', '#1f5b46', '#e2b23a', '#3b3b3b', '#7a4a8c', '#c97b8e', '#2b8c94'];
const person = (x, i) => { const c = COATS[(i * 5 + 2) % COATS.length], t = 30 + (i * 7) % 6; return `<g transform="translate(${x} ${246 - t * 0.78}) scale(0.78)"><circle cx="5" cy="4" r="3.6" fill="${['#e0b596', '#8a5a3c', '#f0cdb2', '#5e3c28'][i % 4]}"/><path d="M1 9q4-3 8 0l1.500 14h-11z" fill="${c}"/><path d="M3 ${t - 8}v8M7 ${t - 8}v8" stroke="${ink}" stroke-width="2"/></g>`; };
// one house on your street: it grows with its boutiques, the queue with its waiting list
function shop(h, o) {
  const level = Object.values(h.stores).reduce((a, b) => a + b, 0), floors = level >= 14 ? 4 : level >= 8 ? 3 : level >= 3 ? 2 : 1, wall = STONES[h.id % STONES.length], shade = mix(wall, ink, 0.16), c = h.color, dark = mix(c, ink, 0.35), winter = o.season === 3;
  const top = 160 - floors * 34, name = h.name.length > 17 ? h.name.slice(0, 16) + '…' : h.name;
  let b = `<rect x="12" y="${top}" width="176" height="${246 - top}" fill="${wall}"/>`;
  b += floors > 1 ? `<path d="M12 ${top}l12-24h152l12 24z" fill="#59656a"/>` + [44, 92, 140].map(x => `<rect x="${x}" y="${top - 18}" width="16" height="18" fill="${wall}"/><rect x="${x + 3}" y="${top - 14}" width="10" height="14" fill="${winter ? gold : '#a9bcc2'}"/>`).join('') : '';
  b += `<rect x="8" y="${top - 3}" width="184" height="6" fill="${shade}"/>`;
  for (let f = 0; f < floors; f++) {
    const y = top + 9 + f * 34; if (y > 150) break;
    b += [26, 62, 98, 134].map((x, i) => `<rect x="${x + 4}" y="${y}" width="24" height="22" fill="${winter && (i + f + h.id) % 3 ? gold : '#a9bcc2'}"/><path d="M${x + 16} ${y}v22M${x + 4} ${y + 10}h24" stroke="${paper}" stroke-width="1.5"/>${floors > 2 && f === 1 ? `<path d="M${x + 2} ${y + 23}h28M${x + 6} ${y + 14}v9M${x + 12} ${y + 14}v9M${x + 20} ${y + 14}v9M${x + 26} ${y + 14}v9M${x + 4} ${y + 14}h24" stroke="${ink}" stroke-width="1"/>` : ''}`).join('');
  }
  b += `<rect x="12" y="158" width="176" height="88" fill="${c}"/><rect x="12" y="158" width="176" height="19" fill="${dark}"/><text x="100" y="172" text-anchor="middle" font-family="'Bodoni Moda Variable',Didot,serif" font-size="${name.length > 12 ? 12 : 14}" fill="${paper}">${esc(name)}</text>`;
  b += `<rect x="22" y="186" width="62" height="50" fill="${paper}"/>${o.art ? place(o.art, 34, 188, 38, 38) : ''}<rect x="88" y="186" width="24" height="60" fill="${dark}"/><rect x="92" y="191" width="16" height="42" fill="#a9bcc2"/><circle cx="107" cy="217" r="1.600" fill="${gold}"/><rect x="116" y="186" width="62" height="50" fill="${paper}"/>${o.art2 ? place(o.art2, 128, 187, 36, 36) : ''}`;
  const stripe = [0, 1, 2, 3, 4, 5].map(i => `<path d="M${18 + i * 27.4} 178h13.700l-1 11h-13.700z" fill="${paper}"/>`).join('');
  b += `<path d="M18 178h164l4 11H14z" fill="${dark}"/>${stripe}`;
  if (winter) b += `<path d="M10 ${top - 4}q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0v3H10z" fill="${paper}"/>` + [...Array(12)].map((_, i) => `<circle cx="${20 + i * 14.5}" cy="${156 + (i % 2) * 3}" r="1.900" fill="${i % 2 ? gold : paper}"/>`).join('');
  if (o.works) b += `<path d="M150 ${top}V158M186 ${top}V158M150 ${top + 20}h36M150 ${top + 48}h36M150 ${top + 20}l36 28M150 ${top + 76}h36" stroke="#b8862f" stroke-width="2.500" fill="none"/>`;
  const n = Math.min(9, Math.round(o.wait / 3)); for (let i = 0; i < n; i++) b += person(113 + i * 9, i + h.id);
  return `<svg viewBox="0 0 200 250" aria-hidden="true" focusable="false">${b}</svg>`;
}
const empty = () => `<svg viewBox="0 0 200 250" aria-hidden="true" focusable="false"><path d="M14 246V150h172v96" fill="#c9b48f"/><path d="M14 150h172M14 172h172M14 194h172M14 216h172M48 150v96M82 150v96M116 150v96M150 150v96" stroke="#a48d63" stroke-width="1.500"/><rect x="50" y="166" width="100" height="44" fill="${paper}"/><text x="100" y="187" text-anchor="middle" font-family="'Bodoni Moda Variable',Didot,serif" font-size="17" fill="${ink}">To let</text><text x="100" y="202" text-anchor="middle" font-family="'Figtree Variable',sans-serif" font-size="7.600" fill="${ink}">A house could stand here</text></svg>`;
function tree(season) {
  const leaf = ['#e8a9b8', '#4d8a5b', '#cf7a35', ''][season];
  return `<svg viewBox="0 0 60 250" aria-hidden="true" focusable="false"><path d="M30 246V150M30 190l-14-22M30 178l13-20M30 160l-8-18" stroke="#5d4632" stroke-width="5" stroke-linecap="round" fill="none"/>${leaf ? `<circle cx="30" cy="136" r="23" fill="${leaf}"/><circle cx="16" cy="156" r="14" fill="${mix(leaf, ink, 0.1)}"/><circle cx="45" cy="154" r="13" fill="${mix(leaf, '#ffffff', 0.15)}"/>` : `<path d="M22 142l-8-12M43 158l9-12M16 168l-9-6" stroke="#5d4632" stroke-width="3" stroke-linecap="round"/>`}<rect x="16" y="241" width="28" height="6" fill="#7b827e"/></svg>`;
}
const sky = season => ['#d3e4e6', '#bfe0ea', '#ecdcc4', '#aebfcc'][season];
// the cover of the year
const HEAD = {
  launch: v => v >= 86 ? 'The piece of the year' : v >= 74 ? 'Everybody wants one' : v >= 60 ? 'Worth a second look' : 'Is that all?',
  icon: () => 'Simply, an icon', quiet: () => 'A year of waiting'
};
function cover(c, art) {
  const bg = mix(c.color, paper, 0.8), money = c.up >= 60 ? 'How they did it: the numbers nobody expected' : c.up >= 12 ? 'A good year on the avenue' : c.up >= -5 ? 'Business: holding its breath' : 'What went wrong?';
  return `<div class="cover" style="background:${bg}"><b class="mast">Avenue</b><span class="yr">${c.y}</span><span class="art">${art}</span><b class="says">${HEAD[c.why](c.v)}</b><span class="who">${esc(c.p.name)} by ${esc(c.house)}</span><span class="also">${money}</span></div>`;
}
root.Scene = { shop, empty, tree, sky, cover };
})(this);
