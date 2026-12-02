(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Codebreaker', mode: 'Mode', vsPhone: 'vs phone', twoP: '2 players', level: 'Level',
      easy: 'Easy', normal: 'Normal', hard: 'Hard', start: 'Start',
      how: 'Guess the secret colour code. After each guess: ● means right colour in the right place, ○ means right colour in the wrong place.',
      levelInfo: (p, c, rep) => `${p} pegs, ${c} colours, ${rep ? 'colours can repeat' : 'no repeats'}, ${ROWS} tries.`,
      makerTitle: 'Code maker', makerHow: 'Pick a secret code while the breaker looks away.',
      hidePass: 'Hide and pass', check: 'Check', clear: 'Clear',
      won: (n) => `Cracked in ${n} ${n === 1 ? 'try' : 'tries'}!`, lost: 'Out of tries. The code was:',
      tries: (n) => `${n} ${n === 1 ? 'try' : 'tries'} left`, setup: 'Change settings',
    },
    es: {
      title: 'Descifra el código', mode: 'Modo', vsPhone: 'contra el móvil', twoP: '2 jugadores', level: 'Nivel',
      easy: 'Fácil', normal: 'Normal', hard: 'Difícil', start: 'Empezar',
      how: 'Adivina el código secreto de colores. Tras cada intento: ● color correcto en su sitio, ○ color correcto en otro sitio.',
      levelInfo: (p, c, rep) => `${p} fichas, ${c} colores, ${rep ? 'se pueden repetir' : 'sin repetir'}, ${ROWS} intentos.`,
      makerTitle: 'Creador del código', makerHow: 'Elige un código secreto mientras el otro no mira.',
      hidePass: 'Ocultar y pasar', check: 'Comprobar', clear: 'Borrar',
      won: (n) => `¡Descifrado en ${n} ${n === 1 ? 'intento' : 'intentos'}!`, lost: 'Sin intentos. El código era:',
      tries: (n) => `${n === 1 ? 'Queda' : 'Quedan'} ${n} ${n === 1 ? 'intento' : 'intentos'}`, setup: 'Cambiar ajustes',
    },
  });

  const ROWS = 10;
  const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#f97316', '#ec4899', '#06b6d4'];
  const LEVELS = { easy: { pegs: 4, colors: 6, repeat: false }, normal: { pegs: 4, colors: 6, repeat: true }, hard: { pegs: 5, colors: 8, repeat: true } };
  const KEY = 'play.codebreaker.settings';
  const s = Object.assign({ mode: 'cpu', level: 'normal' }, P.load(KEY, {}));
  let g = null;

  const show = (id) => { for (const sec of ['setup', 'maker', 'game']) $('#' + sec).hidden = sec !== id; window.scrollTo(0, 0); };
  const L = () => LEVELS[s.level];

  function renderSetup() {
    document.querySelectorAll('#mode-seg button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.mode));
    document.querySelectorAll('#level-seg button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.level));
    $('#level-info').textContent = P.t('levelInfo', L().pegs, L().colors, L().repeat);
  }
  $('#mode-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.mode = b.dataset.v; P.save(KEY, s); renderSetup(); } });
  $('#level-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.level = b.dataset.v; P.save(KEY, s); renderSetup(); } });

  function palette(el, onPick) {
    el.textContent = '';
    COLORS.slice(0, L().colors).forEach((col, i) => {
      const b = document.createElement('button');
      b.className = 'peg';
      b.style.background = col;
      b.setAttribute('aria-label', 'colour ' + (i + 1));
      b.addEventListener('click', () => onPick(i));
      el.append(b);
    });
  }

  function slots(el, values, onClear) {
    el.textContent = '';
    values.forEach((v, i) => {
      const b = document.createElement('button');
      b.className = 'peg' + (v === null ? ' empty' : '');
      if (v !== null) b.style.background = COLORS[v];
      if (onClear) b.addEventListener('click', () => onClear(i));
      el.append(b);
    });
  }

  // Fill the first empty slot, respecting the no-repeat rule.
  function pick(arr, i) {
    if (!L().repeat && arr.includes(i)) return;
    const k = arr.indexOf(null);
    if (k >= 0) { arr[k] = i; P.sounds.tap(); }
  }

  // ---------- Code maker (2 players) ----------
  let makerCode = [];
  function renderMaker() {
    slots($('#maker-slots'), makerCode, (i) => { makerCode[i] = null; renderMaker(); });
    $('#maker-done').disabled = makerCode.includes(null);
  }
  $('#maker-done').addEventListener('click', () => startGame(makerCode.slice()));

  // ---------- Breaker ----------
  function randomCode() {
    const { pegs, colors, repeat } = L();
    if (repeat) return Array.from({ length: pegs }, () => Math.floor(Math.random() * colors));
    return P.shuffle([...Array(colors).keys()]).slice(0, pegs);
  }

  function score(guess, code) {
    let exact = 0;
    const gc = {}, cc = {};
    guess.forEach((v, i) => {
      if (v === code[i]) exact++;
      else { gc[v] = (gc[v] || 0) + 1; cc[code[i]] = (cc[code[i]] || 0) + 1; }
    });
    let near = 0;
    for (const k in gc) near += Math.min(gc[k], cc[k] || 0);
    return { exact, near };
  }

  function startGame(code) {
    g = { code, guesses: [], current: Array(L().pegs).fill(null), over: false, won: false };
    show('game');
    renderGame();
  }

  function renderGame() {
    const rows = $('#rows');
    rows.textContent = '';
    for (let r = 0; r < ROWS; r++) {
      const row = document.createElement('div');
      row.className = 'row-g';
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = r + 1;
      const pegs = document.createElement('div');
      pegs.className = 'pegs';
      const fb = document.createElement('div');
      fb.className = 'fb';
      fb.style.gridTemplateColumns = `repeat(${Math.ceil(L().pegs / 2)}, 1fr)`;
      if (r < g.guesses.length) {
        const { guess, res } = g.guesses[r];
        slots(pegs, guess);
        for (let k = 0; k < L().pegs; k++) {
          const d = document.createElement('i');
          d.className = k < res.exact ? 'x' : k < res.exact + res.near ? 'n' : '';
          fb.append(d);
        }
      } else if (r === g.guesses.length && !g.over) {
        row.classList.add('current');
        slots(pegs, g.current, (i) => { g.current[i] = null; renderGame(); });
      } else {
        slots(pegs, Array(L().pegs).fill(null));
        row.classList.add('future');
      }
      row.append(num, pegs, fb);
      rows.append(row);
    }
    $('#play-controls').hidden = g.over;
    $('#check').disabled = g.current.includes(null);
    $('#left').textContent = g.over ? '' : P.t('tries', ROWS - g.guesses.length);
    $('#result').hidden = !g.over;
    if (g.over) {
      $('#result-text').textContent = g.won ? P.t('won', g.guesses.length) : P.t('lost');
      slots($('#answer'), g.code);
    }
    const cur = rows.querySelector('.current');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  P.onLang(() => { renderSetup(); if (g && !$('#game').hidden) renderGame(); });

  $('#check').addEventListener('click', () => {
    if (g.current.includes(null)) return;
    const res = score(g.current, g.code);
    g.guesses.push({ guess: g.current, res });
    g.current = Array(L().pegs).fill(null);
    if (res.exact === L().pegs) { g.over = true; g.won = true; P.sounds.win(); P.buzz([100, 50, 100]); }
    else if (g.guesses.length === ROWS) { g.over = true; P.beep(220, 0.5, 'sawtooth', 0, 0.12); }
    else P.beep(500, 0.08, 'triangle');
    renderGame();
  });
  $('#clear').addEventListener('click', () => { g.current.fill(null); renderGame(); });

  function begin() {
    if (s.mode === '2p') {
      makerCode = Array(L().pegs).fill(null);
      palette($('#maker-palette'), (i) => { pick(makerCode, i); renderMaker(); });
      renderMaker();
      show('maker');
    } else {
      startGame(randomCode());
    }
    palette($('#palette'), (i) => { if (g && !g.over) { pick(g.current, i); renderGame(); } });
  }
  $('#start').addEventListener('click', begin);
  $('#again').addEventListener('click', begin);
  $('#to-setup').addEventListener('click', () => { g = null; renderSetup(); show('setup'); });

  renderSetup();
})();
