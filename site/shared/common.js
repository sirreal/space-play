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
      <a class="github" href="https://github.com/sirreal/space-play"><svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg><span>GitHub</span></a>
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
