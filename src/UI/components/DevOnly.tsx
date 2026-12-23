/**
 * 개발용 글의 표지 — 위저드(줄 표 화면까지)에서 **개발이 끝나면 지울** 문장 · 단락 · 상자에만 두른다(2026-12-19 사용자).
 * 표지가 없는 글은 완성 화면의 사용자가 볼 글이다. 무엇에 두르나는 src/UI/CLAUDE.md 의 「개발용 글에는 표지를 단다」.
 *
 *   `<DevOnly>…</DevOnly>`          단락 · 상자 — 점선 테와 이름표
 *   `<DevOnly inline>…</DevOnly>`   문장 속 구절 — 짧은 이름표와 점선 밑줄
 *   `<DevOnlyTag what="…" />`       감쌀 수 없는 곳(덮개 창 전체) — 이름표만
 *   `[개발용 — 완성 뒤 삭제: …]`     컴포넌트를 못 쓰는 곳(셈 쪽 문자열 · title · 주석) — 대괄호째 지운다
 *
 * 찾기: 코드에서 `DevOnly|\[개발용`, 화면에서 Ctrl+F 로 *개발용*.
 */
import type { ReactNode } from "react";
import "./devOnly.css";

const MARK = "개발용 — 완성 뒤 삭제";

export function DevOnlyTag({ what }: { what?: string }) {
  return <span className="dev-only-tag">{MARK}{what && ` · ${what}`}</span>;
}

export default function DevOnly({ inline = false, children }: { inline?: boolean; children: ReactNode }) {
  return inline
    ? <span className="dev-only-in" data-dev-only title={MARK}><span className="dev-only-tag">개발용</span>{children}</span>
    : <div className="dev-only" data-dev-only><DevOnlyTag />{children}</div>;
}
