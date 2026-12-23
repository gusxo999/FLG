/**
 * 레시피가 어떤 성질을 얼마나 자주 갖나 — 바닐라와 모드를 같은 셈으로 견준다.
 *   node lab/kinds.cjs <data/mods/run.py 가 낸 파일> <이름>
 * 숨긴 것 · 아코스피어 · 통 채우기와 비우기 · 배달포 · 나무 키우기 · 태우기처럼 공장으로 놓지 않는 것은 뺀다. 머신은 그 레시피를 만드는 것 가운데 가장 빠른 것이고,
 * 땅에 놓을 수 있는 것이 있으면 우주 전용은 쓰지 않는다.
 */
const fs=require('fs'); const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); const name=process.argv[3];
const arr=v=>Array.isArray(v)?v:Object.values(v??{});
const amt=x=>(x.amount??((x.amount_min??0)+(x.amount_max??0))/2)*(x.probability??1)+(x.extra_count_fraction??0);
const cats=v=>arr(v);
const ms=[...Object.values(d['assembling-machine']),...Object.values(d.furnace),...Object.values(d['rocket-silo']??{})].filter(m=>!m.hidden);
const g=v=>Array.isArray(v)?v:[v.x??v[1],v.y??v[2]];
const size=p=>{const b=p.collision_box; const l=Array.isArray(b)?b:[b.left_top??b[1],b.right_bottom??b[2]]; const [a,c]=l.map(g); return [Math.ceil(c[0]-a[0]-1e-6),Math.ceil(c[1]-a[1]-1e-6)];};
const drop=new Set('kr-void-crushing kr-growing kr-fuel-burning parameters condenser-turbine advanced-condenser-turbine big-turbine arcosphere delivery-cannon delivery-cannon-weapon fixed-recipe se-electric-boiling rocket-building rocket-deploying space-elevator kr-stabilizer-charging kr-fluid-filtration-x'.split(' '));
const why={}; const keep=[];
for(const r of Object.values(d.recipe)){
  const c=r.category??'crafting', add=arr(r.additional_categories);
  const say=k=>{why[k]=(why[k]??0)+1;};
  if(/arcosphere/.test(r.name)||arr(r.ingredients).some(x=>/arcosphere/.test(x.name))||arr(r.results).some(x=>/arcosphere/.test(x.name))){say('아코스피어');continue;}
  if(r.hidden){say('숨김');continue;}
  if(r.parameter||drop.has(c)){say('갈래 '+c);continue;}
  if(/barrel$|^empty-|-barrel/.test(r.name)&&/barrel/.test(r.subgroup??'')){say('통 채우기·비우기');continue;}
  if(!arr(r.results).length){say('결과 없음');continue;}
  const by=ms.filter(m=>cats(m.crafting_categories).some(k=>k===c||add.includes(k)));
  if(!by.length){say('만드는 머신 없음');continue;}
  keep.push({r,by});
}
console.log(name,'원형',Object.keys(d.recipe).length,'남김',keep.length); console.log('뺀 것',Object.entries(why).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(' · '));
const land=by=>{const l=by.filter(m=>!/^se-space|^se-nexus/.test(m.name)); return l.length?l:by;}, fastest=by=>[...land(by)].sort((a,b)=>b.crafting_speed-a.crafting_speed)[0], slowest=by=>[...land(by)].sort((a,b)=>a.crafting_speed-b.crafting_speed)[0];
const st={}; const bump=(k,v=1)=>st[k]=(st[k]??0)+v;
const solids=[],hist={},outs={},fl={};
const over={}; const lanes=[7.5,15,22.5,30,45];
const list=[];
for(const {r,by} of keep){
  const i=arr(r.ingredients),o=arr(r.results), si=i.filter(x=>x.type!=='fluid'),so=o.filter(x=>x.type!=='fluid');
  const n=si.length+so.length; hist[n]=(hist[n]??0)+1; outs[so.length]=(outs[so.length]??0)+1; const f=(i.length-si.length)+(o.length-so.length); fl[f]=(fl[f]??0)+1;
  const both=so.filter(x=>si.some(y=>y.name===x.name)); if(both.length) bump('재료이면서 산출');
  if([...i,...o].some(x=>x.probability!==undefined&&x.probability<1)) bump('확률 산출');
  const t=r.energy_required??0.5, M=fastest(by), m=slowest(by);
  const top=(mm)=>Math.max(0,...so.map(x=>amt(x)*mm.crafting_speed/t)), inn=(mm)=>Math.max(0,...si.map(x=>amt(x)*mm.crafting_speed/t));
  list.push({name:r.name,si:si.length,so:so.length,f,m:M.name,size:size(M).join('x'),out:top(M),in:inn(M),out0:top(m),sum:(so.concat(si)).reduce((s,x)=>s+amt(x)*M.crafting_speed/t,0),cat:r.category??'crafting'});
}
console.log('고체 종류(재료+산출)',JSON.stringify(hist)); console.log('고체 산출 가짓수',JSON.stringify(outs)); console.log('유체 가짓수',JSON.stringify(fl)); console.log(JSON.stringify(st));
const cum=k=>list.filter(x=>x.si+x.so>=k).length;
console.log('고체 3종 이상',cum(3),'4종 이상',cum(4),'5종 이상',cum(5),'6종 이상',cum(6),'· 유체 있음',list.filter(x=>x.f).length,'· 유체 2 이상',list.filter(x=>x.f>=2).length);
console.log('빠른 머신 한 대의 산출이 레인보다 많은 레시피:',lanes.map(l=>`${l}/s:${list.filter(x=>x.out>l).length}`).join(' '),'· 느린 머신으로',lanes.map(l=>`${l}:${list.filter(x=>x.out0>l).length}`).join(' '));
console.log('빠른 머신 한 대가 받는 재료 하나가 레인보다 많은 레시피:',lanes.map(l=>`${l}/s:${list.filter(x=>x.in>l).length}`).join(' '));
const sz={}; for(const x of list) sz[x.size]=(sz[x.size]??0)+1; console.log('가장 빠른 머신의 크기',JSON.stringify(sz));
const solid=list.filter(x=>x.si+x.so), pct=k=>`${k}(${(100*k/solid.length).toFixed(0)}%)`;
console.log('고체가 드나드는 레시피',solid.length);
for(const [what,mul] of [['신호기 없음',1],['광역 신호기에 속도 모듈 1을 15개',2.5],['광역 신호기에 속도 모듈 3을 15개',4],['광역 신호기에 속도 모듈 9를 15개',8.5]]) console.log(`${what}(${mul}배) — 재료나 산출 하나라도 레인 하나보다 많은 레시피:`,[7.5,15,22.5,30,45].map(l=>`${l}/s ${pct(solid.filter(x=>Math.max(x.out,x.in)*mul>l).length)}`).join(' · '),'· 산출만:',[7.5,22.5,45].map(l=>`${l}/s ${pct(solid.filter(x=>x.out*mul>l).length)}`).join(' · '));
