// Shared helpers for every game: language, storage, sound, small utilities.
(() => {
  const load = (k, f) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v ?? f; } catch (e) { return f; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const LANG_KEY = 'play.lang';
  let lang = load(LANG_KEY, null)
    || (load('play.charades.settings', {}) || {}).lang
    || ((navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en');

  const common = {
    en: { back: '← Home', newGame: 'New game', again: 'Play again', undo: 'Undo', draw: "It's a draw!", wins: (n) => `${n} wins!`, turn: (n) => `${n}'s turn` },
    es: { back: '← Inicio', newGame: 'Nueva partida', again: 'Otra vez', undo: 'Deshacer', draw: '¡Empate!', wins: (n) => `¡Gana ${n}!`, turn: (n) => `Turno de ${n}` },
  };
  let dict = null;
  const listeners = [];

  function t(k, ...a) {
    const v = (dict && dict[lang] && dict[lang][k]) ?? common[lang][k] ?? k;
    return typeof v === 'function' ? v(...a) : v;
  }

  function apply() {
    document.querySelectorAll('.lang-seg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    if (!dict) return;
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    if (dict[lang].title) document.title = `${t('title')} · sirreal play`;
    listeners.forEach((f) => f(lang));
  }

  function setLang(v) { lang = v; save(LANG_KEY, v); apply(); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.lang-seg button');
    if (b) setLang(b.dataset.lang);
  });

  // Sound: one setting for every game. Carry over an earlier charades-only choice.
  const SOUND_KEY = 'play.sound';
  if (localStorage.getItem(SOUND_KEY) === null && (load('play.charades.settings', {}) || {}).sound === false) save(SOUND_KEY, false);
  let soundOn = load(SOUND_KEY, true);

  function renderSound() {
    document.querySelectorAll('.sound-btn').forEach((b) => {
      b.textContent = soundOn ? '🔊' : '🔇';
      b.setAttribute('aria-pressed', String(soundOn));
      b.setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
    });
  }
  function setSound(v) { soundOn = v; save(SOUND_KEY, v); renderSound(); if (v) beep(880, 0.08); }

  // Pages without their own sound button get one in the header.
  if (!document.querySelector('.sound-btn')) {
    const host = document.querySelector('.top, .brand');
    if (host) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'icon-btn sound-btn';
      b.style.alignSelf = 'center';
      const ls = host.querySelector('.lang-seg');
      if (ls) host.insertBefore(b, ls); else { b.style.marginLeft = 'auto'; host.append(b); }
    }
  }
  document.addEventListener('click', (e) => { if (e.target.closest('.sound-btn')) setSound(!soundOn); });
  window.addEventListener('storage', (e) => { if (e.key === SOUND_KEY) { soundOn = load(SOUND_KEY, true); renderSound(); } });

  const col = document.querySelector('.wrap');
  if (col && !document.querySelector('.made-with')) {
    const f = document.createElement('footer');
    f.className = 'made-with';
    f.innerHTML = `
      <a href="https://sirre.al/">sirre.al</a>
      <a href="https://github.com/sirreal/space-play">GitHub</a>
      <a href="https://spacefast.com/" rel="noopener"><img src="/made-with-spacefast.svg" alt="Made with Spacefast" width="196" height="16"></a>`;
    col.append(f);
  }

  // Short synthesized tones, so nothing needs downloading.
  let audio = null;
  function beep(freq, dur, type = 'sine', when = 0, vol = 0.2) {
    if (!soundOn) return;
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
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const sounds = {
    tap() { beep(600, 0.05, 'triangle', 0, 0.12); },
    win() { beep(523, 0.12, 'triangle'); beep(659, 0.12, 'triangle', 0.12); beep(784, 0.3, 'triangle', 0.24); },
    alarm() { for (let i = 0; i < 4; i++) beep(880, 0.15, 'square', i * 0.25, 0.15); },
  };

  window.Play = {
    load, save, t, setLang, setSound, beep, buzz, shuffle, sounds,
    get lang() { return lang; },
    get soundOn() { return soundOn; },
    onLang(f) { listeners.push(f); },
    init(d) { dict = d; apply(); },
    $: (s) => document.querySelector(s),
  };
  apply();
  renderSound();
})();
