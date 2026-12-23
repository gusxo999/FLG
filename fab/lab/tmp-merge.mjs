// 다시 판정한 줄로 옛 결과의 같은 줄을 바꾼다: tmp-merge.mjs <옛 파일> <새 파일>
import { readFileSync, writeFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2), rd = (f) => readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)), key = (r) => `${r.recipe} ${r.tier} ${r.depth}`;
const now = new Map(rd(b).map((r) => [key(r), r])), old = rd(a); let n = 0, flip = [];
const out = old.map((r) => { const x = now.get(key(r)); if (!x) return r; now.delete(key(r)); n++; if (x.state !== r.state) flip.push(`${key(r)}: ${r.state} ${r.got ? (100 * r.got).toFixed(1) : ''} → ${x.state} ${x.got ? (100 * x.got).toFixed(1) : ''}`); return x; });
writeFileSync(a, [...out, ...now.values()].map((r) => JSON.stringify(r)).join('\n') + '\n');
console.log(`바꾼 줄 ${n} · 더한 줄 ${now.size} · 판정이 달라진 것 ${flip.length}`); for (const f of flip.slice(0, 40)) console.log('  ', f);
