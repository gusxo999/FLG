import { breaks } from "../../src/autoLayout/lineTable/make/endState.ts";
type Q=number[];
const seqs=(n:number)=>{const o:Q[]=[];for(let a=1;a<=n;a++)for(let b=a;b<=n;b++){const s=Array.from({length:b-a+1},(_,i)=>a+i);o.push(s);if(b>a)o.push([...s].reverse());}return o;};
const any=(n:number)=>{const o:Q[]=[];for(let m=1;m<1<<n;m++){const s=Array.from({length:n},(_,i)=>i+1).filter(i=>m>>(i-1)&1);o.push(s);if(s.length>1)o.push([...s].reverse());}return o;};
const top=(s:Q)=>Math.min(...s),bot=(s:Q)=>Math.max(...s);
const by=(xs:Q[],n:number)=>Array.from({length:n},(_,i)=>i+1).map(m=>xs.filter(s=>s.includes(m)));
// ㄱ. 함께 들르는 머신마다, 그 머신을 들르는 두 줄마다: 한 줄은 거기서 끝나고 다른 줄은 거기서 시작한다
const A=(xs:Q[],n:number)=>by(xs,n).every((ls,i)=>{const m=i+1;return ls.every((a,j)=>ls.slice(j+1).every(b=>(bot(a)===m&&top(b)===m)||(bot(b)===m&&top(a)===m)));});
// ㄴ. 함께 들르는 머신마다(짝을 짓지 않고): 지나가는 줄 없음 · 위에서 와서 끝나는 줄 ≤ 1 · 시작해서 아래로 가는 줄 ≤ 1 · 나머지는 그 머신만
const B=(xs:Q[],n:number)=>by(xs,n).every((ls,i)=>{const m=i+1;if(ls.length<2)return true;return !ls.some(s=>top(s)<m&&bot(s)>m)&&ls.filter(s=>top(s)<m).length<=1&&ls.filter(s=>bot(s)>m).length<=1;});
const each=(V:Q[],L:number,f:(x:Q[])=>void)=>{const go=(x:Q[])=>{if(x.length===L)return f(x);for(const v of V)go([...x,v]);};go([]);};
for(const [n,L] of [[3,3],[2,3],[3,4],[2,4],[4,3],[4,4],[5,3],[6,3]]){
 const c={"이어진 번호까지 건 줄 조합":0,"함께 들르는 머신이 있는 것":0,"규칙 4 가 남기는 것":0,"그 가운데 함께 들르는 머신이 있는 것":0,"함께 없는데 지운 것":0,"ㄱ 과 다름":0,"ㄴ 과 다름":0};
 each(seqs(n),L,x=>{c["이어진 번호까지 건 줄 조합"]++;const sh=by(x,n).some(l=>l.length>1),k=!breaks("noOverlap",x.map(s=>({child:s,parent:[1]})) as never);
  if(sh)c["함께 들르는 머신이 있는 것"]++;if(k)c["규칙 4 가 남기는 것"]++;if(k&&sh)c["그 가운데 함께 들르는 머신이 있는 것"]++;if(!k&&!sh)c["함께 없는데 지운 것"]++;if(A(x,n)!==k)c["ㄱ 과 다름"]++;if(B(x,n)!==k)c["ㄴ 과 다름"]++;});
 console.log(`머신 ${n} 대 · 줄 ${L}`,JSON.stringify(c));}
for(const [n,L] of [[3,3],[2,3]]){let a=0,s=0;each(any(n),L,x=>{a++;if(by(x,n).some(l=>l.length>1))s++;});console.log(`원점(만드는 법) — 머신 ${n} 대 · 줄 ${L}: ${a} 가운데 함께 들르는 머신이 있는 것 ${s}`);}
