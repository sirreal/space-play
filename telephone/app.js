(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Drawing Telephone', players: 'Players', turns: 'Turns each', timer: 'Draw time', names: 'Names',
      how: 'The first player writes something. The next player draws it, the next writes what they think the drawing shows, and so on. Nobody sees anything but the step right before theirs. At the end, watch how it changed!',
      start: 'Start', player: (i) => `Player ${i}`,
      passTo: 'Pass the phone to', willWrite: 'You will write', willDraw: 'You will draw', tapReady: "Tap when you're ready",
      firstWrite: 'Write something for the next player to draw', guessWrite: 'What does this drawing show?',
      idea: '🎲 Give me an idea', placeholder: 'Type here…', done: 'Done', drawThis: 'Draw this:',
      undo: 'Undo', clear: 'Clear', eraser: 'Eraser',
      revealTitle: 'Everyone gather round!', revealStart: 'Show the story', nextStep: 'Next', showAll: 'Show everything',
      wrote: (n) => `${n} wrote`, drew: (n) => `${n} drew`, again: 'Play again', setup: 'Change settings',
      off: 'Off',
    },
    es: {
      title: 'Teléfono dibujado', players: 'Jugadores', turns: 'Turnos', timer: 'Tiempo', names: 'Nombres',
      how: 'El primer jugador escribe algo. El siguiente lo dibuja, el siguiente escribe lo que cree que muestra el dibujo, y así sucesivamente. Cada uno solo ve el paso anterior al suyo. ¡Al final, mirad cómo ha cambiado!',
      start: 'Empezar', player: (i) => `Jugador ${i}`,
      passTo: 'Pasa el móvil a', willWrite: 'Te toca escribir', willDraw: 'Te toca dibujar', tapReady: 'Toca cuando estés listo',
      firstWrite: 'Escribe algo para que el siguiente lo dibuje', guessWrite: '¿Qué muestra este dibujo?',
      idea: '🎲 Dame una idea', placeholder: 'Escribe aquí…', done: 'Hecho', drawThis: 'Dibuja esto:',
      undo: 'Deshacer', clear: 'Borrar todo', eraser: 'Goma',
      revealTitle: '¡Todos a mirar!', revealStart: 'Ver la historia', nextStep: 'Siguiente', showAll: 'Ver todo',
      wrote: (n) => `${n} escribió`, drew: (n) => `${n} dibujó`, again: 'Otra vez', setup: 'Cambiar ajustes',
      off: 'No',
    },
  });

  const IDEAS = [
    ['A cat riding a bicycle', 'Un gato montando en bici'], ['A shark at the dentist', 'Un tiburón en el dentista'],
    ['A dragon eating ice cream', 'Un dragón comiendo un helado'], ['Grandma surfing a huge wave', 'La abuela surfeando una ola gigante'],
    ['A snowman on the beach', 'Un muñeco de nieve en la playa'], ['A pirate with a parrot on his head', 'Un pirata con un loro en la cabeza'],
    ['An elephant hiding behind a tree', 'Un elefante escondido detrás de un árbol'], ['A robot walking a dog', 'Un robot paseando a un perro'],
    ['A rocket made of cheese', 'Un cohete hecho de queso'], ['A penguin on holiday', 'Un pingüino de vacaciones'],
    ['A tiny king on a giant chair', 'Un rey diminuto en una silla gigante'], ['A spider knitting a scarf', 'Una araña tejiendo una bufanda'],
    ['An octopus playing the drums', 'Un pulpo tocando la batería'], ['A ghost who is afraid of the dark', 'Un fantasma que tiene miedo de la oscuridad'],
    ['A cow jumping over the moon', 'Una vaca saltando por encima de la luna'], ['A dog driving a bus', 'Un perro conduciendo un autobús'],
    ['A volcano made of chocolate', 'Un volcán de chocolate'], ['A giraffe stuck in a lift', 'Una jirafa atascada en un ascensor'],
    ['An alien buying bread', 'Un extraterrestre comprando pan'], ['A banana wearing sunglasses', 'Un plátano con gafas de sol'],
    ['A fish climbing a mountain', 'Un pez escalando una montaña'], ['A witch on a skateboard', 'Una bruja en monopatín'],
    ['Dad dancing at a wedding', 'Papá bailando en una boda'], ['A mermaid doing homework', 'Una sirena haciendo los deberes'],
    ['A crocodile brushing its teeth', 'Un cocodrilo lavándose los dientes'], ['A tortoise winning a race', 'Una tortuga ganando una carrera'],
    ['A house on a turtle\'s back', 'Una casa encima de una tortuga'], ['A hen laying a golden egg', 'Una gallina poniendo un huevo de oro'],
    ['A bear having a bubble bath', 'Un oso dándose un baño de espuma'], ['A tree with sweets instead of leaves', 'Un árbol con caramelos en vez de hojas'],
    ['A cloud that rains spaghetti', 'Una nube que llueve espaguetis'], ['A monkey taking a selfie', 'Un mono haciéndose un selfi'],
    ['A knight fighting a giant chicken', 'Un caballero luchando contra una gallina gigante'], ['A snail in a hurry', 'Un caracol con prisa'],
    ['An astronaut eating a sandwich in space', 'Un astronauta comiendo un bocadillo en el espacio'], ['A teacher sleeping in class', 'Un profesor durmiendo en clase'],
    ['A whale in a swimming pool', 'Una ballena en una piscina'], ['A unicorn at the hairdresser\'s', 'Un unicornio en la peluquería'],
    ['A sandcastle with a dragon guard', 'Un castillo de arena vigilado por un dragón'], ['A lion afraid of a mouse', 'Un león asustado de un ratón'],
    ['A family picnic in the rain', 'Un picnic familiar bajo la lluvia'], ['A pizza with legs running away', 'Una pizza con piernas huyendo'],
    ['A dolphin playing football', 'Un delfín jugando al fútbol'], ['A vampire at the beach', 'Un vampiro en la playa'],
    ['A kangaroo with a pocket full of toys', 'Un canguro con la bolsa llena de juguetes'], ['A sleepy sun', 'Un sol con sueño'],
  ];

  const KEY = 'play.telephone.settings';
  const spyNames = (P.load('play.spy.settings', {}) || {}).names || [];
  const s = Object.assign({ players: 4, turns: 1, timer: 0, names: spyNames.slice() }, P.load(KEY, {}));
  const persist = () => P.save(KEY, s);
  const nameOf = (i) => (s.names[i] || '').trim() || P.t('player', i + 1);
  const idx = () => (P.lang === 'es' ? 1 : 0);

  const SECTIONS = ['setup', 'pass', 'write', 'draw', 'reveal'];
  function show(id) {
    for (const sec of SECTIONS) $('#' + sec).hidden = sec !== id;
    window.scrollTo(0, 0);
  }

  // ---------- Setup ----------
  function renderSetup() {
    $('#pcount').textContent = s.players;
    document.querySelectorAll('#turns-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.v === s.turns));
    document.querySelectorAll('#timer-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.v === s.timer));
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
  $('#pminus').addEventListener('click', () => { s.players = Math.max(3, s.players - 1); persist(); renderSetup(); });
  $('#pplus').addEventListener('click', () => { s.players = Math.min(12, s.players + 1); persist(); renderSetup(); });
  $('#turns-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.turns = +b.dataset.v; persist(); renderSetup(); } });
  $('#timer-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.timer = +b.dataset.v; persist(); renderSetup(); } });

  // ---------- Game ----------
  // Steps alternate: even steps are writing, odd steps are drawing.
  let g = null;
  const kind = (i) => (i % 2 === 0 ? 'text' : 'draw');
  const playerAt = (i) => i % s.players;

  function startGame() {
    g = { step: 0, total: s.players * s.turns, chain: [], shown: 0 };
    toPass();
  }
  $('#start').addEventListener('click', startGame);

  function toPass() {
    $('#pass-name').textContent = nameOf(playerAt(g.step));
    $('#pass-kind').textContent = kind(g.step) === 'text' ? P.t('willWrite') : P.t('willDraw');
    $('#pass-icon').textContent = kind(g.step) === 'text' ? '✍️' : '🎨';
    show('pass');
  }
  $('#pass').addEventListener('click', () => (kind(g.step) === 'text' ? toWrite() : toDraw()));

  function toWrite() {
    const first = g.step === 0;
    $('#write-q').textContent = first ? P.t('firstWrite') : P.t('guessWrite');
    $('#idea').hidden = !first;
    const prev = $('#write-prev');
    prev.hidden = first;
    if (!first) prev.src = g.chain[g.step - 1].content;
    const input = $('#write-input');
    input.value = '';
    input.placeholder = P.t('placeholder');
    $('#write-done').disabled = true;
    show('write');
  }
  $('#write-input').addEventListener('input', (e) => { $('#write-done').disabled = !e.target.value.trim(); });
  $('#idea').addEventListener('click', () => {
    const pick = IDEAS[Math.floor(Math.random() * IDEAS.length)][idx()];
    $('#write-input').value = pick;
    $('#write-done').disabled = false;
  });
  $('#write-done').addEventListener('click', () => {
    const text = $('#write-input').value.trim();
    if (!text) return;
    $('#write-input').blur();
    submit(text);
  });

  function submit(content) {
    g.chain.push({ type: kind(g.step), by: playerAt(g.step), content });
    g.step++;
    P.sounds.tap();
    if (g.step < g.total) toPass();
    else toReveal();
  }

  // ---------- Drawing ----------
  const COLORS = ['#111111', '#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#8b5a2b'];
  const SIZES = [4, 10, 22];
  const canvas = $('#canvas');
  const ctx = canvas.getContext('2d');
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

  // The canvas keeps a fixed 1000x1000 drawing space, scaled to the screen.
  const W = 1000;
  function sizeCanvas() {
    canvas.width = W; canvas.height = W;
    redraw();
  }
  function redraw() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, W);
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
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * W];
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
    sizeCanvas();
    $('#draw-prompt').textContent = g.chain[g.step - 1].content;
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
    submit(canvas.toDataURL('image/jpeg', 0.85));
  }
  $('#draw-done').addEventListener('click', finishDrawing);

  // ---------- Reveal ----------
  function entry(item) {
    const div = document.createElement('div');
    div.className = 'entry ' + item.type;
    const who = document.createElement('p');
    who.className = 'who';
    who.textContent = item.type === 'text' ? P.t('wrote', nameOf(item.by)) : P.t('drew', nameOf(item.by));
    div.append(who);
    if (item.type === 'text') {
      const q = document.createElement('p');
      q.className = 'said';
      q.textContent = item.content;
      div.append(q);
    } else {
      const img = document.createElement('img');
      img.src = item.content;
      img.alt = '';
      div.append(img);
    }
    return div;
  }

  function toReveal() {
    g.shown = 0;
    $('#story').textContent = '';
    $('#reveal-next').hidden = false;
    $('#reveal-all').hidden = false;
    $('#reveal-end').hidden = true;
    $('#reveal-next').textContent = P.t('revealStart');
    P.sounds.win();
    show('reveal');
  }
  function showNext() {
    if (g.shown >= g.chain.length) return;
    const el = entry(g.chain[g.shown]);
    $('#story').append(el);
    g.shown++;
    P.sounds.tap();
    el.scrollIntoView({ behavior: 'smooth', block: 'end' });
    $('#reveal-next').textContent = P.t('nextStep');
    if (g.shown >= g.chain.length) {
      $('#reveal-next').hidden = true;
      $('#reveal-all').hidden = true;
      $('#reveal-end').hidden = false;
    }
  }
  $('#reveal-next').addEventListener('click', showNext);
  $('#reveal-all').addEventListener('click', () => { while (g.shown < g.chain.length) showNext(); });
  $('#again').addEventListener('click', startGame);
  $('#to-setup').addEventListener('click', () => { g = null; renderSetup(); show('setup'); });

  P.onLang(() => { renderSetup(); if (g && !$('#pass').hidden) toPass(); });
  renderSetup();
  show('setup');
})();
