/**
 * flowView — 가동률 분석을 **텍스트로** 읽는다(`flg.flow`).
 *
 * 캔버스의 빨간 테두리를 AI 가 볼 방법이 없으므로, 같은 결과(`flowStore.currentFlow`)를 표로 낸다.
 * 화면과 콘솔이 **같은 함수**를 부르므로 둘이 다른 답을 낼 수 없다.
 */

import { machineVerdictAt } from '../analysis/flow/build';
import type { BeltCellFlow, FlowBreaks, FlowResult, MachineVerdict } from '../analysis/flow/types';
import type { SimResult } from '../analysis/flow/simulate';

const pct = (u: number) => (Number.isNaN(u) ? '  ?' : `${Math.round(u * 100)}%`.padStart(4));
const rate = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '∞');

const UNKNOWN_LABEL: Record<string, string> = {
  'no-recipe': '레시피 없음',
  kind: '레시피 모델 밖(연구실·채굴기)',
  yield: '수율 미상',
  scale: '저울 없는 팔·벨트',
  fluid: '유체 상자 연결 미상',
};

/** 한 줄 요약 — `flg.report()` 가 쓴다. 포트 실패·끊김은 **있을 때만** 붙는다. */
export function flowSummaryLine(r: FlowResult): string {
  const s = r.summary;
  if (s.total === 0) return '머신 없음';
  const unsettled = r.machines.filter((v) => v.unsettled).length;
  return `${s.total}대 · 100% ${s.full} · **미달 ${s.short}** · 판정불가 ${s.unknown}`
    + (s.failed > 0 ? `  · **포트 실패 ${s.failed}대**(갇힌 상자 ${r.orphanChests.length})` : '')
    + (r.converged ? '' : `  ← **근사**(고정점 ${r.iterations}회 안에 못 닿음 · 흔들리는 머신 ${unsettled}대 ~)`)
    + (breakCount(r.breaks) > 0 ? `  · **끊김 ${breakSummary(r.breaks)}** — flg.flow.breaks()` : '');
}

const breakCount = (b: FlowBreaks) => b.deadArms.length + b.headOn.length;
const breakSummary = (b: FlowBreaks) =>
  [b.deadArms.length ? `팔 ${b.deadArms.length}` : '', b.headOn.length ? `정면 ${b.headOn.length}` : '']
    .filter(Boolean).join(' · ');

/** 머신 하나의 까닭 한 줄. 포트 실패는 가동률을 이긴다 — 갇힌 상자가 100% 를 만들어 준다. */
export function limitText(v: MachineVerdict): string {
  if (v.portFail.length > 0) {
    return v.portFail
      .map((f) => `${f.role === 'output' ? '반출' : '공급'} 실패 — 상자 (${f.chest.x},${f.chest.y}) 가 안에 갇혔다`
        + (f.items.length ? ` [${f.items.join(', ')}]` : ''))
      .join(' · ');
  }
  if (v.state === 'unknown') return `판정 불가 — ${v.unknown.map((u) => UNKNOWN_LABEL[u] ?? u).join(' · ')}`;
  if (!v.limit) return v.unknown.length ? `(가정: ${v.unknown.map((u) => UNKNOWN_LABEL[u] ?? u).join(' · ')})` : '';
  const { side, item, by } = v.limit;
  const why = by === 'pipe'
    ? (side === 'input' ? '관이 덜 준다(유체)' : '관이 안 받아 간다(유체)')
    : side === 'input'
      ? (by === 'arms' ? '넣는 팔이 모자란다' : '벨트가 덜 준다')
      : (by === 'arms' ? '꺼내는 팔이 모자란다' : '벨트가 안 받아 간다(정체)');
  const row = side === 'input'
    ? v.inputs.find((i) => i.item === item)
    : v.outputs.find((o) => o.item === item);
  const nums = row
    ? ('got' in row ? `${rate(row.got)}/${rate(row.need)}` : `${rate(row.sent)}/${rate(row.made)}`)
    : '';
  return `${side === 'input' ? '입력' : '출력'} ${item} ${nums} — ${why}`;
}

export function renderMachines(r: FlowResult): string {
  const out = [`가동률 — ${flowSummaryLine(r)}`];
  for (const v of r.machines) {
    const mark = v.portFail.length > 0 ? '⚠' : v.state === 'short' ? '✗' : v.state === 'unknown' ? '?' : ' ';
    out.push(
      `${mark} (${v.x},${v.y})`.padEnd(11)
      + `${(v.recipe ?? v.entityName ?? '?').padEnd(22)} ${pct(v.u)}${v.unsettled ? '~' : ' '} ${limitText(v)}`
      + (v.assumed ? '  [추정 포함]' : ''),
    );
  }
  if (r.machines.some((v) => v.unsettled)) out.push('~ 흔들림 — 되풀이를 어디서 멈췄느냐에 따라 값이 바뀐다(풀이가 고정점에 못 닿았다)');
  return out.join('\n');
}

/**
 * 끊김 — 흐름이 **못 건너는** 자리(`FlowBreaks`). 미달의 까닭은 *"벨트가 덜 준다"* 까지만 말한다 —
 * 그 벨트가 어디서 끊겼는지는 여기서 본다. 둘 다 풀이가 조용히 건너뛰는 사실이라 다른 곳엔 안 나온다.
 */
export function renderBreaks(r: FlowResult): string {
  const b = r.breaks;
  if (breakCount(b) === 0) return '끊김 없음 — 모든 팔의 양끝이 닿고, 마주 본 벨트가 없다';
  const out = [`끊김 ${breakCount(b)}건 — ${breakSummary(b)}`];
  if (b.deadArms.length) out.push('', '팔 — 집는 칸이나 놓는 칸에 벨트·머신·상자가 없다(풀이에서 빠진다)');
  for (const a of b.deadArms) {
    const ends = a.ends
      .map((e) => `${e.end === 'pick' ? '집는' : '놓는'} 칸 (${e.x},${e.y}) ${e.found === 'Empty' ? '빈칸' : e.found}`)
      .join(' · ');
    out.push(`  (${a.x},${a.y}) ${a.name.padEnd(18)} ${ends}  ${a.entityId ?? ''}`);
  }
  if (b.headOn.length) out.push('', '정면 — 서로를 가리키는 벨트. 아이템이 안 건너간다');
  for (const h of b.headOn) {
    out.push(`  (${h.a.x},${h.a.y})⇄(${h.b.x},${h.b.y})  ${h.a.entityId ?? '?'}  ⇄  ${h.b.entityId ?? '?'}`);
  }
  return out.join('\n');
}

function renderBelt(c: BeltCellFlow): string {
  const lane = (name: string, l: BeltCellFlow['lanes']['left']) =>
    `  ${name} ${rate(l.rate)}/${rate(l.capacity)}${l.saturated ? ' 포화' : ''}`
    + (l.items.length ? `  ${l.items.map((i) => `${i.item} ${rate(i.rate)}`).join(', ')}` : '');
  const out = [`벨트 (${c.x},${c.y})`, lane('왼 레인  ', c.lanes.left), lane('오른 레인', c.lanes.right)];
  for (const t of c.taps) {
    out.push(
      `  ${t.kind === 'drop' ? '넣기' : '집기'} 팔 (${t.x},${t.y}) ${t.inserterName}`
      + `${t.peerName ? ` ↔ ${t.peerName}` : ''} ${rate(t.rate)}/s`
      + (t.side ? ` → ${t.side === 'left' ? '왼' : '오른'} 레인` : '')
      + (t.refused > 1e-9 ? `  (정체로 거절 ${rate(t.refused)})` : '')
      + (t.items.length ? ` [${t.items.join(', ')}]` : ''),
    );
  }
  if (c.mixedLane) out.push('  ⚠ 한 레인에 두 품목 — 정상상태가 못 보는 막힘 위험');
  return out.join('\n');
}

function renderMachine(v: MachineVerdict): string {
  const out = [
    `머신 (${v.x},${v.y}) ${v.entityName ?? '?'} · ${v.recipe ?? '레시피 없음'} · ${pct(v.u).trim()}`
      + (Number.isFinite(v.craftsPerSec) ? ` · 정격 ${rate(v.craftsPerSec)}회/s` : ''),
  ];
  const why = limitText(v);
  if (why) out.push(`  ${why}`);
  for (const i of v.inputs) out.push(`  입력 ${i.item.padEnd(20)} 받을 수 있음 ${rate(i.got)} / 필요 ${rate(i.need)}`);
  for (const o of v.outputs) out.push(`  출력 ${o.item.padEnd(20)} 내보낼 수 있음 ${rate(o.sent)} / 생산 ${rate(o.made)}`);
  if (v.assumed) out.push('  [추정 포함] 레시피를 모르는 머신과 벨트·직결을 나눠 쓴다');
  return out.join('\n');
}

/** 칸 하나 — 벨트면 레인별 흐름, 머신이면 판정. */
export function renderAt(r: FlowResult, x: number, y: number): string {
  const belt = r.belts.get(`${x},${y}`);
  if (belt) return renderBelt(belt);
  const v = machineVerdictAt(r, x, y);
  if (v) return renderMachine(v);
  return `(${x},${y}) 는 벨트도 머신도 아니다`;
}

/**
 * 시간을 따라 셈한 가동률(`analysis/flow/simulate`)을 지금 가동률 검사와 머신마다 나란히 — 둘이 어디서 갈리나를 보려고(계획 `가동률-검사-시간-흐름` 1 단계).
 * *출력 가득 참* · *재료 없음* 은 마지막 창에서 그 까닭으로 선 몫이고, 창은 처음 돌기 시작한 뒤 창마다의 가동률이다.
 */
export function renderTime(sim: SimResult, steady: FlowResult): string {
  const s = sim.summary;
  const out = [
    `시간 셈(${sim.unit === 'items' ? '낱개' : '양'}) — ${sim.seconds}초까지 · 창 ${sim.window}초 · ${sim.settled ? '자리 잡음' : '**자리 안 잡음** — 마지막 창의 값'}`
      + ` · ${s.total}대 · 100% ${s.full} · 미달 ${s.short} · 판정불가 ${s.unknown}`,
    '  머신       레시피                 지금 검사  시간 셈  출력 가득 참  재료 없음  창마다',
  ];
  for (const m of sim.machines) {
    const v = steady.machines.find((x) => x.x === m.x && x.y === m.y);
    const pct1 = (u: number) => (Number.isNaN(u) ? '?' : `${(u * 100).toFixed(1)}%`);
    const mark = m.state === 'short' ? '✗' : m.state === 'unknown' ? '?' : ' ';
    const differs = v && !Number.isNaN(v.u) && !Number.isNaN(m.u) && Math.abs(v.u - m.u) >= 0.001 ? ' ←' : '';
    out.push(
      `${mark} (${m.x},${m.y})`.padEnd(11)
      + `${(m.recipe ?? m.entityName ?? '?').padEnd(22)} ${pct1(v?.u ?? NaN).padStart(8)} ${pct1(m.u).padStart(8)}`
      + `${`${Math.round(m.outputFull * 100)}%`.padStart(13)}${`${Math.round(m.starved * 100)}%`.padStart(11)}  `
      + m.timeline.map((u) => (u >= 0.9995 ? '100' : (u * 100).toFixed(1))).join(' ')
      + differs
      + (m.assumedFluid ? '  [유체는 늘 있다고 놓음]' : ''),
    );
  }
  if (sim.chests.length) {
    out.push('받는 상자(마지막 창)');
    for (const c of sim.chests) out.push(`  (${c.x},${c.y}) ${c.received.map((r) => `${r.item} ${rate(r.rate)}/s`).join(' · ')}`);
  }
  out.push('← 지금 검사와 0.1%p 넘게 갈린 머신');
  return out.join('\n');
}

/**
 * 세 셈을 머신마다 한 표로 — 지금 검사 · 양으로 시간 셈 · 낱개로 시간 셈. 낱개 플래그가 정말 다른 답을 내나를 보려고(사용자 2026-11-05).
 */
export function renderCompare(steady: FlowResult, amount: SimResult, items: SimResult): string {
  const pct1 = (u: number | undefined) => (u === undefined || Number.isNaN(u) ? '?' : `${(u * 100).toFixed(1)}%`);
  const settle = (r: SimResult) => `${r.seconds}초${r.settled ? '' : ' · 자리 안 잡음'}`;
  const out = [
    `세 셈 — 양 ${settle(amount)} · 낱개 ${settle(items)} · 창 ${amount.window}초`,
    '  머신       레시피                 지금 검사      양    낱개   (양 출력 가득 참 · 재료 없음 / 낱개)',
  ];
  for (const m of amount.machines) {
    const v = steady.machines.find((x) => x.x === m.x && x.y === m.y);
    const i = items.machines.find((x) => x.x === m.x && x.y === m.y);
    const us = [v?.u, m.u, i?.u].filter((u): u is number => u !== undefined && !Number.isNaN(u));
    const differs = us.length > 1 && Math.max(...us) - Math.min(...us) >= 0.001 ? ' ←' : '';
    const why = (r: { outputFull: number; starved: number } | undefined) =>
      r ? `${Math.round(r.outputFull * 100)}% · ${Math.round(r.starved * 100)}%` : '?';
    out.push(
      `  (${m.x},${m.y})`.padEnd(11)
      + `${(m.recipe ?? m.entityName ?? '?').padEnd(22)} ${pct1(v?.u).padStart(8)} ${pct1(m.u).padStart(7)} ${pct1(i?.u).padStart(7)}`
      + `   (${why(m)} / ${why(i)})${differs}`,
    );
  }
  out.push('← 세 셈이 0.1%p 넘게 갈린 머신');
  return out.join('\n');
}
