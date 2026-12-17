(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Spy', players: 'Players', spies: 'Spies', timer: 'Timer', hint: 'Spy sees',
      hintCat: 'Category', hintNone: 'Nothing',
      how: 'Everyone sees the same secret word except the spy. Take turns asking each other questions about it. Find the spy before the spy works out the word!',
      names: 'Names', category: 'Category', mix: 'Mix everything', start: 'Start',
      passTo: 'Pass the phone to', tapSee: 'Tap to see your word', onlyYou: "Make sure nobody else is looking!",
      youSpy: 'You are the spy!', spyHintCat: (c) => `The category is ${c}.`, spyHintNone: 'Listen carefully and blend in.',
      yourWord: 'The secret word is', hidePass: 'Hide and pass on',
      allSeen: 'Everyone has seen their word', firstAsks: (n) => `${n} asks first`,
      revealSpy: 'Reveal the spy', spyWas: 'The spy was', spiesWere: 'The spies were', wordWas: 'The word was',
      setup: 'Change settings', player: (i) => `Player ${i}`, timeUp: "Time's up! Vote for the spy.",
      noTimer: 'No timer. Vote when you are ready.',
    },
    es: {
      title: 'Espía', players: 'Jugadores', spies: 'Espías', timer: 'Tiempo', hint: 'El espía ve',
      hintCat: 'Categoría', hintNone: 'Nada',
      how: 'Todos ven la misma palabra secreta menos el espía. Haced preguntas por turnos sobre ella. ¡Descubrid al espía antes de que adivine la palabra!',
      names: 'Nombres', category: 'Categoría', mix: 'Todo mezclado', start: 'Empezar',
      passTo: 'Pasa el móvil a', tapSee: 'Toca para ver tu palabra', onlyYou: '¡Que no mire nadie más!',
      youSpy: '¡Eres el espía!', spyHintCat: (c) => `La categoría es ${c}.`, spyHintNone: 'Escucha con atención y disimula.',
      yourWord: 'La palabra secreta es', hidePass: 'Ocultar y pasar',
      allSeen: 'Todos han visto su palabra', firstAsks: (n) => `Empieza preguntando ${n}`,
      revealSpy: 'Descubrir al espía', spyWas: 'El espía era', spiesWere: 'Los espías eran', wordWas: 'La palabra era',
      setup: 'Cambiar ajustes', player: (i) => `Jugador ${i}`, timeUp: '¡Tiempo! Votad quién es el espía.',
      noTimer: 'Sin tiempo. Votad cuando estéis listos.',
    },
  });

  const KEY = 'play.spy.settings';
  const s = Object.assign({ players: 4, spies: 1, minutes: 5, hint: 'cat', cat: 'mix', names: [] }, P.load(KEY, {}));
  const persist = () => P.save(KEY, s);
  const CATS = window.CATEGORIES;
  const idx = () => (P.lang === 'es' ? 1 : 0);

  const nameOf = (i) => (s.names[i] || '').trim() || P.t('player', i + 1);

  // ---------- Setup ----------
  function renderSetup() {
    $('#pcount').textContent = s.players;
    if (s.players < 5) s.spies = 1;
    document.querySelectorAll('#spy-seg button').forEach((b) => {
      b.classList.toggle('on', +b.dataset.n === s.spies);
      b.disabled = +b.dataset.n === 2 && s.players < 5;
    });
    document.querySelectorAll('#time-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.m === s.minutes));
    document.querySelectorAll('#hint-seg button').forEach((b) => b.classList.toggle('on', b.dataset.h === s.hint));

    const names = $('#names');
    names.textContent = '';
    for (let i = 0; i < s.players; i++) {
      const inp = document.createElement('input');
      inp.className = 'name';
      inp.placeholder = P.t('player', i + 1);
      inp.value = s.names[i] || '';
      inp.maxLength = 16;
      inp.addEventListener('input', () => { s.names[i] = inp.value; persist(); });
      names.append(inp);
    }

    const cats = $('#cats');
    cats.textContent = '';
    for (const c of [...CATS, { id: 'mix', icon: '🎲', name: { en: P.t('mix'), es: P.t('mix') } }]) {
      const b = document.createElement('button');
      b.className = 'chip' + (s.cat === c.id ? ' on' : '');
      b.textContent = `${c.icon} ${c.name[P.lang]}`;
      b.addEventListener('click', () => { s.cat = c.id; persist(); renderSetup(); });
      cats.append(b);
    }
  }

  $('#pminus').addEventListener('click', () => { s.players = Math.max(3, s.players - 1); persist(); renderSetup(); });
  $('#pplus').addEventListener('click', () => { s.players = Math.min(12, s.players + 1); persist(); renderSetup(); });
  $('#spy-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) { s.spies = +b.dataset.n; persist(); renderSetup(); } });
  $('#time-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.minutes = +b.dataset.m; persist(); renderSetup(); } });
  $('#hint-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.hint = b.dataset.h; persist(); renderSetup(); } });
  P.onLang(() => { renderSetup(); if (game) renderStep(); });

  // ---------- Game ----------
  let game = null;
  let timer = null;

  function show(id) {
    for (const sec of ['setup', 'pass', 'reveal', 'play', 'end']) $('#' + sec).hidden = sec !== id;
    window.scrollTo(0, 0);
  }

  function pickWord() {
    const pool = s.cat === 'mix' ? CATS : CATS.filter((c) => c.id === s.cat);
    const cat = pool[Math.floor(Math.random() * pool.length)];
    // Avoid repeating recent words.
    const recent = P.load('play.spy.recent', []);
    let options = cat.words.filter(([en]) => !recent.includes(en));
    if (!options.length) options = cat.words;
    const pair = options[Math.floor(Math.random() * options.length)];
    P.save('play.spy.recent', [pair[0], ...recent].slice(0, 60));
    return { cat, pair };
  }

  $('#start').addEventListener('click', () => {
    const { cat, pair } = pickWord();
    const order = P.shuffle([...Array(s.players).keys()]);
    game = {
      cat, pair, step: 0, phase: 'pass',
      spies: order.slice(0, s.spies).sort((a, b) => a - b),
      first: Math.floor(Math.random() * s.players),
    };
    renderStep();
  });

  function renderStep() {
    if (game.phase === 'pass') {
      $('#pass-name').textContent = nameOf(game.step);
      show('pass');
    } else if (game.phase === 'reveal') {
      const spy = game.spies.includes(game.step);
      $('#reveal').classList.toggle('is-spy', spy);
      $('#role-title').textContent = spy ? P.t('youSpy') : P.t('yourWord');
      $('#role-word').textContent = spy ? '🕵️' : game.pair[idx()];
      $('#role-sub').textContent = spy
        ? (s.hint === 'cat' ? P.t('spyHintCat', game.cat.name[P.lang]) : P.t('spyHintNone'))
        : `${game.cat.icon} ${game.cat.name[P.lang]}`;
      show('reveal');
    } else if (game.phase === 'play') {
      $('#first').textContent = P.t('firstAsks', nameOf(game.first));
      show('play');
    } else if (game.phase === 'end') {
      $('#spy-label').textContent = game.spies.length > 1 ? P.t('spiesWere') : P.t('spyWas');
      $('#spy-names').textContent = game.spies.map(nameOf).join(' + ');
      $('#end-word').textContent = game.pair[idx()];
      show('end');
    }
  }

  $('#pass').addEventListener('click', () => { game.phase = 'reveal'; P.sounds.tap(); renderStep(); });
  $('#hide').addEventListener('click', () => {
    game.step++;
    if (game.step < s.players) {
      game.phase = 'pass';
    } else {
      game.phase = 'play';
      startTimer();
    }
    renderStep();
  });

  function startTimer() {
    clearInterval(timer);
    const el = $('#clock');
    el.classList.remove('done');
    if (!s.minutes) { el.textContent = '∞'; $('#clock-note').textContent = P.t('noTimer'); return; }
    $('#clock-note').textContent = '';
    const end = Date.now() + s.minutes * 60000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (left === 0) {
        clearInterval(timer);
        el.classList.add('done');
        $('#clock-note').textContent = P.t('timeUp');
        P.sounds.alarm(); P.buzz([300, 100, 300]);
      }
    };
    tick();
    timer = setInterval(tick, 250);
  }

  $('#reveal-spy').addEventListener('click', () => { clearInterval(timer); game.phase = 'end'; P.sounds.win(); renderStep(); });
  $('#again').addEventListener('click', () => $('#start').click());
  $('#to-setup').addEventListener('click', () => { game = null; renderSetup(); show('setup'); });

  renderSetup();
})();
