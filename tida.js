/* tida.dev: the ring, and the supervisor that keeps it running. No dependencies. */
(function () {
  "use strict";
  var canvas = document.getElementById("ring");
  var button = document.getElementById("kill");
  var status = document.getElementById("status");
  var epitaph = document.getElementById("epitaph");
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var RED = "#E5484D";

  /* ── Brush ─────────────────────────────────────────────── */
  var STEPS = 420, SWEEP = Math.PI * 1.86, FROM = -Math.PI * 0.36;
  var size = 0, hairs = [], drawn = 0, progress = 0;

  function seeded(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  /* Each ring gets its own brush: hairs that run dry at different moments */
  function newBrush() {
    var rnd = seeded(1 + Math.floor(Math.random() * 2147483000));
    var n = 84;
    hairs = [];
    for (var i = 0; i < n; i++) {
      var off = i / (n - 1) - 0.5;
      var edge = Math.abs(off) * 2;
      hairs.push({
        off: off + (rnd() - 0.5) * 0.02,
        w: 0.6 + rnd() * 1.1,
        dry: 1.02 - edge * 0.16 - Math.pow(rnd(), 2.2) * 0.62,
        wet: rnd() * 0.022,
        lift: 1 - Math.pow(rnd(), 1.6) * 0.11 - edge * 0.03,
        a: 0.72 + rnd() * 0.28,
        ph: rnd() * 6.28,
        fr: 9 + rnd() * 26
      });
    }
    drawn = 0;
  }

  function width(t) {
    var press = 1 - Math.pow(1 - Math.min(1, t / 0.16), 3);
    return (0.045 + 0.1 * press * (1 - 0.62 * t) + 0.012 * Math.sin(t * 9)) * size;
  }

  function point(t, off) {
    var a = FROM + SWEEP * t;
    var r = size * (0.4 - 0.012 * Math.sin(t * 5.2)) + off * width(t);
    return [size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r];
  }

  function paint(to) {
    var end = Math.round(to * STEPS);
    ctx.strokeStyle = RED;
    ctx.lineCap = "round";
    for (; drawn < end; drawn++) {
      var t0 = drawn / STEPS, t1 = (drawn + 1.4) / STEPS;
      for (var i = 0; i < hairs.length; i++) {
        var h = hairs[i];
        if (t0 < h.wet || t0 > h.lift) continue;
        /* past its dry point a hair only touches the paper now and then */
        if (t0 > h.dry && Math.sin(t0 * h.fr * 6 + h.ph) < 0.35 + (t0 - h.dry) * 1.5) continue;
        var a = point(t0, h.off), b = point(t1, h.off);
        ctx.globalAlpha = h.a;
        ctx.lineWidth = h.w * size / 420;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    var css = canvas.clientWidth;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!css || Math.round(css * dpr) === canvas.width) return;
    canvas.width = canvas.height = Math.round(css * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = css;
    drawn = 0;
    paint(progress);
  }

  /* ── The fall: the dead ring drops off as ink ──────────── */
  var fall = document.getElementById("fall");
  var fctx = fall.getContext("2d");
  var drops = [], falling = 0, last = 0;

  function shatter() {
    if (reduce.matches) return;
    var dpr = canvas.width / size;
    fall.width = fall.clientWidth * dpr;
    fall.height = fall.clientHeight * dpr;
    fctx.setTransform(dpr, 0, 0, dpr, 0.2 * size * dpr, 0);
    for (var i = 0; i < 620 * progress; i++) {
      var t = Math.random() * progress;
      var p = point(t, Math.random() - 0.5);
      drops.push({
        x: p[0], y: p[1],
        vx: (p[0] - size / 2) * (0.1 + Math.random() * 0.5),
        vy: (p[1] - size / 2) * 0.35 - Math.random() * 90,
        r: 0.8 + Math.pow(Math.random(), 3) * 6.5,
        life: 0.7 + Math.random() * 0.7
      });
    }
    /* a splash that flies outward before it falls */
    for (var k = 0; k < 140 * progress; k++) {
      var at = point(Math.random() * progress, 0.5);
      var dx = (at[0] - size / 2) / (size * 0.4), dy = (at[1] - size / 2) / (size * 0.4);
      var speed = 250 + Math.random() * 650;
      drops.push({
        x: at[0], y: at[1],
        vx: dx * speed, vy: dy * speed - 120,
        r: 1 + Math.pow(Math.random(), 2) * 4,
        life: 0.35 + Math.random() * 0.5
      });
    }
    last = performance.now();
    if (!falling) falling = requestAnimationFrame(drop);
  }

  function drop(now) {
    var dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    fctx.clearRect(-0.2 * size, 0, fall.clientWidth, fall.clientHeight);
    fctx.fillStyle = RED;
    drops = drops.filter(function (d) { return (d.life -= dt) > 0; });
    drops.forEach(function (d) {
      d.vy += 1500 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      fctx.globalAlpha = Math.min(1, d.life * 3);
      fctx.beginPath();
      fctx.ellipse(d.x, d.y, d.r, d.r * (1 + Math.abs(d.vy) / 700), 0, 0, 6.29);
      fctx.fill();
    });
    falling = drops.length ? requestAnimationFrame(drop) : 0;
  }

  /* ── The supervisor ────────────────────────────────────── */
  var MAX_RESTARTS = 5, WITHIN_MS = 3000, COOL_MS = 2500;
  var worker = null, kills = 0, recent = [];

  function say(text) { status.textContent = text; }

  function startWorker(diedAt) {
    newBrush();
    progress = 0;
    ctx.clearRect(0, 0, size, size);
    worker = new Worker("ring.js");
    var first = true;
    worker.onmessage = function (e) {
      if (first && diedAt) {
        say("You killed it. Back in " + Math.max(1, Math.round(performance.now() - diedAt)) + " ms.");
      }
      first = false;
      progress = reduce.matches ? 1 : e.data;
      paint(progress);
    };
  }

  /* field.js listens: the background lives and dies with the ring */
  function tell(what) { window.dispatchEvent(new CustomEvent("ring", { detail: what })); }

  function kill() {
    var now = performance.now();
    if (!worker) return;
    worker.terminate();
    worker = null;
    shatter();
    impact();
    tell("kill");
    kills++;
    epitaph.textContent = "You killed the ring " +
      (kills === 1 ? "once" : kills === 2 ? "twice" : kills + " times") + ". It is still up there.";
    recent = recent.filter(function (t) { return now - t < WITHIN_MS; });
    recent.push(now);
    if (recent.length > MAX_RESTARTS) {
      /* what an OTP supervisor does when restarts come too fast */
      ctx.clearRect(0, 0, size, size);
      progress = 0;
      recent = [];
      button.disabled = true;
      tell("down");
      say("Too many crashes in 3 seconds. This is when someone calls us.");
      setTimeout(function () {
        button.disabled = false;
        startWorker(0);
        say("Running again.");
        tell("up");
      }, COOL_MS);
      return;
    }
    startWorker(now);
  }

  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  try {
    startWorker(0);
    worker.onerror = plain;
    button.addEventListener("click", kill);
  } catch (e) {
    plain();
  }

  /* ── Drawings: the repair follows the scroll, both ways ── */
  var drawings = Array.prototype.slice.call(document.querySelectorAll(".breaks svg, .how svg"));
  var queued = false;
  function scrub() {
    queued = false;
    var vh = window.innerHeight;
    drawings.forEach(function (svg) {
      var p = (vh * 0.9 - svg.getBoundingClientRect().top) / (vh * 0.45);
      svg.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3));
    });
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(scrub); }
  }
  if (!reduce.matches) {
    drawings.forEach(function (svg) { svg.classList.add("waits"); });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    scrub();
  }

  /* ── The bar steps aside on the way down ───────────────── */
  var bar = document.querySelector(".bar"), lastY = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    bar.classList.toggle("flat", y < 40);
    if (Math.abs(y - lastY) < 6) return;
    bar.classList.toggle("away", y > lastY && y > 160);
    lastY = y;
  }, { passive: true });

  /* ── The hit: what killing the ring does to the page ───── */
  var wave = document.createElement("span");
  wave.className = "ring__wave";
  wave.setAttribute("aria-hidden", "true");
  canvas.parentNode.insertBefore(wave, canvas);

  function impact() {
    if (reduce.matches || !wave.animate) return;
    wave.animate(
      [{ transform: "scale(0.8)", opacity: 0.8 }, { transform: "scale(1.3)", opacity: 0 }],
      { duration: 600, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" });
    var shake = [0, -10, 8, -5, 3, 0].map(function (x) { return { transform: "translateX(" + x + "px)" }; });
    document.querySelector(".hero h1").animate(shake, { duration: 380 });
    canvas.animate(shake, { duration: 380 });
  }

  /* ── Light and dark: the new one spreads like spilled ink ── */
  var root = document.documentElement;
  var toggle = document.getElementById("theme");
  var meta = document.querySelector('meta[name="theme-color"]');

  function dress(theme) {
    root.setAttribute("data-theme", theme);
    toggle.setAttribute("aria-pressed", String(theme === "dark"));
    if (meta) meta.content = theme === "dark" ? "#171b21" : "#ffffff";
  }

  /* a ragged circle; every frame has the same points, so it can be animated */
  function blot(x, y, radius, edge) {
    return "polygon(" + edge.map(function (k, i) {
      var a = i / edge.length * Math.PI * 2;
      return (x + Math.cos(a) * radius * k).toFixed(1) + "px " + (y + Math.sin(a) * radius * k).toFixed(1) + "px";
    }).join(",") + ")";
  }

  toggle.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch (e) {}
    if (!document.startViewTransition || reduce.matches) { dress(next); return; }
    var box = toggle.getBoundingClientRect();
    var x = box.left + box.width / 2, y = box.top + box.height / 2;
    var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    /* soft lobes, like ink soaking into paper */
    var edge = [], p1 = Math.random() * 6.3, p2 = Math.random() * 6.3, p3 = Math.random() * 6.3;
    for (var i = 0; i < 180; i++) {
      var a = i / 180 * Math.PI * 2;
      edge.push(1.14 + 0.07 * Math.sin(a * 5 + p1) + 0.04 * Math.sin(a * 11 + p2) + 0.015 * Math.sin(a * 29 + p3));
    }
    document.startViewTransition(function () { dress(next); }).ready.then(function () {
      root.animate(
        { clipPath: [blot(x, y, 0, edge), blot(x, y, far * 0.3, edge), blot(x, y, far * 1.05, edge)] },
        { duration: 900, easing: "cubic-bezier(0.6, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" });
    });
  });
  dress(root.getAttribute("data-theme") || "light");

  /* No workers here (an old browser, a file:// page): show a finished ring */
  function plain() {
    worker = null;
    button.hidden = status.hidden = true;
    progress = 1;
    paint(1);
  }
})();
