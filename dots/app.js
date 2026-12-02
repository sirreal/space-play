(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Dots and Boxes', p1: 'Red', p2: 'Yellow', size: 'Size',
      how: 'Take turns drawing a line between two dots. Close a box to claim it and draw again. Most boxes wins.',
    },
    es: {
      title: 'Puntos y cajas', p1: 'Rojo', p2: 'Amarillo', size: 'Tamaño',
      how: 'Por turnos, traza una línea entre dos puntos. Si cierras una caja es tuya y vuelves a jugar. Gana quien tenga más cajas.',
    },
  });

  const NS = 'http://www.w3.org/2000/svg';
  const GAP = 100, M = 24;
  const KEY = 'play.dots.size';
  let N = P.load(KEY, 4);
  const total = [0, 0];
  let starter = 0;
  let g;

  const svg = $('#board');
  const mk = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.append(el);
    return el;
  };

  function newGame() {
    g = {
      lines: new Map(), boxes: Array.from({ length: N }, () => Array(N).fill(-1)),
      turn: starter, score: [0, 0], moves: [], over: false,
    };
    starter = 1 - starter;
    draw();
    render();
  }

  function draw() {
    svg.textContent = '';
    const size = N * GAP + M * 2;
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    const gBoxes = mk('g', {}, svg), gLines = mk('g', {}, svg), gDots = mk('g', {}, svg);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        mk('rect', { x: M + c * GAP + 6, y: M + r * GAP + 6, width: GAP - 12, height: GAP - 12, rx: 10, class: 'box', id: `b-${r}-${c}` }, gBoxes);
      }
    }
    const edge = (key, x1, y1, x2, y2) => {
      const grp = mk('g', { class: 'edge', 'data-k': key }, gLines);
      mk('line', { x1, y1, x2, y2, class: 'hit' }, grp);
      mk('line', { x1, y1, x2, y2, class: 'ln' }, grp);
    };
    for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) edge(`h-${r}-${c}`, M + c * GAP, M + r * GAP, M + (c + 1) * GAP, M + r * GAP);
    for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) edge(`v-${r}-${c}`, M + c * GAP, M + r * GAP, M + c * GAP, M + (r + 1) * GAP);
    for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) mk('circle', { cx: M + c * GAP, cy: M + r * GAP, r: 9, class: 'dot' }, gDots);
  }

  // The four line keys around box (r, c).
  const sides = (r, c) => [`h-${r}-${c}`, `h-${r + 1}-${c}`, `v-${r}-${c}`, `v-${r}-${c + 1}`];
  function boxesOf(key) {
    const [t, r, c] = key.split('-').map((x, i) => (i ? +x : x));
    const out = [];
    if (t === 'h') { if (r > 0) out.push([r - 1, c]); if (r < N) out.push([r, c]); }
    else { if (c > 0) out.push([r, c - 1]); if (c < N) out.push([r, c]); }
    return out;
  }

  function render() {
    $('#s1').textContent = g.score[0];
    $('#s2').textContent = g.score[1];
    $('#t1').textContent = total[0];
    $('#t2').textContent = total[1];
    $('#p1').classList.toggle('active', !g.over && g.turn === 0);
    $('#p2').classList.toggle('active', !g.over && g.turn === 1);
    svg.dataset.turn = g.turn;
    svg.querySelectorAll('.edge').forEach((el) => {
      const who = g.lines.get(el.dataset.k);
      el.classList.toggle('taken', who !== undefined);
      el.classList.toggle('p1', who === 0);
      el.classList.toggle('p2', who === 1);
      el.classList.toggle('last', g.moves.length > 0 && g.moves[g.moves.length - 1].key === el.dataset.k);
    });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const b = svg.querySelector(`#b-${r}-${c}`);
      b.setAttribute('class', 'box' + (g.boxes[r][c] >= 0 ? ' p' + (g.boxes[r][c] + 1) : ''));
    }
    if (g.over) {
      const [a, b] = g.score;
      $('#status').textContent = a === b ? P.t('draw') : P.t('wins', P.t(a > b ? 'p1' : 'p2'));
    } else {
      $('#status').textContent = P.t('turn', P.t(g.turn ? 'p2' : 'p1'));
    }
    $('#undo').disabled = !g.moves.length || g.over;
    document.querySelectorAll('#size-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.n === N));
  }
  P.onLang(() => g && render());

  function play(key) {
    if (g.over || g.lines.has(key)) return;
    const who = g.turn;
    g.lines.set(key, who);
    const closed = boxesOf(key).filter(([r, c]) => sides(r, c).every((k) => g.lines.has(k)));
    closed.forEach(([r, c]) => { g.boxes[r][c] = who; });
    g.score[who] += closed.length;
    g.moves.push({ key, who, closed });
    if (closed.length) { P.beep(660, 0.1, 'triangle'); P.buzz(40); } else P.sounds.tap();
    if (!closed.length) g.turn = 1 - who;
    if (g.score[0] + g.score[1] === N * N) {
      g.over = true;
      if (g.score[0] !== g.score[1]) total[g.score[0] > g.score[1] ? 0 : 1]++;
      P.sounds.win();
    }
    render();
  }

  svg.addEventListener('click', (e) => {
    const edge = e.target.closest('.edge');
    if (edge) play(edge.dataset.k);
  });
  $('#undo').addEventListener('click', () => {
    const m = g.moves.pop();
    if (!m) return;
    g.lines.delete(m.key);
    m.closed.forEach(([r, c]) => { g.boxes[r][c] = -1; });
    g.score[m.who] -= m.closed.length;
    g.turn = m.who;
    render();
  });
  $('#new').addEventListener('click', newGame);
  $('#size-seg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    N = +b.dataset.n; P.save(KEY, N); newGame();
  });

  newGame();
})();
