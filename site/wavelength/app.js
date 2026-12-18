(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Wavelength', teamA: 'Team A', teamB: 'Team B', goal: 'Play to', start: 'Start',
      how: 'Each round, one player secretly sees where the target is between two opposites. They give a one-word or short clue, and their team moves the pointer to where they think the target is. The other team then guesses whether the target is left or right of the pointer.',
      turnOf: (t) => `${t}'s turn`, pickGiver: 'Choose who gives the clue. Only they look at the next screen.',
      imGiver: "I'm giving the clue", secret: 'Only the clue giver looks!',
      thinkClue: 'Think of a clue that sits at the target between these two ends.',
      newCard: 'Different card', hideTarget: 'Hide the target',
      sayClue: 'Clue giver: say your clue out loud. Team: drag the pointer.', lock: 'Lock in',
      otherSide: (t) => `${t}: is the target left or right of the pointer?`, left: '◀ Left', right: 'Right ▶',
      points: (n) => (n === 1 ? '1 point' : `${n} points`), miss: 'Missed!',
      sideRight: (t) => `${t} guessed the side: +1`, sideWrong: (t) => `${t} guessed the wrong side`,
      next: 'Next round', winner: (t) => `${t} wins!`, newGame: 'New game', setup: 'Settings',
    },
    es: {
      title: 'Sintonía', teamA: 'Equipo A', teamB: 'Equipo B', goal: 'Jugar a', start: 'Empezar',
      how: 'En cada ronda, un jugador ve en secreto dónde está el objetivo entre dos extremos. Da una pista corta y su equipo mueve la aguja hasta donde cree que está. Luego el otro equipo adivina si el objetivo está a la izquierda o a la derecha de la aguja.',
      turnOf: (t) => `Turno de ${t}`, pickGiver: 'Elegid quién da la pista. Solo esa persona mira la siguiente pantalla.',
      imGiver: 'Yo doy la pista', secret: '¡Solo mira quien da la pista!',
      thinkClue: 'Piensa una pista que esté justo en el objetivo entre estos dos extremos.',
      newCard: 'Otra carta', hideTarget: 'Ocultar el objetivo',
      sayClue: 'Quien da la pista: dila en voz alta. Equipo: mueve la aguja.', lock: 'Confirmar',
      otherSide: (t) => `${t}: ¿el objetivo está a la izquierda o a la derecha de la aguja?`, left: '◀ Izquierda', right: 'Derecha ▶',
      points: (n) => (n === 1 ? '1 punto' : `${n} puntos`), miss: '¡Fallo!',
      sideRight: (t) => `${t} acierta el lado: +1`, sideWrong: (t) => `${t} falla el lado`,
      next: 'Siguiente ronda', winner: (t) => `¡Gana ${t}!`, newGame: 'Nueva partida', setup: 'Ajustes',
    },
  });

  // [left end, right end] in English and Spanish.
  const CARDS = [
    [['Cold', 'Hot'], ['Frío', 'Caliente']],
    [['Useless', 'Useful'], ['Inútil', 'Útil']],
    [['Cheap', 'Expensive'], ['Barato', 'Caro']],
    [['Boring', 'Exciting'], ['Aburrido', 'Emocionante']],
    [['Unhealthy food', 'Healthy food'], ['Comida poco sana', 'Comida sana']],
    [['Soft', 'Hard'], ['Blando', 'Duro']],
    [['Quiet', 'Loud'], ['Silencioso', 'Ruidoso']],
    [['Small', 'Big'], ['Pequeño', 'Grande']],
    [['Old-fashioned', 'Modern'], ['Anticuado', 'Moderno']],
    [['Sad song', 'Happy song'], ['Canción triste', 'Canción alegre']],
    [['Bad superpower', 'Great superpower'], ['Superpoder malo', 'Superpoder genial']],
    [['Easy job', 'Hard job'], ['Trabajo fácil', 'Trabajo difícil']],
    [['Smells bad', 'Smells good'], ['Huele mal', 'Huele bien']],
    [['Fragile', 'Tough'], ['Frágil', 'Resistente']],
    [['Normal pet', 'Weird pet'], ['Mascota normal', 'Mascota rara']],
    [['Ugly', 'Beautiful'], ['Feo', 'Bonito']],
    [['Rough', 'Smooth'], ['Áspero', 'Suave']],
    [['Dry', 'Wet'], ['Seco', 'Mojado']],
    [['Light', 'Heavy'], ['Ligero', 'Pesado']],
    [['Slow', 'Fast'], ['Lento', 'Rápido']],
    [['Dangerous', 'Safe'], ['Peligroso', 'Seguro']],
    [['Common', 'Rare'], ['Común', 'Raro']],
    [['Easy to draw', 'Hard to draw'], ['Fácil de dibujar', 'Difícil de dibujar']],
    [['Useless invention', 'Useful invention'], ['Invento inútil', 'Invento útil']],
    [['Dirty', 'Clean'], ['Sucio', 'Limpio']],
    [['Sour', 'Sweet'], ['Ácido', 'Dulce']],
    [['Terrible film', 'Great film'], ['Película mala', 'Película buena']],
    [['Made up', 'Real'], ['Inventado', 'Real']],
    [['Weak', 'Strong'], ['Débil', 'Fuerte']],
    [['Mild', 'Spicy'], ['Suave', 'Picante']],
    [['Breakfast food', 'Dinner food'], ['Comida de desayuno', 'Comida de cena']],
    [['Summer thing', 'Winter thing'], ['Cosa de verano', 'Cosa de invierno']],
    [['For kids', 'For grown-ups'], ['Para niños', 'Para mayores']],
    [['Not a sport', 'Definitely a sport'], ['No es un deporte', 'Es un deporte']],
    [['Worst chore', 'Best chore'], ['Peor tarea de casa', 'Mejor tarea de casa']],
    [['Boring school subject', 'Fun school subject'], ['Asignatura aburrida', 'Asignatura divertida']],
    [['Lazy', 'Hard-working'], ['Vago', 'Trabajador']],
    [['Messy', 'Tidy'], ['Desordenado', 'Ordenado']],
    [['Bad present', 'Great present'], ['Regalo malo', 'Regalo genial']],
    [['Silly', 'Serious'], ['Tonto', 'Serio']],
    [['Old', 'New'], ['Viejo', 'Nuevo']],
    [['Indoor activity', 'Outdoor activity'], ['Actividad de interior', 'Actividad al aire libre']],
    [['Good habit', 'Bad habit'], ['Buen hábito', 'Mal hábito']],
    [['Mean', 'Kind'], ['Malo', 'Amable']],
    [['Unknown', 'Famous'], ['Desconocido', 'Famoso']],
    [['Normal', 'Weird'], ['Normal', 'Raro']],
    [['Calm', 'Chaotic'], ['Tranquilo', 'Caótico']],
    [['Ordinary', 'Magical'], ['Corriente', 'Mágico']],
    [['Short', 'Tall'], ['Bajo', 'Alto']],
    [['Thin', 'Thick'], ['Fino', 'Grueso']],
    [['Feels like a weekday', 'Feels like a weekend'], ['Parece día de cole', 'Parece fin de semana']],
    [['Nice to touch', 'Horrible to touch'], ['Agradable al tacto', 'Horrible al tacto']],
    [['Low effort', 'High effort'], ['Poco esfuerzo', 'Mucho esfuerzo']],
    [['Tastes bad', 'Tastes good'], ['Sabe mal', 'Sabe bien']],
    [['Villain', 'Hero'], ['Villano', 'Héroe']],
    [['Unlucky', 'Lucky'], ['Mala suerte', 'Buena suerte']],
    [['Useless in an emergency', 'Essential in an emergency'], ['Inútil en una emergencia', 'Esencial en una emergencia']],
    [['Easy to carry', 'Hard to carry'], ['Fácil de llevar', 'Difícil de llevar']],
    [['Kids love it', 'Kids hate it'], ['Les encanta a los niños', 'Lo odian los niños']],
    [['Sounds nice', 'Sounds awful'], ['Suena bien', 'Suena fatal']],
    [['Cute animal', 'Scary animal'], ['Animal mono', 'Animal que da miedo']],
    [['Short-lived', 'Lasts forever'], ['Dura poco', 'Dura para siempre']],
    [['Easy to spell', 'Hard to spell'], ['Fácil de escribir', 'Difícil de escribir']],
    [['Overrated', 'Underrated'], ['Sobrevalorado', 'Infravalorado']],
    [['Bad pizza topping', 'Great pizza topping'], ['Mal ingrediente de pizza', 'Gran ingrediente de pizza']],
    [['Smart animal', 'Silly animal'], ['Animal listo', 'Animal tonto']],
    [['Better hot', 'Better cold'], ['Mejor caliente', 'Mejor frío']],
    [['Happens every day', 'Happens once in a lifetime'], ['Pasa cada día', 'Pasa una vez en la vida']],
    [['Easy to learn', 'Hard to learn'], ['Fácil de aprender', 'Difícil de aprender']],
    [['Worst place to sleep', 'Best place to sleep'], ['Peor sitio para dormir', 'Mejor sitio para dormir']],
    [['Annoying sound', 'Relaxing sound'], ['Sonido molesto', 'Sonido relajante']],
    [['Plain', 'Colourful'], ['Soso', 'Colorido']],
    [['Fake', 'Genuine'], ['Falso', 'Auténtico']],
    [['Tiny animal', 'Huge animal'], ['Animal diminuto', 'Animal enorme']],
    [['Dull hobby', 'Fun hobby'], ['Afición aburrida', 'Afición divertida']],
    [['Needs no skill', 'Needs lots of skill'], ['No requiere habilidad', 'Requiere mucha habilidad']],
    [['Close to home', 'Far from home'], ['Cerca de casa', 'Lejos de casa']],
    [['Rubbish holiday', 'Dream holiday'], ['Vacaciones horribles', 'Vacaciones de ensueño']],
  ];

  const KEY = 'play.wavelength.settings';
  const s = Object.assign({ goal: 10, names: ['', ''] }, P.load(KEY, {}));
  const persist = () => P.save(KEY, s);
  const teamName = (i) => (s.names[i] || '').trim() || P.t(i ? 'teamB' : 'teamA');

  let g = null;
  let deck = [];

  // ---------- Dial ----------
  const CX = 200, CY = 205, R = 185;
  const pt = (v, r = R) => {
    const a = Math.PI * (1 - v / 100);
    return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
  };
  const wedge = (v1, v2) => {
    v1 = Math.max(0, v1); v2 = Math.min(100, v2);
    if (v2 <= v1) return '';
    const [x1, y1] = pt(v1), [x2, y2] = pt(v2);
    return `M${CX},${CY} L${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`;
  };
  // Bands around the target: 4 points within 2, 3 within 6, 2 within 10.
  const BANDS = [[10, 2, 'b2'], [6, 3, 'b3'], [2, 4, 'b4']];
  const scoreFor = (needle, target) => {
    const d = Math.abs(needle - target);
    return d <= 2 ? 4 : d <= 6 ? 3 : d <= 10 ? 2 : 0;
  };

  function drawDial(svg, { target = null, needle = null }) {
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
    svg.textContent = '';
    svg.setAttribute('viewBox', '0 0 400 225');
    el('path', { d: wedge(0, 100), class: 'face' });
    if (target !== null) {
      for (const [w, pts, cls] of BANDS) {
        el('path', { d: wedge(target - w, target + w), class: 'band ' + cls });
      }
      // Point labels: 4 at the target, 3 and 2 on each side.
      for (const [off, pts] of [[0, 4], [-4, 3], [4, 3], [-8, 2], [8, 2]]) {
        const v = target + off;
        if (v < 1 || v > 99) continue;
        const [x, y] = pt(v, R - 22);
        el('text', { x: x.toFixed(1), y: y.toFixed(1), class: 'band-label' }).textContent = pts;
      }
    }
    if (needle !== null) {
      const [x, y] = pt(needle, R - 8);
      el('line', { x1: CX, y1: CY, x2: x, y2: y, class: 'needle' });
      el('circle', { cx: x, cy: y, r: 11, class: 'needle-tip' });
    }
    el('circle', { cx: CX, cy: CY, r: 14, class: 'hub' });
  }

  function cardLabels(prefix) {
    const c = CARDS[g.card][P.lang === 'es' ? 1 : 0];
    $(`#${prefix}-left`).textContent = c[0];
    $(`#${prefix}-right`).textContent = c[1];
  }

  // ---------- Flow ----------
  const SECTIONS = ['setup', 'turn', 'giver', 'guess', 'side', 'reveal'];
  function show(id) {
    for (const sec of SECTIONS) $('#' + sec).hidden = sec !== id;
    window.scrollTo(0, 0);
  }

  function renderScores() {
    document.querySelectorAll('.wl-score').forEach((box) => {
      box.querySelector('[data-team="0"] .nm').textContent = teamName(0);
      box.querySelector('[data-team="1"] .nm').textContent = teamName(1);
      box.querySelector('[data-team="0"] .s').textContent = g ? g.score[0] : 0;
      box.querySelector('[data-team="1"] .s').textContent = g ? g.score[1] : 0;
      box.querySelectorAll('.p').forEach((p) => p.classList.toggle('active', !!g && !g.over && +p.dataset.team === g.team));
    });
  }

  function drawCard() {
    if (!deck.length) deck = P.shuffle([...CARDS.keys()]);
    return deck.pop();
  }

  function newRound() {
    g.card = drawCard();
    g.target = 2 + Math.random() * 96;
    g.needle = 50;
    g.side = null;
    renderStep('turn');
  }

  function renderStep(step) {
    g.step = step;
    renderScores();
    if (step === 'turn') {
      $('#turn-title').textContent = P.t('turnOf', teamName(g.team));
    } else if (step === 'giver') {
      cardLabels('giver');
      drawDial($('#giver-dial'), { target: g.target });
    } else if (step === 'guess') {
      cardLabels('guess');
      drawDial($('#guess-dial'), { needle: g.needle });
    } else if (step === 'side') {
      cardLabels('side');
      drawDial($('#side-dial'), { needle: g.needle });
      $('#side-q').textContent = P.t('otherSide', teamName(1 - g.team));
    } else if (step === 'reveal') {
      cardLabels('reveal');
      drawDial($('#reveal-dial'), { target: g.target, needle: g.needle });
      const lines = [];
      lines.push(g.pts ? `${teamName(g.team)}: ${P.t('points', g.pts)}` : P.t('miss'));
      if (g.sidePts !== null) lines.push(g.sidePts ? P.t('sideRight', teamName(1 - g.team)) : P.t('sideWrong', teamName(1 - g.team)));
      $('#reveal-text').textContent = lines.join(' · ');
      $('#winner').textContent = !g.over ? ''
        : g.score[0] === g.score[1] ? P.t('draw')
        : P.t('winner', teamName(g.score[0] > g.score[1] ? 0 : 1));
      $('#next').hidden = g.over;
      $('#again').hidden = !g.over;
    }
    show(step);
  }
  P.onLang(() => { if (g && g.step) renderStep(g.step); else renderSetup(); });

  // Dragging the needle on the guess screen.
  function bindDrag(svg) {
    let dragging = false;
    const update = (e) => {
      const p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(svg.getScreenCTM().inverse());
      let a = Math.atan2(CY - q.y, q.x - CX);
      if (a < 0) a = q.x < CX ? Math.PI : 0;
      g.needle = Math.min(100, Math.max(0, 100 * (1 - a / Math.PI)));
      drawDial(svg, { needle: g.needle });
    };
    svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); update(e); });
    svg.addEventListener('pointermove', (e) => { if (dragging) update(e); });
    svg.addEventListener('pointerup', () => { dragging = false; });
    svg.addEventListener('pointercancel', () => { dragging = false; });
  }
  bindDrag($('#guess-dial'));
  document.querySelectorAll('[data-nudge]').forEach((b) => b.addEventListener('click', () => {
    g.needle = Math.min(100, Math.max(0, g.needle + +b.dataset.nudge));
    drawDial($('#guess-dial'), { needle: g.needle });
  }));

  $('#im-giver').addEventListener('click', () => renderStep('giver'));
  $('#new-card').addEventListener('click', () => { g.card = drawCard(); g.target = 2 + Math.random() * 96; renderStep('giver'); });
  $('#hide-target').addEventListener('click', () => renderStep('guess'));
  $('#lock').addEventListener('click', () => { P.sounds.tap(); renderStep('side'); });
  document.querySelectorAll('[data-side]').forEach((b) => b.addEventListener('click', () => {
    g.side = b.dataset.side;
    g.pts = scoreFor(g.needle, g.target);
    const actual = g.target < g.needle ? 'left' : 'right';
    // The other team gets a point for the right side, unless the guess hit the centre band.
    g.sidePts = g.pts === 4 ? null : (g.side === actual ? 1 : 0);
    g.score[g.team] += g.pts;
    if (g.sidePts) g.score[1 - g.team] += 1;
    g.over = g.score[0] >= s.goal || g.score[1] >= s.goal;
    if (g.pts >= 3 || g.over) { P.sounds.win(); P.buzz([80, 40, 80]); } else if (g.pts) P.beep(660, 0.12, 'triangle'); else P.beep(220, 0.3, 'sawtooth', 0, 0.12);
    renderStep('reveal');
  }));
  $('#next').addEventListener('click', () => { g.team = 1 - g.team; newRound(); });
  $('#again').addEventListener('click', () => startGame());
  document.querySelectorAll('[data-action="setup"]').forEach((b) => b.addEventListener('click', () => { g = null; renderSetup(); show('setup'); }));

  // ---------- Setup ----------
  function renderSetup() {
    document.querySelectorAll('#goal-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.v === s.goal));
    $('#name-a').placeholder = P.t('teamA');
    $('#name-b').placeholder = P.t('teamB');
    $('#name-a').value = s.names[0] || '';
    $('#name-b').value = s.names[1] || '';
  }
  $('#goal-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.goal = +b.dataset.v; persist(); renderSetup(); } });
  $('#name-a').addEventListener('input', (e) => { s.names[0] = e.target.value; persist(); });
  $('#name-b').addEventListener('input', (e) => { s.names[1] = e.target.value; persist(); });

  function startGame() {
    g = { score: [0, 0], team: Math.round(Math.random()), over: false };
    newRound();
  }
  $('#start').addEventListener('click', startGame);

  renderSetup();
  show('setup');
})();
