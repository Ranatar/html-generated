// Страница машины: показ кадров, камера, подписи и музыка. Сами кадры рисует machine.js.
{
  const START = 120; // кадр, с которого начинается музыка
  const LOOP_SECONDS = 58.8; // полный круг листа = длина пьесы
  const FILE_MARGIN = 0.5; // запас петли по краям music-box.mp3
  const FPS = 20;

  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const wrap = (x, n) => ((x % n) + n) % n;

  const view = $('view');
  const ctx = view.getContext('2d');
  const small = document.createElement('canvas');
  small.width = W;
  small.height = H;
  const smallCtx = small.getContext('2d');
  const image = smallCtx.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer);
  const palette = NAMES.map(name => {
    const v = parseInt(PAL[name].slice(1), 16);
    return ((255 << 24) | ((v & 255) << 16) | (((v >> 8) & 255) << 8) | (v >> 16)) >>> 0;
  });

  let running = !reduced;
  let time = START; // номер кадра, дробный
  let last = 0;
  let shown = -1;
  let follow = false;
  let pick = null; // приближённая контора; THRONE_ID — Трон
  let caption = '';
  const THRONE_ID = TILES.length;
  const camera = { x: W / 2, y: H / 2, size: W };
  const throneText = {
    ru: 'Трон',
    say: 'Единственное место, куда не доходит ни одна бумага. Рассмотрено прошений: 0.',
  };

  const updatePlay = () => ($('play').textContent = running ? 'Пауза' : 'Пуск');
  updatePlay();

  // --- музыка ---------------------------------------------------------------
  // Свой файл играет через <audio>, вальс — через AudioContext: там петля точна до отсчёта.
  let audio = null; // AudioContext
  let source = null;
  let buffer = null;
  let startedAt = 0;
  let player = null; // <audio>: чужой файл или вальс, если страница открыта с диска
  let playerIsWaltz = false;

  const waltzPosition = () => wrap((time - START) / FPS, LOOP_SECONDS);

  function stopMusic() {
    if (source) source.stop();
    if (player) player.pause();
    source = player = null;
    playerIsWaltz = false;
    $('music').setAttribute('aria-pressed', false);
    $('music').textContent = 'Музыка';
    $('tuneLabel').textContent = 'Своя музыка';
  }

  function startBuffer() {
    source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = FILE_MARGIN;
    source.loopEnd = FILE_MARGIN + LOOP_SECONDS;
    source.connect(audio.destination);
    const position = waltzPosition();
    const at = audio.currentTime + 0.05;
    source.start(at, position + FILE_MARGIN);
    startedAt = at - position + (audio.outputLatency || 0);
  }

  // С диска (file://) браузер не даёт прочитать соседний файл, но проиграть его через <audio> можно.
  async function startFromDisk() {
    player = new Audio('music-box.mp3');
    playerIsWaltz = true;
    player.currentTime = waltzPosition() + FILE_MARGIN;
    await player.play();
  }

  let request = 0;
  $('music').onclick = async () => {
    const mine = ++request;
    const wasOn = $('music').getAttribute('aria-pressed') === 'true';
    stopMusic();
    if (wasOn) return;
    $('music').setAttribute('aria-pressed', true);
    running = true;
    updatePlay();
    try {
      if (location.protocol === 'file:') {
        await startFromDisk();
        return;
      }
      audio ??= new AudioContext();
      await audio.resume();
      if (!buffer) {
        $('music').textContent = 'Загружаю…';
        const response = await fetch('music-box.mp3');
        if (!response.ok) throw new Error(response.status);
        buffer = await audio.decodeAudioData(await response.arrayBuffer());
      }
      if (mine !== request) return;
      $('music').textContent = 'Музыка';
      startBuffer();
    } catch {
      if (mine !== request) return;
      stopMusic();
      $('music').textContent = 'Не загрузилось';
    }
  };

  $('tune').onchange = event => {
    const file = event.target.files[0];
    if (!file) return;
    request++;
    stopMusic();
    player = new Audio(URL.createObjectURL(file));
    player.loop = true;
    running = true;
    updatePlay();
    syncMusic();
    $('tuneLabel').textContent = 'Сменить музыку';
  };

  function syncMusic() {
    if (source) {
      if (running) audio.resume();
      else audio.suspend();
    }
    if (player) {
      if (running) player.play().catch(() => {});
      else player.pause();
    }
  }

  // --- время ------------------------------------------------------------------
  function advance(elapsed) {
    if (source && audio.state === 'running') {
      time = (wrap(audio.currentTime - startedAt, LOOP_SECONDS) * FPS + START) % LAP;
    } else if (player && playerIsWaltz) {
      if (player.currentTime >= FILE_MARGIN + LOOP_SECONDS) player.currentTime -= LOOP_SECONDS;
      time = (wrap(player.currentTime - FILE_MARGIN, LOOP_SECONDS) * FPS + START) % LAP;
    } else if (player && player.duration) {
      time = ((player.currentTime / player.duration) * LAP + START) % LAP;
    } else {
      time = (time + (elapsed / 1000) * FPS) % LAP;
    }
  }

  // --- показ ------------------------------------------------------------------
  function target() {
    if (follow) return { x: heroAt.x, y: heroAt.y, size: 128 };
    if (pick === THRONE_ID) return { x: W / 2, y: H / 2, size: 200 };
    if (pick !== null) {
      const [column, row] = TILES[pick].at;
      return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE, size: 112 };
    }
    return { x: W / 2, y: H / 2, size: W };
  }

  function paint() {
    const frame = Math.floor(time);
    if (frame !== shown) {
      const indices = render(frame);
      for (let i = 0; i < indices.length; i++) pixels[i] = palette[indices[i]];
      smallCtx.putImageData(image, 0, 0);
      shown = frame;
    }
    const goal = target();
    const ease = reduced ? 1 : 0.12;
    for (const key of ['x', 'y', 'size']) camera[key] += (goal[key] - camera[key]) * ease;
    const { size } = camera;
    const x = Math.max(0, Math.min(W - size, camera.x - size / 2));
    const y = Math.max(0, Math.min(H - size, camera.y - size / 2));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, x, y, size, size, 0, 0, view.width, view.height);

    const office = pick === THRONE_ID ? throneText : TILES[pick ?? heroAt.i];
    if (caption !== office.ru) {
      caption = office.ru;
      const name = document.createElement('b');
      name.textContent = `${office.ru}. `;
      $('say').replaceChildren(name, office.say);
    }
  }

  function tick(now) {
    const elapsed = Math.min(100, now - last);
    last = now;
    if (running) advance(elapsed);
    paint();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // --- управление -------------------------------------------------------------
  $('play').onclick = () => {
    running = !running;
    updatePlay();
    syncMusic();
  };

  $('follow').onclick = () => {
    follow = !follow;
    pick = null;
    $('follow').setAttribute('aria-pressed', follow);
  };

  view.onclick = event => {
    if (follow) {
      $('follow').click();
      return;
    }
    if (pick !== null) {
      pick = null;
      return;
    }
    const box = view.getBoundingClientRect();
    const column = Math.floor(((event.clientX - box.left) / box.width) * 4);
    const row = Math.floor(((event.clientY - box.top) / box.height) * 4);
    const found = TILES.findIndex(({ at }) => at[0] === column && at[1] === row);
    pick = found < 0 ? THRONE_ID : found;
  };
}
