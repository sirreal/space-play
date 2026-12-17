(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: { title: 'Connect Four', p1: 'Red', p2: 'Yellow', how: 'Tap a column to drop a disc. Get four in a row across, down or diagonally.' },
    es: { title: 'Cuatro en raya', p1: 'Rojo', p2: 'Amarillo', how: 'Toca una columna para soltar una ficha. Consigue cuatro en línea: horizontal, vertical o diagonal.' },
  });

  const COLS = 7, ROWS = 6;
  const score = [0, 0];
  let starter = 0;
  let g;

  const boardEl = $('#board');
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.r = r; cell.dataset.c = c;
      boardEl.append(cell);
    }
  }
  const cellAt = (r, c) => boardEl.children[r * COLS + c];

  function newGame() {
    g = { grid: Array.from({ length: ROWS }, () => Array(COLS).fill(-1)), turn: starter, moves: [], over: false };
    starter = 1 - starter;
    for (const cell of boardEl.children) cell.textContent = '', cell.classList.remove('win');
    render();
  }

  function render() {
    $('#s1').textContent = score[0];
    $('#s2').textContent = score[1];
    $('#p1').classList.toggle('active', !g.over && g.turn === 0);
    $('#p2').classList.toggle('active', !g.over && g.turn === 1);
    boardEl.classList.toggle('over', g.over);
    boardEl.dataset.turn = g.turn;
    if (!g.over) $('#status').textContent = P.t('turn', P.t(g.turn ? 'p2' : 'p1'));
    $('#undo').disabled = !g.moves.length || g.over;
  }
  P.onLang(() => { if (g) { render(); if (g.over) showResult(); } });

  function lineFrom(r, c, dr, dc, who) {
    const cells = [[r, c]];
    for (const sgn of [1, -1]) {
      let rr = r + dr * sgn, cc = c + dc * sgn;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && g.grid[rr][cc] === who) {
        cells.push([rr, cc]); rr += dr * sgn; cc += dc * sgn;
      }
    }
    return cells;
  }

  function drop(c) {
    if (g.over) return;
    let r = ROWS - 1;
    while (r >= 0 && g.grid[r][c] !== -1) r--;
    if (r < 0) return;
    const who = g.turn;
    g.grid[r][c] = who;
    g.moves.push([r, c]);
    const disc = document.createElement('div');
    disc.className = 'disc p' + (who + 1);
    disc.style.setProperty('--fall', (r + 1));
    cellAt(r, c).append(disc);
    P.sounds.tap();

    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = lineFrom(r, c, dr, dc, who);
      if (line.length >= 4) {
        g.over = true; g.winner = who;
        score[who]++;
        line.forEach(([rr, cc]) => cellAt(rr, cc).classList.add('win'));
        P.sounds.win(); P.buzz([100, 50, 100]);
        render(); showResult();
        return;
      }
    }
    if (g.moves.length === ROWS * COLS) { g.over = true; g.winner = -1; render(); showResult(); return; }
    g.turn = 1 - who;
    render();
  }

  function showResult() {
    $('#status').textContent = g.winner === -1 ? P.t('draw') : P.t('wins', P.t(g.winner ? 'p2' : 'p1'));
  }

  boardEl.addEventListener('click', (e) => {
    const cell = e.target.closest('.cell');
    if (cell) drop(+cell.dataset.c);
  });
  $('#undo').addEventListener('click', () => {
    const m = g.moves.pop();
    if (!m) return;
    g.grid[m[0]][m[1]] = -1;
    cellAt(m[0], m[1]).textContent = '';
    g.turn = 1 - g.turn;
    render();
  });
  $('#new').addEventListener('click', newGame);

  newGame();
})();
