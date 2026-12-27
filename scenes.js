/* The moving backgrounds behind the projects. Each one draws what the project does.
   A scene only runs while it is on screen; with reduced motion it is one still frame. */
(function () {
  "use strict";
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var RED = "229,72,77", WHITE = "242,244,247", LAMP = "255,221,168";

  function seeded(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }

  /* BeamFlow: answers being written. Some lose the connection, then carry on from that word. */
  function beamflow() {
    var rows = [], CYCLE = 9;
    return {
      time: 4.4,
      size: function (s) {
        var rnd = seeded(77), gap = s.narrow ? 30 : 40;
        rows = [];
        for (var y = gap * 0.6; y < s.h; y += gap) {
          var words = [], x = -rnd() * 60;
          while (x < s.w) {
            var len = 18 + rnd() * 92;
            words.push([x, len]);
            x += len + 13;
          }
          rows.push({ y: y, words: words, late: rnd() * CYCLE, cut: rnd() < 0.42 ? 0.16 + rnd() * 0.4 : 0 });
        }
      },
      draw: function (c, s, t) {
        c.lineCap = "round";
        c.lineWidth = s.narrow ? 6 : 8;
        rows.forEach(function (r) {
          var a = (t + r.late) % CYCLE, head, stopped = false;
          if (!r.cut) head = a / 5;
          else if (a < 2) head = a / 2 * r.cut;
          else if (a < 3.4) { head = r.cut; stopped = true; }
          else head = r.cut + (a - 3.4) / 2.2 * (1 - r.cut);
          var end = head * s.w, fade = 1 - ease((a - 7.4) / 1.4);
          for (var i = 0; i < r.words.length; i++) {
            var w = r.words[i];
            if (w[0] > end) break;
            var to = Math.min(end, w[0] + w[1]);
            var near = 1 - clamp((end - to) / (s.w * 0.22));
            c.strokeStyle = "rgba(" + WHITE + "," + ((0.13 + 0.6 * near * near * (head < 1.2 ? 1 : 0)) * fade) + ")";
            c.beginPath();
            c.moveTo(w[0], r.y);
            c.lineTo(Math.max(w[0] + 0.1, to), r.y);
            c.stroke();
          }
          if (r.cut && a >= 2 && a < 7.4) {
            var pulse = stopped ? 0.65 + 0.35 * Math.sin(a * 14) : 0.75;
            c.strokeStyle = "rgba(" + RED + "," + pulse * fade + ")";
            c.beginPath();
            c.moveTo(r.cut * s.w + 9, r.y - 11);
            c.lineTo(r.cut * s.w + 9, r.y + 11);
            c.stroke();
          }
        });
      }
    };
  }

  /* erl-zen: one tick for each of the 137 rules; the check goes round and straightens what is bent. */
  function erlzen() {
    var N = 137, TURN = 9, bent = {};
    [9, 31, 32, 58, 77, 101, 102, 103, 126].forEach(function (i, n) { bent[i] = n % 2 ? 0.55 : -0.6; });
    return {
      time: 5.2,
      size: function () {},
      draw: function (c, s, t) {
        var R = s.narrow ? Math.min(s.h * 0.26, s.w * 0.4) : Math.min(s.h * 0.4, 290), len = R * 0.2;
        var at = (t / TURN) % 1;
        c.save();
        c.translate(s.fx, s.fy);
        c.lineCap = "round";
        c.lineWidth = Math.max(2.5, R / 85);
        for (var i = 0; i < N; i++) {
          var behind = (at - i / N + 1) % 1;                    /* 0 = being checked now */
          var glow = Math.pow(1 - behind, 5);
          var wrong = bent[i] ? ease((behind - 0.72) / 0.12) : 0; /* drifts out again before the next pass */
          c.save();
          c.rotate(i / N * Math.PI * 2 - Math.PI / 2);
          c.translate(R + len * 0.35 * glow, 0);
          c.rotate(wrong * (bent[i] || 0));
          c.strokeStyle = wrong > 0.02 ? "rgba(" + RED + "," + (0.35 + 0.65 * wrong) + ")" : "rgba(" + WHITE + "," + (0.2 + 0.8 * glow) + ")";
          c.beginPath();
          c.moveTo(-len / 2, 0);
          c.lineTo(len / 2, 0);
          c.stroke();
          c.restore();
        }
        c.fillStyle = "rgb(" + WHITE + ")";
        c.font = "500 " + R * 0.52 + "px ui-monospace, Menlo, monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("{", -R * 0.3, 0);
        c.fillText("}", R * 0.3, 0);
        c.fillStyle = "rgb(" + RED + ")";
        c.beginPath();
        c.arc(0, -R * 0.055, R * 0.055, 0, 7);
        c.fill();
        c.restore();
      }
    };
  }

  /* Trọ Hay: rent night. A room lights up when its rent is in; a late one gets a red reminder first. */
  function trohay() {
    var rooms = [], CYCLE = 16, cw, ch;
    return {
      time: 9,
      size: function (s) {
        var rnd = seeded(4021);
        cw = s.narrow ? 74 : 112;
        ch = s.narrow ? 92 : 136;
        rooms = [];
        var cols = Math.ceil(s.w / cw) + 1, off = (s.w - cols * cw) / 2;
        for (var row = 0; row * ch < s.h + ch; row++) {
          for (var col = 0; col < cols; col++) {
            var late = rnd() < 0.16;
            rooms.push({
              x: off + col * cw, y: row * ch - ch * 0.3,
              on: late ? 8 + rnd() * 3.5 : 0.4 + Math.pow(rnd(), 1.4) * 7,
              late: late, warm: 0.62 + rnd() * 0.38, curtain: rnd(), empty: rnd() < 0.07
            });
          }
        }
      },
      draw: function (c, s, t) {
        var a = t % CYCLE, out = 1 - ease((a - 14.2) / 1.6);
        var ww = cw * 0.5, wh = ch * 0.5;
        rooms.forEach(function (r) {
          var x = r.x + (cw - ww) / 2, y = r.y + ch * 0.16;
          c.fillStyle = "rgba(" + WHITE + ",0.05)";             /* the floor slab */
          c.fillRect(r.x, r.y + ch * 0.8, cw + 1, 3);
          c.fillStyle = "#1a2028";
          c.fillRect(x, y, ww, wh);
          var lit = r.empty ? 0 : ease((a - r.on) / 0.5) * out;
          if (lit > 0) {
            c.fillStyle = "rgba(" + LAMP + "," + lit * r.warm + ")";
            c.fillRect(x, y, ww, wh);
            c.fillStyle = "rgba(120,72,28," + 0.3 * lit + ")";  /* a curtain, half drawn */
            c.fillRect(r.curtain > 0.5 ? x : x + ww * (0.62 - r.curtain * 0.4), y, ww * (0.38 + r.curtain * 0.2), wh);
          } else if (r.late && a > 6 && a < r.on) {
            var beat = 0.3 + 0.7 * Math.pow(Math.abs(Math.sin((a - 6) * 2.6)), 2);
            c.fillStyle = "rgba(" + RED + "," + beat + ")";
            c.fillRect(x, y, ww, wh);
          }
          c.clearRect(x + ww / 2 - 1.5, y, 3, wh);               /* the window frame */
          c.clearRect(x, y + wh * 0.34, ww, 3);
        });
      }
    };
  }

  var kinds = { beamflow: beamflow, erlzen: erlzen, trohay: trohay };

  document.querySelectorAll("canvas[data-scene]").forEach(function (canvas) {
    var scene = kinds[canvas.dataset.scene]();
    var c = canvas.getContext("2d");
    var flip = !!canvas.closest(".panel--flip");
    var s = {}, frame = 0, began = 0;

    function draw(t) {
      c.clearRect(0, 0, s.w, s.h);
      scene.draw(c, s, t);
    }
    function resize() {
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      s.w = canvas.clientWidth;
      s.h = canvas.clientHeight;
      if (!s.w) return;
      canvas.width = Math.round(s.w * dpr);
      canvas.height = Math.round(s.h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.narrow = s.w <= 960;
      /* the middle of the space the words leave free */
      var column = Math.min(1152, s.w - 96), side = (s.w - column) / 2, free = (column - 500) / 2;
      s.fx = s.narrow ? s.w / 2 : flip ? side + free : s.w - side - free;
      s.fy = s.narrow ? s.h * 0.31 : s.h / 2;
      scene.size(s);
      draw(frame ? (performance.now() - began) / 1000 : scene.time);
    }
    function loop(now) {
      draw((now - began) / 1000);
      frame = requestAnimationFrame(loop);
    }
    resize();
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
    if (still.matches || !("IntersectionObserver" in window)) return;
    var pausedAt = scene.time * 0.35;                            /* start with something already on screen */
    new IntersectionObserver(function (e) {
      var seen = e[e.length - 1].isIntersecting;
      if (seen && !frame) {
        began = performance.now() - pausedAt * 1000;
        frame = requestAnimationFrame(loop);
      } else if (!seen && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        pausedAt = (performance.now() - began) / 1000;
      }
    }).observe(canvas);
  });
})();
