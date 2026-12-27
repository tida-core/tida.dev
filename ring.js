/* The process behind the ring on the home page. It owns the drawing progress:
   when it is terminated, the ring stops being drawn until a new one starts. */
var start = Date.now();
var DRAW_MS = 1100;
function tick() {
  var p = Math.min(1, (Date.now() - start) / DRAW_MS);
  postMessage(p);
  setTimeout(tick, p < 1 ? 16 : 1000);
}
tick();
