// ===== UTILITIES =====
const SUFFIXES = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd'];

// 1234 -> "1.23k", small numbers keep up to `decimals` places
export function fmt(n, decimals = 0) {
    if (!isFinite(n)) return n > 0 ? '∞' : '0';
    const sign = n < 0 ? '-' : '';
    n = Math.abs(n);
    if (n < 1000) return sign + (decimals ? parseFloat(n.toFixed(decimals)).toString() : Math.floor(n).toString());
    let tier = Math.floor(Math.log10(n) / 3);
    if (tier >= SUFFIXES.length) return sign + n.toExponential(2).replace('e+', 'e');
    let v = n / Math.pow(1000, tier);
    if (v >= 999.995 && tier < SUFFIXES.length - 1) { tier++; v /= 1000; }
    return sign + parseFloat(v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)) + SUFFIXES[tier];
}

// Seconds -> "45s", "2m 30s", "1h 5m", "2d 3h"
export function fmtTime(seconds) {
    seconds = Math.max(0, Math.round(seconds));
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60), s = seconds % 60;
    if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
    const h = Math.floor(m / 60), mm = m % 60;
    if (h < 48) return mm ? `${h}h ${mm}m` : `${h}h`;
    const d = Math.floor(h / 24), hh = h % 24;
    return hh ? `${d}d ${hh}h` : `${d}d`;
}

export const pct = (x) => `${Math.round(x * 100)}%`;
