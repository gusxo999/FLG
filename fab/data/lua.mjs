// 게임 원본(*.lua)의 `data:extend({ ... })` 안 표만 읽는 작은 파서.
// Lua 를 실행하지 않는다 — 상수와 표만 값으로 만들고, 모르는 식(함수 호출 · 변수)은 undefined 로 둔다.

const NAME = /[A-Za-z_][A-Za-z0-9_]*/y;
const NUM = /0x[0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
const SYM = ['...', '..', '==', '~=', '<=', '>=', '::', '+', '-', '*', '/', '%', '^', '#', '<', '>', '=', '(', ')', '{', '}', '[', ']', ';', ':', ',', '.'];

export function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith('--[[', i)) { i = src.indexOf(']]', i) + 2; continue; }
    if (src.startsWith('--', i)) { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; continue; }
    if (src.startsWith('[[', i)) { const e = src.indexOf(']]', i); out.push({ t: 'str', v: src.slice(i + 2, e) }); i = e + 2; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '';
      while (src[j] !== c) { if (src[j] === '\\') { s += src[j + 1]; j += 2; } else s += src[j++]; }
      out.push({ t: 'str', v: s }); i = j + 1; continue;
    }
    NUM.lastIndex = i;
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) { const m = NUM.exec(src); out.push({ t: 'num', v: Number(m[0]) }); i += m[0].length; continue; }
    NAME.lastIndex = i;
    const m = NAME.exec(src);
    if (m && m.index === i) { out.push({ t: 'name', v: m[0] }); i += m[0].length; continue; }
    const s = SYM.find((x) => src.startsWith(x, i));
    if (!s) throw new Error(`모르는 글자 ${JSON.stringify(c)} @${i}`);
    out.push({ t: 'sym', v: s }); i += s.length;
  }
  return out;
}

const BIN = { or: 1, and: 2, '<': 3, '>': 3, '<=': 3, '>=': 3, '~=': 3, '==': 3, '..': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6, '^': 8 };

export class Parser {
  constructor(tokens) { this.k = tokens; this.i = 0; }
  is(v) { const t = this.k[this.i]; return t && t.t !== 'str' && t.v === v; }
  eat(v) { if (this.is(v)) { this.i++; return true; } return false; }
  need(v) { if (!this.eat(v)) throw new Error(`${v} 이 와야 하는데 ${JSON.stringify(this.k.slice(this.i - 3, this.i + 4))}`); }
  /** 블록(function/if/for/while/do … end)을 통째로 건너뛴다 */
  skipFunction() {
    let d = 1;
    while (d > 0) {
      const t = this.k[this.i++];
      if (t.t !== 'name') continue;
      if (['function', 'if', 'do', 'repeat'].includes(t.v)) d++;
      else if (t.v === 'end' || t.v === 'until') d--;
    }
  }
  expr(min = 0) {
    let l = this.unary();
    for (;;) {
      const t = this.k[this.i];
      const p = t && t.t !== 'str' && t.t !== 'num' ? BIN[t.v] : undefined;
      if (p === undefined || p < min) return l;
      this.i++;
      const r = this.expr(p + 1);
      const num = typeof l === 'number' && typeof r === 'number';
      switch (t.v) {
        case '+': l = num ? l + r : undefined; break;
        case '-': l = num ? l - r : undefined; break;
        case '*': l = num ? l * r : undefined; break;
        case '/': l = num ? l / r : undefined; break;
        case '..': l = l !== undefined && r !== undefined ? `${l}${r}` : undefined; break;
        case 'or': l = l === undefined || l === false ? r : l; break;
        case 'and': l = l === undefined || l === false ? l : r; break;
        default: l = undefined;
      }
    }
  }
  unary() {
    if (this.eat('-')) { const v = this.unary(); return typeof v === 'number' ? -v : undefined; }
    if (this.eat('not') || this.eat('#')) { this.unary(); return undefined; }
    return this.postfix();
  }
  postfix() {
    const t = this.k[this.i++];
    let v;
    let known = true;
    if (t.t === 'str' || t.t === 'num') v = t.v;
    else if (t.v === '{') { this.i--; v = this.table(); }
    else if (t.v === '(') { v = this.expr(); this.need(')'); }
    else if (t.v === 'true') v = true;
    else if (t.v === 'false') v = false;
    else if (t.v === 'nil') v = undefined;
    else if (t.v === 'function') { this.skipFunction(); v = undefined; }
    else { v = undefined; known = false; }
    for (;;) {
      if (!known || typeof v !== 'number') {
        if (this.eat('.')) { this.i++; v = undefined; continue; }
        if (this.is(':')) { this.i += 2; v = undefined; continue; }
        if (this.is('(')) { this.i++; while (!this.eat(')')) { this.expr(); this.eat(','); } v = undefined; continue; }
        if (this.is('[')) { this.i++; this.expr(); this.need(']'); v = undefined; continue; }
        if (!known && this.is('{')) { this.table(); v = undefined; continue; }
        if (!known && this.k[this.i]?.t === 'str') { this.i++; v = undefined; continue; }
      }
      return v;
    }
  }
  /** 표 → 배열 칸이 있으면 배열, 이름 칸이 있으면 객체(둘 다면 객체에 1, 2, … 를 더한다) */
  table() {
    this.need('{');
    const arr = [], obj = {};
    let named = false;
    while (!this.eat('}')) {
      if (this.is('[')) { this.i++; const k = this.expr(); this.need(']'); this.need('='); obj[k] = this.expr(); named = true; }
      else if (this.k[this.i].t === 'name' && this.k[this.i + 1]?.v === '=' && this.k[this.i + 1]?.t === 'sym') {
        const k = this.k[this.i].v; this.i += 2; obj[k] = this.expr(); named = true;
      } else arr.push(this.expr());
      if (!this.eat(',')) this.eat(';');
    }
    if (!named) return arr;
    arr.forEach((v, n) => { obj[n + 1] = v; });
    return obj;
  }
}

/** 파일 하나에서 data:extend 에 들어간 원형(prototype)을 모두 꺼낸다 */
export function extended(src) {
  const k = tokenize(src);
  const out = [];
  for (let i = 0; i + 4 < k.length; i++) {
    if (k[i].v === 'data' && k[i + 1].v === ':' && k[i + 2].v === 'extend' && k[i + 3].v === '(') {
      const p = new Parser(k); p.i = i + 4;
      const t = p.expr();
      if (Array.isArray(t)) out.push(...t.filter((x) => x && typeof x === 'object'));
      i = p.i;
    }
  }
  return out;
}
