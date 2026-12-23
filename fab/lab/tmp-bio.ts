import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog(), r = c.recipes.get('kr-biomass')!, name = 'kr-biomass', make = makeOf(c, r, name, 0), s = { ...kitOf(c, 'high' as Kit, placeOf(c, r), make), make }, job = toJob(c, { ...s, target: [{ name, rate: 0.51 }] });
console.log(JSON.stringify(job.work), job.cycle);
