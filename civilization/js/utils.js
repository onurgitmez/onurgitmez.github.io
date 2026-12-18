// ===== UTILITY FUNCTIONS =====

// Calculates cumulative geometric growth 
// Formula: Base * (Mult^Count - 1) / (Mult - 1)
export function getGeom(baseCap, count, mult = 1.15) {
    if (count <= 0) return 0;
    if (mult === 1) return baseCap * count;
    return baseCap * (Math.pow(mult, count) - 1) / (mult - 1);
}

// Formats seconds into h/m/s
export function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h}h ${m}m ${s}s`;
}

// Short human duration: "45s", "2m 30s", "1h 5m", "2d 3h"
export function formatDuration(seconds) {
    seconds = Math.max(0, Math.round(seconds));
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60), s = seconds % 60;
    if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
    const h = Math.floor(m / 60), mm = m % 60;
    if (h < 48) return mm ? `${h}h ${mm}m` : `${h}h`;
    const d = Math.floor(h / 24), hh = h % 24;
    return hh ? `${d}d ${hh}h` : `${d}d`;
}

// Simple logging system for the UI
export function log(msg, type = "") {
    if (typeof document === 'undefined') return; // running headless (pacing simulator)
    const d = document.createElement('div');
    d.className = `log-msg ${type}`;
    d.innerText = msg;
    const overlay = document.getElementById('log-overlay');
    
    if (overlay) {
        overlay.prepend(d);
        if (overlay.children.length > 5) overlay.lastChild.remove();
        setTimeout(() => { if (d.parentNode) d.remove(); }, 3000);
    }
}

// Number formatter to make big numbers readable (e.g., 1.5M instead of 1500000)
const SUFFIXES = ["", "k", "M", "B", "T", "Qa", "Qi"];
export function formatNumber(num, decimals = 0) {
    if (!isFinite(num)) return "0";
    const sign = num < 0 ? "-" : "";
    num = Math.abs(num);
    if (num < 1000) {
        // Small values: show decimals only when asked (rates like 0.2/s)
        const fixed = decimals > 0 ? parseFloat(num.toFixed(decimals)).toString() : Math.floor(num).toString();
        return sign + fixed;
    }
    let tier = Math.min(SUFFIXES.length - 1, Math.floor(Math.log10(num) / 3));
    let scaled = num / Math.pow(1000, tier);
    // 999,950 would round to "1000k"; bump it to the next suffix instead
    if (scaled >= 999.95 && tier < SUFFIXES.length - 1) { tier++; scaled /= 1000; }
    const digits = scaled >= 100 ? 0 : 1;
    return sign + parseFloat(scaled.toFixed(digits)).toString() + SUFFIXES[tier];
}

// Rates per second: keep up to 2 decimals for small rates so +0.2/s doesn't show as +0/s
export function formatRate(rate) {
    const abs = Math.abs(rate);
    const decimals = abs === 0 || abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
    return (rate > 0 ? "+" : "") + formatNumber(rate, decimals) + "/s";
}
