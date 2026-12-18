(() => {
  'use strict';
  const P = window.Play, $ = P.$;

  P.init({
    en: {
      title: 'Stop', time: 'Time', count: 'Categories',
      how: 'Everyone needs paper and a pen. Write one word for each category, starting with the letter. Shout "Stop!" when you finish, or wait for the timer. Score 10 for a unique answer, 5 if someone else wrote the same.',
      roll: 'Pick a letter', stop: 'STOP!', next: 'Next letter', stopped: 'Stop! Pens down.', timeUp: "Time's up! Pens down.",
      letter: 'Letter',
    },
    es: {
      title: 'Stop', time: 'Tiempo', count: 'Categorías',
      how: 'Cada uno necesita papel y boli. Escribe una palabra por categoría que empiece por la letra. Grita "¡Stop!" al terminar, o espera al tiempo. 10 puntos si nadie más la tiene, 5 si se repite.',
      roll: 'Sacar una letra', stop: '¡STOP!', next: 'Otra letra', stopped: '¡Stop! Bolis abajo.', timeUp: '¡Tiempo! Bolis abajo.',
      letter: 'Letra',
    },
  });

  const CATEGORIES = [
    ["Boy's name", 'Nombre de chico'], ["Girl's name", 'Nombre de chica'], ['Country', 'País'], ['City', 'Ciudad'],
    ['Animal', 'Animal'], ['Fruit', 'Fruta'], ['Vegetable', 'Verdura'], ['Food', 'Comida'], ['Colour', 'Color'],
    ['Thing in the house', 'Cosa de casa'], ['Job', 'Profesión'], ['Sport', 'Deporte'], ['Famous person', 'Persona famosa'],
    ['Brand', 'Marca'], ['Film or TV show', 'Película o serie'], ['Body part', 'Parte del cuerpo'], ['Clothing', 'Ropa'],
    ['Something in the sea', 'Algo del mar'], ['Something cold', 'Algo frío'], ['Something round', 'Algo redondo'],
    ['Toy or game', 'Juguete o juego'], ['Musical instrument', 'Instrumento musical'], ['Plant or flower', 'Planta o flor'],
    ['Vehicle', 'Vehículo'], ['Verb', 'Verbo'], ['Adjective', 'Adjetivo'], ['Something at school', 'Algo del colegio'],
    ['Something in a supermarket', 'Algo del supermercado'], ['Cartoon character', 'Personaje de dibujos'],
    ['Insect', 'Insecto'], ['Bird', 'Ave'], ['Dessert', 'Postre'], ['Drink', 'Bebida'],
    ['Something you can break', 'Algo que se puede romper'], ['Something soft', 'Algo blando'],
    ['Superhero or villain', 'Superhéroe o villano'], ['Something in the kitchen', 'Algo de la cocina'],
    ['Holiday destination', 'Lugar de vacaciones'], ['Something with wheels', 'Algo con ruedas'],
    ['Something that makes noise', 'Algo que hace ruido'], ['Something you wear on your feet', 'Algo para los pies'],
    ['Something smelly', 'Algo que huele mal'], ['Something sweet', 'Algo dulce'], ['Hobby', 'Afición'],
  ];
  const LETTERS = {
    en: 'ABCDEFGHIJLMNOPRSTW'.split(''),
    es: 'ABCDEFGHIJLMNOPRSTUV'.split(''),
  };

  const KEY = 'play.stop.settings';
  const s = Object.assign({ time: 120, count: 8 }, P.load(KEY, {}));
  let round = null;
  let timer = null;
  let used = [];

  function renderSettings() {
    document.querySelectorAll('#time-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.v === s.time));
    document.querySelectorAll('#count-seg button').forEach((b) => b.classList.toggle('on', +b.dataset.v === s.count));
  }
  $('#time-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.time = +b.dataset.v; P.save(KEY, s); renderSettings(); } });
  $('#count-seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { s.count = +b.dataset.v; P.save(KEY, s); renderSettings(); } });

  function renderCats() {
    if (!round) return;
    const i = P.lang === 'es' ? 1 : 0;
    const ol = $('#cat-list');
    ol.textContent = '';
    round.cats.forEach((c) => { const li = document.createElement('li'); li.textContent = c[i]; ol.append(li); });
  }
  P.onLang(renderCats);

  function pickLetter() {
    const pool = LETTERS[P.lang];
    let options = pool.filter((l) => !used.includes(l));
    if (!options.length) { used = []; options = pool; }
    const l = options[Math.floor(Math.random() * options.length)];
    used.push(l);
    return l;
  }

  function roll() {
    clearInterval(timer);
    round = { letter: pickLetter(), cats: P.shuffle([...CATEGORIES]).slice(0, s.count), state: 'rolling' };
    $('#setup').hidden = true;
    $('#round').hidden = false;
    $('#stop-btn').hidden = true;
    $('#next-btn').hidden = true;
    $('#banner').textContent = '';
    renderCats();
    window.scrollTo(0, 0);

    // Spin through letters before landing on the chosen one.
    const el = $('#letter');
    const pool = LETTERS[P.lang];
    let n = 0;
    el.classList.add('spin');
    const spin = setInterval(() => {
      el.textContent = pool[Math.floor(Math.random() * pool.length)];
      P.beep(300 + n * 20, 0.03, 'square', 0, 0.06);
      if (++n > 18) {
        clearInterval(spin);
        el.textContent = round.letter;
        el.classList.remove('spin');
        P.beep(880, 0.25, 'triangle');
        P.buzz(80);
        start();
      }
    }, 60);
  }

  function start() {
    round.state = 'play';
    $('#stop-btn').hidden = false;
    const end = Date.now() + s.time * 1000;
    const clock = $('#clock');
    clock.classList.remove('low');
    let last = null;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left !== last) {
        last = left;
        clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        clock.classList.toggle('low', left <= 10);
        if (left <= 10 && left > 0) P.beep(1200, 0.04, 'square', 0, 0.06);
      }
      if (left === 0) finish('timeUp');
    };
    tick();
    timer = setInterval(tick, 200);
  }

  function finish(msg) {
    if (!round || round.state !== 'play') return;
    round.state = 'done';
    clearInterval(timer);
    $('#banner').textContent = P.t(msg);
    $('#stop-btn').hidden = true;
    $('#next-btn').hidden = false;
    P.sounds.alarm();
    P.buzz([300, 100, 300]);
  }

  $('#roll-btn').addEventListener('click', roll);
  $('#next-btn').addEventListener('click', roll);
  $('#stop-btn').addEventListener('click', () => finish('stopped'));
  $('#back-setup').addEventListener('click', () => {
    clearInterval(timer); round = null;
    $('#round').hidden = true; $('#setup').hidden = false;
  });

  renderSettings();
})();
