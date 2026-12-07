/* ============================================================
   Fun with GK — app shell + Flag Test game
   Plain script (no build step) so index.html works from disk,
   a static host, or GitHub Pages.
   ============================================================ */
(function () {
  "use strict";

  const VERSION = "1.0.0";
  const ROUND_SECONDS = 8;
  const AUTO_NEXT_MS = 3000;
  const STORE_KEY = "funwithgk.flagtest.settings";
  const REGIONS = ["All", "Africa", "Asia", "Europe", "North America", "South America", "Oceania"];

  const $ = (id) => document.getElementById(id);
  const RING_LEN = 2 * Math.PI * 52; // matches r="52" in the SVG

  /* ---------------- navigation ---------------- */
  function show(name) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("is-active"));
    $("screen-" + name).classList.add("is-active");
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { stopGame(); show(go.dataset.go); }
  });
  $("app-version").textContent = VERSION;

  /* ---------------- settings ---------------- */
  const settings = Object.assign({ region: "All", autoNext: false },
    JSON.parse(localStorage.getItem(STORE_KEY) || "{}"));
  const saveSettings = () => localStorage.setItem(STORE_KEY, JSON.stringify(settings));

  function poolFor(region) {
    return region === "All" ? COUNTRIES : COUNTRIES.filter((c) => c.continent === region);
  }

  function renderSetup() {
    const wrap = $("region-chips");
    wrap.innerHTML = "";
    REGIONS.forEach((r) => {
      const b = document.createElement("button");
      b.className = "chip";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(r === settings.region));
      b.innerHTML = `${r}<small>${poolFor(r).length}</small>`;
      b.addEventListener("click", () => { settings.region = r; saveSettings(); renderSetup(); });
      wrap.appendChild(b);
    });
    $("opt-auto").checked = settings.autoNext;
    $("start-count").textContent = `· ${poolFor(settings.region).length} flags`;
  }
  $("opt-auto").addEventListener("change", (e) => { settings.autoNext = e.target.checked; saveSettings(); });
  renderSetup();

  /* ---------------- game state ---------------- */
  const game = {
    deck: [], index: 0,
    phase: "idle",          // idle | countdown | revealed
    paused: false,
    endsAt: 0, remainingMs: 0,
    raf: 0, autoTimer: 0, autoStart: 0,
  };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const flagSrc = (c) => `assets/flags/${c.code}.svg`;
  function preload(c) { if (c) { const i = new Image(); i.src = flagSrc(c); } }

  function startGame() {
    game.deck = shuffle(poolFor(settings.region));
    game.index = 0;
    show("play");
    loadCard();
  }

  function stopGame() {
    cancelAnimationFrame(game.raf);
    clearAuto();
    game.phase = "idle";
    setPaused(false);
  }

  function loadCard() {
    clearAuto();
    const c = game.deck[game.index];
    const img = $("flag-img");
    const card = $("flag-card");

    // swap image, then start the clock once it is decoded so nobody loses time to loading
    img.src = flagSrc(c);
    card.classList.remove("is-revealed", "is-entering");
    void card.offsetWidth; // restart animation
    card.classList.add("is-entering");
    $("answer").classList.remove("is-shown");
    $("btn-reveal").disabled = false;
    $("btn-next").disabled = true;

    const total = game.deck.length;
    $("progress-text").textContent = `${game.index + 1} / ${total}`;
    $("progress-fill").style.width = `${(game.index / total) * 100}%`;

    preload(game.deck[game.index + 1]);

    const begin = () => {
      game.phase = "countdown";
      game.remainingMs = ROUND_SECONDS * 1000;
      game.endsAt = performance.now() + game.remainingMs;
      setPaused(false);
      tick();
    };
    (img.decode ? img.decode() : Promise.resolve()).then(begin, begin);
    game.phase = "loading";
  }

  function tick() {
    cancelAnimationFrame(game.raf);
    if (game.phase !== "countdown" || game.paused) return;
    const left = Math.max(0, game.endsAt - performance.now());
    drawTimer(left);
    if (left <= 0) { reveal(); return; }
    game.raf = requestAnimationFrame(tick);
  }

  function drawTimer(ms) {
    const frac = ms / (ROUND_SECONDS * 1000);
    $("timer-ring").style.strokeDashoffset = String(RING_LEN * (1 - frac));
    $("timer-num").textContent = String(Math.ceil(ms / 1000));
    const t = $("timer");
    t.classList.toggle("is-low", ms <= 5000 && ms > 3000);
    t.classList.toggle("is-critical", ms <= 3000 && ms > 0);
    t.classList.toggle("is-done", ms <= 0);
  }

  function reveal() {
    if (game.phase !== "countdown") return;
    cancelAnimationFrame(game.raf);
    game.phase = "revealed";
    drawTimer(0);
    $("timer-ring").style.strokeDashoffset = "0"; // full gold ring = answer time
    $("timer-num").textContent = "✓";

    const c = game.deck[game.index];
    $("answer-name").textContent = c.name;
    $("answer-continent").textContent = "🌐 " + c.continent;
    $("answer-capital").textContent = "🏛️ " + c.capital;
    $("answer").classList.add("is-shown");
    $("flag-card").classList.add("is-revealed");
    $("btn-reveal").disabled = true;
    $("btn-next").disabled = false;
    $("btn-next").focus({ preventScroll: true });

    if (settings.autoNext) startAuto();
  }

  function next() {
    if (game.phase !== "revealed") return;
    game.index++;
    if (game.index >= game.deck.length) return finish();
    loadCard();
  }

  function finish() {
    stopGame();
    $("progress-fill").style.width = "100%";
    const region = settings.region === "All" ? "the world" : settings.region;
    $("done-text").textContent = `You went through all ${game.deck.length} flags of ${region}.`;
    show("done");
    confetti();
  }

  /* ---------------- auto-next ---------------- */
  function startAuto() {
    clearAuto();
    $("auto-bar").classList.add("is-on");
    game.autoStart = performance.now();
    const step = () => {
      if (game.paused) { game.autoTimer = requestAnimationFrame(step); game.autoStart += 16; return; }
      const p = (performance.now() - game.autoStart) / AUTO_NEXT_MS;
      $("auto-fill").style.width = `${Math.min(1, p) * 100}%`;
      if (p >= 1) { clearAuto(); next(); return; }
      game.autoTimer = requestAnimationFrame(step);
    };
    game.autoTimer = requestAnimationFrame(step);
  }
  function clearAuto() {
    cancelAnimationFrame(game.autoTimer);
    $("auto-bar").classList.remove("is-on");
    $("auto-fill").style.width = "0";
  }

  /* ---------------- pause ---------------- */
  function setPaused(p) {
    if (p === game.paused) return;
    if (p && game.phase === "countdown") game.remainingMs = Math.max(0, game.endsAt - performance.now());
    game.paused = p;
    $("flag-card").classList.toggle("is-paused", p);
    $("btn-pause").textContent = p ? "▶" : "❚❚";
    $("btn-pause").setAttribute("aria-label", p ? "Resume" : "Pause");
    if (!p && game.phase === "countdown") {
      game.endsAt = performance.now() + game.remainingMs;
      tick();
    }
  }
  const togglePause = () => { if (game.phase !== "idle") setPaused(!game.paused); };

  // pause automatically when the tab is hidden, so the clock is fair
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && $("screen-play").classList.contains("is-active")) setPaused(true);
  });

  /* ---------------- wiring ---------------- */
  $("btn-start").addEventListener("click", startGame);
  $("btn-again").addEventListener("click", startGame);
  $("btn-reveal").addEventListener("click", () => { if (!game.paused) reveal(); });
  $("btn-next").addEventListener("click", next);
  $("btn-pause").addEventListener("click", togglePause);
  $("btn-quit").addEventListener("click", () => { stopGame(); renderSetup(); show("setup"); });

  document.addEventListener("keydown", (e) => {
    if (!$("screen-play").classList.contains("is-active")) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (game.paused) setPaused(false);
      else if (game.phase === "countdown") reveal();
      else if (game.phase === "revealed") next();
    } else if (e.key === "p" || e.key === "P") {
      togglePause();
    } else if (e.key === "Escape") {
      stopGame(); renderSetup(); show("setup");
    }
  });

  /* ---------------- native app bridge ----------------
     Called by the Android wrapper (android/…/MainActivity.java). */
  const activeScreen = () => document.querySelector(".screen.is-active").id.replace("screen-", "");
  window.FunGK = {
    // Hardware back button. Returns true if handled, false to let the app close.
    back() {
      const s = activeScreen();
      if (s === "play") { stopGame(); renderSetup(); show("setup"); return true; }
      if (s === "setup" || s === "done") { stopGame(); show("home"); return true; }
      return false;
    },
    // App sent to background: freeze the clock so the round stays fair.
    pause() { if (activeScreen() === "play") setPaused(true); },
  };

  /* ---------------- confetti ---------------- */
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = $("confetti");
    const colors = ["#ffd23f", "#ff5d8f", "#3ddc97", "#4cc9f0", "#ff9f1c"];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = 2 + Math.random() * 2.5 + "s";
      p.style.animationDelay = Math.random() * 0.6 + "s";
      box.appendChild(p);
    }
    setTimeout(() => (box.innerHTML = ""), 5500);
  }
})();
