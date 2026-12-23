import { readFileSync } from 'node:fs';
import { kept, modCatalog } from './modset';
const done = new Set(readFileSync(process.argv[2], 'utf8').trim().split('\n').map((x) => JSON.parse(x)).map((r) => `${r.recipe} ${r.tier} ${r.depth}`));
const [tier, depth] = process.argv.slice(3);
const left = kept(modCatalog()).map((r) => `${r.name} ${tier} ${depth}`).filter((k) => !done.has(k));
console.log(JSON.stringify(left));
