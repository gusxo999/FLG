import { writeFileSync } from 'node:fs';
import { kept, modCatalog } from './modset';
const c = modCatalog(), l = kept(c).filter((r) => r.out.some((x) => x.draw && c.goods.get(x.name)?.kind !== 'fluid'));
writeFileSync('lab/out/only-luck.json', JSON.stringify(l.map((r) => `${r.name} high 0`)));
console.log(l.length, kept(c).filter((r) => r.out.some((x) => x.draw)).length);
