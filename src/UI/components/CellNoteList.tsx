/**
 * 칸 설명 목록 — 캔버스 왼쪽 아래. 캔버스는 글이 겹칠 자리면 글을 빼고 번호만 남기므로(`pixi-renderer` 칸 설명),
 * 번호 → 글을 여기서 읽는다. 누르면 그 칸의 설명 창이 열린다(엔티티 칸이면 정보 모달과 함께).
 * 머리의 단추로 캔버스에 어디까지 그릴지 고른다(`settingsStore.cellNoteShow`) — 움직임 · 가동률을 볼 때 글이 배치를 가리지 않게.
 */

import { useState } from 'react';
import { getCell } from '../../types/layout';
import { useT } from '../i18n/index';
import { useCellNoteStore } from '../store/cellNoteStore';
import { useInspectStore } from '../store/inspectStore';
import { useLayoutStore } from '../store/layoutStore';
import { useSettingsStore, type CellNoteShow } from '../store/settingsStore';

/** 캔버스에 어디까지 그리나 — 글까지 · 번호만 · 숨김(`pixi-renderer` 칸 설명). 목록은 고른 것과 상관없이 다 보인다 */
const SHOWS = [
  { v: 'all', key: 'cellNote.showAll' },
  { v: 'numbers', key: 'cellNote.showNumbers' },
  { v: 'hide', key: 'cellNote.showHide' },
] as const satisfies readonly { v: CellNoteShow; key: string }[];

export default function CellNoteList() {
  const t = useT();
  const notes = useCellNoteStore((s) => s.notes);
  const show = useSettingsStore((s) => s.cellNoteShow);
  const setShow = useSettingsStore((s) => s.setCellNoteShow);
  const [open, setOpen] = useState(true);
  if (notes.length === 0) return null;

  const openNote = (x: number, y: number) => {
    const cell = getCell(useLayoutStore.getState().grid, x, y);
    if (cell?.entityName) useInspectStore.getState().inspect(cell.entityName, cell.entityId, { x, y });
    else useCellNoteStore.getState().open({ x, y });
  };

  return (
    <div className="absolute bottom-2 left-2 z-30 max-w-xs bg-gray-950/90 border border-sky-800/70 rounded-lg shadow-lg text-xs">
      <div className="flex items-center gap-2 pr-1.5">
        <button
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex-1 flex items-center justify-between gap-3 px-2.5 py-1 text-sky-300 font-semibold"
        >
          <span>{t('cellNote.list', { count: notes.length })}</span>
          <span className="text-gray-500">{open ? '▾' : '▸'}</span>
        </button>
        <div className="flex rounded border border-gray-700 overflow-hidden text-[10px]" title={t('cellNote.showHint')}>
          {SHOWS.map(({ v, key }) => (
            <button
              key={v}
              onClick={() => setShow(v)}
              className={`px-1.5 py-0.5 ${v === show ? 'bg-sky-800/70 text-white' : 'text-gray-400 hover:bg-gray-800'}`}
            >
              {t(key)}
            </button>
          ))}
        </div>
      </div>
      {open && (
        <ol className="max-h-56 overflow-y-auto px-1.5 pb-1.5 space-y-0.5">
          {notes.map((n, i) => (
            <li key={`${n.x},${n.y}`}>
              <button
                onClick={() => openNote(n.x, n.y)}
                className="w-full flex items-start gap-1.5 text-left rounded px-1 py-0.5 hover:bg-gray-800"
                title={`(${n.x},${n.y})`}
              >
                <span className="shrink-0 min-w-5 text-center font-bold rounded bg-sky-300 text-gray-950 px-1">{i + 1}</span>
                <span className="text-gray-200 break-all">{n.text}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
