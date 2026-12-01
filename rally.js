(() => {
  'use strict';

  const court = document.querySelector('.court');
  const ball = document.querySelector('#rally-ball');
  const nearPaddle = document.querySelector('#near-paddle');
  const farPaddle = document.querySelector('#far-paddle');
  const button = document.querySelector('#rally-button');
  const status = document.querySelector('#rally-status');
  const count = document.querySelector('#rally-count');
  const best = document.querySelector('#rally-best');
  const music = document.querySelector('#warmup-music');
  const musicToggle = document.querySelector('#music-toggle');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const farEnd = 28;
  const nearEnd = 82;
  const hitLine = 68;
  let position = { x: 50, y: farEnd };
  let score = 0;
  let bestScore = 0;
  let playing = false;
  let practice = false;
  let hittable = false;
  let flight;
  let frame;
  let startMusicOnServe = true;

  function playMusic() {
    music.play().catch(() => {});
  }

  music.volume = .32;
  music.addEventListener('play', () => { musicToggle.textContent = '暂停音乐'; });
  music.addEventListener('pause', () => { musicToggle.textContent = '播放音乐'; });
  musicToggle.addEventListener('click', () => {
    startMusicOnServe = false;
    if (music.paused) {
      playMusic();
    } else {
      music.pause();
    }
  });
  musicToggle.hidden = false;

  function placeBall(x, y) {
    position = { x, y };
    ball.style.left = x + '%';
    ball.style.top = y + '%';
  }

  function markTarget(ready) {
    if (ready === hittable) return;
    hittable = ready;
    court.classList.toggle('is-hittable', ready);
  }

  function clearSwings() {
    nearPaddle?.classList.remove('is-swinging');
    farPaddle?.classList.remove('is-swinging');
  }

  function startFlight(incoming) {
    const direction = score % 2 === 0 ? 1 : -1;
    const time = Math.max(920, 1630 - score * 52);
    flight = {
      incoming,
      from: position,
      to: { x: 50 + direction * (incoming ? 7 : -5), y: incoming ? nearEnd : farEnd },
      duration: incoming ? time : time * 0.75,
      elapsed: 0,
      lastFrame: performance.now(),
    };
    clearSwings();
    (incoming ? farPaddle : nearPaddle)?.classList.add('is-swinging');
    frame = requestAnimationFrame(step);
  }

  function finish(message) {
    cancelAnimationFrame(frame);
    playing = false;
    markTarget(false);
    clearSwings();
    button.textContent = '再来一局';
    status.textContent = message;
  }

  function step(now) {
    // A backgrounded tab should not consume the whole return window.
    flight.elapsed += Math.min(100, Math.max(0, now - flight.lastFrame));
    flight.lastFrame = now;
    const progress = Math.min(1, flight.elapsed / flight.duration);
    const { from, to, incoming } = flight;
    const y = from.y + (to.y - from.y) * progress;
    placeBall(from.x + (to.x - from.x) * progress, y);
    markTarget(incoming && y >= hitLine);

    if (progress < 1) {
      frame = requestAnimationFrame(step);
    } else if (incoming) {
      finish('球落地了。这局接住 ' + score + ' 球，再来一局！');
    } else {
      startFlight(true);
    }
  }

  function setScore(value) {
    score = value;
    bestScore = Math.max(bestScore, score);
    count.textContent = String(score);
    best.textContent = String(bestScore);
  }

  function play() {
    if (!playing) {
      if (startMusicOnServe) {
        startMusicOnServe = false;
        playMusic();
      }
      playing = true;
      practice = motion.matches;
      setScore(0);
      button.textContent = '回球';

      if (practice) {
        placeBall(50, 75);
        markTarget(true);
        status.textContent = '练习模式。按回球接球，没有时间限制。';
      } else {
        placeBall(50, farEnd);
        status.textContent = '等球进入靠近你的绿色回球区，再按回球。';
        startFlight(true);
      }
      return;
    }

    if (!hittable) {
      finish('打早了。等球进入回球区，再按回球。');
      return;
    }

    setScore(score + 1);
    status.textContent = '好球！已接住 ' + score + ' 球。';
    if (practice) return;

    cancelAnimationFrame(frame);
    markTarget(false);
    startFlight(false);
  }

  button.addEventListener('click', play);
  court.addEventListener('click', (event) => {
    if (!event.target.closest('button, a, input, select, textarea')) play();
  });
})();
