import { describe, expect, it } from "vitest";
import { close, move, NO_HISTORY, visit, type SrcHistory } from "./srcHistory";

const keys = (h: SrcHistory) => h.pages.map((p) => p.key);
const open3 = () => visit(visit(visit(NO_HISTORY, "num", "a"), "num", "b"), "num", "c");

describe("출처 창의 본 차례", () => {
  it("누른 차례대로 쌓이고 이전 · 다음으로 오간다 — 끝에서는 그대로", () => {
    let h = open3();
    expect([keys(h), h.at, h.open]).toEqual([["a", "b", "c"], 2, true]);
    expect(move(h, 1)).toBe(h);
    h = move(move(h, -1), -1);
    expect(h.at).toBe(0);
    expect(move(h, -1)).toBe(h);
    expect(move(h, 1).at).toBe(1);
    expect(move(NO_HISTORY, -1)).toBe(NO_HISTORY);
  });

  it("되돌아간 자리에서 새 출처를 누르면 그 뒤를 버린다", () => {
    const h = visit(move(open3(), -1), "num", "d");
    expect([keys(h), h.at]).toEqual([["a", "b", "d"], 2]);
  });

  it("지금 보는 것을 다시 눌러도 늘지 않는다 — 이름이 같아도 변수와 수는 다른 페이지다", () => {
    const h = open3();
    expect(visit(h, "num", "c")).toBe(h);
    expect(visit(h, "var", "c").pages).toHaveLength(4);
  });

  it("닫아도 차례가 남아, 다시 누르면 이어진다", () => {
    const h = close(open3());
    expect([h.open, h.at]).toEqual([false, 2]);
    expect(visit(h, "num", "c")).toEqual({ ...h, open: true });
    expect(keys(visit(h, "num", "d"))).toEqual(["a", "b", "c", "d"]);
  });

  it("이전 · 다음은 페이지 객체를 그대로 둔다 — 창이 페이지마다 스크롤 자리를 기억하는 열쇠다", () => {
    const h = open3();
    expect(move(move(h, -1), 1).pages[2]).toBe(h.pages[2]);
  });
});
