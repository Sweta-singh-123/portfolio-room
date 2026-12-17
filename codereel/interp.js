/* CodeReel interpreter: runs a small subset of Java in the browser and records
   every step (line, variables, call stack, console output) so it can be animated.
   Supported: int/long/double/boolean/char/String, arrays (1-D), if/else, for,
   for-each, while, do-while, break/continue, static methods, recursion,
   System.out.print/println/printf, a few Math/String/Integer/Arrays helpers. */
(function (root) {
  'use strict';

  class JavaError extends Error {
    constructor(message, line) { super(message); this.line = line || 0; }
  }

  const KEYWORDS = new Set(['return', 'new', 'if', 'else', 'for', 'while', 'do', 'break', 'continue',
    'class', 'static', 'public', 'private', 'protected', 'final', 'true', 'false', 'null', 'import', 'package']);
  const MODS = ['public', 'private', 'protected', 'static', 'final'];
  const CAST_TYPES = ['int', 'long', 'double', 'float', 'char', 'short', 'byte'];

  /* ---------------------------------------------------------------- tokenizer */
  function tokenize(src) {
    const toks = [];
    let i = 0, line = 1;
    const ops2 = ['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%='];
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
        i += 2; continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        let j = i; while (j < src.length && /[\w$]/.test(src[j])) j++;
        toks.push({ k: 'id', v: src.slice(i, j), line }); i = j; continue;
      }
      if (/\d/.test(c)) {
        let j = i; while (j < src.length && /[\d.]/.test(src[j])) j++;
        const tok = { k: 'num', v: src.slice(i, j), line };
        if (/[lL]/.test(src[j] || '')) { tok.long = true; j++; }
        else if (/[fFdD]/.test(src[j] || '')) { tok.dbl = true; j++; }
        toks.push(tok); i = j; continue;
      }
      if (c === '"' || c === "'") {
        const q = c; let j = i + 1, s = '';
        const esc = { n: '\n', t: '\t', '"': '"', "'": "'", '\\': '\\', '0': '\0' };
        while (j < src.length && src[j] !== q) {
          if (src[j] === '\n') throw new JavaError('unclosed ' + (q === '"' ? 'string' : 'character') + ' literal', line);
          if (src[j] === '\\') { const n = src[j + 1]; s += (n in esc) ? esc[n] : n; j += 2; } else s += src[j++];
        }
        if (j >= src.length) throw new JavaError('unclosed ' + (q === '"' ? 'string' : 'character') + ' literal', line);
        if (q === "'" && s.length !== 1) throw new JavaError('a char literal must hold exactly one character', line);
        toks.push({ k: q === '"' ? 'str' : 'chr', v: s, line }); i = j + 1; continue;
      }
      const two = src.slice(i, i + 2);
      if (ops2.includes(two)) { toks.push({ k: 'op', v: two, line }); i += 2; continue; }
      if ('+-*/%<>=!&|?:;,.(){}[]'.includes(c)) { toks.push({ k: 'op', v: c, line }); i++; continue; }
      throw new JavaError("unexpected character '" + c + "'", line);
    }
    return toks;
  }

  /* ------------------------------------------------------------------- parser */
  const PREC = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];

  class Parser {
    constructor(toks) { this.t = toks; this.p = 0; }
    peek(o = 0) { return this.t[this.p + o] || { k: 'eof', v: '<end of file>', line: (this.t[this.t.length - 1] || { line: 1 }).line }; }
    next() { const t = this.peek(); this.p++; return t; }
    is(v, o = 0) { const t = this.peek(o); return (t.k === 'op' || t.k === 'id') && t.v === v; }
    eat(v) { return this.is(v) ? this.next() : null; }
    expect(v) {
      if (!this.is(v)) { const t = this.peek(); throw new JavaError("expected '" + v + "' but found '" + t.v + "'", t.line); }
      return this.next();
    }
    ident() {
      const t = this.peek();
      if (t.k !== 'id') throw new JavaError("expected a name but found '" + t.v + "'", t.line);
      this.p++; return t.v;
    }

    parseProgram() {
      const methods = {}, stmts = [];
      while (this.peek().k !== 'eof') {
        if (this.is('import') || this.is('package')) { while (!this.is(';') && this.peek().k !== 'eof') this.next(); this.next(); continue; }
        if (this.peek(this.modsAhead()).v === 'class') { this.parseClass(methods); continue; }
        if (this.isMethodStart()) { const m = this.parseMethod(); methods[m.name] = m; continue; }
        stmts.push(this.parseStatement());
      }
      return { methods, stmts };
    }
    modsAhead() { let o = 0; while (this.peek(o).k === 'id' && MODS.includes(this.peek(o).v)) o++; return o; }
    isMethodStart() {
      const o = this.modsAhead(), t = this.peek(o);
      if (t.k !== 'id' || KEYWORDS.has(t.v)) return false;
      let q = o + 1; while (this.is('[', q) && this.is(']', q + 1)) q += 2;
      return this.peek(q).k === 'id' && this.is('(', q + 1);
    }
    parseClass(methods) {
      this.p += this.modsAhead(); this.expect('class'); this.ident(); this.expect('{');
      while (!this.is('}')) {
        if (this.peek().k === 'eof') throw new JavaError("missing '}' at the end of the class", this.peek().line);
        if (this.isMethodStart()) { const m = this.parseMethod(); methods[m.name] = m; }
        else throw new JavaError('fields and nested classes are not supported yet. Declare variables inside methods', this.peek().line);
      }
      this.expect('}');
    }
    parseType() {
      const t = this.peek();
      let ty = this.ident();
      if (this.is('<')) throw new JavaError('generics (like List<String>) are not supported yet', t.line);
      while (this.is('[') && this.is(']', 1)) { this.p += 2; ty += '[]'; }
      return ty;
    }
    parseMethod() {
      this.p += this.modsAhead();
      const line = this.peek().line, ret = this.parseType(), name = this.ident();
      this.expect('(');
      const params = [];
      if (!this.is(')')) do { this.eat('final'); const type = this.parseType(); params.push({ type, name: this.ident() }); } while (this.eat(','));
      this.expect(')');
      return { name, params, ret, line, body: this.parseBlock() };
    }
    parseBlock() {
      const line = this.expect('{').line, stmts = [];
      while (!this.is('}')) {
        if (this.peek().k === 'eof') throw new JavaError("missing '}' to close the block that starts here", line);
        stmts.push(this.parseStatement());
      }
      this.expect('}');
      return { k: 'block', stmts, line };
    }
    isDeclStart() {
      let o = 0; if (this.is('final')) o++;
      const t = this.peek(o);
      if (t.k !== 'id' || KEYWORDS.has(t.v)) return false;
      let q = o + 1; while (this.is('[', q) && this.is(']', q + 1)) q += 2;
      return this.peek(q).k === 'id' && !KEYWORDS.has(this.peek(q).v);
    }
    parseDecl() {
      this.eat('final');
      const line = this.peek().line, type = this.parseType(), decls = [];
      do {
        const name = this.ident(); let ty = type;
        while (this.is('[') && this.is(']', 1)) { this.p += 2; ty += '[]'; }
        let init = null;
        if (this.eat('=')) init = this.is('{') ? this.parseArrayLit() : this.parseExpr();
        decls.push({ name, type: ty, init });
      } while (this.eat(','));
      return { k: 'decl', decls, line };
    }
    parseArrayLit() {
      const line = this.expect('{').line, elems = [];
      while (!this.is('}')) { elems.push(this.parseExpr()); if (!this.eat(',')) break; }
      this.expect('}');
      return { k: 'arrlit', elems, line };
    }
    parseStatement() {
      const t = this.peek();
      if (this.is('{')) return this.parseBlock();
      if (this.is(';')) { this.next(); return { k: 'empty', line: t.line }; }
      if (t.k === 'id') {
        switch (t.v) {
          case 'if': {
            this.next(); this.expect('('); const cond = this.parseExpr(); this.expect(')');
            const then = this.parseStatement(); let els = null;
            if (this.eat('else')) els = this.parseStatement();
            return { k: 'if', cond, then, els, line: t.line };
          }
          case 'while': {
            this.next(); this.expect('('); const cond = this.parseExpr(); this.expect(')');
            return { k: 'while', cond, body: this.parseStatement(), line: t.line };
          }
          case 'do': {
            this.next(); const body = this.parseStatement(); this.expect('while'); this.expect('(');
            const cond = this.parseExpr(); this.expect(')'); this.expect(';');
            return { k: 'do', cond, body, line: t.line };
          }
          case 'for': return this.parseFor();
          case 'return': {
            this.next(); let e = null; if (!this.is(';')) e = this.parseExpr(); this.expect(';');
            return { k: 'return', e, line: t.line };
          }
          case 'break': case 'continue': this.next(); this.expect(';'); return { k: t.v, line: t.line };
          case 'else': throw new JavaError("'else' without a matching 'if'", t.line);
        }
        if (this.isDeclStart()) { const d = this.parseDecl(); this.expect(';'); return d; }
      }
      const e = this.parseExpr(); this.expect(';');
      return { k: 'expr', e, line: t.line };
    }
    parseFor() {
      const line = this.next().line; this.expect('(');
      let init = null;
      if (this.isDeclStart()) {
        const save = this.p; this.eat('final');
        const type = this.parseType(), name = this.ident();
        if (this.eat(':')) {
          const iter = this.parseExpr(); this.expect(')');
          return { k: 'foreach', type, name, iter, body: this.parseStatement(), line };
        }
        this.p = save; init = this.parseDecl();
      } else if (!this.is(';')) init = { k: 'expr', e: this.parseExpr(), line };
      this.expect(';');
      const cond = this.is(';') ? null : this.parseExpr(); this.expect(';');
      const update = [];
      if (!this.is(')')) do { update.push(this.parseExpr()); } while (this.eat(','));
      this.expect(')');
      return { k: 'for', init, cond, update, body: this.parseStatement(), line };
    }

    parseExpr() { return this.parseAssign(); }
    parseAssign() {
      const left = this.parseTernary(), t = this.peek();
      if (t.k === 'op' && ['=', '+=', '-=', '*=', '/=', '%='].includes(t.v)) {
        if (left.k !== 'name' && left.k !== 'index') throw new JavaError('the left side of an assignment must be a variable or an array element', t.line);
        this.next();
        return { k: 'assign', op: t.v, target: left, value: this.parseAssign(), line: t.line };
      }
      return left;
    }
    parseTernary() {
      const c = this.parseBin(0);
      if (this.is('?')) {
        const q = this.next(), a = this.parseAssign(); this.expect(':');
        return { k: 'cond', c, a, b: this.parseAssign(), line: q.line };
      }
      return c;
    }
    parseBin(lvl) {
      if (lvl >= PREC.length) return this.parseUnary();
      let l = this.parseBin(lvl + 1);
      while (this.peek().k === 'op' && PREC[lvl].includes(this.peek().v)) {
        const o = this.next();
        l = { k: 'bin', op: o.v, l, r: this.parseBin(lvl + 1), line: o.line };
      }
      return l;
    }
    parseUnary() {
      const t = this.peek();
      if (t.k === 'op') {
        if (t.v === '!' || t.v === '-' || t.v === '+') { this.next(); return { k: 'un', op: t.v, e: this.parseUnary(), line: t.line }; }
        if (t.v === '++' || t.v === '--') { this.next(); return { k: 'incdec', op: t.v, prefix: true, target: this.parseUnary(), line: t.line }; }
        if (t.v === '(' && this.peek(1).k === 'id' && CAST_TYPES.includes(this.peek(1).v) && this.is(')', 2)) {
          this.next(); const type = this.next().v; this.next();
          return { k: 'cast', type, e: this.parseUnary(), line: t.line };
        }
      }
      return this.parsePostfix();
    }
    parsePostfix() {
      let e = this.parsePrimary();
      for (;;) {
        const t = this.peek();
        if (t.k !== 'op') break;
        if (t.v === '[') { this.next(); const idx = this.parseExpr(); this.expect(']'); e = { k: 'index', arr: e, idx, line: t.line }; }
        else if (t.v === '.') { this.next(); e = { k: 'field', obj: e, name: this.ident(), line: t.line }; }
        else if (t.v === '(') {
          this.next(); const args = [];
          if (!this.is(')')) do { args.push(this.parseExpr()); } while (this.eat(','));
          this.expect(')'); e = { k: 'call', callee: e, args, line: t.line };
        } else if (t.v === '++' || t.v === '--') { this.next(); e = { k: 'incdec', op: t.v, prefix: false, target: e, line: t.line }; }
        else break;
      }
      return e;
    }
    parsePrimary() {
      const t = this.next();
      switch (t.k) {
        case 'num': {
          const isD = t.v.includes('.') || t.dbl, n = Number(t.v);
          if (isD) return { k: 'lit', val: { t: 'double', v: n }, line: t.line };
          if (t.long) return { k: 'lit', val: { t: 'long', v: n }, line: t.line };
          if (n > 2147483647) throw new JavaError('integer number too large: ' + t.v + ' (add an L for a long)', t.line);
          return { k: 'lit', val: { t: 'int', v: n }, line: t.line };
        }
        case 'str': return { k: 'lit', val: { t: 'String', v: t.v }, line: t.line };
        case 'chr': return { k: 'lit', val: { t: 'char', v: t.v }, line: t.line };
        case 'op':
          if (t.v === '(') { const e = this.parseExpr(); this.expect(')'); return e; }
          break;
        case 'id':
          if (t.v === 'true' || t.v === 'false') return { k: 'lit', val: { t: 'boolean', v: t.v === 'true' }, line: t.line };
          if (t.v === 'null') return { k: 'lit', val: { t: 'null' }, line: t.line };
          if (t.v === 'new') {
            const ty = this.ident();
            if (!this.is('[')) throw new JavaError("'new " + ty + "(...)' is not supported yet. CodeReel handles variables, loops, methods and arrays", t.line);
            this.next();
            if (this.is(']')) { this.next(); return { k: 'newarr', et: ty, elems: this.parseArrayLit().elems, line: t.line }; }
            const size = this.parseExpr(); this.expect(']');
            if (this.is('[')) throw new JavaError('2-D arrays are not supported yet', t.line);
            return { k: 'newarr', et: ty, size, line: t.line };
          }
          if (KEYWORDS.has(t.v)) throw new JavaError("unexpected '" + t.v + "'", t.line);
          return { k: 'name', name: t.v, line: t.line };
      }
      throw new JavaError("unexpected '" + t.v + "'", t.line);
    }
  }

  /* ------------------------------------------------------------ value helpers */
  const isNum = v => v.t === 'int' || v.t === 'long' || v.t === 'double' || v.t === 'char';
  const num = v => (v.t === 'char' ? v.v.codePointAt(0) : v.v);
  function fmtD(x) {
    if (Number.isNaN(x)) return 'NaN';
    if (!Number.isFinite(x)) return x > 0 ? 'Infinity' : '-Infinity';
    return Number.isInteger(x) && Math.abs(x) < 1e7 ? x.toFixed(1) : String(x);
  }
  function show(v) {
    switch (v.t) {
      case 'int': case 'long': case 'boolean': return String(v.v);
      case 'double': return fmtD(v.v);
      case 'char': return "'" + v.v + "'";
      case 'String': return '"' + v.v + '"';
      case 'null': return 'null';
      case 'undef': return '?';
      case 'array': return '[' + v.v.map(show).join(', ') + ']';
    }
    return '?';
  }
  function str(v) {
    switch (v.t) {
      case 'double': return fmtD(v.v);
      case 'null': return 'null';
      case 'array': return v.et + '[]@' + (v.id || 1).toString(16).padStart(6, '0');
      default: return String(v.v);
    }
  }
  const tname = v => (v.t === 'array' ? v.et + '[]' : v.t);
  function defaultFor(et) {
    switch (et) {
      case 'int': case 'short': case 'byte': return { t: 'int', v: 0 };
      case 'long': return { t: 'long', v: 0 };
      case 'double': case 'float': return { t: 'double', v: 0 };
      case 'boolean': return { t: 'boolean', v: false };
      case 'char': return { t: 'char', v: '\0' };
      default: return { t: 'null' };
    }
  }
  function coerce(type, val, line, cast) {
    if (val.t === 'undef') throw new JavaError('this variable might not have been initialized', line);
    switch (type) {
      case 'var': return val;
      case 'int': case 'short': case 'byte':
        if (val.t === 'int') return val;
        if (val.t === 'char') return { t: 'int', v: num(val) };
        if (cast && (val.t === 'double' || val.t === 'long')) return { t: 'int', v: Math.trunc(val.v) | 0 };
        if (val.t === 'double' || val.t === 'long') throw new JavaError('incompatible types: possible lossy conversion from ' + val.t + ' to int', line);
        break;
      case 'long':
        if (val.t === 'int' || val.t === 'long' || val.t === 'char') return { t: 'long', v: num(val) };
        if (cast && val.t === 'double') return { t: 'long', v: Math.trunc(val.v) };
        if (val.t === 'double') throw new JavaError('incompatible types: possible lossy conversion from double to long', line);
        break;
      case 'double': case 'float':
        if (isNum(val)) return { t: 'double', v: num(val) };
        break;
      case 'boolean': if (val.t === 'boolean') return val; break;
      case 'char':
        if (val.t === 'char') return val;
        if (val.t === 'int' && (cast || (val.v >= 0 && val.v < 65536))) return { t: 'char', v: String.fromCodePoint(val.v & 0xffff) };
        break;
      case 'String': if (val.t === 'String' || val.t === 'null') return val; break;
      default:
        if (type.endsWith('[]') && (val.t === 'null' || (val.t === 'array' && val.et + '[]' === type))) return val;
    }
    throw new JavaError('incompatible types: ' + tname(val) + ' cannot be converted to ' + type, line);
  }
  function arith(op, a, b, line) {
    if (op === '+' && (a.t === 'String' || b.t === 'String')) return { t: 'String', v: str(a) + str(b) };
    if (!isNum(a) || !isNum(b)) throw new JavaError("bad operand types for operator '" + op + "': " + tname(a) + " and " + tname(b), line);
    const x = num(a), y = num(b), dbl = a.t === 'double' || b.t === 'double', lng = a.t === 'long' || b.t === 'long';
    let r;
    switch (op) {
      case '+': r = x + y; break;
      case '-': r = x - y; break;
      case '*': r = (dbl || lng) ? x * y : Math.imul(x, y); break;
      case '/':
        if (!dbl && y === 0) throw new JavaError('ArithmeticException: / by zero', line);
        r = dbl ? x / y : Math.trunc(x / y); break;
      case '%':
        if (!dbl && y === 0) throw new JavaError('ArithmeticException: / by zero', line);
        r = x % y; break;
    }
    if (dbl) return { t: 'double', v: r };
    return lng ? { t: 'long', v: r } : { t: 'int', v: r | 0 };
  }
  function equal(a, b) {
    if (isNum(a) && isNum(b)) return num(a) === num(b);
    if (a.t !== b.t) return false;
    if (a.t === 'null') return true;
    if (a.t === 'array') return a === b;
    return a.v === b.v;
  }

  /* -------------------------------------------------------------- unparse (for notes) */
  function un(e, top) {
    switch (e.k) {
      case 'lit': return show(e.val);
      case 'name': return e.name;
      case 'bin': { const s = un(e.l) + ' ' + e.op + ' ' + un(e.r); return top ? s : '(' + s + ')'; }
      case 'un': return e.op + un(e.e);
      case 'cast': return '(' + e.type + ') ' + un(e.e);
      case 'cond': return un(e.c) + ' ? ' + un(e.a) + ' : ' + un(e.b);
      case 'index': return un(e.arr) + '[' + un(e.idx, true) + ']';
      case 'field': return un(e.obj) + '.' + e.name;
      case 'call': return un(e.callee) + '(' + e.args.map(a => un(a, true)).join(', ') + ')';
      case 'incdec': return e.prefix ? e.op + un(e.target) : un(e.target) + e.op;
      case 'assign': return un(e.target) + ' ' + e.op + ' ' + un(e.value, true);
      case 'newarr': return 'new ' + e.et + '[' + (e.size ? un(e.size, true) : '...') + ']';
    }
    return '...';
  }

  /* ---------------------------------------------------------------- interpreter */
  function qualName(e) {
    if (e.k === 'name') return e.name;
    if (e.k === 'field') { const q = qualName(e.obj); return q ? q + '.' + e.name : null; }
    return null;
  }
  function javaFormat(fmt, args, line) {
    let ai = 0;
    return fmt.replace(/%(-?\d*)(?:\.(\d+))?([dsfcbn%])/g, (m, w, p, c) => {
      if (c === 'n') return '\n';
      if (c === '%') return '%';
      if (ai >= args.length) throw new JavaError('MissingFormatArgumentException: ' + m, line);
      const a = args[ai++]; let s;
      if (c === 'd') s = String(num(a));
      else if (c === 'f') s = num(a).toFixed(p === undefined ? 6 : Number(p));
      else s = str(a);
      const width = Math.abs(Number(w) || 0);
      return w && w.startsWith('-') ? s.padEnd(width) : s.padStart(width);
    });
  }

  function run(src, opts) {
    const maxSteps = (opts && opts.maxSteps) || 4000;
    let prog;
    try { prog = new Parser(tokenize(src)).parseProgram(); }
    catch (e) {
      if (e instanceof JavaError) return { ok: false, error: { message: e.message, line: e.line }, steps: [], output: '' };
      throw e;
    }

    const steps = [], frames = [];
    let out = '', count = 0, pending = { note: null, changed: null }, arrId = 0;

    const snapshot = () => frames.map(f => ({
      name: f.name,
      line: f.line,
      vars: [].concat(...f.scopes.map(s => [...s.values()].map(v => ({
        name: v.name, type: v.type, val: show(v.val),
        arr: v.val.t === 'array' ? v.val.v.map(show) : null
      }))))
    }));
    function record(line, note, changed, error) {
      if (!error && ++count > maxSteps) throw new JavaError('Stopped after ' + maxSteps + ' steps. Is there an infinite loop?', line);
      if (frames.length) frames[frames.length - 1].line = line;
      steps.push({
        line, error: !!error,
        note: note || pending.note || 'run this line',
        changed: changed || pending.changed || null,
        frames: snapshot(), out
      });
      pending = { note: null, changed: null };
    }
    const top = () => frames[frames.length - 1];
    function findVar(name) {
      const f = top();
      for (let i = f.scopes.length - 1; i >= 0; i--) { const v = f.scopes[i].get(name); if (v) return v; }
      return null;
    }
    function lookup(name, line) {
      const v = findVar(name);
      if (!v) throw new JavaError("cannot find symbol: variable '" + name + "'", line);
      return v;
    }
    function declare(name, type, val, line) {
      if (findVar(name)) throw new JavaError("variable '" + name + "' is already defined", line);
      top().scopes[top().scopes.length - 1].set(name, { name, type, val });
    }
    function makeArray(et, elems) { return { t: 'array', et, v: elems, id: 0x1b6d3586 + 7919 * (++arrId) }; }
    function rootName(e) { return e.k === 'name' ? e.name : e.k === 'index' ? rootName(e.arr) : null; }

    function evalE(e) {
      switch (e.k) {
        case 'lit': return e.val;
        case 'name': {
          const v = lookup(e.name, e.line);
          if (v.val.t === 'undef') throw new JavaError("variable '" + e.name + "' might not have been initialized", e.line);
          return v.val;
        }
        case 'un': {
          const v = evalE(e.e);
          if (e.op === '!') { if (v.t !== 'boolean') throw new JavaError("bad operand type for '!'", e.line); return { t: 'boolean', v: !v.v }; }
          if (!isNum(v)) throw new JavaError("bad operand type for '" + e.op + "'", e.line);
          const n = e.op === '-' ? -num(v) : num(v);
          return v.t === 'double' ? { t: 'double', v: n } : v.t === 'long' ? { t: 'long', v: n } : { t: 'int', v: n | 0 };
        }
        case 'bin': {
          if (e.op === '&&' || e.op === '||') {
            const a = evalE(e.l);
            if (a.t !== 'boolean') throw new JavaError("bad operand types for '" + e.op + "'", e.line);
            if (e.op === '&&' ? !a.v : a.v) return a;
            const b = evalE(e.r);
            if (b.t !== 'boolean') throw new JavaError("bad operand types for '" + e.op + "'", e.line);
            return b;
          }
          const a = evalE(e.l), b = evalE(e.r);
          switch (e.op) {
            case '==': return { t: 'boolean', v: equal(a, b) };
            case '!=': return { t: 'boolean', v: !equal(a, b) };
            case '<': case '>': case '<=': case '>=': {
              if (!isNum(a) || !isNum(b)) throw new JavaError("bad operand types for '" + e.op + "': " + tname(a) + " and " + tname(b), e.line);
              const x = num(a), y = num(b);
              return { t: 'boolean', v: e.op === '<' ? x < y : e.op === '>' ? x > y : e.op === '<=' ? x <= y : x >= y };
            }
          }
          return arith(e.op, a, b, e.line);
        }
        case 'cond': {
          const c = evalE(e.c);
          if (c.t !== 'boolean') throw new JavaError('the condition of ?: must be a boolean', e.line);
          return evalE(c.v ? e.a : e.b);
        }
        case 'cast': return coerce(e.type, evalE(e.e), e.line, true);
        case 'index': {
          const a = evalE(e.arr), i = evalE(e.idx);
          return a.v[checkIndex(a, i, e.line)];
        }
        case 'field': return evalField(e);
        case 'assign': return evalAssign(e);
        case 'incdec': return evalIncDec(e);
        case 'newarr': {
          if (e.elems) return makeArray(e.et, e.elems.map(x => coerce(e.et, evalE(x), e.line)));
          const n = evalE(e.size);
          if (n.t !== 'int') throw new JavaError('the array size must be an int', e.line);
          if (n.v < 0) throw new JavaError('NegativeArraySizeException: ' + n.v, e.line);
          if (n.v > 10000) throw new JavaError('CodeReel arrays are limited to 10,000 elements', e.line);
          return makeArray(e.et, Array.from({ length: n.v }, () => defaultFor(e.et)));
        }
        case 'call': return evalCall(e);
      }
      throw new JavaError('unsupported expression', e.line);
    }
    function checkIndex(a, i, line) {
      if (a.t === 'null') throw new JavaError('NullPointerException: the array is null', line);
      if (a.t !== 'array') throw new JavaError('array required, but ' + tname(a) + ' found', line);
      if (i.t !== 'int' && i.t !== 'char') throw new JavaError('the array index must be an int', line);
      const n = num(i);
      if (n < 0 || n >= a.v.length) throw new JavaError('ArrayIndexOutOfBoundsException: Index ' + n + ' out of bounds for length ' + a.v.length, line);
      return n;
    }
    function evalField(e) {
      const q = qualName(e);
      if (e.obj.k === 'name' && !findVar(e.obj.name)) {
        const statics = { 'Math.PI': { t: 'double', v: Math.PI }, 'Math.E': { t: 'double', v: Math.E },
          'Integer.MAX_VALUE': { t: 'int', v: 2147483647 }, 'Integer.MIN_VALUE': { t: 'int', v: -2147483648 } };
        if (statics[q]) return statics[q];
        throw new JavaError("cannot find symbol: '" + q + "'", e.line);
      }
      const o = evalE(e.obj);
      if (e.name === 'length' && o.t === 'array') return { t: 'int', v: o.v.length };
      if (o.t === 'null') throw new JavaError('NullPointerException', e.line);
      throw new JavaError("cannot find symbol: field '" + e.name + "'", e.line);
    }
    function evalAssign(e) {
      const rhs = evalE(e.value), t = e.target;
      if (t.k === 'name') {
        const v = lookup(t.name, e.line);
        let nv;
        if (e.op === '=') nv = coerce(v.type, rhs, e.line);
        else {
          if (v.val.t === 'undef') throw new JavaError("variable '" + t.name + "' might not have been initialized", e.line);
          nv = coerce(v.type, arith(e.op[0], v.val, rhs, e.line), e.line, true);
        }
        v.val = nv;
        pending = { note: t.name + ' ' + (e.op === '=' ? '=' : e.op) + ' ' + show(e.op === '=' ? nv : rhs) + (e.op === '=' ? '' : '  →  ' + show(nv)), changed: { name: t.name, idx: null } };
        return nv;
      }
      const a = evalE(t.arr), i = evalE(t.idx), n = checkIndex(a, i, e.line);
      let nv;
      if (e.op === '=') nv = coerce(a.et, rhs, e.line);
      else nv = coerce(a.et, arith(e.op[0], a.v[n], rhs, e.line), e.line, true);
      a.v[n] = nv;
      pending = { note: un(t) + ' = ' + show(nv), changed: { name: rootName(t), idx: n } };
      return nv;
    }
    function evalIncDec(e) {
      const t = e.target, d = e.op === '++' ? 1 : -1;
      const step = cur => {
        if (!isNum(cur)) throw new JavaError("bad operand type for '" + e.op + "'", e.line);
        return coerce(cur.t === 'char' ? 'char' : cur.t, arith('+', cur, { t: 'int', v: d }, e.line), e.line, true);
      };
      if (t.k === 'name') {
        const v = lookup(t.name, e.line), old = v.val;
        if (old.t === 'undef') throw new JavaError("variable '" + t.name + "' might not have been initialized", e.line);
        v.val = step(old);
        pending = { note: t.name + e.op + '  →  ' + show(v.val), changed: { name: t.name, idx: null } };
        return e.prefix ? v.val : old;
      }
      if (t.k !== 'index') throw new JavaError('++/-- needs a variable or array element', e.line);
      const a = evalE(t.arr), n = checkIndex(a, evalE(t.idx), e.line), old = a.v[n];
      a.v[n] = step(old);
      pending = { note: un(t) + e.op + '  →  ' + show(a.v[n]), changed: { name: rootName(t), idx: n } };
      return e.prefix ? a.v[n] : old;
    }

    function evalCall(e) {
      const args = e.args.map(evalE), c = e.callee;
      if (c.k === 'name') {
        const m = prog.methods[c.name];
        if (!m) throw new JavaError("cannot find symbol: method '" + c.name + "'", e.line);
        return callUser(m, args, e.line);
      }
      if (c.k !== 'field') throw new JavaError('this kind of call is not supported yet', e.line);
      const q = qualName(c.obj);
      if (q && !findVar(q.split('.')[0])) return callStatic(q + '.' + c.name, args, e.line);
      return callInstance(evalE(c.obj), c.name, args, e.line);
    }
    function callStatic(name, a, line) {
      const arg = i => { if (a[i] === undefined) throw new JavaError(name + ' needs more arguments', line); return a[i]; };
      switch (name) {
        case 'System.out.println': out += (a.length ? str(a[0]) : '') + '\n'; pending = { note: 'print  ' + (a.length ? show(a[0]) : '(empty line)'), changed: null }; return { t: 'void' };
        case 'System.out.print': out += str(arg(0)); pending = { note: 'print  ' + show(a[0]), changed: null }; return { t: 'void' };
        case 'System.out.printf': case 'System.out.format': {
          const s = javaFormat(str(arg(0)), a.slice(1), line); out += s;
          pending = { note: 'print  ' + show({ t: 'String', v: s.replace(/\n$/, '') }), changed: null }; return { t: 'void' };
        }
        case 'Math.abs': { const x = arg(0); return x.t === 'double' ? { t: 'double', v: Math.abs(x.v) } : { t: x.t === 'long' ? 'long' : 'int', v: Math.abs(num(x)) }; }
        case 'Math.max': case 'Math.min': {
          const x = arg(0), y = arg(1), r = name === 'Math.max' ? Math.max(num(x), num(y)) : Math.min(num(x), num(y));
          return x.t === 'double' || y.t === 'double' ? { t: 'double', v: r } : { t: x.t === 'long' || y.t === 'long' ? 'long' : 'int', v: r };
        }
        case 'Math.pow': return { t: 'double', v: Math.pow(num(arg(0)), num(arg(1))) };
        case 'Math.sqrt': return { t: 'double', v: Math.sqrt(num(arg(0))) };
        case 'Math.floor': return { t: 'double', v: Math.floor(num(arg(0))) };
        case 'Math.ceil': return { t: 'double', v: Math.ceil(num(arg(0))) };
        case 'Math.round': return { t: 'long', v: Math.round(num(arg(0))) };
        case 'Integer.parseInt': case 'Integer.valueOf': {
          const s = arg(0);
          if (s.t !== 'String' || !/^[-+]?\d+$/.test(s.v.trim() === s.v ? s.v : 'x')) throw new JavaError('NumberFormatException: For input string: ' + show(s), line);
          return { t: 'int', v: parseInt(s.v, 10) | 0 };
        }
        case 'String.valueOf': return { t: 'String', v: str(arg(0)) };
        case 'Arrays.toString': { const x = arg(0); if (x.t === 'null') return { t: 'String', v: 'null' }; return { t: 'String', v: '[' + x.v.map(str).join(', ') + ']' }; }
        case 'Arrays.sort': {
          const x = arg(0);
          if (x.t !== 'array') throw new JavaError('Arrays.sort needs an array', line);
          x.v.sort((p, q) => (p.t === 'String' ? (p.v < q.v ? -1 : p.v > q.v ? 1 : 0) : num(p) - num(q)));
          pending = { note: 'sort the array  →  ' + show(x), changed: null }; return { t: 'void' };
        }
      }
      throw new JavaError("'" + name + "' is not supported in CodeReel yet", line);
    }
    function callInstance(o, name, a, line) {
      if (o.t === 'null') throw new JavaError('NullPointerException: cannot call ' + name + '() on null', line);
      if (o.t !== 'String') throw new JavaError("cannot call '" + name + "' on a " + tname(o), line);
      const s = o.v, S = v => ({ t: 'String', v }), I = v => ({ t: 'int', v }), B = v => ({ t: 'boolean', v });
      switch (name) {
        case 'length': return I(s.length);
        case 'isEmpty': return B(s.length === 0);
        case 'charAt': {
          const i = num(a[0]);
          if (i < 0 || i >= s.length) throw new JavaError('StringIndexOutOfBoundsException: index ' + i + ', length ' + s.length, line);
          return { t: 'char', v: s[i] };
        }
        case 'substring': {
          const b = num(a[0]), en = a[1] ? num(a[1]) : s.length;
          if (b < 0 || en > s.length || b > en) throw new JavaError('StringIndexOutOfBoundsException: begin ' + b + ', end ' + en + ', length ' + s.length, line);
          return S(s.slice(b, en));
        }
        case 'equals': return B(a[0].t === 'String' && a[0].v === s);
        case 'equalsIgnoreCase': return B(a[0].t === 'String' && a[0].v.toLowerCase() === s.toLowerCase());
        case 'toUpperCase': return S(s.toUpperCase());
        case 'toLowerCase': return S(s.toLowerCase());
        case 'trim': return S(s.trim());
        case 'contains': return B(s.includes(str(a[0])));
        case 'startsWith': return B(s.startsWith(str(a[0])));
        case 'endsWith': return B(s.endsWith(str(a[0])));
        case 'indexOf': return I(s.indexOf(str(a[0])));
        case 'concat': return S(s + str(a[0]));
        case 'repeat': return S(s.repeat(Math.max(0, num(a[0]))));
        case 'replace': return S(s.split(str(a[0])).join(str(a[1])));
        case 'toCharArray': return makeArray('char', [...s].map(ch => ({ t: 'char', v: ch })));
      }
      throw new JavaError("String method '" + name + "()' is not supported in CodeReel yet", line);
    }

    function callUser(m, args, line) {
      if (args.length !== m.params.length) throw new JavaError(m.name + ' needs ' + m.params.length + ' argument(s) but got ' + args.length, line);
      if (frames.length >= 60) throw new JavaError('StackOverflowError: the recursion is too deep (is there a base case?)', line);
      const f = { name: m.name, scopes: [new Map()], line: m.line, m };
      m.params.forEach((p, i) => f.scopes[0].set(p.name, { name: p.name, type: p.type, val: coerce(p.type, args[i], line) }));
      frames.push(f);
      record(m.line, 'call  ' + m.name + '(' + args.map(show).join(', ') + ')', null);
      const r = execBlock(m.body.stmts);
      let val = { t: 'void' };
      if (r && r.sig === 'return' && r.val) val = coerce(m.ret, r.val, line);
      else if (m.ret !== 'void') throw new JavaError("missing return statement in '" + m.name + "'", m.line);
      frames.pop();
      return val;
    }

    function execBlock(stmts) {
      top().scopes.push(new Map());
      for (const s of stmts) { const r = exec(s); if (r) { top().scopes.pop(); return r; } }
      top().scopes.pop();
      return null;
    }
    function execScoped(s) { return s.k === 'block' ? execBlock(s.stmts) : execBlock([s]); }
    function cond(e, label, line) {
      const c = evalE(e);
      if (c.t !== 'boolean') throw new JavaError('the condition must be true or false, not ' + tname(c), line);
      record(line, label + '  ' + un(e, true) + '  →  ' + c.v);
      return c.v;
    }

    function exec(s) {
      switch (s.k) {
        case 'block': return execBlock(s.stmts);
        case 'empty': return null;
        case 'decl':
          for (const d of s.decls) {
            let type = d.type, val;
            if (!d.init) val = { t: 'undef' };
            else if (d.init.k === 'arrlit') {
              if (!type.endsWith('[]')) throw new JavaError('an array initializer needs an array type like int[]', s.line);
              const et = type.slice(0, -2);
              val = makeArray(et, d.init.elems.map(x => coerce(et, evalE(x), s.line)));
            } else val = coerce(type, evalE(d.init), s.line);
            if (type === 'var') type = val.t === 'array' ? val.et + '[]' : val.t;
            declare(d.name, type, val, s.line);
            record(s.line, 'declare  ' + type + ' ' + d.name + (d.init ? ' = ' + show(val) : ''), { name: d.name, idx: null });
          }
          return null;
        case 'expr': {
          const e = s.e;
          evalE(e);
          if (!pending.note) pending.note = un(e, true);
          record(s.line);
          return null;
        }
        case 'if': {
          const c = cond(s.cond, 'if', s.line);
          if (c) return execScoped(s.then);
          return s.els ? execScoped(s.els) : null;
        }
        case 'while':
          while (cond(s.cond, 'while', s.line)) {
            const r = execScoped(s.body);
            if (r && r.sig === 'break') break;
            if (r && r.sig === 'return') return r;
          }
          return null;
        case 'do':
          do {
            const r = execScoped(s.body);
            if (r && r.sig === 'break') break;
            if (r && r.sig === 'return') return r;
          } while (cond(s.cond, 'do-while', s.line));
          return null;
        case 'for': {
          top().scopes.push(new Map());
          if (s.init) exec(s.init);
          for (;;) {
            if (s.cond && !cond(s.cond, 'for', s.line)) break;
            const r = execScoped(s.body);
            if (r && r.sig === 'break') break;
            if (r && r.sig === 'return') { top().scopes.pop(); return r; }
            for (const u of s.update) {
              evalE(u);
              record(s.line, 'update  ' + (pending.note || un(u, true)));
            }
          }
          top().scopes.pop();
          return null;
        }
        case 'foreach': {
          const arr = evalE(s.iter);
          if (arr.t !== 'array') throw new JavaError('for-each works on arrays here', s.line);
          top().scopes.push(new Map());
          let first = true;
          for (const el of arr.v.slice()) {
            const val = coerce(s.type === 'var' ? arr.et : s.type, el, s.line);
            if (first) { declare(s.name, s.type === 'var' ? arr.et : s.type, val, s.line); first = false; }
            else lookup(s.name, s.line).val = val;
            record(s.line, 'for each  ' + s.name + ' = ' + show(val), { name: s.name, idx: null });
            const r = execScoped(s.body);
            if (r && r.sig === 'break') break;
            if (r && r.sig === 'return') { top().scopes.pop(); return r; }
          }
          top().scopes.pop();
          return null;
        }
        case 'return': {
          const val = s.e ? evalE(s.e) : null;
          record(s.line, 'return' + (val ? '  ' + show(val) : ''));
          return { sig: 'return', val };
        }
        case 'break': record(s.line, 'break out of the loop'); return { sig: 'break' };
        case 'continue': record(s.line, 'continue to the next round'); return { sig: 'continue' };
      }
      throw new JavaError('unsupported statement', s.line);
    }

    try {
      const main = prog.methods.main;
      if (main) {
        record(0, 'program starts');
        frames.length = 0;
        callUserMain(main);
      } else {
        frames.push({ name: 'main', scopes: [new Map()], line: 1 });
        record(0, 'program starts');
        for (const s of prog.stmts) { if (exec(s)) break; }
        frames.pop();
      }
      record(0, 'program finished');
    } catch (e) {
      if (!(e instanceof JavaError)) throw e;
      if (!frames.length) frames.push({ name: 'main', scopes: [new Map()], line: e.line });
      record(e.line, e.message, null, true);
      return { ok: false, error: { message: e.message, line: e.line }, steps, output: out };
    }
    return { ok: true, steps, output: out };

    function callUserMain(m) {
      const f = { name: 'main', scopes: [new Map()], line: m.line, m };
      f.scopes[0].set('args', { name: 'args', type: 'String[]', val: makeArray('String', []) });
      frames.push(f);
      record(m.line, 'call  main(args)');
      execBlock(m.body.stmts);
      frames.pop();
    }
  }

  const api = { run, tokenize, JavaError };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CodeReel = api;
})(typeof window !== 'undefined' ? window : globalThis);
