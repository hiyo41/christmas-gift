/* ============================================================
   christmas gift — interactions
   ============================================================ */

(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  const card = $("#card");
  const yesBtn = $("#yesBtn");
  const noBtn = $("#noBtn");
  const hint = $("#hint");
  const musicToggle = $("#musicToggle");
  const unbox = $("#unbox");
  const unboxStatus = $("#unboxStatus");
  const progressBar = $("#progressBar");
  const scare = $("#scare");
  const video = $("#jumpscare");
  const skipBtn = $("#skipBtn");
  const unmuteBtn = $("#unmuteBtn");
  const after = $("#after");
  const noEnding = $("#noEnding");
  const replayBtn = $("#replayBtn");
  const homeBtn = $("#homeBtn");
  const changeMindBtn = $("#changeMindBtn");
  const closeNoBtn = $("#closeNoBtn");
  const flash = $("#flash");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ==========================================================
     Audio — a tiny music box + soft SFX
     ========================================================== */

  const AudioEngine = (() => {
    let ctx = null;
    let master = null;
    let musicBus = null;
    let enabled = true;
    let musicOn = false;
    let timer = null;
    let nextTime = 0;
    let step = 0;

    const BPM = 112;
    const beat = 60 / BPM;
    const MUSIC_LEVEL = 0.17;

    // Jingle Bells, music-box style. [midi note, beats]
    const MELODY = [
      [64, 1], [64, 1], [64, 1], [64, 1], [64, 1], [64, 1],
      [64, 1], [67, 1], [60, 1], [62, 1], [64, 2],
      [65, 1], [65, 1], [65, 1], [65, 1], [65, 1], [64, 1], [64, 1], [64, 1],
      [64, 1], [62, 1], [62, 1], [64, 1], [62, 1], [67, 2],
      [64, 1], [64, 1], [64, 1], [64, 1], [64, 1], [64, 1],
      [64, 1], [67, 1], [60, 1], [62, 1], [64, 2],
      [65, 1], [65, 1], [65, 1], [65, 1], [65, 1], [64, 1], [64, 1], [64, 1],
      [67, 1], [67, 1], [65, 1], [62, 1], [60, 3],
      [null, 2],
    ];

    function init() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0.0001;
      musicBus.connect(master);

      // A little space, like a music box in a quiet room.
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.31;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.26;
      const wet = ctx.createGain();
      wet.gain.value = 0.2;
      musicBus.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(master);
    }

    function playNote(midi, when, beats) {
      if (!ctx) return;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const dur = Math.max(0.55, beats * beat * 1.9);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.24, when + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      gain.connect(musicBus);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;

      const shimmer = ctx.createOscillator();
      shimmer.type = "triangle";
      shimmer.frequency.value = freq * 2.004;
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.value = 0.16;

      osc.connect(gain);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(gain);

      osc.start(when);
      shimmer.start(when);
      osc.stop(when + dur + 0.1);
      shimmer.stop(when + dur + 0.1);
    }

    function schedule() {
      if (!ctx || !musicOn) return;
      while (nextTime < ctx.currentTime + 0.65) {
        const [midi, beats] = MELODY[step % MELODY.length];
        if (midi) playNote(midi, nextTime, beats);
        nextTime += beats * beat;
        step++;
      }
    }

    function startMusic() {
      if (!enabled) return;
      init();
      if (!ctx || musicOn) return;
      musicOn = true;
      step = 0;
      nextTime = ctx.currentTime + 0.15;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(MUSIC_LEVEL, ctx.currentTime, 0.9);
      schedule();
      timer = window.setInterval(schedule, 140);
    }

    function stopMusic(fade = 0.35) {
      if (!ctx) return;
      musicOn = false;
      window.clearInterval(timer);
      timer = null;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, Math.max(0.03, fade / 3));
    }

    function setEnabled(on) {
      enabled = on;
      if (on) startMusic();
      else stopMusic(0.25);
    }

    function tone({ from, to, dur, type = "sine", level = 0.08, delay = 0 }) {
      init();
      if (!ctx) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(level, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    function boop() {
      tone({ from: 420, to: 230, dur: 0.16, type: "sine", level: 0.06 });
    }

    function sparkle() {
      [72, 76, 79, 84].forEach((midi, i) => {
        const f = 440 * Math.pow(2, (midi - 69) / 12);
        tone({ from: f, to: f, dur: 0.5, type: "triangle", level: 0.05, delay: i * 0.06 });
      });
    }

    function pop() {
      tone({ from: 180, to: 90, dur: 0.25, type: "sine", level: 0.09 });
    }

    return { init, startMusic, stopMusic, setEnabled, boop, sparkle, pop, isEnabled: () => enabled };
  })();

  /* ==========================================================
     Music toggle + first-gesture start
     ========================================================== */

  musicToggle.addEventListener("click", () => {
    const on = !musicToggle.classList.contains("is-on");
    musicToggle.classList.toggle("is-on", on);
    musicToggle.setAttribute("aria-pressed", String(on));
    AudioEngine.setEnabled(on);
  });

  function firstGesture() {
    if (AudioEngine.isEnabled()) AudioEngine.startMusic();
    window.removeEventListener("pointerdown", firstGesture);
    window.removeEventListener("keydown", firstGesture);
  }
  window.addEventListener("pointerdown", firstGesture, { passive: true });
  window.addEventListener("keydown", firstGesture);

  /* ==========================================================
     Fairy lights
     ========================================================== */

  (function buildLights() {
    const host = $("#lights");
    const palette = ["#ffc9dd", "#ffe3b3", "#e2d4ff", "#c9f2e4", "#ffd6e4"];
    const count = window.innerWidth < 620 ? 12 : 19;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "light";
      const spread = count > 1 ? (i * 94) / (count - 1) : 50;
      el.style.left = `${3 + spread + (Math.random() * 2 - 1)}%`;
      el.style.height = `${26 + Math.random() * 62}px`;
      el.style.setProperty("--c", palette[i % palette.length]);
      el.style.setProperty("--delay", `${(-Math.random() * 7).toFixed(2)}s`);
      host.appendChild(el);
    }
  })();

  /* ==========================================================
     Snow / sparkle canvas
     ========================================================== */

  (function snow() {
    const canvas = $("#snow");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let flakes = [];
    let last = performance.now();
    let clock = 0;

    const makeFlake = (anywhere) => {
      const star = Math.random() < 0.075;
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -14,
        r: star ? 1.6 + Math.random() * 2.2 : 0.7 + Math.random() * 2.4,
        vy: 0.25 + Math.random() * 0.7,
        vx: -0.14 + Math.random() * 0.28,
        a: 0.22 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        star,
        pink: Math.random() < 0.2,
      };
    };

    const init = () => {
      const count = Math.round(Math.min(150, Math.max(36, (W * H) / 14500)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      init();
      if (reduceMotion) draw();
    };

    const drawStar = (x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i - Math.PI / 2;
        const rad = i % 2 ? r * 0.42 : r * 1.9;
        ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        ctx.globalAlpha = f.a;
        ctx.fillStyle = f.pink ? "#ffd2e4" : "#ffffff";
        if (f.star) drawStar(f.x, f.y, f.r);
        else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now) => {
      const dt = Math.min(34, now - last);
      last = now;
      clock += dt;

      for (const f of flakes) {
        f.y += f.vy * dt * 0.062;
        f.x += (f.vx + Math.sin(clock * 0.00045 + f.phase) * 0.22) * dt * 0.062;
        if (f.y > H + 16) Object.assign(f, makeFlake(false));
        if (f.x < -16) f.x = W + 16;
        else if (f.x > W + 16) f.x = -16;
      }
      draw();
      requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener("resize", resize);
    if (!reduceMotion) requestAnimationFrame(frame);
  })();

  /* ==========================================================
     Hearts burst
     ========================================================== */

  function burstHearts(x, y) {
    const colors = ["#ff8fb6", "#ffb3cd", "#e8bf83", "#c9a7f5", "#ffffff"];
    const glyphs = ["♥", "✦", "♡", "✧"];
    for (let i = 0; i < 20; i++) {
      const s = document.createElement("span");
      s.className = "burst";
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.color = colors[i % colors.length];
      s.style.fontSize = `${12 + Math.random() * 16}px`;
      s.style.setProperty("--dx", `${(Math.random() * 300 - 150).toFixed(0)}px`);
      s.style.setProperty("--dy", `${(-60 - Math.random() * 210).toFixed(0)}px`);
      s.style.setProperty("--rot", `${(Math.random() * 220 - 110).toFixed(0)}deg`);
      s.style.animationDelay = `${(Math.random() * 0.12).toFixed(2)}s`;
      document.body.appendChild(s);
      window.setTimeout(() => s.remove(), 2000);
    }
  }

  /* ==========================================================
     No button — it is a little shy
     ========================================================== */

  const NO_LINES = [
    "Ơ… nút này hơi nhạy cảm đó 🌸",
    "Nó vừa chạy mất rồi, thử lại xem? 😳",
    "Nút “No” hơi nhút nhát, thông cảm nha 🎀",
    "Bạn chắc chưa? Trong hộp dễ thương lắm đó…",
    "Nó đang trốn kìa… hay là chọn Yes đi? 🥺",
    "Thôi nào, chỉ còn một lựa chọn thôi đó 😌",
  ];
  const MAX_DODGES = NO_LINES.length;
  let dodges = 0;
  let noX = 0;
  let noY = 0;
  let lastDodge = 0;

  function setHint(text) {
    hint.textContent = text;
    hint.classList.remove("is-pop");
    void hint.offsetWidth;
    hint.classList.add("is-pop");
  }

  function poofNo() {
    noBtn.classList.add("is-poofed");
    noBtn.setAttribute("aria-hidden", "true");
    noBtn.tabIndex = -1;
    yesBtn.classList.add("is-beckoning");
    setHint("Nút “No” đã trốn mất rồi! Chỉ còn Yes thôi 🎀");
    AudioEngine.pop();
  }

  function dodgeNo() {
    const now = Date.now();
    if (now - lastDodge < 380) return;
    lastDodge = now;

    if (dodges >= MAX_DODGES) {
      poofNo();
      return;
    }

    const rect = noBtn.getBoundingClientRect();
    const w = noBtn.offsetWidth;
    const h = noBtn.offsetHeight;
    const baseCx = rect.left + rect.width / 2 - noX;
    const baseCy = rect.top + rect.height / 2 - noY;

    // Keep the runaway button inside the card so it never gets clipped by the edge.
    const cardRect = card.getBoundingClientRect();
    const pad = 12;
    const leftLimit = cardRect.left + pad + w / 2;
    const rightLimit = cardRect.right - pad - w / 2;
    const topLimit = cardRect.top + pad + h / 2;
    const bottomLimit = cardRect.bottom - pad - h / 2;

    const reachX = Math.max(46, Math.min(150, (rightLimit - leftLimit) * 0.36));
    const reachY = 72;

    let minX = Math.max(leftLimit, baseCx - reachX) - baseCx;
    let maxX = Math.min(rightLimit, baseCx + reachX) - baseCx;
    let minY = Math.max(topLimit, baseCy - reachY) - baseCy;
    let maxY = Math.min(bottomLimit, baseCy + reachY) - baseCy;

    if (minX > maxX) { minX = 0; maxX = 0; }
    if (minY > maxY) { minY = 0; maxY = 0; }

    const rnd = (a, b) => a + Math.random() * (b - a);
    noX = rnd(minX, maxX);
    noY = rnd(minY, maxY);

    const scale = Math.max(0.55, 1 - dodges * 0.075);
    const tilt = rnd(-14, 14).toFixed(1);

    noBtn.classList.add("is-dodging");
    noBtn.style.transform = `translate(${noX.toFixed(1)}px, ${noY.toFixed(1)}px) rotate(${tilt}deg) scale(${scale.toFixed(2)})`;

    dodges++;
    setHint(NO_LINES[dodges - 1]);
    AudioEngine.boop();

    if (dodges >= MAX_DODGES) {
      window.setTimeout(poofNo, 700);
    }
  }

  noBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dodgeNo();
  });

  noBtn.addEventListener("click", (e) => {
    // Keyboard activation (Enter/Space) has detail === 0: give people a real way out.
    if (e.detail === 0) {
      openNoEnding();
      return;
    }
    e.preventDefault();
    dodgeNo();
  });

  /* ==========================================================
     Jumpscare flow
     ========================================================== */

  let started = false;
  let skipTimer = null;
  let unboxTimers = [];

  function setVideoVolume(value) {
    try {
      video.volume = value;
    } catch (_) {
      /* iOS ignores volume changes; sound follows the hardware volume there. */
    }
  }

  function primeVideo() {
    try {
      video.pause();
      video.currentTime = 0;
      video.muted = false;
      video.volume = 0.001;
      const p = video.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          window.setTimeout(() => {
            if (scare.hidden) {
              video.pause();
              video.currentTime = 0;
              video.volume = 1;
            }
          }, 140);
        }).catch(() => {});
      }
    } catch (_) {
      /* priming is best-effort */
    }
  }

  function startGift() {
    if (started) return;
    started = true;

    AudioEngine.sparkle();
    AudioEngine.stopMusic(0.5);
    primeVideo();

    const r = yesBtn.getBoundingClientRect();
    burstHearts(r.left + r.width / 2, r.top + r.height / 2);

    card.classList.add("is-leaving");
    unbox.hidden = false;
    void unbox.offsetWidth;
    unbox.classList.add("is-on");

    progressBar.style.width = "0%";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        progressBar.style.width = "100%";
      });
    });

    const statuses = [
      [0, "thắt lại chiếc nơ thật xinh…"],
      [650, "kiểm tra xem có gì bên trong…"],
      [1300, "hộp quà hơi nặng đó nha…"],
      [1900, "3… 2… 1… mở nhé!"],
    ];
    unboxTimers = statuses.map(([delay, text]) =>
      window.setTimeout(() => {
        unboxStatus.textContent = text;
      }, delay)
    );

    window.setTimeout(revealScare, 2400);
  }

  function revealScare() {
    unbox.classList.remove("is-on");
    window.setTimeout(() => {
      unbox.hidden = true;
    }, 420);

    scare.hidden = false;
    video.currentTime = 0;
    video.muted = false;
    setVideoVolume(1);

    flash.classList.remove("is-on");
    void flash.offsetWidth;
    flash.classList.add("is-on");

    const p = video.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        // Some browsers refuse sound after the suspense delay: play muted and offer a button.
        video.muted = true;
        video.play().catch(() => {});
        unmuteBtn.hidden = false;
      });
    }

    skipBtn.classList.remove("is-visible");
    window.clearTimeout(skipTimer);
    skipTimer = window.setTimeout(() => skipBtn.classList.add("is-visible"), 4000);
  }

  function endScare() {
    window.clearTimeout(skipTimer);
    video.pause();
    video.currentTime = 0;
    video.muted = false;
    setVideoVolume(1);

    scare.hidden = true;
    skipBtn.classList.remove("is-visible");
    unmuteBtn.hidden = true;

    after.hidden = false;
    requestAnimationFrame(() => after.classList.add("is-on"));

    if (AudioEngine.isEnabled()) AudioEngine.startMusic();
  }

  video.addEventListener("ended", endScare);
  video.addEventListener("error", () => {
    if (!scare.hidden) endScare();
  });

  skipBtn.addEventListener("click", endScare);

  unmuteBtn.addEventListener("click", () => {
    video.muted = false;
    setVideoVolume(1);
    unmuteBtn.hidden = true;
    const p = video.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  });

  yesBtn.addEventListener("click", startGift);

  /* ==========================================================
     Endings
     ========================================================== */

  function openNoEnding() {
    noEnding.hidden = false;
    requestAnimationFrame(() => noEnding.classList.add("is-on"));
    if (AudioEngine.isEnabled()) AudioEngine.startMusic();
  }

  function closeNoEnding() {
    noEnding.classList.remove("is-on");
    window.setTimeout(() => {
      noEnding.hidden = true;
    }, 600);
  }

  changeMindBtn.addEventListener("click", () => {
    closeNoEnding();
    window.setTimeout(startGift, 280);
  });

  closeNoBtn.addEventListener("click", closeNoEnding);

  replayBtn.addEventListener("click", () => {
    after.classList.remove("is-on");
    window.setTimeout(() => {
      after.hidden = true;
    }, 500);

    AudioEngine.stopMusic(0.3);
    scare.hidden = false;
    video.currentTime = 0;
    video.muted = false;
    setVideoVolume(1);

    const p = video.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        video.muted = true;
        video.play().catch(() => {});
        unmuteBtn.hidden = false;
      });
    }

    skipBtn.classList.remove("is-visible");
    window.clearTimeout(skipTimer);
    skipTimer = window.setTimeout(() => skipBtn.classList.add("is-visible"), 4000);
  });

  homeBtn.addEventListener("click", () => {
    window.location.reload();
  });

  /* ==========================================================
     Keyboard shortcuts
     ========================================================== */

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!scare.hidden) {
      endScare();
    } else if (!noEnding.hidden) {
      closeNoEnding();
    }
  });

  /* ==========================================================
     Clean up pending unbox timers if the page unloads
     ========================================================== */

  window.addEventListener("pagehide", () => {
    unboxTimers.forEach((t) => window.clearTimeout(t));
    window.clearTimeout(skipTimer);
  });
})();
