import { cut } from '../src/layout/cut';
import { arrange } from '../src/layout/place';
import { randomJob } from '../src/layout/random';
import { layByRule } from './tmp-rule2';
const seed = Number(process.argv[2]), size = Number(process.argv[3]), { work: w } = randomJob(seed, size, true);
const net = cut(w, false), a = arrange(w, net, 1, 1.3, 'given');
try { const r = layByRule(w, net, a); console.log('됨', !!r); } catch (e) { console.log(String(e)); }
