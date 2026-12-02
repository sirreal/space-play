(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Ultimate tic-tac-toe', p1: 'X', p2: 'O', rules: 'How to play',
      how: 'Win three small boards in a row. The square you play in decides which small board your opponent must play in next (highlighted). If that board is already finished, they can play anywhere.',
    },
    es: {
      title: 'Tres en raya ultimate', p1: 'X', p2: 'O', rules: 'Cómo se juega',
      how: 'Gana tres tableros pequeños en línea. La casilla donde juegas decide en qué tablero pequeño debe jugar tu rival (resaltado). Si ese tablero ya ha terminado, puede jugar donde quiera.',
    },
  });

  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const SYM = ['✕', '◯'];
  const total = [0, 0];
  let starter = 0;
  let g;

  // Winner of a 3x3 array: 0/1, 2 for a full board with no winner, -1 while open.
  function judge(cells) {
    for (const [a, b, c] of LINES) if (cells[a] >= 0 && cells[a] < 2 && cells[a] === cells[b] && cells[a] === cells[c]) return { w: cells[a], line: [a, b, c] };
    return { w: cells.every((x) => x !== -1) ? 2 : -1 };
  }

  const boardEl = $('#board');
  for (let b = 0; b < 9; b++) {
    const sb = document.createElement('div');
    sb.className = 'sb';
    for (let i = 0; i < 9; i++) {
      const c = document.createElement('button');
      c.className = 'c';
      c.dataset.b = b; c.dataset.i = i;
      sb.append(c);
    }
    const big = document.createElement('div');
    big.className = 'big';
    sb.append(big);
    boardEl.append(sb);
  }

  function fresh(first) {
    return { cells: Array.from({ length: 9 }, () => Array(9).fill(-1)), small: Array(9).fill(-1), next: -1, turn: first, first, moves: [], over: false, winner: -1, line: null };
  }

  function apply(b, i) {
    const who = g.turn;
    g.cells[b][i] = who;
    g.moves.push([b, i]);
    if (g.small[b] === -1) g.small[b] = judge(g.cells[b]).w;
    const big = judge(g.small);
    if (big.w === 0 || big.w === 1) { g.over = true; g.winner = big.w; g.line = big.line; }
    else if (big.w === 2 || g.small.every((x) => x !== -1)) { g.over = true; g.winner = -1; }
    g.next = g.small[i] === -1 ? i : -1;
    g.turn = 1 - who;
  }

  const playable = (b) => !g.over && g.small[b] === -1 && (g.next === -1 || g.next === b);

  function render() {
    $('#s1').textContent = total[0];
    $('#s2').textContent = total[1];
    $('#p1').classList.toggle('active', !g.over && g.turn === 0);
    $('#p2').classList.toggle('active', !g.over && g.turn === 1);
    const last = g.moves[g.moves.length - 1];
    [...boardEl.children].forEach((sb, b) => {
      sb.classList.toggle('active', playable(b));
      sb.classList.toggle('done', g.small[b] !== -1);
      sb.classList.toggle('winline', !!(g.line && g.line.includes(b)));
      const big = sb.querySelector('.big');
      big.textContent = g.small[b] === 0 || g.small[b] === 1 ? SYM[g.small[b]] : '';
      big.className = 'big' + (g.small[b] >= 0 && g.small[b] < 2 ? ' p' + (g.small[b] + 1) : '');
      sb.querySelectorAll('.c').forEach((c, i) => {
        const v = g.cells[b][i];
        c.textContent = v >= 0 ? SYM[v] : '';
        c.className = 'c' + (v >= 0 ? ' p' + (v + 1) : '') + (last && last[0] === b && last[1] === i ? ' last' : '');
      });
    });
    if (g.over) $('#status').textContent = g.winner === -1 ? P.t('draw') : P.t('wins', SYM[g.winner]);
    else $('#status').textContent = P.t('turn', SYM[g.turn]);
    $('#undo').disabled = !g.moves.length || g.over;
  }
  P.onLang(() => g && render());

  boardEl.addEventListener('click', (e) => {
    const c = e.target.closest('.c');
    if (!c) return;
    const b = +c.dataset.b, i = +c.dataset.i;
    if (!playable(b) || g.cells[b][i] !== -1) return;
    apply(b, i);
    if (g.over) {
      if (g.winner >= 0) total[g.winner]++;
      P.sounds.win(); P.buzz([100, 50, 100]);
    } else if (g.small[b] !== -1) {
      P.beep(660, 0.12, 'triangle');
    } else {
      P.sounds.tap();
    }
    render();
  });

  // Undo replays every move but the last.
  $('#undo').addEventListener('click', () => {
    const moves = g.moves.slice(0, -1);
    g = fresh(g.first);
    moves.forEach(([b, i]) => apply(b, i));
    render();
  });
  $('#new').addEventListener('click', () => { g = fresh(starter); starter = 1 - starter; render(); });

  g = fresh(starter); starter = 1 - starter;
  render();
})();
