/**
 * 펼침 표시(2026-12-16 사용자) — 접힌 것을 펼치면 새로 생긴 영역의 바탕이 초록에서 본래 바탕색으로 서서히 돌아온다.
 * 어디가 새로 열렸나를 한눈에 보이려는 것이다. 초록은 화면의 판 표시(`.cf .fresh` — 이번 판에 더한 곳)와 같은 뜻으로 골랐다.
 *
 * 앱의 모든 접기에 붙도록 컴포넌트마다 감싸지 않고 문서 하나에서 본다. 펼치는 손을 둘로 알아본다:
 *  - `<details>` 의 `<summary>` 를 누른다 — 누르는 순간 닫혀 있었으면 펼침
 *  - `aria-expanded` 를 단 단추를 누른다 — 누르는 순간 값이 "false" 면 펼침.
 *    **새 접기 단추에는 `aria-expanded={open}` 을 단다** — 그래야 이 효과가 붙는다(읽는 도구에게 접힘 상태를 알리는 표준 속성이기도 하다).
 * 펼침이면 그 클릭이 DOM 에 새로 넣은 요소를 다음 그림 직전까지(MutationObserver · requestAnimationFrame) 모아 바탕을 움직인다 —
 * React 는 클릭에서 생긴 갱신을 그 전에 반영한다. 행을 더하는 표 · 식을 펼친 꼴로 바꾸는 칸 · 통째로 나타나는 상자가 다 같은 길로 잡힌다.
 *
 * 바탕은 Web Animations 로 움직여 class · style 을 건드리지 않는다(React 가 맡은 속성과 다투지 않는다). 끝 키프레임을 적지 않아
 * 요소의 본래 바탕(투명이면 투명)으로 돌아간다. 표 칸은 제 바탕이 영역의 바탕을 가리므로 칸도 움직인다(`flash`).
 *
 * 접을 때는 효과를 두지 않는다 — 접힌 내용은 사라져 보일 영역이 없고, 사라지는 모습을 보이려면 React 가 떼어 낸 DOM 을
 * 붙잡아 두어야 해 그동안 다음 클릭 자리가 늦게 바뀐다. 빨강은 화면에서 이미 뜻(다음 판에서 삭제 · 지움 판정)이 있어 접기에 쓰지 않는다.
 */

/** 처음 색 — 판 표시의 초록 선(`--fresh-line` #7fc777)을 반투명으로. 아래 바탕이 비쳐 어두운 상자 · 밝은 칸 어디서나 같은 기운이다 */
const GREEN = "rgb(127 199 119 / 0.32)";
/** 전체 길이(ms)와 초록을 그대로 두는 앞 몫 — 그 뒤로 본래 바탕까지 서서히 */
const DURATION = 1600;
const HOLD = 0.2;
const ID = "fold-reveal";
/** 투명 바탕의 계산값 */
const CLEAR = "rgba(0, 0, 0, 0)";

let uninstall: (() => void) | null = null;

/** 문서에 한 번 건다(main.tsx). 다시 부르면 앞의 것을 걷고 건다 */
export function installFoldReveal(doc: Document = document): () => void {
  uninstall?.();
  const onClick = (ev: MouseEvent) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const summary = t.closest("summary");
    const details = summary?.parentElement;
    if (summary && details instanceof HTMLDetailsElement && details.querySelector(":scope > summary") === summary) {
      // summary 의 기본 동작(열고 닫기)은 이 처리기가 끝난 뒤에 일어난다 — 그림 직전에 열렸나를 본다
      if (!details.open) requestAnimationFrame(() => { if (details.open) flash([...details.children].filter((c) => c !== summary)); });
      return;
    }
    const toggle = t.closest("[aria-expanded]");
    if (toggle && toggle.getAttribute("aria-expanded") === "false") watch(doc, toggle);
  };
  doc.addEventListener("click", onClick, true); // 잡는 단계 — React 가 상태를 바꾸기 전에 지켜보기 시작한다
  uninstall = () => { doc.removeEventListener("click", onClick, true); uninstall = null; };
  return uninstall;
}

/** 펼침 단추를 누른 뒤 다음 그림까지 새로 들어온 요소를 모아 움직인다. 단추 안(이름 바뀜)은 뺀다 */
function watch(doc: Document, toggle: Element) {
  const done = new Set<Element>();
  const take = (records: MutationRecord[]) => {
    const batch = new Set<Element>();
    for (const r of records) for (const n of r.addedNodes) if (n instanceof Element && n.isConnected && !toggle.contains(n)) batch.add(n);
    // 가장 바깥 것만 — 조상이 이미 움직이면 그 안은 함께 초록이다
    const tops = [...batch].filter((n) => { for (let p = n.parentElement; p; p = p.parentElement) if (batch.has(p) || done.has(p)) return false; return true; });
    for (const n of tops) done.add(n);
    flash(tops);
  };
  const mo = new MutationObserver(take);
  mo.observe(doc.body, { childList: true, subtree: true });
  requestAnimationFrame(() => { take(mo.takeRecords()); mo.disconnect(); });
}

/**
 * 바탕을 초록에서 본래 바탕으로 — 접기 밖에서도 *여기가 바뀌었다* 를 같은 움직임으로 보일 때 부른다(줄 표 화면의 오른쪽 곁 · 2026-12-18 사용자).
 * 표의 행 · 행 묶음은 칸을 움직인다(칸의 바탕이 행의 바탕을 가린다).
 * 다른 요소는 그것과, 그 안에서 제 바탕을 칠한 표 칸을 움직인다 — 머리 칸 · 합계 행이 초록 영역 안에 어두운 띠로 남지 않게.
 * 바탕이 투명한 칸은 둘레의 초록이 비치므로 움직이지 않는다(겹치면 그 칸만 진해진다). 칩 · 판정 색 상자처럼 뜻이 있는 바탕은 건드리지 않는다
 */
export function flash(els: Iterable<Element>) {
  for (const el of els) {
    const cells = el.matches("td, th") ? [] : [...el.querySelectorAll("td, th")];
    // 앞 펼침의 움직임이 남았으면 먼저 걷는다 — 그래야 칸의 본래 바탕을 읽는다(빨리 접었다 다시 펼 때)
    for (const x of [el, ...cells]) stop(x);
    const targets = el.matches("tr, thead, tbody, tfoot") ? cells : [el, ...cells.filter((c) => getComputedStyle(c).backgroundColor !== CLEAR)];
    for (const x of targets) {
      // 끝 키프레임이 없다 — 요소의 본래 바탕(밑값)으로 돌아간다
      x.animate([{ backgroundColor: GREEN, offset: 0 }, { backgroundColor: GREEN, offset: HOLD, easing: "ease-in-out" }], { duration: DURATION, id: ID });
    }
  }
}

const stop = (x: Element) => { for (const a of x.getAnimations()) if (a.id === ID) a.cancel(); };
