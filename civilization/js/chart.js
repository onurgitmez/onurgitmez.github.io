// Statistics tab: two small line charts (population, science per second) that share
// one time axis and one hover readout, plus a table view of the same samples.
import { formatNumber, formatDuration } from './utils.js';

const SVG = 'http://www.w3.org/2000/svg';
const H = 150;
const PAD = { top: 12, right: 12, bottom: 24, left: 44 };
const SERIES = [
    { key: 'pop', title: 'Population', fmt: (v) => formatNumber(v) },
    { key: 'science', title: 'Science per second', fmt: (v) => formatNumber(v, 1) + '/s' }
];

let hoverIndex = null;

function el(tag, attrs = {}, parent) {
    const node = document.createElementNS(SVG, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
}

// Rounded "nice" maximum for the y axis
function niceMax(v) {
    if (v <= 0) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= v) return m * pow;
    return 10 * pow;
}

export function renderHistoryCharts(container, history) {
    const tableWasOpen = container.querySelector('details')?.open;
    container.textContent = '';
    if (!history || history.length < 2) {
        const p = document.createElement('p');
        p.className = 'chart-empty';
        p.textContent = 'Play for a minute and your progress will appear here.';
        container.appendChild(p);
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'chart-grid';
    container.appendChild(grid);

    const tooltip = document.createElement('div');
    tooltip.className = 'chart-tooltip';
    tooltip.style.display = 'none';
    container.appendChild(tooltip);

    const t0 = history[0].t;
    const t1 = history[history.length - 1].t;
    const crosshairs = [];

    // Create every card first so each one measures its final width
    const cards = SERIES.map(s => {
        const card = document.createElement('div');
        card.className = 'chart-card';
        const title = document.createElement('div');
        title.className = 'chart-title';
        title.textContent = s.title;
        card.appendChild(title);
        grid.appendChild(card);
        return card;
    });

    for (const [si, s] of SERIES.entries()) {
        const card = cards[si];
        const W = Math.max(240, card.clientWidth - 24 || 320);
        const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${s.title} over time` }, card);
        const maxY = niceMax(Math.max(...history.map(p => p[s.key])));
        const x = (t) => PAD.left + ((t - t0) / Math.max(1, t1 - t0)) * (W - PAD.left - PAD.right);
        const y = (v) => H - PAD.bottom - (v / maxY) * (H - PAD.top - PAD.bottom);

        // Recessive grid & labels
        for (const f of [0, 0.5, 1]) {
            const gy = y(maxY * f);
            el('line', { x1: PAD.left, x2: W - PAD.right, y1: gy, y2: gy, class: f === 0 ? 'chart-axis' : 'chart-grid-line' }, svg);
            const label = el('text', { x: PAD.left - 6, y: gy + 4, 'text-anchor': 'end', class: 'chart-label' }, svg);
            label.textContent = s.fmt(maxY * f);
        }
        const startLabel = el('text', { x: PAD.left, y: H - 6, class: 'chart-label' }, svg);
        startLabel.textContent = formatDuration(t0);
        const endLabel = el('text', { x: W - PAD.right, y: H - 6, 'text-anchor': 'end', class: 'chart-label' }, svg);
        endLabel.textContent = formatDuration(t1);

        const d = history.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p[s.key]).toFixed(1)}`).join('');
        el('path', { d, class: 'chart-line' }, svg);

        const cross = el('line', { y1: PAD.top, y2: H - PAD.bottom, class: 'chart-crosshair', visibility: 'hidden' }, svg);
        const dot = el('circle', { r: 4, class: 'chart-dot', visibility: 'hidden' }, svg);
        crosshairs.push({ cross, dot, x, y, key: s.key });

        // Bigger-than-the-line hit area
        const hit = el('rect', { x: PAD.left, y: 0, width: W - PAD.left - PAD.right, height: H, fill: 'transparent' }, svg);
        hit.addEventListener('pointermove', (e) => {
            const rect = svg.getBoundingClientRect();
            const px = e.clientX - rect.left;
            const t = t0 + ((px - PAD.left) / (W - PAD.left - PAD.right)) * (t1 - t0);
            let best = 0;
            history.forEach((p, i) => { if (Math.abs(p.t - t) < Math.abs(history[best].t - t)) best = i; });
            showHover(best, e);
        });
        hit.addEventListener('pointerleave', hideHover);
    }

    function showHover(i, e) {
        hoverIndex = i;
        const p = history[i];
        for (const c of crosshairs) {
            const cx = c.x(p.t);
            c.cross.setAttribute('x1', cx); c.cross.setAttribute('x2', cx);
            c.cross.setAttribute('visibility', 'visible');
            c.dot.setAttribute('cx', cx); c.dot.setAttribute('cy', c.y(p[c.key]));
            c.dot.setAttribute('visibility', 'visible');
        }
        tooltip.textContent = '';
        const head = document.createElement('div');
        head.className = 'chart-tooltip-title';
        head.textContent = `At ${formatDuration(p.t)}`;
        tooltip.appendChild(head);
        for (const s of SERIES) {
            const row = document.createElement('div');
            row.textContent = `${s.title}: ${s.fmt(p[s.key])}`;
            tooltip.appendChild(row);
        }
        const box = container.getBoundingClientRect();
        tooltip.style.display = 'block';
        tooltip.style.left = Math.min(box.width - 190, Math.max(0, e.clientX - box.left + 12)) + 'px';
        tooltip.style.top = Math.max(0, e.clientY - box.top - 60) + 'px';
    }

    function hideHover() {
        hoverIndex = null;
        tooltip.style.display = 'none';
        for (const c of crosshairs) {
            c.cross.setAttribute('visibility', 'hidden');
            c.dot.setAttribute('visibility', 'hidden');
        }
    }

    // Table view of the same data (newest first)
    const details = document.createElement('details');
    details.className = 'chart-table';
    const summary = document.createElement('summary');
    summary.textContent = 'Show as table';
    details.appendChild(summary);
    const table = document.createElement('table');
    const head = table.insertRow();
    ['Time played', ...SERIES.map(s => s.title)].forEach(h => {
        const th = document.createElement('th');
        th.textContent = h;
        head.appendChild(th);
    });
    [...history].reverse().slice(0, 60).forEach(p => {
        const row = table.insertRow();
        row.insertCell().textContent = formatDuration(p.t);
        SERIES.forEach(s => { row.insertCell().textContent = s.fmt(p[s.key]); });
    });
    details.appendChild(table);
    details.open = !!tableWasOpen;
    container.appendChild(details);
}

// The chart redraws every second or so; don't redraw while the player is hovering it
export const isChartHovered = () => hoverIndex !== null;
