/** `best.sh` 가 낸 결과에서 보고서 5.7절의 수를 뽑는다: node lab/best.cjs <결과 폴더> */
const fs=require('fs'),dir=process.argv[2]; const read=(p)=>fs.readdirSync(dir).filter(f=>f.startsWith(p)&&f.endsWith('.jsonl')).flatMap(f=>fs.readFileSync(dir+'/'+f,'utf8').split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l)));
const rows=read('forms').filter(r=>r.forms.length),mid=(l,q=0.5)=>[...l].sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*q))];
console.log('■ 묶음 하나의 모든 꼴 — 일감',rows.length,'지은 꼴 모두',rows.reduce((s,r)=>s+r.forms.length,0),'일감 하나에 가운데',mid(rows.map(r=>r.forms.length)),'최대',Math.max(...rows.map(r=>r.forms.length)));
const area=f=>f.w*f.h;
// 머신 수가 같은 것끼리의 비교를 위해 배선 자원(머신을 뺀 것)도 본다
const wire=f=>f.ore-f.core;
const many=rows.filter(r=>r.forms.length>1);
let both=0; const oreLoss=[],areaLoss=[],wireLoss=[];
for(const r of many){ const A=Math.min(...r.forms.map(area)),O=Math.min(...r.forms.map(f=>f.ore)); if(r.forms.some(f=>area(f)===A&&f.ore<=O+1e-6)) both++;
 const a=r.forms.filter(f=>area(f)===A).sort((p,q)=>p.ore-q.ore)[0],o=r.forms.filter(f=>f.ore<=O+1e-6).sort((p,q)=>area(p)-area(q))[0]; oreLoss.push(a.ore/O); wireLoss.push(wire(a)/wire(o)); areaLoss.push(area(o)/A); }
console.log('꼴이 둘 이상인 일감',many.length,'· 크기와 자원을 함께 가장 좋게 하는 꼴이 있는 일감',both,`(${(100*both/many.length).toFixed(0)}%)`);
const no=(l)=>`가운데 ${mid(l).toFixed(3)} 80% ${mid(l,0.8).toFixed(3)} 90% ${mid(l,0.9).toFixed(3)} 최대 ${mid(l,1).toFixed(2)}`;
console.log('가장 작은 꼴의 자원 ÷ 가장 적은 자원',no(oreLoss),'· 머신을 뺀 배선만',no(wireLoss)); console.log('가장 싼 꼴의 넓이 ÷ 가장 작은 넓이',no(areaLoss));
const conf=many.map((r,i)=>i).filter(i=>oreLoss[i]>1.0001&&areaLoss[i]>1.0001); console.log('서로 부딪치는 일감',conf.length,'그 안에서 자원',no(conf.map(i=>oreLoss[i])),'· 배선',no(conf.map(i=>wireLoss[i])),'· 넓이',no(conf.map(i=>areaLoss[i])));
// 꼴 하나를 정해 두고 다시 쓰면 — 열 수(R)를 고정하고 나머지는 그 안에서 가장 좋은 것
for(const size of [4,8,16,0]) { const l=many.filter(r=>!size||r.size===size); const best={}; for(let R=1;R<=10;R++){ const k=l.filter(r=>r.forms.some(f=>f.sig.split('|')[2]===String(R))); if(k.length<l.length*0.5) continue; const la=k.map(r=>Math.min(...r.forms.filter(f=>f.sig.split('|')[2]===String(R)).map(area))/Math.min(...r.forms.map(area))), lo=k.map(r=>Math.min(...r.forms.filter(f=>f.sig.split('|')[2]===String(R)).map(wire))/Math.min(...r.forms.map(wire))); best[R]=`넓이 ${mid(la).toFixed(2)}(90% ${mid(la,0.9).toFixed(2)}) 배선 자원 ${mid(lo).toFixed(2)}(90% ${mid(lo,0.9).toFixed(2)})`; } console.log(size?`머신 ${size}대 몫`:'모두',l.length,JSON.stringify(best)); }
const win={A:{},O:{}}; for(const r of many){ const A=r.forms.reduce((p,q)=>area(q)<area(p)?q:p),O=r.forms.reduce((p,q)=>q.ore<p.ore?q:p); const k=f=>f.sig.split('|')[2]; win.A[r.size+':'+k(A)]=(win.A[r.size+':'+k(A)]??0)+1; win.O[r.size+':'+k(O)]=(win.O[r.size+':'+k(O)]??0)+1; } console.log('가장 작은 꼴의 줄 수',JSON.stringify(win.A)); console.log('가장 싼 꼴의 줄 수',JSON.stringify(win.O));

// 묶음의 순서
const l=read('order'),all=fs.readFileSync('lab/out/all.jsonl','utf8').trim().split('\n').map(x=>JSON.parse(x)).filter(x=>x.w),k=l.filter(x=>x.crowd!==undefined);
console.log('■ 묶음의 순서 — 배치',all.length,'묶음 20개 이하',all.filter(x=>x.parts<=20).length,'가장 많은 묶음',Math.max(...all.map(x=>x.parts)),'· 센 것',k.length,'걸린 시간 가운데',mid(k.map(x=>x.ms)).toFixed(1)+'ms 최대',Math.max(...k.map(x=>x.ms)).toFixed(0)+'ms');
for(const [a,b] of [[2,5],[6,10],[11,15],[16,20]]){ const g=k.filter(x=>x.parts>=a&&x.parts<=b); if(g.length) console.log(`   묶음 ${a}~${b} ${g.length}개: 계산이 낸 순서 ÷ 최적 — 가장 붐비는 곳의 줄 가운데 ${mid(g.map(x=>x.gc/x.crowd)).toFixed(2)} 최대 ${mid(g.map(x=>x.gc/x.crowd),1).toFixed(2)} · 지나가는 줄의 합 가운데 ${mid(g.map(x=>x.gs/x.sum)).toFixed(2)}`); }
console.log('■ 머신이 바닥에서 차지하는 넓이 가운데',mid(all.map(x=>x.core/(x.w*x.h))).toFixed(2));
