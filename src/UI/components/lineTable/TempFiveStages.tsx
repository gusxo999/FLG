/**
 * (임시) 물음 (가) — 세 양(계획한 양 · 팔 운반량 · 실제 흐름)이 처리되는 다섯 단계를 6/s 판 하나로 보인다
 * (2026-12-10 사용자 *"접을수있게 임시로 단계로 넣어주세요"* — 초안을 쓰지 않기로 해서 데이터 초안에 있던 단계를 줄 표 화면으로 옮겼다).
 *
 * 고른 보기 판 · 위저드와 상관없는 고정 값이다. 값은 tempPlanDocs/The-Share-Deviation-Rule/다섯-단계.ts 가 미리 셈해
 * tempFiveStages.data.ts 에 쓴다 — 단계 2 는 앱의 `rangesOf`, 단계 4 는 그 계획의 두-끝-셈.ts(AI 유도 · 확인 전 · 앱의 셈이 아니다).
 * 화면에 넣기 전의 점검 셋 ① 로는 임시 내용이라, 걸음 다섯과 섞지 않고 맨 아래 따로 접힌 상자에 둔다.
 * (가)가 끝나면 이 파일 · tempFiveStages.data.ts · tempFiveStages.css 와 FormulaView 의 두 줄(import · 붙이는 자리)을 걷는다.
 */
import type { ReactNode } from "react";
import { FIVE } from "./tempFiveStages.data";
import "./tempFiveStages.css";

interface Range { lo: number; hi: number; loIn: boolean; hiIn: boolean }
interface Share { share: string; lo: number; hi: number }
/** 다섯-단계.ts 가 내는 값의 꼴 */
export interface FiveStages {
  step1: { machines: [string, number][]; lineCap: number; visits: { line: number; child: number[]; parent: number[] }[]; assign: { id: string; name: string }[] };
  step2: { eqs: { kind: string; rows: string[] }[]; lines: (Range & { line: number })[]; cumulative: (Range & { first: number; last: number })[]; machines: Share[] };
  step3: { machine: string; assign: string; arms: number[]; lo: number; hi: number; planned: Share }[];
  step4: {
    id: string; name: string; pRange: number[]; holds: boolean;
    rows: { s: number; flow: number[]; take: Record<string, number[]>; util: Record<string, number>; pSame: boolean; sim: boolean | null; lineIn: boolean[]; sum: number; sumIn: boolean; receiving: boolean }[];
  }[];
  trace: { assign: string; s: number; p: number; pRange: number[]; rounds: { D: number[]; loaded: number[]; take: Record<string, number[]>; next: number[] }[]; parent: Record<string, number[]> };
}

const CHILDREN = ["자식 1", "자식 2", "자식 3"];
const PARENTS = ["부모 1", "부모 2", "부모 3"];
const fmt = (x: number) => String(Math.round(x * 1000) / 1000);
const pair = (v: number[]) => v.map(fmt).join(" · ");
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const bound = (r: Range, x: string) =>
  r.lo === r.hi && r.loIn && r.hiIn ? `${x} = ${fmt(r.lo)}` : `${fmt(r.lo)} ${r.loIn ? "≤" : "<"} ${x} ${r.hiIn ? "≤" : "<"} ${fmt(r.hi)}`;
/** 머신이 줄마다 들르나 — 들르지 않는 줄의 칸은 — */
const visits = (m: string) => {
  const [end, id] = m.split(" ");
  return FIVE.step1.visits.map((v) => (end === "자식" ? v.child : v.parent).includes(Number(id)));
};
const cell = (m: string, x: number[]) => visits(m).map((on, k) => (on ? fmt(x[k]) : "—")).join(" · ");

/** 양 세 가지의 칩 — 색으로 가른다 */
const Q = ({ k, children }: { k: "plan" | "arm" | "flow"; children: ReactNode }) => <span className={`q5 ${k}`}>{children}</span>;
const Plan = () => <Q k="plan">계획한 양</Q>;
const ArmQ = () => <Q k="arm">팔 운반량</Q>;
const Flow = () => <Q k="flow">실제 흐름</Q>;
const Mark = ({ ok, children }: { ok: boolean; children: ReactNode }) => <span className={`chip ${ok ? "ok" : "no"}`}>{children}</span>;
const Grp = ({ n, children }: { n: number; children: ReactNode }) => <tr className="grp5"><th colSpan={n}>{children}</th></tr>;

function Io({ q, from, to }: { q: ReactNode; from: ReactNode; to: ReactNode }) {
  return <div className="io5"><b>답하는 물음</b><span>{q}</span><b>앞에서 받는 것</b><span>{from}</span><b>다음에 넘기는 것</b><span>{to}</span></div>;
}
function Stage({ no, title, chip, children }: { no: number; title: ReactNode; chip?: ReactNode; children: ReactNode }) {
  return (
    <li className="stage5">
      <div className="stage5-head"><span className="no">단계 {no}</span><h3>{title}</h3>{chip}</div>
      {children}
    </li>
  );
}

function Stage1() {
  const s = FIVE.step1, rates = [...new Set(s.machines.map(([, r]) => r))];
  const machines = rates.length === 1 ? `${s.machines.map(([m]) => m).join(" · ")}: 한 대 ${rates[0]}/s` : s.machines.map(([m, r]) => `${m} ${r}/s`).join(" · ");
  return (
    <Stage no={1} title="받은 값">
      <Io q="셈이 시작할 때 무엇을 아나?" from="위저드 · 줄 표 · 배열" to={<>머신 한 대의 양 · 줄 상한 · Visit Sequence → 단계 2 · 3 · 4 / <ArmQ /> → 단계 3 · 4</>} />
      <div className="scroll">
        <table>
          <thead><tr><th>값</th><th>이 판</th><th>어디서 오나</th><th>읽는 단계</th></tr></thead>
          <tbody>
            <tr><th scope="row">머신 한 대의 양 r</th><td>{machines}</td><td>값 표(레시피 · 머신)</td><td>2 · 3 · 4</td></tr>
            <tr><th scope="row">줄 상한</th><td>{s.lineCap}/s(이 판에 놓은 값)</td><td>값 표(벨트)</td><td>2 · 4</td></tr>
            <tr>
              <th scope="row">Visit Sequence</th>
              <td>{s.visits.map((v) => <div key={v.line}>줄 {v.line}: The child <code>[{v.child.join(", ")}]</code> → The parent <code>[{v.parent.join(", ")}]</code></div>)}</td>
              <td>줄 표(고른 하나)</td><td>2 · 3 · 4</td>
            </tr>
            <tr>
              <th scope="row"><ArmQ /></th>
              <td>{s.assign.map((a) => <div key={a.id}>배정 {a.id}: {a.name}</div>)}</td>
              <td>값 표가 팔 길이마다 안다(<code>armSourcesOf</code>). 어느 팔이 어느 줄을 맡나는 배열이 정하므로, 이 판은 배정 둘을 놓았다</td><td>3 · 4</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Stage>
  );
}

function Stage2() {
  const s = FIVE.step2;
  return (
    <Stage no={2} title={<Plan />} chip={<span className="chip ord">앱의 셈 · amount.ts 의 rangesOf</span>}>
      <Io q="줄마다 얼마를 흘리기로 계획할 수 있나?" from={<>머신 한 대의 양 · 줄 상한 · Visit Sequence. <ArmQ />은 읽지 않는다</>} to="줄마다 범위 · 줄 묶음의 합 → 단계 5" />
      <p className="legend">모르는 수는 머신이 줄과 주고받는 몫입니다(<code>자식1·줄1</code> 은 자식 1 이 줄 1 에 싣는 몫). 아래 식을 다 지키는 몫이 있나와, 줄의 양이 가장 작고 큰 값을 선형 계획법으로 셈합니다. The Small Share Rule 3 은 앱처럼 끈 채입니다.</p>
      <div className="eqs5">
        {s.eqs.map((e) => <div key={e.kind} className="eqs5-row"><span>{e.kind}</span><div className="eq5">{e.rows.map((r) => <div key={r}>{r}</div>)}</div></div>)}
      </div>
      <div className="scroll">
        <table>
          <thead><tr><th>표</th><th>행</th><th><Plan /></th></tr></thead>
          <tbody>
            {s.lines.map((r, i) => <tr key={`l${r.line}`}><th scope="row">{i ? "" : "The range of Amount Table"}</th><td>줄 {r.line}</td><td className="f">{bound(r, `줄 ${r.line}`)}</td></tr>)}
            {s.cumulative.map((c) => {
              const names = Array.from({ length: c.last - c.first + 1 }, (_, k) => `줄 ${c.first + k}`).join(" + ");
              return <tr key={`c${c.first}`}><th scope="row">The Cumulative Table</th><td>줄 {c.first} ~ {c.last}</td><td className="f">{bound(c, names)}</td></tr>;
            })}
            <tr>
              <th scope="row">몫마다(닫힌 셈 · 화면의 축)</th><td>몫 {s.machines.length}</td>
              <td className="f">{s.machines.map((m) => <div key={m.share}>{m.lo === m.hi ? `${m.share} = ${fmt(m.lo)}` : `${fmt(m.lo)} ≤ ${m.share} ≤ ${fmt(m.hi)}`}</div>)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Stage>
  );
}

function Stage3() {
  return (
    <Stage no={3} title={<><ArmQ /> → 두 줄 머신의 나눔 범위</>}>
      <Io q="두 줄 머신은 줄마다 얼마까지 싣거나 집을 수 있나?" from={<>머신 한 대의 양 r · <ArmQ /> · Visit Sequence(어느 머신이 두 줄 머신인가)</>} to="두 줄 머신마다 줄 1 몫의 범위 → 단계 4. 이 범위 안의 어디인지는 게임이 정한다" />
      <p className="eq5">줄 1 몫 ∈ [max(0, r − 줄 2 팔), min(r, 줄 1 팔)]</p>
      <div className="scroll">
        <table>
          <thead><tr><th>머신</th><th>배정</th><th className="n">줄 1 팔</th><th className="n">줄 2 팔</th><th>줄 1 몫: <ArmQ />이 허락하는 범위</th><th>줄 1 몫: <Plan />(단계 2 · 닫힌 셈)</th></tr></thead>
          <tbody>
            {FIVE.step3.map((r) => (
              <tr key={`${r.machine}${r.assign}`}>
                <th scope="row">{r.machine}</th><td>배정 {r.assign}</td><td className="n">{r.arms[0]}/s</td><td className="n">{r.arms[1]}/s</td>
                <td className="f">{fmt(r.lo)} ≤ 줄 1 몫 ≤ {fmt(r.hi)}</td><td className="f">{fmt(r.planned.lo)} ≤ 줄 1 몫 ≤ {fmt(r.planned.hi)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Stage>
  );
}

function Stage4() {
  const T = FIVE.trace, r0 = T.rounds[0];
  const pSameAll = FIVE.step4.find((a) => a.id === T.assign)?.rows.every((r) => r.pSame) ?? false;
  return (
    <Stage no={4} title={<Flow />} chip={<span className="chip tmp">두 끝 셈 · AI 유도 · 확인 전 · 앱의 셈이 아니다</span>}>
      <Io q="게임에서 줄마다 얼마가 흐르나?" from={<>Visit Sequence · 머신 한 대의 양 · 줄 상한 · <ArmQ /> · 단계 3 의 범위 안에서 게임이 정한 나눔</>} to={<>줄마다 <Flow /> · 머신마다 실은 양과 집은 양 → 단계 5</>} />
      <p className="legend">The child 쪽(싣기)과 The parent 쪽(집기)이 줄마다 흐르는 양 하나로 만납니다. 셈은 줄마다 <b>나가는 상한</b>을 두고 두 쪽을 맞춥니다.</p>
      <ol className="how5">
        <li>나가는 상한을 줄 상한으로 연다.</li>
        <li>The child 쪽이 그 상한 안에서 싣는다(공통 셈구조의 네 걸음 — 차례 · 자리 · 나눔 · 판정).</li>
        <li>줄마다, 그 줄만 넉넉히 들어온다고 놓고 The parent 쪽이 그 줄에서 집을 양을 센다. 그것이 새 상한이다. 밀리는 줄은 상한이 집히는 양으로 내려가고, 덜 찬 줄은 받는 쪽이 더 집을 수 있는 만큼 남는다.</li>
        <li>상한이 그대로면 끝난다. 끝에서 실린 양과 집힌 양이 같은지 확인한다.</li>
      </ol>
      <h4>맞추기를 돌기마다: 배정 {T.assign} · s = {T.s} · 부모 2 의 줄 1 몫 {fmt(T.p)}</h4>
      <p className="legend">
        이 점을 고른 까닭: 줄이 밀려 나가는 상한이 실제로 내려가는 점이라, 맞추기가 하는 일이 보입니다. 첫 돌기에서 줄 1 에 실린 양은 {fmt(r0.loaded[0])} 이고,
        The parent 쪽이 줄 1 에서 집을 수 있는 양은 {fmt(r0.next[0])} 입니다. 그래서 줄 1 의 상한이 {fmt(r0.D[0])} → {fmt(r0.next[0])} 로 내려갑니다.
        부모 2 의 줄 1 몫은 범위 [{T.pRange.map(fmt).join(", ")}] 의 가운데인 {fmt(T.p)} 로 두었습니다. 이 값은 돌기 중의 상한을 바꾸지만, 끝의 흐름은 {pSameAll ? "범위 안 정수 점마다 같습니다" : "점마다 갈립니다"}(아래 표).
      </p>
      <div className="scroll">
        <table>
          <thead><tr><th>돌기</th><th>나가는 상한(줄 1 · 줄 2)</th>{CHILDREN.map((m) => <th key={m}>{m}</th>)}<th>실린 양(줄 1 · 줄 2)</th><th>새 상한</th></tr></thead>
          <tbody>
            {T.rounds.map((t, i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th><td className="f">{pair(t.D)}</td>
                {CHILDREN.map((m) => <td key={m} className="f">{cell(m, t.take[m])}</td>)}
                <td className="f">{pair(t.loaded)}</td>
                <td className="f">{pair(t.next)}{t.next.every((v, k) => same(v, t.D[k])) ? " · 그대로 → 끝" : ""}</td>
              </tr>
            ))}
            <Grp n={7}>끝에서 집은 양(줄 1 · 줄 2): {PARENTS.map((m) => `${m} [${cell(m, T.parent[m])}]`).join(", ")}</Grp>
          </tbody>
        </table>
      </div>
      <h4>자식 1 의 나눔마다</h4>
      <p className="legend">칸의 값은 줄 1 · 줄 2 에 실은(집은) 양입니다. 부모 2 의 나눔은 그 범위 안의 정수 점마다 셈했습니다.</p>
      <div className="scroll">
        <table>
          <thead><tr><th>s(자식 1 의 줄 1 몫)</th><th><Flow /></th>{[...CHILDREN, ...PARENTS].map((m) => <th key={m}>{m}</th>)}<th>시간 셈(잣대)</th></tr></thead>
          <tbody>
            {FIVE.step4.map((a) => [
              <Grp key={a.id} n={9}>배정 {a.id}: {a.name}<small>부모 2 의 줄 1 몫 범위 [{a.pRange.map(fmt).join(", ")}] · {a.rows.every((r) => r.pSame) ? "그 안의 정수 점마다 흐름이 같다" : "점마다 흐름이 갈린다"}</small></Grp>,
              ...a.rows.map((r) => (
                <tr key={`${a.id}${r.s}`}>
                  <th scope="row">{r.s}</th><td className="f">{pair(r.flow)}</td>
                  {[...CHILDREN, ...PARENTS].map((m) => <td key={m} className="f">{cell(m, r.take[m])}</td>)}
                  <td>{r.sim === null ? "" : <Mark ok={r.sim}>{r.sim ? "팔마다 같다" : "갈린다"}</Mark>}</td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
      <p className="legend">시간 셈은 잣대로만 댔습니다. 시간 셈은 같은 머신의 팔을 번갈아 집어서, 자식 1 이 3 · 3 으로 나눈 점 하나만 잽니다. 판 가(같음 · 줄1팔2)에서도 시간 셈이 잰 나눔을 넣으면 팔마다 값이 같았습니다.</p>
    </Stage>
  );
}

function Stage5() {
  const lines = FIVE.step2.lines, cum = FIVE.step2.cumulative[0];
  const lineMark = (flow: number[], lineIn: boolean[], k: number) => {
    const b = lines[k], edge = same(flow[k], b.lo) || same(flow[k], b.hi);
    return <Mark key={k} ok={lineIn[k]}>{lineIn[k] ? `줄 ${k + 1} 안` : `줄 ${k + 1} ${edge ? "끝(빠진다)" : "밖"}`}</Mark>;
  };
  return (
    <Stage no={5} title="가동률과 판정">
      <Io q={<>받는 머신이 다 100% 로 도나? <Flow />이 <Plan /> 안에 드나?</>} from="단계 4 의 흐름 · 집은 양 · 단계 2 의 범위" to="배정마다 판정: 나눔이 범위 어디여도 받는 머신이 다 100% 인가" />
      <div className="scroll">
        <table>
          <thead><tr><th>s</th>{[...PARENTS, ...CHILDREN].map((m) => <th key={m} className="n">{m}</th>)}<th>줄마다 범위 안</th><th>줄 1 + 줄 2</th><th>받는 머신 100%</th></tr></thead>
          <tbody>
            {FIVE.step4.map((a) => [
              <Grp key={a.id} n={10}>배정 {a.id}: {a.name}<small>범위 어디여도 받는 머신이 다 100%:</small> <Mark ok={a.holds}>{a.holds ? "선다" : "어긴다"}</Mark></Grp>,
              ...a.rows.map((r) => (
                <tr key={`${a.id}${r.s}`}>
                  <th scope="row">{r.s}</th>
                  {[...PARENTS, ...CHILDREN].map((m) => <td key={m} className={`n${r.util[m] < 100 ? " low5" : ""}`}>{fmt(r.util[m])}%</td>)}
                  <td><span className="marks5">{r.flow.map((_, k) => lineMark(r.flow, r.lineIn, k))}</span></td>
                  <td>{fmt(r.sum)} <Mark ok={r.sumIn}>{r.sumIn ? `= ${fmt(cum.lo)}` : `≠ ${fmt(cum.lo)}`}</Mark></td>
                  <td><Mark ok={r.receiving}>{r.receiving ? "예" : "아니오"}</Mark></td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
    </Stage>
  );
}

/**
 * 줄 표 화면 맨 아래의 접힌 상자. 초록 판 표시는 두지 않았다 — 화면 머리의 판 설명이 초록을 *2026-12-09 (9) 의 후보 비교* 로 적고 있어,
 * 이 상자를 초록으로 두면 그 후보의 하나로 읽힌다. 임시라는 것은 머리의 *임시* 와 칩으로 보인다.
 */
export default function TempFiveStagesBox() {
  return (
    <section className="box">
      <details className="fold">
        <summary><span className="eyebrow">임시 · 물음 (가)</span><h2>세 양이 처리되는 다섯 단계: 6/s 판</h2></summary>
        <div className="fold-body stack">
          <p className="legend">
            <span className="chip tmp">임시</span> 고른 보기 판이나 위저드와 상관없이 늘 같은 6/s 판의 값입니다(미리 셈해 넣었습니다). The-Share-Deviation-Rule 계획의 물음 (가)를 확인하려고 넣었고, (가)가 끝나면 걷습니다.
          </p>
          <p className="legend">양은 세 가지이고, 칩 색으로 가릅니다. <Plan />줄 표가 범위로 고른다 · <ArmQ />받은 값이다 · <Flow />게임이 정한다. 계획한 양과 실제 흐름은 따로 셈하고, 단계 5 에서 처음 견줍니다.</p>
          <ol className="stages5">
            <Stage1 />
            <Stage2 />
            <Stage3 />
            <Stage4 />
            <Stage5 />
          </ol>
        </div>
      </details>
    </section>
  );
}
