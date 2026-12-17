(() => {
  'use strict';

  // ---------- Text ----------
  const T = {
    en: {
      title: 'Charades', back: '← Home', words: 'Words', time: 'Time', controls: 'Controls',
      tilt: 'Tilt', tap: 'Tap', pick: 'Pick a category', mix: 'Mix everything', count: (n) => `${n} words`,
      howTilt: 'Hold the phone on your forehead with the screen facing out. The others act it out. Tilt down when you guess it, tilt up to pass.',
      howTap: 'Look at the word and act it out without talking. Tap ✓ when someone guesses it, ✗ to pass.',
      forehead: 'Put the phone on your forehead', foreheadSub: 'Screen facing out',
      tapStart: 'Tap to start', tapStartSub: 'Act it out, no talking!',
      noSensor: 'No motion sensor found, so this round uses tap controls.',
      correct: 'Correct!', pass: 'Pass', timesUp: "Time's up!",
      score: (n) => (n === 1 ? '1 correct' : `${n} correct`),
      again: 'Play again', categories: 'Categories', fixHint: 'Tap a word to fix it.',
    },
    es: {
      title: 'Mímica', back: '← Inicio', words: 'Palabras', time: 'Tiempo', controls: 'Control',
      tilt: 'Inclinar', tap: 'Tocar', pick: 'Elige una categoría', mix: 'Todo mezclado', count: (n) => `${n} palabras`,
      howTilt: 'Ponte el móvil en la frente con la pantalla hacia fuera. Los demás hacen la mímica. Inclina hacia abajo si aciertas, hacia arriba para pasar.',
      howTap: 'Mira la palabra y represéntala sin hablar. Toca ✓ cuando alguien acierte, ✗ para pasar.',
      forehead: 'Ponte el móvil en la frente', foreheadSub: 'Con la pantalla hacia fuera',
      tapStart: 'Toca para empezar', tapStartSub: '¡Sin hablar!',
      noSensor: 'No hay sensor de movimiento: esta ronda se juega tocando.',
      correct: '¡Correcto!', pass: 'Paso', timesUp: '¡Tiempo!',
      score: (n) => (n === 1 ? '1 acierto' : `${n} aciertos`),
      again: 'Otra vez', categories: 'Categorías', fixHint: 'Toca una palabra para corregirla.',
    },
  };

  // ---------- Settings ----------
  const SETTINGS_KEY = 'play.charades.settings';
  const defaults = {
    lang: (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en',
    time: 60,
    mode: 'ontouchstart' in window ? 'tilt' : 'tap',
    sound: true,
  };
  const load = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
  };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
  const settings = { ...defaults, ...load(SETTINGS_KEY, {}) };
  // The language is shared with the other games.
  if (window.Play) settings.lang = Play.lang;
  const t = (k, ...a) => { const v = T[settings.lang][k]; return typeof v === 'function' ? v(...a) : v; };

  // ---------- Categories and decks ----------
  const CATS = window.CATEGORIES;
  const MIX = {
    id: 'mix', icon: '🎲', color: '#475569', name: { en: 'Mix everything', es: 'Todo mezclado' },
    get words() {
      const seen = new Set();
      return CATS.flatMap((c) => c.words).filter(([en]) => !seen.has(en) && seen.add(en));
    },
  };
  const allCats = () => [...CATS, MIX];
  const findCat = (id) => allCats().find((c) => c.id === id);

  // Words already shown are remembered per category, so rounds don't repeat until the list runs out.
  const usedKey = (id) => `play.charades.used.${id}`;
  function drawWord(cat) {
    const words = cat.words;
    let used = new Set(load(usedKey(cat.id), []));
    let pool = words.filter(([en]) => !used.has(en) && !round.shown.has(en));
    if (!pool.length) {
      used = new Set();
      pool = words.filter(([en]) => !round.shown.has(en));
      if (!pool.length) pool = words;
    }
    const pair = pool[Math.floor(Math.random() * pool.length)];
    used.add(pair[0]);
    save(usedKey(cat.id), [...used]);
    round.shown.add(pair[0]);
    return pair;
  }

  // ---------- DOM ----------
  const $ = (s) => document.querySelector(s);
  const screens = ['home', 'ready', 'countdown', 'play', 'results'];
  function show(id) {
    for (const s of screens) document.getElementById(s).classList.toggle('active', s === id);
  }

  function renderText() {
    document.documentElement.lang = settings.lang;
    document.title = `${t('title')} · sirreal play`;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    $('#how').textContent = settings.mode === 'tilt' ? t('howTilt') : t('howTap');
  }

  function renderSettings() {
    document.querySelectorAll('#lang-seg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === settings.lang));
    document.querySelectorAll('#time-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.time === settings.time));
    document.querySelectorAll('#mode-seg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === settings.mode));
    renderText();
    renderCats();
  }

  function renderCats() {
    const box = $('#cats');
    box.textContent = '';
    for (const c of allCats()) {
      const b = document.createElement('button');
      b.className = 'cat';
      b.style.background = `linear-gradient(135deg, ${c.color}, ${c.color}bb)`;
      b.innerHTML = '<span class="ico"></span><span><div class="nm"></div><div class="ct"></div></span>';
      b.querySelector('.ico').textContent = c.icon;
      b.querySelector('.nm').textContent = c.name[settings.lang];
      b.querySelector('.ct').textContent = t('count', c.words.length);
      b.addEventListener('click', () => startRound(c.id));
      box.append(b);
    }
  }

  function bindSettings() {
    $('#lang-seg').addEventListener('click', (e) => {
      const v = e.target.closest('button')?.dataset.lang; if (!v) return;
      settings.lang = v; save(SETTINGS_KEY, settings); window.Play && Play.setLang(v); renderSettings();
    });
    $('#time-seg').addEventListener('click', (e) => {
      const v = e.target.closest('button')?.dataset.time; if (!v) return;
      settings.time = +v; save(SETTINGS_KEY, settings); renderSettings();
    });
    $('#mode-seg').addEventListener('click', (e) => {
      const v = e.target.closest('button')?.dataset.mode; if (!v) return;
      settings.mode = v; save(SETTINGS_KEY, settings); renderSettings();
    });
  }

  // ---------- Sound and haptics ----------
  let audio = null;
  function beep(freq, dur, type = 'sine', when = 0, vol = 0.25) {
    if (!(window.Play ? Play.soundOn : settings.sound)) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const o = audio.createOscillator();
      const g = audio.createGain();
      const t0 = audio.currentTime + when;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g).connect(audio.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  const sounds = {
    correct() { beep(660, 0.12, 'triangle'); beep(990, 0.22, 'triangle', 0.1); },
    pass() { beep(220, 0.3, 'sawtooth', 0, 0.12); },
    tick() { beep(1200, 0.05, 'square', 0, 0.08); },
    count() { beep(520, 0.15, 'triangle'); },
    go() { beep(880, 0.35, 'triangle'); },
    end() { beep(440, 0.2, 'square', 0, 0.15); beep(330, 0.2, 'square', 0.2, 0.15); beep(220, 0.5, 'square', 0.4, 0.15); },
  };
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  // ---------- Device helpers ----------
  let wakeLock = null;
  async function enterGameMode() {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      }
      await screen.orientation?.lock?.('landscape');
    } catch (e) { /* not supported here: play in whatever orientation the phone is in */ }
    try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (e) {}
  }
  async function leaveGameMode() {
    try { screen.orientation?.unlock?.(); } catch (e) {}
    try { if (document.fullscreenElement) await document.exitFullscreen(); } catch (e) {}
    try { await wakeLock?.release(); } catch (e) {}
    wakeLock = null;
  }
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && round.active && !wakeLock) {
      try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (e) {}
    }
  });

  // Some browsers (iOS Safari) ask before sending motion events. The answer isn't trusted:
  // if no events arrive, showReady() falls back to tap controls.
  async function motionPermission() {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) return false;
    if (typeof DOE.requestPermission === 'function') {
      try { await DOE.requestPermission(); } catch (e) {}
    }
    return true;
  }

  // ---------- Tilt ----------
  // nz is the vertical component of the screen's normal: +1 face up, 0 upright, -1 face down.
  // It comes from beta and gamma, so it works in either landscape direction.
  const TILT_ON = 0.5;    // about 30° from upright
  const TILT_OFF = 0.3;   // about 17°: back to neutral
  const tilt = { nz: null, seen: false };
  window.addEventListener('deviceorientation', (e) => {
    if (e.beta == null || e.gamma == null) return;
    const r = Math.PI / 180;
    tilt.nz = Math.cos(e.beta * r) * Math.cos(e.gamma * r);
    tilt.seen = true;
    onTilt();
  });

  function onTilt() {
    const nz = tilt.nz;
    if (round.phase === 'ready' && round.mode === 'tilt') {
      if (Math.abs(nz) < TILT_OFF) {
        if (!round.uprightSince) round.uprightSince = performance.now();
        else if (performance.now() - round.uprightSince > 600) startCountdown();
      } else {
        round.uprightSince = 0;
      }
    } else if (round.phase === 'play' && round.mode === 'tilt') {
      if (round.needNeutral) {
        if (Math.abs(nz) < TILT_OFF) round.needNeutral = false;
        return;
      }
      if (nz < -TILT_ON) answer(true);
      else if (nz > TILT_ON) answer(false);
    }
  }

  // ---------- Round ----------
  const round = { active: false, shown: new Set() };
  let timers = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; clearInterval(round.tick); };

  async function startRound(catId) {
    const cat = findCat(catId);
    if (!cat) return;
    clearTimers();
    Object.assign(round, {
      active: true, cat, mode: settings.mode, phase: 'ready', results: [], shown: new Set(),
      current: null, locked: false, needNeutral: false, uprightSince: 0,
    });
    beep(1, 0.01); // unlock audio on this tap
    enterGameMode();
    if (round.mode === 'tilt' && !(await motionPermission())) round.mode = 'tap';
    showReady();
  }

  function showReady(note = '') {
    round.phase = 'ready';
    show('ready');
    $('#ready-text').textContent = round.mode === 'tilt' ? t('forehead') : t('tapStart');
    $('#ready-sub').textContent = note || (round.mode === 'tilt' ? t('foreheadSub') : t('tapStartSub'));
    if (round.mode === 'tilt') {
      if (tilt.nz != null) onTilt();
      // No events after a short wait: this device has no usable sensor.
      later(() => {
        if (round.phase === 'ready' && round.mode === 'tilt' && !tilt.seen) {
          round.mode = 'tap';
          showReady(t('noSensor'));
        }
      }, 2000);
    }
  }

  $('#ready').addEventListener('click', (e) => {
    if (e.target.closest('[data-action]')) return;
    if (round.phase === 'ready' && round.mode === 'tap') startCountdown();
  });

  function startCountdown() {
    if (round.phase !== 'ready') return;
    round.phase = 'countdown';
    clearTimers();
    show('countdown');
    const el = $('#count');
    let n = 3;
    const step = () => {
      if (round.phase !== 'countdown') return;
      if (n === 0) return startPlay();
      el.textContent = n;
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      sounds.count(); buzz(40);
      n--;
      later(step, 1000);
    };
    step();
  }

  function startPlay() {
    round.phase = 'play';
    const play = $('#play');
    play.classList.toggle('tilt', round.mode === 'tilt');
    play.classList.toggle('tap', round.mode === 'tap');
    $('#flash').className = 'flash';
    show('play');
    sounds.go(); buzz(120);
    round.endsAt = performance.now() + settings.time * 1000;
    round.lastSec = null;
    nextWord();
    round.tick = setInterval(updateTimer, 100);
    updateTimer();
  }

  function updateTimer() {
    const left = Math.max(0, Math.ceil((round.endsAt - performance.now()) / 1000));
    if (left !== round.lastSec) {
      round.lastSec = left;
      const el = $('#timer');
      el.textContent = left;
      el.classList.toggle('low', left <= 5);
      if (left <= 5 && left > 0) sounds.tick();
    }
    if (left === 0) endRound();
  }

  function nextWord() {
    round.current = drawWord(round.cat);
    const el = $('#word');
    el.textContent = round.current[settings.lang === 'es' ? 1 : 0];
    fitWord();
    round.locked = false;
  }

  // Largest font size that fits the box without breaking words.
  function fitWord() {
    const el = $('#word');
    const box = el.parentElement;
    const w = box.clientWidth, h = box.clientHeight;
    let size = Math.min(w * 0.22, h * 0.8);
    el.style.fontSize = size + 'px';
    while (size > 16 && (el.scrollWidth > w || el.scrollHeight > h)) {
      size *= 0.92;
      el.style.fontSize = size + 'px';
    }
  }
  window.addEventListener('resize', () => { if (round.phase === 'play') fitWord(); });

  function answer(ok) {
    if (round.phase !== 'play' || round.locked) return;
    round.locked = true;
    round.needNeutral = round.mode === 'tilt';
    round.results.push({ pair: round.current, ok });
    const flash = $('#flash');
    flash.className = 'flash ' + (ok ? 'ok' : 'pass');
    flash.textContent = ok ? t('correct') : t('pass');
    ok ? sounds.correct() : sounds.pass();
    buzz(ok ? 60 : [30, 40, 30]);
    later(() => {
      if (round.phase !== 'play') return;
      flash.className = 'flash';
      nextWord();
    }, 800);
  }

  $('#tap-zones').addEventListener('click', (e) => {
    const z = e.target.closest('[data-answer]');
    if (z && round.mode === 'tap') answer(z.dataset.answer === 'ok');
  });

  function endRound() {
    if (round.phase !== 'play') return;
    round.phase = 'ending';
    clearTimers();
    const flash = $('#flash');
    flash.className = 'flash end';
    flash.textContent = t('timesUp');
    sounds.end(); buzz([200, 100, 200]);
    later(showResults, 1600);
  }

  function showResults() {
    round.phase = 'results';
    round.active = false;
    leaveGameMode();
    renderResults();
    show('results');
    window.scrollTo(0, 0);
  }

  function renderResults() {
    const list = $('#result-list');
    list.textContent = '';
    const idx = settings.lang === 'es' ? 1 : 0;
    round.results.forEach((r) => {
      const li = document.createElement('li');
      li.className = r.ok ? 'ok' : '';
      li.innerHTML = '<span class="mark"></span><span class="txt"></span>';
      li.querySelector('.mark').textContent = r.ok ? '✓' : '✗';
      li.querySelector('.txt').textContent = r.pair[idx];
      li.addEventListener('click', () => { r.ok = !r.ok; renderResults(); });
      list.append(li);
    });
    $('#score').textContent = t('score', round.results.filter((r) => r.ok).length);
  }

  function quit() {
    clearTimers();
    round.phase = 'idle';
    round.active = false;
    leaveGameMode();
    show('home');
  }
  document.querySelectorAll('[data-action="quit"]').forEach((b) => b.addEventListener('click', quit));
  $('#again-btn').addEventListener('click', () => startRound(round.cat.id));
  $('#cats-btn').addEventListener('click', () => { show('home'); window.scrollTo(0, 0); });

  // Android back button during a round goes home instead of leaving the page.
  history.replaceState({ screen: 'home' }, '');
  history.pushState({ screen: 'game' }, '');
  window.addEventListener('popstate', () => {
    if (round.active) quit();
    else if (document.getElementById('home').classList.contains('active')) { history.back(); return; }
    else show('home');
    history.pushState({ screen: 'game' }, '');
  });

  bindSettings();
  renderSettings();
})();
