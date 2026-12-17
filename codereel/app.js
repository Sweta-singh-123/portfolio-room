(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const editor = $('editor'), codeView = $('codeView'), errorBox = $('errorBox'), stage = $('stage');
  const consoleEl = $('console'), note = $('note'), stepCount = $('stepCount');
  const btn = { run: $('runBtn'), edit: $('editBtn'), play: $('play'), prev: $('prev'), next: $('next'), start: $('toStart'), end: $('toEnd') };
  const scrub = $('scrub'), speed = $('speed'), examples = $('examples');

  let result = null, idx = 0, timer = null, prevKeys = new Set();

  window.EXAMPLES.forEach((e, i) => { const o = document.createElement('option'); o.value = i; o.textContent = e.name; examples.appendChild(o); });
  examples.addEventListener('change', () => { editor.value = window.EXAMPLES[examples.value].code; backToEdit(); });
  editor.value = window.EXAMPLES[0].code;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function backToEdit() {
    pause(); result = null;
    editor.hidden = false; codeView.hidden = true; errorBox.hidden = true; btn.edit.hidden = true;
    stage.innerHTML = '<div class="empty">Press <b>Run ▶</b> to start.<br>Each line will play out here: the call stack, every variable and array.</div>';
    consoleEl.textContent = ''; stepCount.textContent = '';
    note.className = 'note'; note.textContent = 'Pick an example or paste your own Java, then press Run.';
    [btn.play, btn.prev, btn.next, btn.start, btn.end, scrub].forEach(b => b.disabled = true);
  }

  function runCode() {
    pause();
    const src = editor.value;
    result = window.CodeReel.run(src);
    errorBox.hidden = true;
    renderCode(src);
    editor.hidden = true; codeView.hidden = false; btn.edit.hidden = false;
    if (!result.steps.length) {
      // compile-time error: show it on the code
      errorBox.hidden = false;
      errorBox.textContent = 'Line ' + result.error.line + ': ' + result.error.message;
      markErrorLine(result.error.line);
      stage.innerHTML = '<div class="empty">Fix the error and run again.</div>';
      note.className = 'note err'; note.textContent = 'Compile error on line ' + result.error.line;
      [btn.play, btn.prev, btn.next, btn.start, btn.end, scrub].forEach(b => b.disabled = true);
      return;
    }
    scrub.max = result.steps.length - 1;
    [btn.play, btn.prev, btn.next, btn.start, btn.end, scrub].forEach(b => b.disabled = false);
    prevKeys = new Set();
    show(0);
    play();
  }

  function renderCode(src) {
    codeView.innerHTML = src.split('\n').map((l, i) =>
      '<div class="ln" data-l="' + (i + 1) + '"><span class="n">' + (i + 1) + '</span><span>' + esc(l) + ' </span></div>').join('');
  }
  function markErrorLine(n) { const el = codeView.querySelector('[data-l="' + n + '"]'); if (el) el.classList.add('err'); }

  function show(i) {
    idx = Math.max(0, Math.min(result.steps.length - 1, i));
    const s = result.steps[idx];
    scrub.value = idx;
    stepCount.textContent = 'step ' + (idx + 1) + ' / ' + result.steps.length;

    codeView.querySelectorAll('.ln.cur,.ln.err').forEach(e => e.classList.remove('cur', 'err'));
    if (s.line) {
      const el = codeView.querySelector('[data-l="' + s.line + '"]');
      if (el) { el.classList.add(s.error ? 'err' : 'cur'); el.scrollIntoView({ block: 'nearest' }); }
    }
    note.className = 'note' + (s.error ? ' err' : '');
    note.textContent = (s.error ? '💥 ' : '') + s.note;

    renderStage(s);
    consoleEl.innerHTML = esc(s.out) + '<span class="cursor"></span>';
    consoleEl.scrollTop = consoleEl.scrollHeight;
    if (idx === result.steps.length - 1) pause();
  }

  function renderStage(s) {
    const keys = new Set();
    const ch = s.changed;
    const frames = s.frames.slice().reverse(); // top of stack first
    if (!frames.length) { stage.innerHTML = '<div class="empty">The program has finished.</div>'; prevKeys = keys; return; }
    stage.innerHTML = frames.map((f, fi) => {
      const depth = s.frames.length - 1 - fi, isTop = fi === 0;
      const fk = 'f' + depth + f.name; keys.add(fk);
      const vars = f.vars.map(v => {
        const k = fk + ':' + v.name; keys.add(k);
        const isNew = !prevKeys.has(k) ? ' new' : '';
        const flash = isTop && ch && ch.name === v.name && ch.idx === null ? ' flash' : '';
        if (v.arr) {
          const cells = v.arr.map((c, ci) => '<div class="cell' + (isTop && ch && ch.name === v.name && ch.idx === ci ? ' flash' : '') + '"><div class="ci">' + ci + '</div><div class="cv">' + esc(c) + '</div></div>').join('');
          return '<div class="var arr' + isNew + '"><div class="vt">' + esc(v.type) + '</div><div class="vn">' + esc(v.name) + '</div><div class="cells">' + (cells || '<span class="muted">(empty)</span>') + '</div></div>';
        }
        return '<div class="var' + isNew + flash + '"><div class="vt">' + esc(v.type) + '</div><div class="vn">' + esc(v.name) + '</div><div class="vv">' + esc(v.val) + '</div></div>';
      }).join('');
      return '<div class="frame' + (isTop ? ' top' : '') + (!prevKeys.has(fk) ? ' new' : '') + '"><h4><span>' + esc(f.name) + '()</span><small>' + (isTop ? 'running' : 'waiting') + (f.line ? ' · line ' + f.line : '') + '</small></h4><div class="vars">' + (vars || '<span class="empty-frame">no variables yet</span>') + '</div></div>';
    }).join('');
    prevKeys = keys;
  }

  const delay = () => 1500 - speed.value * 130;
  function play() {
    if (!result) return;
    if (idx >= result.steps.length - 1) { prevKeys = new Set(); show(0); }
    pause();
    btn.play.textContent = '❚❚ Pause';
    timer = setInterval(() => { if (idx >= result.steps.length - 1) pause(); else show(idx + 1); }, delay());
  }
  function pause() { if (timer) clearInterval(timer); timer = null; btn.play.textContent = '▶ Play'; }
  const toggle = () => (timer ? pause() : play());
  const stepTo = i => { pause(); show(i); };

  btn.run.addEventListener('click', runCode);
  btn.edit.addEventListener('click', backToEdit);
  btn.play.addEventListener('click', toggle);
  btn.next.addEventListener('click', () => stepTo(idx + 1));
  btn.prev.addEventListener('click', () => stepTo(idx - 1));
  btn.start.addEventListener('click', () => { prevKeys = new Set(); stepTo(0); });
  btn.end.addEventListener('click', () => stepTo(result.steps.length - 1));
  scrub.addEventListener('input', () => stepTo(Number(scrub.value)));
  speed.addEventListener('input', () => { if (timer) play(); });
  document.addEventListener('keydown', e => {
    if (!result || !result.steps.length || e.target === editor) return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.code === 'ArrowRight') stepTo(idx + 1);
    else if (e.code === 'ArrowLeft') stepTo(idx - 1);
  });
  editor.addEventListener('keydown', e => {
    if (e.key === 'Tab') { e.preventDefault(); const s = editor.selectionStart; editor.setRangeText('    ', s, editor.selectionEnd, 'end'); }
  });
})();
