/**
 * 움직임(애니메이션)의 캔버스 그림 — 계획 `tempPlanDocs/가동률-검사-시간-흐름/움직임.md` §3.3.
 *
 * **시간 셈의 상태를 그대로 그린다.** 걸음 사이를 지어내 메우지 않고, 셈에 없는 것을 그리지 않는다(움직임.md §1).
 * 점 하나는 레인 위 물건 하나(`lanePos`), 인서터 칸의 점은 그 팔이 든 물건(`armHand`), 막대는 제작 진행(`progress`)이다.
 * 양으로 셈할 때는 점을 그리지 않고 레인을 담긴 양만큼 진하게 칠한다 — 낱개가 아닌데 점을 그리면 낱개로 읽힌다.
 *
 * 그리드 그림(`renderGrid`)과 따로 된 층에 프레임마다 다시 그린다 — 그리드 전체를 걸음마다 다시 그리지 않게.
 */

import * as PIXI from 'pixi.js';
import { t } from '../i18n/index';
import type { SimPlayer } from '../store/simPlayerStore';
import { lanePoint, underCover } from './simGeometry';

/** 품목마다 점의 색 — 시간 셈의 품목 번호 순. 조작 줄의 범례도 이것을 쓴다 */
export const SIM_ITEM_COLORS = [0xffd166, 0x4cc9f0, 0xef476f, 0x06d6a0, 0xf78c6b, 0xc77dff, 0x90be6d, 0xf1f5f9] as const;
export const simItemColor = (i: number): number => SIM_ITEM_COLORS[((i % SIM_ITEM_COLORS.length) + SIM_ITEM_COLORS.length) % SIM_ITEM_COLORS.length];

const ARROW_MOVING = 0xf8fafc;
const ARROW_STOPPED = 0x94a3b8;
const STATUS_COLOR = { work: 0x34d399, outputFull: 0xfbbf24, starved: 0xf87171 } as const;
const STATUS_KEY = { work: 'flow.play.work', outputFull: 'flow.sim.outputFull', starved: 'flow.sim.starved' } as const;

export interface SimView {
  scaledTile: number;
  offsetX: number;
  offsetY: number;
  /** 보이는 칸의 범위 — [x1, x2) × [y1, y2) */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** 층 하나에 그림 하나와 글 묶음 — 글은 프레임마다 새로 만들지 않고 다시 쓴다 */
interface Layer {
  gfx: PIXI.Graphics;
  texts: PIXI.Text[];
}
const layers = new WeakMap<PIXI.Container, Layer>();

function layerOf(c: PIXI.Container): Layer {
  let l = layers.get(c);
  if (!l) {
    l = { gfx: new PIXI.Graphics(), texts: [] };
    c.addChild(l.gfx);
    layers.set(c, l);
  }
  return l;
}

/** 층을 비운다 — 움직임을 닫을 때 */
export function clearSimLayer(c: PIXI.Container): void {
  const l = layers.get(c);
  if (!l) return;
  l.gfx.clear();
  for (const x of l.texts) x.visible = false;
}

export function drawSimFrame(c: PIXI.Container, p: SimPlayer, v: SimView): void {
  const { gfx, texts } = layerOf(c);
  gfx.clear();
  let nText = 0;
  const text = (s: string, x: number, y: number, size: number, color: number) => {
    let tx = texts[nText];
    if (!tx) {
      tx = new PIXI.Text({ text: '', style: { fontSize: 10, fill: 0xffffff, fontWeight: 'bold', stroke: { color: 0x000000, width: 3 } } });
      tx.anchor.set(0.5, 0.5);
      c.addChild(tx);
      texts.push(tx);
    }
    nText++;
    tx.visible = true;
    if (tx.text !== s) tx.text = s;
    if (tx.style.fontSize !== size) tx.style.fontSize = size;
    if (tx.style.fill !== color) tx.style.fill = color;
    tx.position.set(x, y);
  };

  const { sim, geo, phase } = p;
  const T = v.scaledTile;
  const px = (x: number) => x * T + v.offsetX;
  const py = (y: number) => y * T + v.offsetY;
  const seen = (x: number, y: number, w = 1, h = 1) => x + w > v.x1 - 1 && x < v.x2 + 1 && y + h > v.y1 - 1 && y < v.y2 + 1;
  const I = sim.items.length;
  const items = sim.unit === 'items';

  // ── 벨트 — 물건(아래) · 화살표(위). 화살표를 위에 그려야 꽉 차 멈춘 레인에서도 화살표가 보인다
  const arrows: number[] = [];
  for (let l = 0; l < geo.length; l++) {
    const gm = geo[l];
    if (!seen(gm.x, gm.y)) continue;
    if (gm.hidden) {
      // 땅속 칸 — 레인 줄을 끊긴 선으로(움직임.md §3.3)
      for (const [a, b] of [[0.05, 0.3], [0.45, 0.7], [0.85, 1]] as const) {
        const s = lanePoint(gm, a), e = lanePoint(gm, b);
        gfx.moveTo(px(s.x), py(s.y)).lineTo(px(e.x), py(e.y));
      }
      gfx.stroke({ width: Math.max(1, T * 0.04), color: 0xcbd5e1, alpha: 0.35 });
    } else if (!underCover(gm, phase[l])) arrows.push(l);

    const dim = (q: number) => gm.hidden || underCover(gm, q);
    if (items) {
      const pos = sim.lanePos[l], its = sim.laneItem[l];
      for (let j = 0; j < pos.length; j++) {
        const a = lanePoint(gm, pos[j]);
        const alpha = dim(pos[j]) ? 0.4 : 1;
        gfx.circle(px(a.x), py(a.y), T * 0.1)
          .fill({ color: simItemColor(its[j]), alpha })
          .stroke({ width: Math.max(1, T * 0.025), color: 0x000000, alpha: alpha * 0.6 });
      }
    } else if (sim.laneTotal[l] > 1e-6) {
      let best = 0;
      for (let i = 1; i < I; i++) if (sim.lane[l * I + i] > sim.lane[l * I + best]) best = i;
      const alpha = Math.min(1, sim.laneTotal[l] / 4) * (gm.hidden ? 0.35 : 0.7);
      const s = lanePoint(gm, 0);
      gfx.moveTo(px(s.x), py(s.y));
      for (let q = 1; q <= 6; q++) { const a = lanePoint(gm, q / 6); gfx.lineTo(px(a.x), py(a.y)); }
      gfx.stroke({ width: T * 0.4, color: simItemColor(best), alpha });
    }
  }
  for (const l of arrows) {
    const moving = sim.laneMoved[l] === 1 || sim.laneTotal[l] <= 1e-9;
    const a = lanePoint(geo[l], phase[l]);
    const n = { x: -a.dy, y: a.dx };
    const tip = { x: a.x + 0.11 * a.dx, y: a.y + 0.11 * a.dy };
    const bl = { x: a.x - 0.08 * a.dx + 0.1 * n.x, y: a.y - 0.08 * a.dy + 0.1 * n.y };
    const br = { x: a.x - 0.08 * a.dx - 0.1 * n.x, y: a.y - 0.08 * a.dy - 0.1 * n.y };
    const tri = [px(tip.x), py(tip.y), px(bl.x), py(bl.y), px(br.x), py(br.y)];
    // 멈춘 레인은 서고 속이 빈 윤곽으로 — 색이 아니라 모양으로 가른다(움직임.md §3.3.1). 물건 위라 어두운 테를 먼저 두른다
    if (moving) {
      gfx.poly(tri).fill({ color: ARROW_MOVING, alpha: 0.75 }).stroke({ width: 1, color: 0x000000, alpha: 0.5 });
    } else {
      gfx.poly(tri).stroke({ width: Math.max(2, T * 0.06), color: 0x000000, alpha: 0.6 });
      gfx.poly(tri).stroke({ width: Math.max(1, T * 0.03), color: ARROW_STOPPED, alpha: 0.95 });
    }
  }

  // ── 인서터 — 들고 있으면 칸 가운데에 점 · 이 프레임에 옮겼으면 칸 테두리를 밝힌다
  sim.g.arms.forEach((a, k) => {
    if (!seen(a.x, a.y)) return;
    if (p.armMovedFrame[k] > 1e-9) {
      gfx.rect(px(a.x) + T * 0.06, py(a.y) + T * 0.06, T * 0.88, T * 0.88)
        .stroke({ width: Math.max(1, T * 0.05), color: 0xffffff, alpha: 0.8 });
    }
    if (sim.armHand[k] > 1e-9 && sim.armHandItem[k] >= 0) {
      const r = items ? 0.13 : 0.06 + 0.08 * Math.min(1, sim.armHand[k]);
      gfx.circle(px(a.x + 0.5), py(a.y + 0.5), T * r)
        .fill({ color: simItemColor(sim.armHandItem[k]) })
        .stroke({ width: Math.max(1, T * 0.03), color: 0x000000, alpha: 0.7 });
    }
  });

  // ── 머신 — 제작 진행 막대 · 상태(게임의 말)
  const fontPx = Math.max(8, Math.floor(T * 0.3));
  const showText = T >= 14;
  sim.g.machines.forEach((node, m) => {
    const ms = sim.machines[m];
    if (ms.status === 'none' || !seen(node.x, node.y, node.w, node.h)) return;
    const bx = px(node.x + 0.15), by = py(node.y + node.h - 0.3), bw = (node.w - 0.3) * T, bh = Math.max(3, T * 0.16);
    const frac = ms.holding ? 1 : ms.crafting ? Math.min(1, ms.progress / ms.craftSeconds) : 0;
    gfx.rect(bx, by, bw, bh).fill({ color: 0x0f172a, alpha: 0.85 });
    if (frac > 0) gfx.rect(bx, by, bw * frac, bh).fill({ color: STATUS_COLOR[ms.status === 'starved' ? 'work' : ms.status] });
    gfx.rect(bx, by, bw, bh).stroke({ width: 1, color: 0x000000, alpha: 0.8 });
    if (showText) text(t(STATUS_KEY[ms.status]), px(node.x + node.w / 2), py(node.y + 0.42), fontPx, STATUS_COLOR[ms.status]);
  });

  // ── 중계 상자 — 든 수
  if (showText) {
    sim.g.chests.forEach((ch, ci) => {
      if (!ch.role.relay || !seen(ch.x, ch.y)) return;
      let n = 0;
      for (let i = 0; i < I; i++) n += sim.chestStock[ci * I + i];
      if (n > 1e-6) text(items ? String(Math.round(n)) : n.toFixed(1), px(ch.x + 0.5), py(ch.y + 0.5), fontPx, 0xffffff);
    });
  }

  for (let i = nText; i < texts.length; i++) texts[i].visible = false;
}
