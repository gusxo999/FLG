import { bestPlans, SPARE, type Plan } from './face';
import { islandUse } from './island';
import { LayoutError, sum, up, type Work } from './work';

/** 같은 일을 하는 기계의 묶음 — 드나드는 물건마다 벨트 한 줄이면 되는 크기다 */
export interface Part {
  id: number;
  task: number;
  /** 맡은 일 — 쉬지 않고 도는 기계 몇 대 몫인가 */
  load: number;
  /** 줄지어 놓을 수 있는 꼴. 비었으면 한 대씩 따로 놓는다 */
  plans: Plan[];
  /** 물건 → 줄(net) 번호 */
  nets: Map<number, number>;
  /** 맡은 일에 필요한 것보다 더 세울 기계의 수 */
  more: number;
}
export type Stop = number | 'edge';
/** 한 곳에서 나와 여러 곳으로 가는 줄. `'edge'` 는 공장의 바깥이다(유체만 나오는 곳이 여럿일 수 있다) */
export interface Net {
  id: number; good: number; fluid: boolean; flow: number; from: Stop[]; to: Stop[];
  /** 여러 물건을 섞어 싣는 줄이면 — 물건마다 얼마나, 어디로. `good` 은 그 첫째 물건이고 `to` 는 모두를 이은 것이다 */
  mix?: { good: number; flow: number; to: Stop[] }[];
}
export interface Netlist { parts: Part[]; nets: Net[] }

const EPS = 1e-9;
const TOO_MANY = 400;
/** 벨트 한 줄이 갈라져 먹이는 곳의 최대 수 — 갈래가 많으면 분배기가 이어져 통로를 다 막는다 */
const FAN = 12;

/** 받는 일이 만드는 일보다 앞에 오는 차례. 제 산출을 제가 다시 받는 것은 괜찮고, 여러 일이 서로 돌고 돌면 세울 수 없다 */
function order(w: Work): number[] {
  const out: number[] = [], mark: number[] = w.tasks.map(() => 0);
  const visit = (t: number) => {
    if (t < 0 || mark[t] === 2) return;
    if (mark[t] === 1) throw new LayoutError('loop', t);
    mark[t] = 1;
    for (const f of w.tasks[t].takes) if (w.maker[f.good] !== t) visit(w.maker[f.good]);
    mark[t] = 2;
    out.push(t);
  };
  for (const f of w.want) visit(w.maker[f.good]);
  return out.reverse();
}

/** 물건을 담을 자루 — 자루 하나가 벨트 한 줄이 된다. 큰 것부터 넣어 자루 수를 줄인다 */
function pack<T extends { amount: number }>(l: T[], size: number): { items: T[]; amount: number }[] {
  const bags: { items: T[]; amount: number }[] = [];
  for (const x of [...l].sort((a, b) => b.amount - a.amount)) {
    let b = bags.find((o) => o.amount + x.amount <= size * (1 + EPS) && o.items.length < FAN);
    if (!b) bags.push((b = { items: [], amount: 0 }));
    b.items.push(x); b.amount += x.amount;
  }
  return bags;
}

/**
 * 무엇을 몇 묶음으로 나누고 어떤 줄로 잇나 — **세기만 한다. 자리는 아직 없다.**
 *
 * 규칙은 하나다. *줄 하나는 벨트 한 줄로 나를 수 있는 만큼만 맡는다.* 받는 묶음을 먼저 정하고, 그 필요를 벨트 한 줄 크기의
 * 자루에 나눠 담은 뒤, 자루마다 그것을 만드는 묶음을 하나씩 둔다. 자루의 경계가 늘 묶음의 경계라서 두 줄에 걸치는 기계가
 * 생기지 않는다. 대가는 묶음마다 기계 수를 올림하는 것이다.
 */
export function cut(w: Work, mixing = true): Netlist {
  const seq = order(w), plans = new Map<number, Plan[]>(), cap = new Map<number, number>();
  const gives = (t: number, g: number) => sum(w.tasks[t].gives.filter((f) => f.good === g).map((f) => f.rate));
  /** 한 대가 제 산출에서 다시 받는 양 */
  const again = (t: number, g: number) => (w.maker[g] === t ? sum(w.tasks[t].takes.filter((f) => f.good === g).map((f) => f.rate)) : 0);
  for (const t of [...seq].reverse()) {
    const task = w.tasks[t], list = bestPlans(task, w.fluid, w.tools, mixing, (g) => w.maker[g] >= 0);
    // 줄지어 놓을 수 없으면 한 대씩 — 둘레의 칸으로 다 받을 수 있나
    let most = list.length ? Math.max(...list.map((p) => p.most)) : islandUse(task, w.fluid, w.tools, (g) => w.maker[g] >= 0) / SPARE;
    if (!(most > 0)) throw new LayoutError('slots', t);
    for (const f of task.takes) {
      const m = w.maker[f.good];
      if (m >= 0 && m !== t && !w.fluid[f.good]) most = Math.min(most, (cap.get(m)! * (gives(m, f.good) - again(m, f.good))) / f.rate);
    }
    plans.set(t, list); cap.set(t, most);
  }

  const parts: Part[] = [], nets: Net[] = [];
  const addPart = (t: number, load: number): Part => {
    if (parts.length >= TOO_MANY) throw new LayoutError('input', t, 'too many parts');
    const p: Part = { id: parts.length, task: t, load, plans: plans.get(t)!.filter((x) => x.most >= load * (1 - EPS)), nets: new Map(), more: 0 };
    parts.push(p);
    return p;
  };
  const addNet = (good: number, flow: number, from: Stop[], to: Stop[]) => {
    const n: Net = { id: nets.length, good, fluid: w.fluid[good], flow, from, to };
    nets.push(n);
    for (const p of [...from, ...to]) if (p !== 'edge') parts[p].nets.set(good, n.id);
    return n;
  };
  const needs = (good: number): { to: Stop; amount: number }[] => parts.flatMap((p) => {
    const f = w.tasks[p.task].takes.find((x) => x.good === good);
    return f ? [{ to: p.id, amount: busy.has(p.id) ? Math.min(f.rate * up(p.load), w.tools.belt / SPARE) : f.rate * p.load }] : [];
  });
  /** 넘칠 때 나갈 길이 있어서 쉬지 않고 도는 묶음 */
  const busy = new Set<number>();

  for (const t of seq) {
    const asks = [...new Set(w.tasks[t].gives.map((f) => f.good))].filter((g) => w.maker[g] === t).map((good) => {
      const list = needs(good), asked = sum(w.want.filter((f) => f.good === good).map((f) => f.rate));
      if (asked > 0) list.push({ to: 'edge', amount: asked });
      if (gives(t, good) <= again(t, good)) throw new LayoutError('loop', t);
      return { good, per: gives(t, good) - again(t, good), list, total: sum(list.map((x) => x.amount)) };
    }).filter((x) => x.list.length);
    /** 이 일을 맡은 묶음들 — 함께 나오는 물건은 같은 묶음에서 가져간다 */
    const mine: Part[] = [];
    /** 물건 하나의 줄을 놓는다 — 제가 다시 받을 몫도 같은 줄에 싣는다 */
    const send = (good: number, items: { to: Stop; amount: number }[], p: Part) => {
      const self = again(t, good) * p.load;
      addNet(good, sum(items.map((x) => x.amount)) + self, [p.id], [...(self ? [p.id] : []), ...items.map((x) => x.to)]);
    };
    const wet = asks.filter((x) => w.fluid[x.good]), dry = asks.filter((x) => !w.fluid[x.good]).sort((p, q) => q.total / q.per - p.total / p.per);
    const most = (l: typeof asks) => Math.max(0, ...l.map((x) => x.total / x.per));
    /** 유체를 다 대는 데 모자란 묶음을 더한다 */
    const soak = () => {
      const more = most(wet) - sum(mine.map((p) => p.load));
      if (more > EPS) { const k = Math.max(1, up(more / cap.get(t)!)); for (let i = 0; i < k; i++) mine.push(addPart(t, more / k)); }
    };
    if (most(wet) > most(dry)) soak();
    for (const { good, per, list } of dry) {
      const size = Math.min((w.tools.belt * per) / gives(t, good), cap.get(t)! * per);
      const pieces = list.flatMap((x) => {
        const k = x.to === 'edge' ? Math.max(1, up(x.amount / size)) : 1;
        return [...Array(k)].map(() => ({ to: x.to, amount: x.amount / k }));
      }).sort((p, q) => q.amount - p.amount);
      // 함께 나오는 다른 물건을 이미 대는 곳이면 그 묶음에서, 아니면 가장 많이 남은 묶음에서 가져간다. 딱 맞게 대는 묶음은 다른 물건이
      // 막혀 느려지면 그대로 모자라고, 그러면 받는 쪽이 멈춰 그 물건이 더 막힌다. 그렇게 해서 다 담지 못할 때만 빈틈없이 채운다
      const fill = (even: boolean) => {
        const bins = mine.map((p) => ({ p, left: Math.min(w.tools.belt, p.load * per), items: [] as typeof pieces })), rest: typeof pieces = [];
        const near = (p: Part, to: Stop) => to !== 'edge' && [...p.nets.values()].some((n) => nets[n].to.includes(to));
        for (const x of pieces) {
          const fit = bins.filter((o) => o.left >= x.amount * (1 - EPS) && o.items.length < FAN);
          const b = fit.sort((p, q) => (even ? Number(near(q.p, x.to)) - Number(near(p.p, x.to)) || q.left - p.left : p.left - q.left))[0];
          if (b) { b.items.push(x); b.left -= x.amount; } else rest.push(x);
        }
        return { bins, rest, over: sum(rest.map((x) => x.amount)) };
      };
      const even = fill(true), tight = fill(false), { bins, rest } = even.over <= tight.over + EPS ? even : tight;
      for (const b of bins) if (b.items.length) send(good, b.items, b.p);
      for (const b of pack(rest, size)) { const p = addPart(t, b.amount / per); mine.push(p); send(good, b.items, p); }
    }
    // 유체는 한 관에 얼마든지 흐른다 — 줄은 하나, 만드는 묶음만 나눈다
    soak();
    for (const x of wet) {
      const self = again(t, x.good) * sum(mine.map((p) => p.load));
      addNet(x.good, x.total + self, mine.map((p) => p.id), [...(self ? mine.map((p) => p.id) : []), ...x.list.map((o) => o.to)]);
    }
  }

  // 한 곳이 함께 나오는 두 물건을 받는데 하나는 이 묶음이 홀로 대고 다른 하나는 다른 묶음도 대면, 홀로 대는 쪽이 빠듯할 때 모자란 채로 굳는다.
  // 받는 곳이 느려지면 다른 하나가 쌓여 모두 느려지고, 홀로 대는 것은 그만큼 더 모자라기 때문이다. 기계 한 대를 더 세워 따라잡게 한다
  for (const p of parts) for (const f of w.tasks[p.task].gives) {
    const n = nets[p.nets.get(f.good) ?? -1];
    if (!n || n.fluid || n.flow < 0.9 * f.rate * p.load) continue;
    const other = (x: Stop) => x !== 'edge' && x !== p.id && w.tasks[parts[x].task].takes.some((o) => o.good !== f.good && w.maker[o.good] === p.task && nets[parts[x].nets.get(o.good)!].from.some((q) => q !== p.id));
    if (n.to.some(other)) p.more = 1;
  }

  // 두 물건이 함께 나오는데 남는 쪽을 다른 곳에서도 쓰면, 그곳이 제 몫보다 많이 가져갈 때 둘 다 받는 곳이 멈춘다. 그러면 딱 맞는 쪽이
  // 쌓여 만드는 기계가 멈추고 남는 쪽은 더 모자라서, 스스로 풀리지 않는다. 그래서 딱 맞는 줄에도 넘칠 때 나갈 길을 둔다.
  // 길이 있으면 쉬지 않고 돌아 재료를 더 쓴다. 안에서 만든 재료라면 다른 묶음의 몫을 빼앗으므로, 재료가 모두 밖에서 올 때만 둔다
  for (const p of parts) {
    const task = w.tasks[p.task], out = task.gives.flatMap((f) => { const n = nets[p.nets.get(f.good) ?? -1]; return n?.from.includes(p.id) && n.to.some((x) => x !== 'edge') ? [{ n, made: f.rate * p.load }] : []; });
    if (out.length < 2 || task.takes.some((f) => w.maker[f.good] >= 0)) continue;
    for (const { n, made } of out) {
      const exact = !n.fluid && !n.to.includes('edge') && made <= n.flow * (1 + 1e-6);
      if (exact && out.some((o) => o.n.to.some((x) => x !== 'edge' && !n.to.includes(x)))) { n.to.push('edge'); busy.add(p.id); }
    }
  }

  // 밖에서 들어오는 것 — 벨트 한 줄씩, 여유를 남기고
  for (const good of new Set(parts.flatMap((p) => w.tasks[p.task].takes.map((f) => f.good)))) {
    if (w.maker[good] >= 0) continue;
    const list = needs(good);
    if (w.fluid[good]) addNet(good, sum(list.map((x) => x.amount)), ['edge'], list.map((x) => x.to));
    else for (const b of pack(list, w.tools.belt / SPARE)) addNet(good, b.amount, ['edge'], b.items.map((x) => x.to));
  }

  // 남는 것 — 쌓이면 기계가 멈추므로 밖으로 내보낸다. 안에서 쓰는 줄이 있으면 그 줄의 끝에 붙인다
  for (const p of parts) for (const f of w.tasks[p.task].gives) {
    const n = nets[p.nets.get(f.good) ?? -1], made = f.rate * p.load;
    if (!n) addNet(f.good, made, [p.id], ['edge']);
    else if (!w.fluid[f.good]) { if (made > n.flow * (1 + 1e-6)) { n.flow = made; if (!n.to.includes('edge')) n.to.push('edge'); } }
  }
  for (const n of nets) if (n.fluid && n.from[0] !== 'edge') {
    const made = sum(n.from.map((i) => gives(parts[i as number].task, n.good) * parts[i as number].load));
    if (made > n.flow * (1 + 1e-6)) { n.flow = made; if (!n.to.includes('edge')) n.to.push('edge'); }
  }
  return { parts, nets: blend(parts, nets) };
}

/** 산출을 한 줄에 섞어 싣는 묶음이면 그 산출 줄들을 하나로 합친다 — 어느 갈래가 무엇을 받는지는 `mix` 에 남긴다 */
function blend(parts: Part[], nets: Net[]): Net[] {
  const into = new Map<Net, Net>();
  for (const p of parts) {
    const line = p.plans[0] && [...p.plans[0].X.lines, ...p.plans[0].Y.lines].find((l) => l.rest);
    if (!line) continue;
    const own = [line.a, ...line.rest!.map((f) => f.good)].map((g) => nets[p.nets.get(g)!]);
    own[0].mix = own.map(({ good, flow, to }) => ({ good, flow, to }));
    own[0].flow = sum(own.map((n) => n.flow)); own[0].to = own.flatMap((n) => n.to);
    for (const n of own.slice(1)) into.set(n, own[0]);
  }
  if (!into.size) return nets;
  const live = nets.filter((n) => !into.has(n)), was = nets.map((n) => into.get(n) ?? n);
  live.forEach((n, i) => { n.id = i; });
  for (const p of parts) for (const [g, id] of p.nets) p.nets.set(g, was[id].id);
  return live;
}
