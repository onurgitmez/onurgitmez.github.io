// Bumps the ?v=N version stamp in index.html so players' browsers fetch the
// new game files after a release instead of using cached ones.
//   node dev/bump-version.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../index.html', import.meta.url);
const html = readFileSync(file, 'utf8');
const current = Math.max(...[...html.matchAll(/(?<!sync\.js)\?v=(\d+)/g)].map(m => +m[1]));
const next = current + 1;
writeFileSync(file, html.replace(/(?<!sync\.js)\?v=\d+/g, `?v=${next}`));
console.log(`Version ${current} -> ${next}`);
