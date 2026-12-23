// 물음 나무 SVG — The Rule Book 의 갈래 그림 공통 꼴(2026-12-11 · 사용자 결정 "화면까지 맞추기").
// 쓰는 법:  node scripts/rule-book-tree.mjs <나무.json>   → 표준 출력에 <figure><svg …></svg></figure> 한 덩이. 그대로 HTML 에 붙인다.
// 나무 꼴(JSON):
//   물음 { "ask": "글(\n 으로 줄바꿈)", "hint": "마우스를 올리면 뜨는 덧말(선택)", "answers": [ { "a": "답", "then": <나무> }, … ] }
//   hint(2026-12-14 사용자 — 판정 나무): 물음 글은 규칙 문장의 낱말로 쓰고 셈하는 판정법은 hint 에 둔다. SVG <title>(브라우저 기본 풍선)로 그리고 글에 점선 밑줄을 긋는다.
//   잎   { "leaf": "갈래 이름", "verdict": "keep" | "drop" | "gone", "broke": "어긋난 구절(drop 만)", "by": "지운 걸음(gone 만)", "lines": ["덧줄", …] }
// 나무마다의 JSON 은 scripts/rule-book-trees/<규칙 id>.json 에 둔다(나무를 고치면 그 JSON 을 고쳐 다시 그리고, The Rule Book 의 그 규칙 파일(docs/auto-layout/lineTable/The-Rule-Book/<규칙 id>.html)에서 그 figure 만 바꾼다).
// 잎은 모두 오른쪽 한 열에 선다. 같은 물음의 답끼리는 겹치지 않으므로 잎의 수는 더할 수 있다.
// 판정: keep 남김(초록) · drop 지움(빨강, 어긋난 구절) · gone 앞 걸음이 이미 지웠다(점선 · 흐림 — 규칙 사이의 AND).
import { readFileSync } from "node:fs";

const FS = 13, LH = 17, PADX = 10, PADY = 7, GAP = 10;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tw = (s, size = FS) => [...String(s)].reduce((a, ch) => a + (/[ㄱ-힣一-鿿]/.test(ch) ? size : ch === " " ? size * 0.32 : size * 0.6), 0);
const VERDICT = { keep: "남김", drop: "지움", gone: "앞 걸음이 지웠다" };
const STYLE = {
  keep: { fill: "#f2f9f4", stroke: "#3a8f5c", text: "#1f5e39" },
  drop: { fill: "#fcf3f3", stroke: "#c62828", text: "#8e1c1c" },
  gone: { fill: "#ffffff", stroke: "#aaaaaa", text: "#888888", dash: "4 3" },
};

function leafLines(n) {
  const v = n.verdict === "drop" && n.broke ? `지움 · 어긋난 구절 「${n.broke}」` : n.verdict === "gone" && n.by ? `${n.by} 이미 지웠다` : VERDICT[n.verdict];
  return [{ t: n.leaf, b: true }, { t: v, b: false }, ...(n.lines ?? []).map((t) => ({ t, b: false, m: true }))];
}

export function treeSvg(tree, label = "물음 나무") {
  // 1. 깊이 · 잎 차례
  const qs = [], leaves = [];
  const walk = (n, d) => {
    if ("leaf" in n) { n._lines = leafLines(n); n._w = Math.max(...n._lines.map((l) => tw(l.t))) + 2 * PADX; n._h = n._lines.length * LH + 2 * PADY; leaves.push(n); return; }
    n._d = d; n._lines = n.ask.split("\n"); n._w = Math.max(...n._lines.map((l) => tw(l))) + 2 * PADX; n._h = n._lines.length * LH + 2 * PADY; qs.push(n);
    for (const b of n.answers) walk(b.then, d + 1);
  };
  walk(tree, 0);
  const depth = Math.max(...qs.map((q) => q._d)) + 1;
  // 2. 열의 x
  const colW = Array.from({ length: depth }, (_, d) => Math.max(...qs.filter((q) => q._d === d).map((q) => q._w)));
  const labW = Array.from({ length: depth }, (_, d) => Math.max(...qs.filter((q) => q._d === d).flatMap((q) => q.answers.map((b) => tw(b.a, 12)))));
  const colX = [8], bus = [];
  for (let d = 0; d < depth; d++) { bus[d] = colX[d] + colW[d] + 14; colX[d + 1] = bus[d] + 8 + labW[d] + 14; }
  const leafX = colX[depth], leafW = Math.max(...leaves.map((l) => l._w));
  // 3. 잎의 y → 물음의 y(첫 자식과 끝 자식 가운데)
  let y = 8;
  for (const l of leaves) { l._y = y; l._cy = y + l._h / 2; y += l._h + GAP; }
  const H = y - GAP + 8;
  const place = (n) => {
    if ("leaf" in n) return n._cy;
    const cs = n.answers.map((b) => place(b.then));
    n._cy = (cs[0] + cs[cs.length - 1]) / 2; n._y = n._cy - n._h / 2; return n._cy;
  };
  place(tree);
  const W = Math.ceil(leafX + leafW + 8);
  // 4. 그리기
  const out = [];
  const text = (x, y0, lines, color, bold, deco = "") => lines.map((l, i) => `<text x="${x}" y="${(y0 + PADY + LH * i + 12.5).toFixed(1)}" font-size="${FS}" fill="${l.m ? "#666" : color}"${(l.b ?? bold) ? ' font-weight="600"' : ""}${deco}>${esc(l.t ?? l)}</text>`).join("");
  for (const q of qs) {
    const x = colX[q._d];
    if (q.hint) out.push(`<g style="cursor:help"><title>${esc(q.hint)}</title>`);
    out.push(`<rect x="${x}" y="${q._y.toFixed(1)}" width="${q._w.toFixed(1)}" height="${q._h}" rx="4" fill="#f4f4f4" stroke="#bbbbbb"/>`);
    out.push(text(x + PADX, q._y, q._lines.map((t) => ({ t })), "#222", true, q.hint ? ' style="text-decoration: underline dotted #888"' : ""));
    if (q.hint) out.push("</g>");
    const ccy = q.answers.map((b) => b.then._cy);
    out.push(`<path d="M${(x + q._w).toFixed(1)} ${q._cy.toFixed(1)} H${bus[q._d]} M${bus[q._d]} ${Math.min(...ccy).toFixed(1)} V${Math.max(...ccy).toFixed(1)}" fill="none" stroke="#999"/>`);
    for (const b of q.answers) {
      const c = b.then, cx = "leaf" in c ? leafX : colX[c._d];
      out.push(`<path d="M${bus[q._d]} ${c._cy.toFixed(1)} H${cx}" fill="none" stroke="#999"/>`);
      out.push(`<text x="${bus[q._d] + 8}" y="${(c._cy - 5).toFixed(1)}" font-size="12" fill="#444">${esc(b.a)}</text>`);
    }
  }
  for (const l of leaves) {
    const s = STYLE[l.verdict];
    out.push(`<rect x="${leafX}" y="${l._y.toFixed(1)}" width="${leafW.toFixed(1)}" height="${l._h}" rx="4" fill="${s.fill}" stroke="${s.stroke}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ""}/>`);
    out.push(text(leafX + PADX, l._y, l._lines, s.text));
  }
  return `<figure><svg viewBox="0 0 ${W} ${Math.ceil(H)}" width="${W}" height="${Math.ceil(H)}" role="img" aria-label="${esc(label)}">${out.join("")}</svg></figure>`;
}

if (process.argv[2]) {
  const t = JSON.parse(readFileSync(process.argv[2], "utf8"));
  process.stdout.write(treeSvg(t.tree ?? t, t.label));
}
