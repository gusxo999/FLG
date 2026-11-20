import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useShallow } from 'zustand/shallow';
import { useGameDataStore } from '../store/gameDataStore';
import type { Entity, Recipe } from '../store/gameDataStore';
import { useCustomEditorStore } from '../store/customEditorStore';
import { useT } from '../i18n/index';
import { flattenTree, collectInternalRecipes } from '../../autoLayout/tree/arith/recipe';
import type { RecipeTreeNode } from '../../autoLayout/tree/types/recipe';
import AutoLayoutContainerPanel from './AutoLayoutContainerPanel';
import AutoLayoutDebugTab from './AutoLayoutDebugTab';
import {
  inserterThroughput,
  defaultInserterThroughput,
  inserterCycleTicks,
} from '../../autoLayout/shared/arith/inserter';
import { inserterMeterString } from '../../blueprint/inserterMeter';
import { useToastStore } from '../store/toastStore';
import {
  useWizardStore,
  WIZARD_STEPS,
  type WizardStep,
  type InserterOverrideEntry,
} from '../store/wizardStore';
import { useSettingsStore } from '../store/settingsStore';
import { useAutoLayoutRunStore } from '../store/autoLayoutRunStore';
import { useLineTableStore } from '../store/lineTableStore';
import { useWizardDecided } from '../store/wizardDecided';
import LineTablePanel from './lineTable/LineTablePanel';

type Step = WizardStep;
const STEPS = WIZARD_STEPS;
/** 위저드를 끌어 넓혀도 왼쪽에 남기는 캔버스 폭 — 끄는 자리를 다시 잡을 수 있게 */
const CANVAS_KEEP = 120;

export default function AutoLayoutSidebar() {
  const t = useT();

  const autoLayoutSidebarWidth = useSettingsStore((s) => s.autoLayoutSidebarWidth);
  const setAutoLayoutSidebarWidth = useSettingsStore((s) => s.setAutoLayoutSidebarWidth);
  const collapsed = useSettingsStore((s) => s.autoLayoutSidebarCollapsed);
  const setCollapsed = useSettingsStore((s) => s.setAutoLayoutSidebarCollapsed);
  const fullscreen = useSettingsStore((s) => s.autoLayoutSidebarFullscreen);
  const setFullscreen = useSettingsStore((s) => s.setAutoLayoutSidebarFullscreen);
  const resizingRef = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // 왼쪽 가장자리를 끄는 대로 — 캔버스(바로 왼쪽 이웃)는 끄는 자리만큼(CANVAS_KEEP) 남긴다(2026-11-08 사용자 — 끄는 범위를 넓혀 달라).
  // 왼쪽 사이드바 너머로는 넓히지 않는다 — 창의 왼쪽 끝이 아니라 캔버스의 왼쪽 끝을 잰다
  const handleMove = useCallback((e: MouseEvent) => {
    if (!resizingRef.current) return;
    const box = boxRef.current?.getBoundingClientRect();
    const canvas = boxRef.current?.previousElementSibling?.getBoundingClientRect();
    const right = box?.right ?? window.innerWidth;
    const max = canvas ? right - canvas.left - CANVAS_KEEP : window.innerWidth - CANVAS_KEEP;
    setAutoLayoutSidebarWidth(Math.min(max, right - e.clientX));
  }, [setAutoLayoutSidebarWidth]);

  // 창 전체로 폈을 때 Esc 로 돌아온다
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFullscreen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, setFullscreen]);

  const handleUp = useCallback(() => {
    if (!resizingRef.current) return;
    resizingRef.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [handleMove, handleUp]);

  function startResize(e: React.MouseEvent) {
    e.preventDefault();
    resizingRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  const {
    recipes,
    recipeMap,
    recipesByProduct,
    entityMap,
    loaded,
  } = useGameDataStore(
    useShallow((s) => ({
      recipes: s.recipes,
      recipeMap: s.recipeMap,
      recipesByProduct: s.recipesByProduct,
      entityMap: s.entityMap,
      loaded: s.loaded,
    })),
  );

  // 위저드 선택 상태 — wizardStore (persist) 에서 읽음
  const step = useWizardStore((s) => s.step);
  const setStep = useWizardStore((s) => s.setStep);
  const targetRecipe = useWizardStore((s) => s.targetRecipe);
  const setTargetRecipe = useWizardStore((s) => s.setTargetRecipe);
  const countMode = useWizardStore((s) => s.countMode);
  const setCountMode = useWizardStore((s) => s.setCountMode);
  const perTarget = useWizardStore((s) => s.perTarget);
  const setPerTarget = useWizardStore((s) => s.setPerTarget);
  const inserterOverrides = useWizardStore((s) => s.inserterOverrides);
  const setInserterOverrides = useWizardStore((s) => s.setInserterOverrides);
  const recipeOverrides = useWizardStore((s) => s.recipeOverrides);
  const setRecipeOverrides = useWizardStore((s) => s.setRecipeOverrides);

  // Set 값은 배열로 저장되므로 useMemo 로 변환
  const _intIngr = useWizardStore((s) => s.internalIngredients);
  const _selMachines = useWizardStore((s) => s.selectedMachines);
  const _selInserters = useWizardStore((s) => s.selectedInserters);
  const _selBelts = useWizardStore((s) => s.selectedBelts);
  const _selUgBelts = useWizardStore((s) => s.selectedUndergroundBelts);
  const _selPipes = useWizardStore((s) => s.selectedPipes);
  const internalIngredients = useMemo(() => new Set(_intIngr), [_intIngr]);
  const selectedMachines = useMemo(() => new Set(_selMachines), [_selMachines]);
  const selectedInserters = useMemo(() => new Set(_selInserters), [_selInserters]);
  const selectedBelts = useMemo(() => new Set(_selBelts), [_selBelts]);
  const selectedUndergroundBelts = useMemo(() => new Set(_selUgBelts), [_selUgBelts]);
  const selectedPipes = useMemo(() => new Set(_selPipes), [_selPipes]);
  const setInternalIngredients = useWizardStore((s) => s.setInternalIngredients);
  const setSelectedMachines = useWizardStore((s) => s.setSelectedMachines);
  const setSelectedInserters = useWizardStore((s) => s.setSelectedInserters);
  const setSelectedBelts = useWizardStore((s) => s.setSelectedBelts);
  const setSelectedUndergroundBelts = useWizardStore((s) => s.setSelectedUndergroundBelts);
  const setSelectedPipes = useWizardStore((s) => s.setSelectedPipes);

  /**
   * 타깃을 바꾸면 트리는 **접힌 채로** 다시 시작한다 — 펼친 품목은 그 타깃의 트리에서 고른
   * 것이라 다음 타깃에 그대로 얹으면 고르지도 않은 하위 라인이 딸려 온다.
   */
  const pickTargetRecipe = useCallback(
    (name: string) => {
      if (name === targetRecipe) return;
      setTargetRecipe(name);
      setInternalIngredients(new Set());
    },
    [targetRecipe, setTargetRecipe, setInternalIngredients],
  );

  const recipeOptions = useMemo(
    () =>
      recipes
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name)),
    [recipes],
  );

  // 정한 값 — 미리보기 트리 · 단계마다 후보 · 사람이 고른 것과 후보가 하나라 정해진 것. 줄 표 · 콘솔과 같은 함수다([wizardDecided])
  const { tree: previewTree, picks } = useWizardDecided();
  const machineCandidates = picks.machine.candidates;
  const inserterCandidates = picks.inserter.candidates;
  const beltCandidates = picks.belt.candidates;
  const undergroundPipeCandidates = picks.pipe.candidates;
  const undergroundBeltCandidates = picks.undergroundBelt.candidates;
  const effectiveMachines = picks.machine.picked;
  const effectiveInserters = picks.inserter.picked;
  const effectiveBelts = picks.belt.picked;
  const effectivePipes = picks.pipe.picked;
  const effectiveUndergroundBelts = picks.undergroundBelt.picked;

  // 후보 1개뿐인 단계는 다음 · 이전 단계로 옮길 때 건너뛴다 — 그 하나는 정한 값이 된다([wizardDecided])
  function shouldSkip(s: Step): boolean {
    if (s === 'machine') return machineCandidates.length <= 1;
    if (s === 'inserter') return inserterCandidates.length <= 1;
    if (s === 'belt') return beltCandidates.length <= 1;
    if (s === 'pipe') return undergroundPipeCandidates.length <= 1;
    if (s === 'debug') return true; // next/prev 흐름에서는 건너뜀 — stepper 직접 클릭으로만 진입
    return false;
  }

  /** 건너뛴 단계 칩의 풀이 — 후보가 하나라 정해진 값 */
  function autoNote(s: Step): string | undefined {
    const key = s === 'pipe' ? 'pipe' : s === 'machine' || s === 'inserter' || s === 'belt' ? s : null;
    if (!key) return undefined;
    const p = picks[key];
    if (p.auto) return `후보가 하나라 정해졌다 — ${[...p.picked].map((n) => entityMap.get(n)?.localised_name || n).join(', ')}`;
    if (p.candidates.length === 0) return '후보가 없다';
    return undefined;
  }

  function toggle(set: Set<string>, name: string, setter: (s: Set<string>) => void) {
    const next = new Set(set);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setter(next);
  }

  function nextStep() {
    const idx = STEPS.indexOf(step);
    for (let i = idx + 1; i < STEPS.length; i++) {
      if (!shouldSkip(STEPS[i])) {
        setStep(STEPS[i]);
        return;
      }
    }
    setStep('review');
  }

  function prevStep() {
    const idx = STEPS.indexOf(step);
    for (let i = idx - 1; i >= 0; i--) {
      if (!shouldSkip(STEPS[i])) {
        setStep(STEPS[i]);
        return;
      }
    }
    setStep('recipe');
  }

  function handleReset() {
    useWizardStore.getState().reset();
    // 결과는 이제 위저드 단계 밖(store)에 살아 있다 — 설정을 지우면서 결과만 남겨 두면
    // 화면에 "어떤 설정으로 만든 건지 알 수 없는 배치"가 남는다.
    useAutoLayoutRunStore.getState().clear();
  }

  const internalRecipes = previewTree ? collectInternalRecipes(previewTree) : new Set<string>();
  const totalMachines = previewTree ? sumMachineCounts(previewTree) : 0;

  // 숨겼으면 오른쪽 가장자리에 다시 여는 단추만 — 위저드 전체(줄 표 포함)가 숨는다
  if (collapsed) {
    return (
      <div className="shrink-0 border-l border-gray-700 bg-gray-900 flex flex-col items-center gap-2 h-full w-7 py-2">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="위저드를 다시 연다"
          className="text-gray-400 hover:text-white hover:bg-gray-800 rounded px-1.5 py-0.5 text-sm leading-none"
        >
          &lt;
        </button>
        <span className="text-[10px] text-gray-500 select-none" style={{ writingMode: 'vertical-rl' }}>
          {t('autoLayoutModal.title')}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={boxRef}
      className={fullscreen
        ? 'fixed inset-0 z-40 bg-gray-900 flex flex-col overflow-hidden'
        : 'relative shrink border-l border-gray-700 bg-gray-900 flex flex-col h-full overflow-hidden'}
      // 창이 좁아져 저장된 폭이 안 들어가면 위저드가 줄어든다(캔버스는 min-w 로 끄는 자리를 지킨다)
      style={fullscreen ? undefined : { width: `${autoLayoutSidebarWidth}px`, minWidth: 240 }}
    >
      {/* 리사이저 — 왼쪽 가장자리 드래그로 폭 조절(창 전체일 때는 없다) */}
      {!fullscreen && (
        <div
          onMouseDown={startResize}
          onDoubleClick={() => setAutoLayoutSidebarWidth(320)}
          title="드래그하여 폭 조절 / 더블클릭으로 초기화"
          className="absolute top-0 left-0 w-1 h-full cursor-col-resize hover:bg-orange-500/60 active:bg-orange-500 transition-colors z-10"
        />
      )}
        {/* Stepper — 칸 클릭 시 해당 단계로 즉시 이동 (skip 단계도 클릭 가능) · 오른쪽 끝 > 는 위저드를 숨긴다 */}
        <div className="flex items-start gap-2 px-4 pt-3 pb-1 shrink-0">
        <div className="flex-1 min-w-0 flex items-center gap-1 text-[10px] flex-wrap gap-y-1">
          {STEPS.map((s, i) => {
            const skip = shouldSkip(s);
            const active = step === s;
            return (
              <div key={s} className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setStep(s)}
                  title={autoNote(s)}
                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                    active
                      ? 'bg-orange-500 text-white'
                      : skip
                      ? 'bg-gray-800 text-gray-600 line-through hover:bg-gray-700 hover:text-gray-400'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {i + 1}. {t(`autoLayoutModal.steps.${s}`)}
                </button>
                {i < STEPS.length - 1 && <span className="text-gray-600">›</span>}
              </div>
            );
          })}
        </div>
          <button
            type="button"
            onClick={() => setFullscreen(!fullscreen)}
            title={fullscreen ? '창 전체에서 돌아온다(Esc)' : '위저드를 창 전체로 편다'}
            aria-pressed={fullscreen}
            className="shrink-0 text-gray-400 hover:text-white hover:bg-gray-800 rounded px-1 py-0.5 leading-none"
          >
            {fullscreen ? (
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={() => { setFullscreen(false); setCollapsed(true); }}
            title="위저드를 숨긴다"
            className="shrink-0 text-gray-400 hover:text-white hover:bg-gray-800 rounded px-1.5 py-0.5 text-sm leading-none"
          >
            &gt;
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {step === 'recipe' && (
            <RecipeStep
              recipes={recipeOptions}
              recipeMap={recipeMap}
              recipesByProduct={recipesByProduct}
              targetRecipe={targetRecipe}
              setTargetRecipe={pickTargetRecipe}
              countMode={countMode}
              setCountMode={setCountMode}
              perTarget={perTarget}
              setPerTarget={setPerTarget}
              tree={previewTree}
              internalIngredients={internalIngredients}
              setInternalIngredients={setInternalIngredients}
              recipeOverrides={recipeOverrides}
              setRecipeOverrides={setRecipeOverrides}
              loaded={loaded}
              t={t}
            />
          )}

          {step === 'machine' && (
            <CheckboxStep
              title={t('autoLayoutModal.steps.machine')}
              description={t('autoLayoutModal.machineHelp')}
              candidates={machineCandidates}
              selected={effectiveMachines}
              onToggle={(name) => toggle(selectedMachines, name, setSelectedMachines)}
              t={t}
            />
          )}

          {step === 'inserter' && (
            <>
              <CheckboxStep
                title={t('autoLayoutModal.steps.inserter')}
                description={t('autoLayoutModal.inserterHelp')}
                candidates={inserterCandidates}
                selected={effectiveInserters}
                onToggle={(name) => toggle(selectedInserters, name, setSelectedInserters)}
                t={t}
              />
              <InserterThroughputOverrides
                inserters={inserterCandidates.filter((e) => effectiveInserters.has(e.name))}
                overrides={inserterOverrides}
                setOverrides={setInserterOverrides}
              />
            </>
          )}

          {step === 'belt' && (
            <>
              <CheckboxStep
                title={t('autoLayoutModal.steps.belt')}
                description={t('autoLayoutModal.beltHelp')}
                candidates={beltCandidates}
                selected={effectiveBelts}
                onToggle={(name) => toggle(selectedBelts, name, setSelectedBelts)}
                t={t}
              />
              {undergroundBeltCandidates.length > 0 && (
                <CheckboxStep
                  title={t('autoLayoutModal.steps.undergroundBelt')}
                  description={t('autoLayoutModal.undergroundBeltHelp')}
                  candidates={undergroundBeltCandidates}
                  selected={effectiveUndergroundBelts}
                  onToggle={(name) =>
                    toggle(selectedUndergroundBelts, name, setSelectedUndergroundBelts)
                  }
                  t={t}
                />
              )}
            </>
          )}

          {step === 'pipe' && (
            <CheckboxStep
              title={t('autoLayoutModal.steps.pipe')}
              description={t('autoLayoutModal.pipeHelp')}
              candidates={undergroundPipeCandidates}
              selected={effectivePipes}
              onToggle={(name) => toggle(selectedPipes, name, setSelectedPipes)}
              t={t}
            />
          )}

          {step === 'review' && (
            <>
              <ReviewStep
                targetRecipe={targetRecipe}
                totalMachines={totalMachines}
                internalRecipes={internalRecipes}
                selectedMachines={effectiveMachines}
                selectedInserters={effectiveInserters}
                selectedBelts={effectiveBelts}
                t={t}
              />
              <AutoLayoutContainerPanel
                targetRecipe={targetRecipe}
                countMode={countMode}
                perTarget={perTarget}
                internalIngredients={internalIngredients}
                recipeOverrides={recipeOverrides}
                selectedMachines={effectiveMachines}
                selectedInserters={effectiveInserters}
                selectedBelts={effectiveBelts}
                selectedUndergroundPipes={effectivePipes}
                selectedUndergroundBelts={effectiveUndergroundBelts}
                onClose={handleReset}
              />
            </>
          )}

          {step === 'debug' && <AutoLayoutDebugTab />}

          {/* 줄 표 — 단계 화면 안에 늘 있다(사용자 2026-11-06 — 창 하나). 단계를 지나며 정한 값으로 절이 켜진다 */}
          {step !== 'debug' && <LineTablePanel />}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-gray-800 shrink-0">
          <button
            onClick={handleReset}
            className="text-xs text-red-500 hover:text-red-300 px-2 py-1"
          >
            {t('autoLayoutModal.reset')}
          </button>
          <div className="flex items-center gap-2">
            {step !== 'recipe' && (
              <button
                onClick={prevStep}
                className="text-xs text-gray-300 hover:text-white px-3 py-1 border border-gray-700 rounded-lg"
              >
                {t('autoLayoutModal.prev')}
              </button>
            )}
            {step !== 'review' && step !== 'debug' && (
              <button
                onClick={nextStep}
                disabled={step === 'recipe' && !targetRecipe}
                className="bg-orange-500 hover:bg-orange-400 disabled:bg-orange-700 disabled:cursor-not-allowed text-white text-xs font-semibold px-4 py-1 rounded-lg transition-colors"
              >
                {t('autoLayoutModal.next')}
              </button>
            )}
          </div>
        </div>

    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Step components (file-internal)
// ─────────────────────────────────────────────────────────────────────

interface RecipeStepProps {
  recipes: { name: string; localised_name: string }[];
  /** 진짜 Recipe 타입을 쓴다 — 인라인 복제는 `amount: number` 같은 거짓 전제를 퍼뜨린다. */
  recipeMap: Map<string, Recipe>;
  recipesByProduct: Map<string, string[]>;
  targetRecipe: string;
  setTargetRecipe: (v: string) => void;
  countMode: 'min' | 'manual';
  setCountMode: (v: 'min' | 'manual') => void;
  perTarget: number;
  setPerTarget: (v: number) => void;
  tree: RecipeTreeNode | null;
  internalIngredients: Set<string>;
  setInternalIngredients: (v: Set<string>) => void;
  recipeOverrides: Record<string, string>;
  setRecipeOverrides: (v: Record<string, string>) => void;
  loaded: boolean;
  t: (k: string, p?: Record<string, string | number>) => string;
}

function RecipeStep(props: RecipeStepProps) {
  const {
    recipes,
    recipeMap,
    recipesByProduct,
    targetRecipe,
    setTargetRecipe,
    countMode,
    setCountMode,
    perTarget,
    setPerTarget,
    tree,
    internalIngredients,
    setInternalIngredients,
    recipeOverrides,
    setRecipeOverrides,
    loaded,
    t,
  } = props;

  const recipe = targetRecipe ? recipeMap.get(targetRecipe) : null;

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs uppercase tracking-wider text-gray-400 block mb-1">
          {t('autoLayoutModal.targetRecipe')}
        </label>
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <RecipeCombobox
              recipes={recipes}
              value={targetRecipe}
              onChange={setTargetRecipe}
              disabled={!loaded}
              placeholder={t('autoLayoutModal.recipeDefault')}
              searchPlaceholder={t('autoLayoutModal.recipeSearchPlaceholder')}
              emptyMessage={t('autoLayoutModal.recipeNoMatch')}
            />
          </div>
          {/*
            만들려는 레시피가 게임에 없을 때 필요가 생기는 자리다 — 목록을 뒤지다 없는 걸
            확인한 직후. 목록·삭제는 툴바가 맡는다(만드는 자리와 관리하는 자리를 나눈다).
          */}
          <button
            onClick={() => useCustomEditorStore.getState().openEditor()}
            className="shrink-0 text-xs px-3 py-2 rounded border border-gray-700 text-gray-400 hover:border-orange-600 hover:text-orange-300 transition-colors"
          >
            {t('customRecipe.open')}
          </button>
        </div>
      </div>

      {recipe && (
        <div className="bg-gray-800/40 border border-gray-700 rounded p-3 text-xs text-gray-300 space-y-1">
          <div>
            <span className="text-gray-500">{t('autoLayoutModal.recipeCategory')}: </span>
            {recipe.category}
          </div>
          <div>
            <span className="text-gray-500">{t('autoLayoutModal.recipeTime')}: </span>
            {recipe.energy_required}s
          </div>
          <div>
            <span className="text-gray-500">{t('autoLayoutModal.recipeIngredients')}: </span>
            {recipe.ingredients.map((i) => `${i.amount}× ${i.name}`).join(', ') || '—'}
          </div>
          <div>
            <span className="text-gray-500">{t('autoLayoutModal.recipeProducts')}: </span>
            {recipe.products.map((p) => `${p.amount}× ${p.name}`).join(', ') || '—'}
          </div>
        </div>
      )}

      <div>
        <label className="text-xs uppercase tracking-wider text-gray-400 block mb-1">
          {t('autoLayoutModal.countMode')}
        </label>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCountMode('min')}
            className={`text-xs px-3 py-1 rounded border transition-colors ${
              countMode === 'min'
                ? 'border-orange-500 bg-orange-500/10 text-orange-300'
                : 'border-gray-700 text-gray-400 hover:border-gray-600'
            }`}
          >
            {t('autoLayoutModal.countMin')}
          </button>
          <button
            onClick={() => setCountMode('manual')}
            className={`text-xs px-3 py-1 rounded border transition-colors ${
              countMode === 'manual'
                ? 'border-orange-500 bg-orange-500/10 text-orange-300'
                : 'border-gray-700 text-gray-400 hover:border-gray-600'
            }`}
          >
            {t('autoLayoutModal.countManual')}
          </button>
          {countMode === 'manual' && (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                step={0.1}
                value={perTarget}
                onChange={(e) => setPerTarget(Math.max(0, Number(e.target.value)))}
                className="w-20 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-100"
              />
              <span className="text-[10px] text-gray-400">{t('autoLayoutModal.countUnit')}</span>
            </div>
          )}
        </div>
        <p className="text-[10px] text-gray-500 mt-1">{t('autoLayoutModal.countHelp')}</p>
      </div>

      {tree && (
        <>
          <div>
            <label className="text-xs uppercase tracking-wider text-gray-400 block mb-1">
              {t('autoLayoutModal.ingredientTree')}
            </label>
            <p className="text-[10px] text-gray-500 mb-1">
              {t('autoLayoutModal.ingredientTreeHelp')}
            </p>
            <div className="bg-gray-800/40 border border-gray-700 rounded p-2 text-xs max-h-64 overflow-y-auto">
              <TreeView
                node={tree}
                recipeMap={recipeMap}
                recipesByProduct={recipesByProduct}
                internalIngredients={internalIngredients}
                setInternalIngredients={setInternalIngredients}
                recipeOverrides={recipeOverrides}
                setRecipeOverrides={setRecipeOverrides}
                t={t}
              />
            </div>
          </div>
          <SelfProducedChips
            tree={tree}
            internalIngredients={internalIngredients}
            setInternalIngredients={setInternalIngredients}
            t={t}
          />
        </>
      )}
    </div>
  );
}

interface RecipeOption {
  name: string;
  localised_name: string;
}

interface RecipeComboboxProps {
  recipes: RecipeOption[];
  value: string;
  onChange: (name: string) => void;
  disabled: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
}

function RecipeCombobox({
  recipes,
  value,
  onChange,
  disabled,
  placeholder,
  searchPlaceholder,
  emptyMessage,
}: RecipeComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = useMemo(
    () => recipes.find((r) => r.name === value),
    [recipes, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.localised_name && r.localised_name.toLowerCase().includes(q)),
    );
  }, [recipes, query]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setHighlight(0);
      // 다음 paint 직후 input 포커스
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.children[highlight] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlight, open]);

  function handleSelect(name: string) {
    onChange(name);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(filtered.length - 1, h + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const pick = filtered[highlight];
      if (pick) handleSelect(pick.name);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between bg-gray-800 border rounded px-2 py-1.5 text-sm text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
          open ? 'border-orange-500' : 'border-gray-700 hover:border-gray-600'
        }`}
      >
        <span className={selected ? 'text-gray-100 truncate' : 'text-gray-500 truncate'}>
          {selected ? selected.localised_name || selected.name : placeholder}
        </span>
        <span className="text-gray-500 text-xs ml-2 shrink-0">▾</span>
      </button>

      {open && (
        <div className="absolute z-10 mt-1 w-full bg-gray-900 border border-gray-700 rounded shadow-xl">
          <div className="p-1.5 border-b border-gray-800">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlight(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-100 focus:outline-none focus:border-orange-500"
            />
          </div>
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-xs text-gray-500 italic">{emptyMessage}</div>
          ) : (
            <ul
              ref={listRef}
              className="max-h-64 overflow-y-auto py-1"
            >
              {filtered.map((r, i) => {
                const isSelected = r.name === value;
                const isHighlighted = i === highlight;
                return (
                  <li
                    key={r.name}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => handleSelect(r.name)}
                    className={`px-3 py-1 text-xs cursor-pointer flex items-center justify-between ${
                      isHighlighted
                        ? 'bg-orange-500/20 text-orange-100'
                        : isSelected
                        ? 'text-orange-200'
                        : 'text-gray-200 hover:bg-gray-800/60'
                    }`}
                  >
                    <span className="truncate">{r.localised_name || r.name}</span>
                    {r.localised_name && r.localised_name !== r.name && (
                      <span className="text-[10px] text-gray-500 ml-2 shrink-0">{r.name}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

interface SelfProducedChipsProps {
  tree: RecipeTreeNode;
  internalIngredients: Set<string>;
  setInternalIngredients: (v: Set<string>) => void;
  t: (k: string, p?: Record<string, string | number>) => string;
}

function SelfProducedChips({
  tree,
  internalIngredients,
  setInternalIngredients,
  t,
}: SelfProducedChipsProps) {
  const items: string[] = [];
  const seen = new Set<string>();
  const all = flattenTree(tree);
  // skip root (index 0): root is the target product, not an ingredient.
  for (let i = 1; i < all.length; i++) {
    const n = all[i];
    if (n.external || !n.recipeName) continue;
    if (seen.has(n.itemName)) continue;
    seen.add(n.itemName);
    items.push(n.itemName);
  }

  return (
    <div>
      <label className="text-xs uppercase tracking-wider text-gray-400 block mb-1">
        {t('autoLayoutModal.selfProducedTitle')}
      </label>
      <p className="text-[10px] text-gray-500 mb-1.5">
        {t('autoLayoutModal.selfProducedHint')}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.length === 0 ? (
          <span className="text-[11px] text-gray-500 italic">
            {t('autoLayoutModal.selfProducedEmpty')}
          </span>
        ) : (
          items.map((name) => (
            <button
              key={name}
              onClick={() => {
                const next = new Set(internalIngredients);
                next.delete(name);
                setInternalIngredients(next);
              }}
              title={t('autoLayoutModal.selfProducedChipTooltip')}
              className="group flex items-center gap-1 text-[11px] bg-orange-500/10 border border-orange-600/50 text-orange-100 px-2 py-0.5 rounded-full hover:bg-red-500/20 hover:border-red-500 hover:text-red-100 transition-colors"
            >
              <span>{name}</span>
              <span className="opacity-50 group-hover:opacity-100">×</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * 진짜 `Recipe` 를 쓴다. 예전엔 여기에 레시피 모양을 **인라인으로 복제**해 뒀는데, 그 복제본이
 * `amount: number` 라고 단언하는 바람에 **범위 산출물(amount 없음)의 존재를 타입이 가렸다**
 * (2026-07-16). 복제하지 말 것 — 거짓 전제가 조용히 퍼진다.
 */
type RecipeMapLike = Map<string, Recipe>;

interface TreeViewProps {
  node: RecipeTreeNode;
  depth?: number;
  /** 트리 안의 자리 — 루트 `0`, 그 자식 `0.1` … 줄 표의 모듈 키(`lineTable/gamedata/modules.ts` 의 `LineModule.key`)와 같다 */
  path?: string;
  recipeMap: RecipeMapLike;
  recipesByProduct: Map<string, string[]>;
  internalIngredients: Set<string>;
  setInternalIngredients: (v: Set<string>) => void;
  recipeOverrides: Record<string, string>;
  setRecipeOverrides: (v: Record<string, string>) => void;
  t: (k: string, p?: Record<string, string | number>) => string;
}

function TreeView({
  node,
  depth = 0,
  path = '0',
  recipeMap,
  recipesByProduct,
  internalIngredients,
  setInternalIngredients,
  recipeOverrides,
  setRecipeOverrides,
  t,
}: TreeViewProps) {
  const isExternal = node.external;
  const isRoot = depth === 0;
  const canToggle = !isRoot; // root 는 항상 내부 생산
  // 자식 모듈이 하나라도 있는 모듈은 줄 표가 있다 — 관계가 생기는 여기서 연다(사용자 2026-11-02 · 옛 왼쪽 사이드바 목록)
  const hasLineTable = !isExternal && !!node.recipeName && node.children.some((c) => !c.external && !!c.recipeName);
  const openLineTableKey = useLineTableStore((s) => s.moduleKey);
  const openLineTable = useLineTableStore((s) => s.select);

  // 이 아이템을 만들 수 있는 레시피들. 2개 이상이면 대체 제작법 선택 UI 노출.
  const altRecipes = isRoot ? [] : recipesByProduct.get(node.itemName) ?? [];
  const hasAlternatives = !isExternal && altRecipes.length > 1 && !!node.recipeName;

  /** 행 클릭 = 이 품목 한 겹만 펼치거나 접는다. 새로 드러난 자식은 다시 외부 공급이다. */
  function handleToggle() {
    if (!canToggle) return;
    const next = new Set(internalIngredients);
    if (next.has(node.itemName)) next.delete(node.itemName);
    else next.add(node.itemName);
    setInternalIngredients(next);
  }

  function handlePickRecipe(recipeName: string) {
    const next = { ...recipeOverrides };
    // 기본(첫 번째) 제작법을 고르면 override 제거 — 깔끔하게 유지.
    if (altRecipes[0] === recipeName) delete next[node.itemName];
    else next[node.itemName] = recipeName;
    setRecipeOverrides(next);
  }

  function recipeLabel(name: string): string {
    const r = recipeMap.get(name);
    const loc = r?.localised_name;
    return loc && loc !== name ? `${loc} (${name})` : name;
  }

  let rowClass: string;
  let badgeText: string;
  let badgeClass: string;
  if (isRoot) {
    rowClass = 'bg-gray-800/60 border border-gray-600 text-gray-100';
    badgeText = t('autoLayoutModal.badgeTarget');
    badgeClass = 'bg-gray-700 text-gray-200';
  } else if (isExternal) {
    rowClass =
      'bg-gray-900/40 border border-dashed border-gray-700 text-gray-500 italic cursor-pointer hover:bg-gray-800/60 hover:border-gray-600';
    badgeText = t('autoLayoutModal.badgeExternal');
    badgeClass = 'bg-gray-700/60 text-gray-400 not-italic';
  } else {
    rowClass =
      'bg-orange-500/10 border border-orange-600/50 text-orange-50 cursor-pointer hover:bg-orange-500/20 hover:border-orange-500';
    badgeText = t('autoLayoutModal.badgeInternal');
    badgeClass = 'bg-orange-600/40 text-orange-100';
  }

  const tooltip = canToggle
    ? isExternal
      ? t('autoLayoutModal.markInternal')
      : t('autoLayoutModal.markExternal')
    : undefined;

  return (
    <div style={{ paddingLeft: depth * 14 }}>
      <div
        onClick={handleToggle}
        title={tooltip}
        className={`flex items-center gap-2 px-2 py-1 my-0.5 rounded transition-colors ${rowClass}`}
      >
        <span
          className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold shrink-0 ${badgeClass}`}
        >
          {badgeText}
        </span>
        <span className="font-medium">{node.itemName}</span>
        {hasAlternatives ? (
          <select
            value={node.recipeName}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => handlePickRecipe(e.target.value)}
            title={t('autoLayoutModal.altRecipeTooltip', { count: altRecipes.length })}
            className="ml-1 max-w-[55%] bg-gray-900 border border-amber-600/60 text-amber-100 text-[10px] rounded px-1 py-0.5 cursor-pointer hover:border-amber-400 focus:outline-none focus:border-amber-400"
          >
            {altRecipes.map((rn) => (
              <option key={rn} value={rn} className="bg-gray-900 text-gray-100">
                {recipeLabel(rn)}
              </option>
            ))}
          </select>
        ) : (
          node.recipeName && node.recipeName !== node.itemName && (
            <span className="text-[10px] opacity-60">({node.recipeName})</span>
          )
        )}
        {!isExternal && node.recipeName && (
          <span className="text-[10px] ml-auto opacity-80">×{node.machineCount}</span>
        )}
        {hasLineTable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              openLineTable(openLineTableKey === path ? null : path);
            }}
            title="이 모듈이 자식 모듈들에게서 받는 품목 줄을 아래 줄 표에 보인다 — 다시 누르면 고른 모듈을 거둔다"
            className={`text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${
              openLineTableKey === path
                ? 'bg-amber-600 border-amber-400 text-white'
                : 'border-amber-600/60 text-amber-200 hover:bg-amber-600/30'
            }`}
          >
            줄 표
          </button>
        )}
      </div>
      {node.children.map((c, i) => (
        <TreeView
          key={c.itemName + ':' + i}
          node={c}
          depth={depth + 1}
          path={`${path}.${i}`}
          recipeMap={recipeMap}
          recipesByProduct={recipesByProduct}
          internalIngredients={internalIngredients}
          setInternalIngredients={setInternalIngredients}
          recipeOverrides={recipeOverrides}
          setRecipeOverrides={setRecipeOverrides}
          t={t}
        />
      ))}
    </div>
  );
}

interface CheckboxStepProps {
  title: string;
  description: string;
  candidates: Entity[];
  selected: Set<string>;
  onToggle: (name: string) => void;
  t: (k: string, p?: Record<string, string | number>) => string;
}

function CheckboxStep({
  title,
  description,
  candidates,
  selected,
  onToggle,
  t,
}: CheckboxStepProps) {
  if (candidates.length === 0) {
    return (
      <div className="text-sm text-gray-400 italic">
        {t('autoLayoutModal.noCandidates', { what: title })}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-400">{description}</p>
      <div className="grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto">
        {candidates.map((c) => {
          const checked = selected.has(c.name);
          return (
            <label
              key={c.name}
              className={`flex items-center gap-2 px-2 py-1 rounded border text-xs cursor-pointer transition-colors ${
                checked
                  ? 'border-orange-500 bg-orange-500/10 text-orange-200'
                  : 'border-gray-700 bg-gray-800/40 text-gray-300 hover:border-gray-600'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(c.name)}
                className="accent-orange-500"
              />
              <span className="truncate">{c.localised_name || c.name}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 위저드 3단계의 인서터 처리량 override 입력.
 *
 * 인서터별로 두 입력 (묶음 갯수 / 처리량) 을 가지지만 **상호 배타적**:
 *  - 처리량을 입력하면 묶음 갯수 입력은 disabled 상태가 되고 무시됨.
 *  - 처리량 입력을 비우면 묶음 갯수가 다시 활성화되어 자동 계산에 사용됨.
 *
 * 두 입력 모두 비워 두면 stack=1 의 기본 추정 처리량이 placeholder 로 표시되고
 * 알고리즘에서도 그 값을 사용한다.
 *
 * 처리량은 게임에서 잰 식(`autoLayout/shared/arith/inserter.ts`)이라 게임에서 사용자가 고를 수 있는
 * 것은 묶음뿐이다(사용자 2026-11-19). 직접 입력은 남긴다 — 식이 안 맞는 판(모드 인서터 등)을
 * 줄 끝의 *측정기*(`blueprint/inserterMeter.ts` — 게임에 붙여 넣는 블루프린트)로 재서 넣는 길이다.
 */
interface InserterThroughputOverridesProps {
  inserters: Entity[];
  overrides: Record<string, InserterOverrideEntry>;
  setOverrides: (next: Record<string, InserterOverrideEntry>) => void;
}

function InserterThroughputOverrides({
  inserters,
  overrides,
  setOverrides,
}: InserterThroughputOverridesProps) {
  const t = useT();
  if (inserters.length === 0) return null;

  // 측정기 — 이 인서터를 재는 블루프린트 문자열을 클립보드로. 앱에 적은 묶음은 손 크기 제한으로 실린다.
  const copyMeter = async (ins: Entity, stackSize: number | undefined) => {
    const toast = useToastStore.getState();
    const name = ins.localised_name || ins.name;
    const str = inserterMeterString({
      inserter: ins,
      stackSize,
      label: t('inserterMeter.label', { name }),
      description: t('inserterMeter.description'),
    });
    // 1% 안까지 기다릴 시간 = 한 번 오가는 틱 × 100 (inserterMeter.ts 머리말)
    const seconds = Math.ceil((inserterCycleTicks(ins) * 100) / 60);
    try {
      await navigator.clipboard.writeText(str);
      toast.show(t('inserterMeter.copied', { seconds }), 'success', 8000);
    } catch {
      toast.show(t('inserterMeter.copyFailed'), 'error');
    }
  };

  const update = (name: string, patch: InserterOverrideEntry) => {
    const cur = overrides[name] ?? {};
    const merged = { ...cur, ...patch };
    if (merged.throughput === undefined && merged.stackSize === undefined) {
      const next = { ...overrides };
      delete next[name];
      setOverrides(next);
    } else {
      setOverrides({ ...overrides, [name]: merged });
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-gray-800">
      <h4 className="text-xs uppercase tracking-wider text-gray-400 mb-2">
        투입기 처리량 보정 (선택)
      </h4>
      <p className="text-[10px] text-gray-500 mb-2 leading-relaxed">
        묶음(한 번에 집는 개수 — 그 세이브의 연구가 정한다)만 입력하면 처리량은 게임에서 잰 식
        (묶음 × 60 ÷ 한 번 오가는 틱)으로 계산됩니다. 처리량을 직접 입력하면 묶음은 무시됩니다.
        둘 다 비우면 묶음 1 의 값(괄호 안)이 사용됩니다. 측정기는 그 인서터를 재는 블루프린트를
        복사합니다 — 식이 안 맞는 인서터는 게임에서 재서 처리량 칸에 넣습니다.
      </p>
      <div className="space-y-2.5">
        {inserters.map((ins) => {
          const ov = overrides[ins.name] ?? {};
          const hasThroughput = ov.throughput !== undefined && ov.throughput > 0;
          const def = defaultInserterThroughput(ins);
          const eff = inserterThroughput(ins, ov);
          const measurable = !ins.custom && inserterCycleTicks(ins) > 0;
          return (
            // 두 줄 — 위: 이름 · 측정기 단추, 아래: 묶음 · 처리량 · 쓰이는 값. 한 줄에 다섯을 두면 좁은 위저드에서 이름이 사라진다.
            <div key={ins.name} className="text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-gray-200">{ins.localised_name || ins.name}</span>
                <button
                  type="button"
                  disabled={!measurable}
                  title={measurable ? t('inserterMeter.tooltip') : t('inserterMeter.unavailable')}
                  onClick={() => void copyMeter(ins, ov.stackSize)}
                  className="shrink-0 whitespace-nowrap text-[10px] px-1.5 py-0.5 rounded border border-gray-700 text-gray-300 hover:bg-gray-800 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  {t('inserterMeter.button')}
                </button>
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <label className="flex items-center gap-1 text-gray-400 whitespace-nowrap">
                  <span className="text-[10px]">묶음</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    disabled={hasThroughput}
                    value={ov.stackSize ?? ''}
                    placeholder="1"
                    onChange={(e) => {
                      const v = e.target.value === '' ? undefined : Math.max(1, Number(e.target.value));
                      update(ins.name, { stackSize: v });
                    }}
                    className="w-14 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-right disabled:opacity-30"
                  />
                </label>
                <label className="flex items-center gap-1 text-gray-400 whitespace-nowrap">
                  <span className="text-[10px]">/s</span>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={ov.throughput ?? ''}
                    placeholder={def > 0 ? def.toFixed(2) : '—'}
                    onChange={(e) => {
                      const v = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                      update(ins.name, { throughput: v });
                    }}
                    className="w-16 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-right"
                  />
                </label>
                <span className="ml-auto text-[10px] text-gray-500 whitespace-nowrap">
                  = {eff > 0 ? `${eff.toFixed(2)} /s` : '—'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ReviewStepProps {
  targetRecipe: string;
  totalMachines: number;
  internalRecipes: Set<string>;
  selectedMachines: Set<string>;
  selectedInserters: Set<string>;
  selectedBelts: Set<string>;
  t: (k: string, p?: Record<string, string | number>) => string;
}

function ReviewStep(props: ReviewStepProps) {
  const {
    targetRecipe,
    totalMachines,
    internalRecipes,
    selectedMachines,
    selectedInserters,
    selectedBelts,
    t,
  } = props;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-xs">
        <SummaryRow label={t('autoLayoutModal.summary.target')} value={targetRecipe || '—'} />
        <SummaryRow
          label={t('autoLayoutModal.summary.machinesRequired')}
          value={String(totalMachines)}
        />
        <SummaryRow
          label={t('autoLayoutModal.summary.recipesInTree')}
          value={String(internalRecipes.size)}
        />
        <SummaryRow
          label={t('autoLayoutModal.summary.selectedMachines')}
          value={String(selectedMachines.size)}
        />
        <SummaryRow
          label={t('autoLayoutModal.summary.selectedInserters')}
          value={String(selectedInserters.size)}
        />
        <SummaryRow
          label={t('autoLayoutModal.summary.selectedBelts')}
          value={String(selectedBelts.size)}
        />
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between bg-gray-800/40 border border-gray-700 rounded px-2 py-1">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-100 font-mono">{value}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────

function sumMachineCounts(node: RecipeTreeNode): number {
  let total = 0;
  for (const n of flattenTree(node)) {
    total += n.machineCount;
  }
  return total;
}
