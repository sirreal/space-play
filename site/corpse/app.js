(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Exquisite Corpse', players: 'Players', parts: 'Parts', creatures: 'Creatures', timer: 'Draw time', names: 'Names',
      how: 'Draw a creature together, one part each. Every player sees only a thin strip at the bottom of the part above theirs, so nobody knows what they are joining on to. Unfold it at the end!',
      start: 'Start', player: (i) => `Player ${i}`, off: 'Off',
      passTo: 'Pass the phone to', willDraw: (part) => `You will draw the ${part}`,
      progress: (c, n, k, m) => (n > 1 ? `Creature ${c} of ${n} · part ${k} of ${m}` : `Part ${k} of ${m}`),
      tapReady: "Tap when you're ready",
      drawThe: 'Draw the', foldHint: 'The next player sees only this strip',
      hintFirst: 'Any head you like: a person, an animal, a monster. Carry the neck down into the shaded strip so the next player knows where to join.',
      hintMiddle: 'Start from the lines poking in at the top. Carry your lines down into the shaded strip.',
      hintLast: 'Start from the lines poking in at the top and finish the creature off.',
      undo: 'Undo', clear: 'Clear', eraser: 'Eraser', done: 'Done',
      revealOne: 'Everyone gather round!', revealOf: (c, n) => `Creature ${c} of ${n}`,
      unfold: 'Unfold', showAll: 'Show it all', save: 'Save picture', nextCreature: 'Next creature',
      again: 'Play again', setup: 'Change settings',
      partNames: { 3: ['head', 'body', 'legs'], 4: ['head', 'body', 'legs', 'feet'] },
      partIcons: { 3: ['🙂', '👕', '🦵'], 4: ['🙂', '👕', '🦵', '🦶'] },
      fileName: 'creature',
    },
    es: {
      title: 'Cadáver exquisito', players: 'Jugadores', parts: 'Partes', creatures: 'Criaturas', timer: 'Tiempo', names: 'Nombres',
      how: 'Dibujad una criatura entre todos, una parte cada uno. Cada jugador solo ve una franja estrecha al final de la parte de arriba, así que nadie sabe a qué está uniendo su dibujo. ¡Al final, se despliega!',
      start: 'Empezar', player: (i) => `Jugador ${i}`, off: 'No',
      passTo: 'Pasa el móvil a', willDraw: (part) => `Te toca dibujar ${part}`,
      progress: (c, n, k, m) => (n > 1 ? `Criatura ${c} de ${n} · parte ${k} de ${m}` : `Parte ${k} de ${m}`),
      tapReady: 'Toca cuando estés listo',
      drawThe: 'Dibuja', foldHint: 'El siguiente solo verá esta franja',
      hintFirst: 'La cabeza que quieras: una persona, un animal, un monstruo. Baja el cuello hasta la franja sombreada para que el siguiente sepa dónde seguir.',
      hintMiddle: 'Empieza desde las líneas que asoman arriba. Baja tus líneas hasta la franja sombreada.',
      hintLast: 'Empieza desde las líneas que asoman arriba y termina la criatura.',
      undo: 'Deshacer', clear: 'Borrar todo', eraser: 'Goma', done: 'Hecho',
      revealOne: '¡Todos a mirar!', revealOf: (c, n) => `Criatura ${c} de ${n}`,
      unfold: 'Desplegar', showAll: 'Ver todo', save: 'Guardar dibujo', nextCreature: 'Siguiente criatura',
      again: 'Otra vez', setup: 'Cambiar ajustes',
      partNames: { 3: ['la cabeza', 'el cuerpo', 'las piernas'], 4: ['la cabeza', 'el cuerpo', 'las piernas', 'los pies'] },
      partIcons: { 3: ['🙂', '👕', '🦵'], 4: ['🙂', '👕', '🦵', '🦶'] },
      fileName: 'criatura',
    },
  });

  const KEY = 'play.corpse.settings';
  const shared = (P.load('play.telephone.settings', {}) || {}).names || (P.load('play.spy.settings', {}) || {}).names || [];
  const s = Object.assign({ players: 3, parts: 3, creatures: 1, timer: 0, names: shared.slice() }, P.load(KEY, {}));
  const persist = () => P.save(KEY, s);
  const nameOf = (i) => (s.names[i] || '').trim() || P.t('player', i + 1);
  const partName = (k) => P.t('partNames')[s.parts][k];
  const capital = (x) => x.charAt(0).toUpperCase() + x.slice(1);

  const SECTIONS = ['setup', 'pass', 'draw', 'reveal'];
  function show(id) {
    for (const sec of SECTIONS) $('#' + sec).hidden = sec !== id;
    window.scrollTo(0, 0);
  }

  // ---------- Setup ----------
  function renderSetup() {
    $('#pcount').textContent = s.players;
    for (const [id, v] of [['#parts-seg', s.parts], ['#creatures-seg', s.creatures], ['#timer-seg', s.timer]]) {
      document.querySelectorAll(id + ' button').forEach((b) => b.classList.toggle('on', +b.dataset.v === v));
    }
    const box = $('#names');
    box.textContent = '';
    for (let i = 0; i < s.players; i++) {
      const inp = document.createElement('input');
      inp.className = 'name';
      inp.placeholder = P.t('player', i + 1);
      inp.value = s.names[i] || '';
      inp.maxLength = 16;
      inp.addEventListener('input', () => { s.names[i] = inp.value; persist(); });
      box.append(inp);
    }
  }
  $('#pminus').addEventListener('click', () => { s.players = Math.max(2, s.players - 1); persist(); renderSetup(); });
  $('#pplus').addEventListener('click', () => { s.players = Math.min(8, s.players + 1); persist(); renderSetup(); });
  for (const [id, key] of [['#parts-seg', 'parts'], ['#creatures-seg', 'creatures'], ['#timer-seg', 'timer']]) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { s[key] = +b.dataset.v; persist(); renderSetup(); }
    });
  }

  // ---------- Game ----------
  // Creatures are drawn one after another. Each one starts with a different
  // player, so with enough creatures everyone gets a go at every part.
  let g = null;
  const playerFor = (c, k) => (c + k) % s.players;

  function startGame() {
    g = {
      c: 0, k: 0,
      creatures: Array.from({ length: s.creatures }, () => ({ parts: [], by: [] })),
      strip: null, showing: 0, shown: 0,
    };
    toPass();
  }
  $('#start').addEventListener('click', startGame);

  function toPass() {
    $('#pass-name').textContent = nameOf(playerFor(g.c, g.k));
    $('#pass-icon').textContent = P.t('partIcons')[s.parts][g.k];
    $('#pass-part').textContent = P.t('willDraw', partName(g.k));
    $('#pass-progress').textContent = P.t('progress', g.c + 1, s.creatures, g.k + 1, s.parts);
    show('pass');
  }
  $('#pass').addEventListener('click', toDraw);

  // ---------- Drawing ----------
  const COLORS = ['#111111', '#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#8b5a2b'];
  const SIZES = [4, 10, 22];
  // Each part has a fixed 1000x500 drawing space, scaled to the screen.
  // The bottom STRIP pixels are all the next player gets to see.
  const W = 1000, H = 500, STRIP = 80;
  const canvas = $('#canvas');
  const ctx = canvas.getContext('2d');
  const guide = $('#guide');
  const gctx = guide.getContext('2d');
  canvas.width = W; canvas.height = H;
  guide.width = W; guide.height = STRIP;
  const pen = { color: COLORS[0], size: SIZES[1], eraser: false };
  let strokes = [];
  let current = null;
  let drawTimer = null;

  function buildTools() {
    const cbox = $('#colors');
    cbox.textContent = '';
    COLORS.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'swatch' + (!pen.eraser && pen.color === c ? ' on' : '');
      b.style.background = c;
      b.setAttribute('aria-label', c);
      b.addEventListener('click', () => { pen.color = c; pen.eraser = false; buildTools(); });
      cbox.append(b);
    });
    const er = document.createElement('button');
    er.className = 'swatch eraser' + (pen.eraser ? ' on' : '');
    er.textContent = '🧽';
    er.title = P.t('eraser');
    er.setAttribute('aria-label', P.t('eraser'));
    er.addEventListener('click', () => { pen.eraser = true; buildTools(); });
    cbox.append(er);
    const sbox = $('#sizes');
    sbox.textContent = '';
    SIZES.forEach((sz) => {
      const b = document.createElement('button');
      b.className = 'size' + (pen.size === sz ? ' on' : '');
      const dot = document.createElement('i');
      dot.style.width = dot.style.height = Math.max(6, sz) + 'px';
      b.append(dot);
      b.addEventListener('click', () => { pen.size = sz; buildTools(); });
      sbox.append(b);
    });
  }

  function redraw() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    strokes.forEach(paint);
  }
  function paint(st) {
    ctx.strokeStyle = st.color;
    ctx.fillStyle = st.color;
    ctx.lineWidth = st.size * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = st.pts;
    if (pts.length === 1) {
      ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], st.size, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    current = { color: pen.eraser ? '#ffffff' : pen.color, size: pen.eraser ? pen.size * 2 : pen.size, pts: [pos(e)] };
    strokes.push(current);
    paint(current);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!current) return;
    const prev = current.pts[current.pts.length - 1];
    const p = pos(e);
    current.pts.push(p);
    // Draw only the new segment; full redraws happen on undo.
    ctx.strokeStyle = current.color;
    ctx.lineWidth = current.size * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  });
  const end = () => { current = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  $('#undo').addEventListener('click', () => { strokes.pop(); redraw(); });
  $('#clear').addEventListener('click', () => { strokes = []; redraw(); });

  function toDraw() {
    strokes = [];
    pen.eraser = false;
    buildTools();
    redraw();
    const first = g.k === 0, last = g.k === s.parts - 1;
    guide.hidden = first;
    if (!first) gctx.putImageData(g.strip, 0, 0);
    $('#fold').hidden = last;
    $('#draw-part').textContent = partName(g.k);
    $('#draw-hint').textContent = P.t(first ? 'hintFirst' : last ? 'hintLast' : 'hintMiddle');
    show('draw');
    clearInterval(drawTimer);
    const clock = $('#draw-clock');
    clock.textContent = '';
    clock.classList.remove('low');
    if (s.timer) {
      const endAt = Date.now() + s.timer * 1000;
      const tick = () => {
        const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        clock.textContent = `⏱ ${left}`;
        clock.classList.toggle('low', left <= 10);
        if (left <= 5 && left > 0) P.beep(1200, 0.04, 'square', 0, 0.06);
        if (left === 0) finishDrawing();
      };
      tick();
      drawTimer = setInterval(tick, 250);
    }
  }

  function finishDrawing() {
    clearInterval(drawTimer);
    current = null;
    const cr = g.creatures[g.c];
    cr.parts.push(canvas.toDataURL('image/png'));
    cr.by.push(playerFor(g.c, g.k));
    g.strip = ctx.getImageData(0, H - STRIP, W, STRIP);
    P.sounds.tap();
    g.k++;
    if (g.k >= s.parts) { g.k = 0; g.c++; g.strip = null; }
    if (g.c < s.creatures) toPass();
    else { g.showing = 0; toReveal(); }
  }
  $('#draw-done').addEventListener('click', finishDrawing);

  // ---------- Reveal ----------
  function toReveal() {
    const cr = g.creatures[g.showing];
    g.shown = 0;
    $('#reveal-title').textContent = s.creatures > 1 ? P.t('revealOf', g.showing + 1, s.creatures) : P.t('revealOne');
    const box = $('#creature');
    box.textContent = '';
    cr.parts.forEach(() => {
      const f = document.createElement('div');
      f.className = 'folded';
      box.append(f);
    });
    $('#credits').textContent = '';
    $('#reveal-controls').hidden = false;
    $('#reveal-next').textContent = P.t('unfold');
    $('#reveal-end').hidden = true;
    if (g.showing === 0) P.sounds.win();
    show('reveal');
  }

  function unfoldNext() {
    const cr = g.creatures[g.showing];
    if (g.shown >= cr.parts.length) return;
    const img = document.createElement('img');
    img.src = cr.parts[g.shown];
    img.alt = capital(partName(g.shown)) + ' · ' + nameOf(cr.by[g.shown]);
    $('#creature').children[g.shown].replaceWith(img);
    g.shown++;
    P.sounds.tap();
    if (g.shown >= cr.parts.length) finishReveal();
  }

  function finishReveal() {
    const cr = g.creatures[g.showing];
    $('#credits').textContent = cr.by.map((p, k) => `${capital(partName(k))}: ${nameOf(p)}`).join(' · ');
    $('#reveal-controls').hidden = true;
    $('#reveal-end').hidden = false;
    const more = g.showing < s.creatures - 1;
    $('#next-creature').hidden = !more;
    $('#again').hidden = more;
    $('#to-setup').hidden = more;
    if (!more) P.sounds.win();
  }

  $('#reveal-next').addEventListener('click', unfoldNext);
  $('#reveal-all').addEventListener('click', () => {
    const cr = g.creatures[g.showing];
    while (g.shown < cr.parts.length) unfoldNext();
  });
  $('#next-creature').addEventListener('click', () => { g.showing++; toReveal(); });
  $('#again').addEventListener('click', startGame);
  $('#to-setup').addEventListener('click', () => { g = null; renderSetup(); show('setup'); });

  // Stack the parts into one picture and hand it to the share sheet, or
  // download it where sharing files isn't supported.
  async function composite(cr) {
    const out = document.createElement('canvas');
    out.width = W; out.height = H * cr.parts.length;
    const octx = out.getContext('2d');
    for (let k = 0; k < cr.parts.length; k++) {
      const img = new Image();
      img.src = cr.parts[k];
      await img.decode();
      octx.drawImage(img, 0, k * H);
    }
    return new Promise((resolve) => out.toBlob(resolve, 'image/png'));
  }
  $('#save').addEventListener('click', async () => {
    const blob = await composite(g.creatures[g.showing]);
    const name = `${P.t('fileName')}-${g.showing + 1}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  P.onLang(() => {
    renderSetup();
    if (!g) return;
    if (!$('#pass').hidden) toPass();
    if (!$('#draw').hidden) {
      $('#draw-part').textContent = partName(g.k);
      const first = g.k === 0, last = g.k === s.parts - 1;
      $('#draw-hint').textContent = P.t(first ? 'hintFirst' : last ? 'hintLast' : 'hintMiddle');
    }
  });
  renderSetup();
  show('setup');
})();
