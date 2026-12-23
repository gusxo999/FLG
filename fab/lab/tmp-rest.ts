import { readFileSync, writeFileSync } from 'node:fs';
const had = new Set(readFileSync('lab/out/mods-d1-much.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l).recipe)), all = JSON.parse(readFileSync('lab/out/q/much-1.json', 'utf8')) as string[];
const rest = all.map((x) => x.split(' ')[0]).filter((n) => !had.has(n));
writeFileSync('lab/out/q/much-rest.json', JSON.stringify(rest)); console.log(rest.length, rest.join(' '));
