/* The page's own background: a field of small ink strokes, like filings around a magnet.
   They circle the ring, lean towards the pointer, brighten with each beat of the ring,
   and go limp when it is killed. Without a ring nearby they move like grass in the wind. */
(function () {
  "use strict";
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root = document.documentElement;
  var ring = document.getElementById("ring");
  var LEVELS = 10, RED = "229,72,77";
  var pointer = { x: -999, y: -999, on: 0 };
  var waves = [], limp = 0, down = false, lastBeat = 0;

  function clamp(v) { return Math.max(0, Math.min(1, v)); }

  if (!still.matches) {
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = 1;
    }, { passive: true });
    root.addEventListener("pointerleave", function () { pointer.on = 0; });
    /* sent by tida.js: "kill", "down" (too many crashes) and "up" */
    window.addEventListener("ring", function (e) {
      if (e.detail === "kill") { waves.push({ at: performance.now(), hit: true }); limp = 1; }
      down = e.detail === "down" || (down && e.detail !== "up");
      if (e.detail === "up") waves.push({ at: performance.now(), hit: false });
    });
  }

  document.querySelectorAll("canvas.field").forEach(function (canvas) {
    var c = canvas.getContext("2d");
    var hasRing = canvas.hasAttribute("data-ring");
    var w = 0, h = 0, gap = 34, frame = 0, before = 0, glow = 0, blocks = [];

    /* where the words, buttons and drawings are: strokes stay out of their way */
    function survey() {
      var home = canvas.parentNode.getBoundingClientRect(), range = document.createRange();
      blocks = [];
      function add(r, pad) {
        if (r.width) blocks.push([r.left - home.left - pad, r.top - home.top - pad, r.right - home.left + pad, r.bottom - home.top + pad]);
      }
      canvas.parentNode.querySelectorAll("h1, h2, h3, p, dt, dd").forEach(function (el) {
        range.selectNodeContents(el);
        Array.prototype.forEach.call(range.getClientRects(), function (r) { add(r, 7); });
      });
      canvas.parentNode.querySelectorAll("a, svg").forEach(function (el) { add(el.getBoundingClientRect(), 9); });
      if (hasRing) document.querySelectorAll(".bar a, .bar button").forEach(function (el) {
        var r = el.getBoundingClientRect();                      /* the bar lies over the top of this section */
        blocks.push([r.left - 9, 8, r.right + 9, 68]);
      });
    }

    function resize() {
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = w < 760 ? 28 : 36;
      survey();
      if (!frame) draw(4000);
    }

    function draw(now) {
      var dark = root.getAttribute("data-theme") === "dark";
      var ink = dark ? "242,244,247" : "15,18,22", base = dark ? 0.2 : 0.18;
      var t = now / 1000, box = canvas.getBoundingClientRect();
      var cx = 0, cy = 0, R = 0;
      c.clearRect(0, 0, w, h);
      if (hasRing) {
        var r = ring.getBoundingClientRect();
        cx = r.left + r.width / 2 - box.left; cy = r.top + r.height / 2 - box.top; R = r.width * 0.46;
        if (cy > -R * 3) {                                       /* a soft light behind the ring */
          var light = c.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 2.6);
          light.addColorStop(0, "rgba(" + RED + "," + (dark ? 0.2 : 0.1) * (1 - 0.7 * limp) + ")");
          light.addColorStop(1, "rgba(" + RED + ",0)");
          c.fillStyle = light;
          c.fillRect(0, 0, w, h);
        }
      }
      var px = pointer.x - box.left, py = pointer.y - box.top;
      var inks = [], reds = [], i;
      for (i = 0; i <= LEVELS; i++) { inks.push(new Path2D()); reds.push(new Path2D()); }

      var down0 = box.top - canvas.parentNode.getBoundingClientRect().top; /* how far into the section we are */
      var shift = down0 * 0.92 % gap, row0 = Math.floor(down0 * 0.92 / gap);
      for (var y = -shift - gap, row = row0 - 1; y < h + gap; y += gap, row++) {
        var inRow = blocks.filter(function (b) { return y + down0 > b[1] && y + down0 < b[3]; });
        for (var x = (w % gap) / 2 - gap + (row & 1 ? gap / 2 : 0); x < w + gap; x += gap) {
          for (i = 0; i < inRow.length && !(x > inRow[i][0] && x < inRow[i][2]); i++);
          if (i < inRow.length) continue;
          var wind = Math.sin(x * 0.0042 + t * 0.5) + Math.sin(y * 0.006 - t * 0.37 + x * 0.0021);
          var angle = wind * 0.55, len = 7, a = base * (0.7 + 0.25 * wind), red = 0, d = 0;
          if (hasRing) {
            var dx = x - cx, dy = y - cy;
            d = Math.sqrt(dx * dx + dy * dy);
            if (d < R * 1.08) continue;                          /* the ring keeps its own space */
            var pull = clamp(1.25 - (d - R) / (R * 3.6));
            angle = Math.atan2(dy, dx) + Math.PI / 2 + wind * (0.2 + 0.5 * (1 - pull));
            len = 6 + 9 * pull;
            a = base * (0.65 + 0.8 * pull + 0.2 * wind);
            for (i = 0; i < waves.length; i++) {
              var wave = waves[i], age = (now - wave.at) / 1000;
              var off = Math.abs(d - R - age * (wave.hit ? 1100 : 420)) / (wave.hit ? 130 : 90);
              if (off < 1) {
                var force = (1 - off) * (1 - off) * clamp(1.5 - age * (wave.hit ? 0.6 : 0.55));
                a += force * (wave.hit ? 0.9 : 0.3);
                len += force * (wave.hit ? 14 : 4);
                if (wave.hit) { red = Math.max(red, force); angle += force * 1.4; }
              }
            }
          }
          if (limp > 0.01) {                                     /* hanging down, with a little sway */
            var hang = Math.PI / 2 + Math.sin(t * 5 + x) * 0.1 * limp;
            angle += Math.atan2(Math.sin(2 * (hang - angle)), Math.cos(2 * (hang - angle))) / 2 * limp;
            a *= 1 - 0.35 * limp;
          }
          if (glow > 0.01) {
            var mx = px - x, my = py - y, near = 1 - Math.sqrt(mx * mx + my * my) / 210;
            if (near > 0) {
              near *= glow;
              var to = Math.atan2(my, mx);
              angle += Math.atan2(Math.sin(2 * (to - angle)), Math.cos(2 * (to - angle))) / 2 * Math.min(1, near * 1.8);
              a += near * near * 0.6;
              len += near * 8;
            }
          }
          var level = Math.round(clamp(a) * LEVELS * 1.6);
          if (level < 1) continue;
          var path = (red > 0.12 ? reds : inks)[Math.min(LEVELS, level)];
          var ox = Math.cos(angle) * len / 2, oy = Math.sin(angle) * len / 2;
          path.moveTo(x - ox, y - oy);
          path.lineTo(x + ox, y + oy);
        }
      }
      c.lineCap = "round";
      c.lineWidth = 2;
      for (i = 1; i <= LEVELS; i++) {
        c.strokeStyle = "rgba(" + ink + "," + i / (LEVELS * 1.6) + ")"; c.stroke(inks[i]);
        c.strokeStyle = "rgba(" + RED + "," + Math.min(1, 0.3 + i / LEVELS) + ")"; c.stroke(reds[i]);
      }
    }

    function loop(now) {
      var dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      glow += ((pointer.on ? 1 : 0) - glow) * Math.min(1, dt * 6);
      if (hasRing) {
        limp += ((down ? 1 : 0) - limp) * Math.min(1, dt * (down ? 8 : 1.6));
        waves = waves.filter(function (v) { return now - v.at < 2800; });
        if (!down && now - lastBeat > 4200) { lastBeat = now; waves.push({ at: now, hit: false }); }
      }
      draw(now);
      frame = requestAnimationFrame(loop);
    }

    resize();
    if ("ResizeObserver" in window) {
      var sizes = new ResizeObserver(resize);
      sizes.observe(canvas);
      sizes.observe(canvas.parentNode);
    }
    if (document.fonts) document.fonts.ready.then(survey);
    setTimeout(survey, 1300);                                    /* once the headline has settled */
    if (still.matches || !("IntersectionObserver" in window)) {
      window.addEventListener("scroll", function () { requestAnimationFrame(function () { draw(4000); }); }, { passive: true });
      new MutationObserver(function () { draw(4000); }).observe(root, { attributeFilter: ["data-theme"] });
      return;
    }
    new IntersectionObserver(function (e) {
      var seen = e[e.length - 1].isIntersecting;
      if (seen && !frame) { before = performance.now(); frame = requestAnimationFrame(loop); }
      else if (!seen && frame) { cancelAnimationFrame(frame); frame = 0; }
    }).observe(canvas.parentNode);
  });
})();
