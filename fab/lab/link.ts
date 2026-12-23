import { spawn } from 'node:child_process';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { toHash, type Choice } from '../src/ui/state';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
/**
 * 시험한 모드 레시피를 앱에서 여는 주소: link.ts <단계> <깊이 0·1> <기계 수> <레시피> … [open]
 * 시험과 같은 도구 · 기계 · 양을 적는다. 끝에 open 을 붙이면 이 컴퓨터의 브라우저에서 바로 연다. 개발 서버(5190)가 켜져 있어야 한다.
 */
const open = process.argv.at(-1) === 'open', [kit, depth, size, ...names] = process.argv.slice(2, open ? -1 : undefined), c = modCatalog();
for (const n of names) {
  const r = c.recipes.get(n)!, name = r.out[0].name, make = makeOf(c, r, name, Number(depth)), s = kitOf(c, kit as Kit, placeOf(c, r), make);
  const l = loadsOf(toJob(c, { ...s, make, target: [{ name, rate: 1 }] }).work), rate = l ? Number(size) / sum(l) : 1;
  const choice: Choice = {
    data: 'k2se', targets: [{ name, rate }], depth: 'one', tier: kit as Kit, machine: Object.fromEntries(s.machine),
    flips: Object.fromEntries(make), over: { belt: s.belt.name, near: s.near.name, far: s.far!.name, pole: s.pole!.name, pipe: s.pipe.name },
  };
  const url = `http://localhost:5190/${toHash(choice)}`;
  console.log(`${r.ko}\n${url}`);
  if (open) spawn('rundll32', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore' }).unref();
}
